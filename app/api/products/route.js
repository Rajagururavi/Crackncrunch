import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
export const dynamic = "force-dynamic";
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const brand = searchParams.get("brand")?.trim() || "";
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const filter = {};
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { productName: { $regex: escapedSearch, $options: "i" } },
        { productKeyword: { $regex: escapedSearch, $options: "i" } },
        { category: { $regex: escapedSearch, $options: "i" } },
        { brand: { $regex: escapedSearch, $options: "i" } },
      ];
    }
    if (category) {
      const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.category = {
        $regex: `^${escapedCategory}$`,
        $options: "i",
      };
    }
    if (brand) {
      const escapedBrand = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.brand = {
        $regex: `^${escapedBrand}$`,
        $options: "i",
      };
    }
    const products = await db.collection("products").find(filter).sort({ _id: -1 }).toArray();
    const result = products.map((product) => {
      let images = [];
      if (Array.isArray(product.images)) {
        images = product.images.filter((image) => typeof image === "string" && image.trim() !== "");
      }
      if (images.length === 0) {
        images = [
          product.image1,
          product.image2,
          product.image3,
        ].filter((image) => typeof image === "string" && image.trim() !== "");
      }
      const weights = Array.isArray(product.weights) ? product.weights.map((item) => ({
        weight: Number(item.weight ?? 0),
        unit: item.unit || "g",
        price: Number(item.price ?? 0),
        offerPrice: Number(item.offerPrice ?? 0),
      })) : [];
      const firstWeight = weights[0] || {
        weight: 0,
        unit: "g",
        price: Number(product.price ?? 0),
        offerPrice: Number(product.offerPrice ?? 0),
      };
      const description = product.description ?? product.productDescription ?? product.product_description ?? 
      product.product_description_html ?? product.longDescription ?? product.fullDescription ?? "";
      return {
        _id: product._id.toString(),
        productName: product.productName || "",
        productKeyword: product.productKeyword || "",
        category: product.category || "",
        brand: product.brand || "",
        weight: firstWeight.weight,
        unit: firstWeight.unit,
        price: firstWeight.price,
        offerPrice: firstWeight.offerPrice,
        weights,
        stockStatus: product.stockStatus || "",
        description,
        nutrition: product.nutrition || {},
        healthBenefits: Array.isArray(product.healthBenefits) ? product.healthBenefits : [],
        images,
        image1: product.image1 || "",
        image2: product.image2 || "",
        image3: product.image3 || "",
      };
    });
    return NextResponse.json(
      {
        success: true,
        count: result.length,
        products: result,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Products API Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to load products",
        error: error.message,
      },
      {
        status: 500,
      }
    );
  }
}