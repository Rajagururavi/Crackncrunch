import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { put, del } from "@vercel/blob";
async function getDatabase() {
  const client = await clientPromise;
  return client.db("crackncrunch");
}
function jsonError(message, status = 400) {
  return Response.json({ success: false, message }, { status });
}
function parseWeights(formData, fallback = []) {
  const raw = formData.get("weights");
  if (raw === null) return fallback;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid weights data");
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Please add at least one product weight");
  }
  const weights = parsed.map((item, index) => {
    const row = index + 1;
    const weight = Number(item?.weight);
    const unit = String(item?.unit ?? "").trim();
    const price = Number(item?.price);
    const offerPrice = item?.offerPrice === "" || item?.offerPrice == null ? 0 : Number(item.offerPrice);
    if (!Number.isFinite(weight) || weight <= 0)
      throw new Error(`Enter a valid weight in row ${row}`);
    if (!unit)
      throw new Error(`Select a unit in row ${row}`);
    if (!Number.isFinite(price) || price < 0)
      throw new Error(`Enter a valid price in row ${row}`);
    if (!Number.isFinite(offerPrice) || offerPrice < 0)
      throw new Error(`Enter a valid offer price in row ${row}`);
    if (offerPrice > price)
      throw new Error(`Offer price cannot exceed price in row ${row}`);
    return { weight, unit, price, offerPrice };
  });
  const seen = new Set();
  for (const item of weights) {
    const key = `${item.weight}:${item.unit.toLowerCase()}`;
    if (seen.has(key))
      throw new Error(`Duplicate weight: ${item.weight} ${item.unit}`);
    seen.add(key);
  }
  return weights;
}
function parseNutrition(formData, fallback = {}) {
  const raw = formData.get("nutrition");
  if (raw === null) return fallback;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid nutrition data");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Invalid nutrition data");
  return {
    energy: String(parsed.energy ?? "").trim(),
    protein: String(parsed.protein ?? "").trim(),
    carbohydrates: String(parsed.carbohydrates ?? "").trim(),
    sugar: String(parsed.sugar ?? "").trim(),
    totalFat: String(parsed.totalFat ?? "").trim(),
    saturatedFat: String(parsed.saturatedFat ?? "").trim(),
    transFat: String(parsed.transFat ?? "").trim(),
    monounsaturatedFattyAcids: String(parsed.monounsaturatedFattyAcids ?? "").trim(),
    polyunsaturatedFattyAcids: String(parsed.polyunsaturatedFattyAcids ?? "").trim(),
    cholesterol: String(parsed.cholesterol ?? "").trim(),
  };
}
function parseHealthBenefits(formData, fallback = []) {
  const raw = formData.get("healthBenefits");
  if (raw === null) return fallback;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid health benefits data");
  }
  if (!Array.isArray(parsed))
    throw new Error("Invalid health benefits data");
  return parsed.filter((x) => typeof x === "string").map((x) => x.trim()).filter(Boolean);
}
async function saveImage(image) {
  if (!image || typeof image === "string" || image.size === 0)
    return null;
  const safeName = image.name.replace(/[^a-zA-Z0-9.-]/g, "-");
  const blob = await put(
    `products/product-${Date.now()}-${safeName}`,
    image,
    { access: "public" }
  );
  return blob.url;
}
async function deleteImage(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("https://")) return;
  try {
    await del(imageUrl);
  } catch (error) {
    console.warn("PRODUCT IMAGE DELETE SKIPPED:", error);
  }
}
function getProductImages(product) {
  return [
    product.image1 || product.images?.[0] || "",
    product.image2 || product.images?.[1] || "",
    product.image3 || product.images?.[2] || "",
  ];
}
function getText(formData, key, fallback = "") {
  const value = formData.get(key);
  return value == null ? fallback : String(value).trim();
}
export async function GET() {
  try {
    const db = await getDatabase();
    const products = await db.collection("products").find({}).sort({ createdAt: -1 }).toArray();
    return Response.json({ success: true, products });
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);
    return jsonError("Failed to load products", 500);
  }
}
export async function POST(request) {
  try {
    const formData = await request.formData();
    const productName = getText(formData, "productName");
    if (!productName)
      return jsonError("Product name is required");
    let weights, nutrition, healthBenefits;
    try {
      weights = parseWeights(formData);
      nutrition = parseNutrition(formData);
      healthBenefits = parseHealthBenefits(formData);
    } catch (error) {
      return jsonError(error.message || "Invalid product data");
    }
    const images = [];
    for (const field of ["image1", "image2", "image3"]) {
      const image = formData.get(field);
      if (image && typeof image !== "string" && image.size > 0) {
        const url = await saveImage(image);
        if (url) images.push(url);
      }
    }
    const now = new Date();
    const product = {
      productName,
      productKeyword: getText(formData, "productKeyword"),
      category: getText(formData, "category"),
      brand: getText(formData, "brand"),
      description: getText(formData, "description"),
      weights,
      stockStatus: getText(formData, "stockStatus", "In Stock"),
      nutrition,
      healthBenefits,
      images,
      image1: images[0] || "",
      image2: images[1] || "",
      image3: images[2] || "",
      createdAt: now,
      updatedAt: now,
    };
    const db = await getDatabase();
    const result = await db.collection("products").insertOne(product);
    return Response.json({
      success: true,
      message: "Product added successfully",
      product: { ...product, _id: result.insertedId },
    }, { status: 201 });
  } catch (error) {
    console.error("ADD PRODUCT ERROR:", error);
    return jsonError("Failed to add product", 500);
  }
}
export async function PUT(request) {
  try {
    const formData = await request.formData();
    const productId = getText(formData, "productId");
    if (!productId || !ObjectId.isValid(productId))
      return jsonError("Valid product ID is required");
    const db = await getDatabase();
    const collection = db.collection("products");
    const _id = new ObjectId(productId);
    const existing = await collection.findOne({ _id });
    if (!existing)
      return jsonError("Product not found", 404);
    const productName = getText(formData, "productName");
    if (!productName)
      return jsonError("Product name is required");
    let weights, nutrition, healthBenefits;
    try {
      weights = parseWeights(formData, existing.weights || []);
      nutrition = parseNutrition(formData, existing.nutrition || {});
      healthBenefits = parseHealthBenefits(formData, existing.healthBenefits || []);
    } catch (error) {
      return jsonError(error.message || "Invalid product data");
    }
    const updateData = {
      productName,
      productKeyword: getText(formData, "productKeyword", existing.productKeyword || ""),
      category: getText(formData, "category", existing.category || ""),
      brand: getText(formData, "brand", existing.brand || ""),
      description: getText(formData, "description", existing.description || ""),
      weights,
      stockStatus: getText(formData, "stockStatus", existing.stockStatus || "In Stock"),
      nutrition,
      healthBenefits,
      updatedAt: new Date(),
    };
    const oldImages = getProductImages(existing);
    const newImages = [...oldImages];
    for (let i = 0; i < 3; i++) {
      const image = formData.get(`image${i + 1}`);
      if (image && typeof image !== "string" && image.size > 0) {
        const url = await saveImage(image);
        if (url) {
          newImages[i] = url;
          await deleteImage(oldImages[i]);
        }
      }
    }
    updateData.images = newImages.filter(Boolean);
    updateData.image1 = newImages[0] || "";
    updateData.image2 = newImages[1] || "";
    updateData.image3 = newImages[2] || "";
    await collection.updateOne(
      { _id },
      {
        $set: updateData,
        $unset: { price: "", offerPrice: "" },
      }
    );
    const updatedProduct = await collection.findOne({ _id });
    return Response.json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("UPDATE PRODUCT ERROR:", error);
    return jsonError("Failed to update product", 500);
  }
}
export async function DELETE(request) {
  try {
    const body = await request.json();
    const productId = String(body?.productId || "");
    if (!productId || !ObjectId.isValid(productId))
      return jsonError("Valid product ID is required");
    const db = await getDatabase();
    const collection = db.collection("products");
    const _id = new ObjectId(productId);
    const product = await collection.findOne({ _id });
    if (!product)
      return jsonError("Product not found", 404);
    const images = [
      ...(Array.isArray(product.images) ? product.images : []),
      ...getProductImages(product),
    ];
    for (const url of new Set(images.filter(Boolean))) {
      await deleteImage(url);
    }
    await collection.deleteOne({ _id });
    return Response.json({
      success: true,
      message: "Product deleted successfully",
    });

  } catch (error) {
    console.error("DELETE PRODUCT ERROR:", error);
    return jsonError("Failed to delete product", 500);
  }
}