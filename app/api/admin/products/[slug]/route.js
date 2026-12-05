"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
function createSlug(text) {
  return text?.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export default function ProductPage() {
  const params = useParams();
  const slug = params?.slug;
  const [product, setProduct] = useState(null);
  const [selectedWeight, setSelectedWeight] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!slug) return;
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch("/api/products", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Failed to load products");
        }
        const data = await response.json();
        const products = data.products || [];
        const foundProduct = products.find((item) => createSlug(item.productName) === slug);
        if (!foundProduct) {
          throw new Error("Product not found");
        }
        setProduct(foundProduct);
        const savedSelection = localStorage.getItem(`selectedWeight_${foundProduct._id}`);
        const savedWeight = savedSelection? JSON.parse(savedSelection): null;
        const matchingWeight = foundProduct.weights?.find(
          (item) => item.weight === savedWeight?.weight && item.unit === savedWeight?.unit
        );
        setSelectedWeight(matchingWeight || foundProduct.weights?.[0] || null);
      } catch (err) {
        console.error("PRODUCT LOAD ERROR:", err);
        setError(err.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [slug]);
  const handleWeightChange = (event) => {
    const index = Number(event.target.value);
    const weight = product.weights[index];
    setSelectedWeight(weight);
    localStorage.setItem(
      `selectedWeight_${product._id}`,
      JSON.stringify({
        weight: weight.weight,
        unit: weight.unit,
      })
    );
  };
  const addToCart = () => {
    if (!selectedWeight) {
      alert("Please select a weight");
      return;
    }
    const cartItem = {
      productId: product._id,
      productName: product.productName,
      image: product.images?.[0] || "",
      weight: selectedWeight.weight,
      unit: selectedWeight.unit,
      price: Number(selectedWeight.price),
      offerPrice: Number(selectedWeight.offerPrice || 0),
      final_price: Number(selectedWeight.offerPrice) > 0 ? Number(selectedWeight.offerPrice) : Number(selectedWeight.price),
      quantity,
    };
    const existingCart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existingIndex = existingCart.findIndex(
      (item) => String(item.productId) === String(cartItem.productId) && Number(item.weight) === Number(cartItem.weight) && item.unit === cartItem.unit
    );
    if (existingIndex !== -1) {
      existingCart[existingIndex].quantity += quantity;
    } else {
      existingCart.push(cartItem);
    }
    localStorage.setItem("cart", JSON.stringify(existingCart));
    window.dispatchEvent(new Event("cartUpdated"));
    alert("Product added to cart!");
  };
  if (loading) return <div>Loading...</div>;
  if (error) return <div>{error}</div>;
  if (!product) return <div>Product not found</div>;
  const currentWeightIndex = product.weights?.findIndex((item) => item.weight === selectedWeight?.weight && item.unit === selectedWeight?.unit) ?? -1;
  const finalPrice = Number(selectedWeight?.offerPrice) > 0 ? Number(selectedWeight.offerPrice): Number(selectedWeight?.price || 0);
  return (
    <div>
      <h1>{product.productName}</h1>
      <p>{product.description}</p>
      <div>
        {product.images?.map((image, index) => (
          <img key={index} src={image} alt={product.productName}
            style={{
              width: "300px",
              height: "300px",
              objectFit: "contain",
            }}
          />
        ))}
      </div>
      <div style={{ marginTop: "20px" }}>
        <label>Select Weight:</label>
        <select value={currentWeightIndex} onChange={handleWeightChange}>
          {product.weights?.map((item, index) => (
            <option key={index} value={index}>
              {item.weight} {item.unit}
            </option>
          ))}
        </select>
      </div>
      {selectedWeight && (
        <div style={{ marginTop: "15px" }}>
          {Number(selectedWeight.offerPrice) > 0 && Number(selectedWeight.offerPrice) < Number(selectedWeight.price) && (
            <p>
              <del>₹{selectedWeight.price}</del>
            </p>
          )}
          <h2>Price: ₹{finalPrice}</h2>
        </div>
      )}
      <div style={{ marginTop: "15px" }}>
        <button onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
        <span style={{ margin: "0 15px" }}>{quantity}</span>
        <button onClick={() => setQuantity((q) => q + 1)}>+</button>
      </div>
      <button onClick={addToCart} disabled={!selectedWeight} style={{ marginTop: "20px" }}>
        Add to Cart
      </button>
    </div>
  );
}