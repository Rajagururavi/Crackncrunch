"use client";
import { useEffect, useRef, useState } from "react";
export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteProduct, setDeleteProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [form, setForm] = useState({
    productName: "",
    productKeyword: "",
    category: "",
    brand: "",
    description: "",
    weights: [{ weight: "50", unit: "g", price: "", offerPrice: "" }],
    stockStatus: "",
    healthBenefits: [""],
    nutrition: {
      energy: "",
      protein: "",
      carbohydrates: "",
      sugar: "",
      totalFat: "",
      saturatedFat: "",
      transFat: "",
      monounsaturatedFattyAcids: "",
      polyunsaturatedFattyAcids: "",
      cholesterol: "",
    },
  });
  const [image1, setImage1] = useState(null);
  const [image2, setImage2] = useState(null);
  const [image3, setImage3] = useState(null);
  const [preview1, setPreview1] = useState("");
  const [preview2, setPreview2] = useState("");
  const [preview3, setPreview3] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const image1Ref = useRef(null);
  const image2Ref = useRef(null);
  const image3Ref = useRef(null);
  const closeTimerRef = useRef(null);
  async function readJson(response) {
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Invalid API response (${response.status}). Check your API route.`);
    }
    if (!response.ok) {
      throw new Error(data?.message || `Request failed with status ${response.status}`);
    }
    return data;
  }
  useEffect(() => {
    async function loadInitialData() {
      setPageLoading(true);
      setPageError("");
      try {
        await Promise.all([
          loadProducts(),
          loadCategories(),
          loadBrands(),
        ]);
      } catch (error) {
        console.error("INITIAL LOAD ERROR:", error);
        setPageError(error.message || "Failed to load page data.");
      } finally {
        setPageLoading(false);
      }
    }
    loadInitialData();
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);
  async function loadProducts() {
    const response = await fetch("/api/admin/products", {
      cache: "no-store",
    });
    const data = await readJson(response);
    if (!data.success) {
      throw new Error(data.message || "Failed to load products");
    }
    setProducts(Array.isArray(data.products) ? data.products : []);
  }
  async function loadCategories() {
    const response = await fetch("/api/admin/categories", {
      cache: "no-store",
    });
    const data = await readJson(response);
    if (!data.success) {
      throw new Error(data.message || "Failed to load categories");
    }
    setCategories(Array.isArray(data.categories) ? data.categories : []);
  }
  async function loadBrands() {
    const response = await fetch("/api/admin/brands", {
      cache: "no-store",
    });
    const data = await readJson(response);
    if (!data.success) {
      throw new Error(data.message || "Failed to load brands");
    }
    setBrands(Array.isArray(data.brands) ? data.brands : []);
  }
  function clearPreview(preview) {
    if (preview?.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }
  }
  function resetForm() {
    clearPreview(preview1);
    clearPreview(preview2);
    clearPreview(preview3);
    setForm({
      productName: "",
      productKeyword: "",
      category: "",
      brand: "",
      description: "",
      weights: [{ weight: "50", unit: "g", price: "", offerPrice: "" }],
      stockStatus: "",
      healthBenefits: [""],
      nutrition: {
        energy: "",
        protein: "",
        carbohydrates: "",
        sugar: "",
        totalFat: "",
        saturatedFat: "",
        transFat: "",
        monounsaturatedFattyAcids: "",
        polyunsaturatedFattyAcids: "",
        cholesterol: "",
      },
    });
    setImage1(null);
    setImage2(null);
    setImage3(null);
    setPreview1("");
    setPreview2("");
    setPreview3("");
    if (image1Ref.current) image1Ref.current.value = "";
    if (image2Ref.current) image2Ref.current.value = "";
    if (image3Ref.current) image3Ref.current.value = "";
  }
  function getCategoryValue(value) {
    if (value && typeof value === "object") {
      return value.name || value.categoryName || "";
    }
    return value || "";
  }
  function getBrandValue(value) {
    if (value && typeof value === "object") {
      return value.name || value.brandName || "";
    }
    return value || "";
  }
  function openAddModal() {
    resetForm();
    setEditingProduct(null);
    setMessage("");
    setMessageType("");
    setShowModal(true);
  }
  function openEditModal(product) {
    resetForm();
    setEditingProduct(product);
    setForm({
      productName: product.productName || "",
      productKeyword: product.productKeyword || "",
      category: getCategoryValue(product.category),
      brand: getBrandValue(product.brand),
      description:
        product.description ??
        product.productDescription ??
        "",
      weights: Array.isArray(product.weights) && product.weights.length
        ? product.weights.map((item, index) => ({
            weight: String(item.weight ?? ""),
            unit: item.unit || "g",
            // Older products may store price/offerPrice at product level.
            // Use those values for the first weight when row-level values are absent.
            price: String(item.price ?? (index === 0 ? product.price : "") ?? ""),
            offerPrice: String(
              item.offerPrice ?? (index === 0 ? product.offerPrice : "") ?? ""
            ),
          }))
        : [{
            weight: "50",
            unit: "g",
            price: String(product.price ?? ""),
            offerPrice: String(product.offerPrice ?? ""),
          }],
      stockStatus: product.stockStatus || "",
      healthBenefits: Array.isArray(product.healthBenefits)
        ? (product.healthBenefits.length > 0 ? product.healthBenefits : [""])
        : [""],
      nutrition: {
        energy: product.nutrition?.energy ?? "",
        protein: product.nutrition?.protein ?? "",
        carbohydrates: product.nutrition?.carbohydrates ?? "",
        sugar: product.nutrition?.sugar ?? "",
        totalFat: product.nutrition?.totalFat ?? "",
        saturatedFat: product.nutrition?.saturatedFat ?? "",
        transFat: product.nutrition?.transFat ?? "",
        monounsaturatedFattyAcids:
        product.nutrition?.monounsaturatedFattyAcids ?? "",
        polyunsaturatedFattyAcids: product.nutrition?.polyunsaturatedFattyAcids ?? "",
        cholesterol: product.nutrition?.cholesterol ?? "",
      },
    });
    const images = Array.isArray(product.images)
      ? product.images
      : [
          product.image ||
          product.imageUrl ||
          product.image_url,
        ].filter(Boolean);
    setPreview1(images[0] || "");
    setPreview2(images[1] || "");
    setPreview3(images[2] || "");
    setMessage("");
    setMessageType("");
    setShowModal(true);
  }
  function closeModal() {
    if (loading) return;
    setShowModal(false);
    setEditingProduct(null);
    resetForm();
    setMessage("");
    setMessageType("");
  }
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }
  function handleNutritionChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      nutrition: {
        ...previous.nutrition,
        [name]: value,
      },
    }));
  }

  function handleWeightChange(index, field, value) {
    setForm((previous) => ({
      ...previous,
      weights: previous.weights.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function addWeight() {
    setForm((previous) => ({
      ...previous,
      weights: [...previous.weights, { weight: "", unit: "g", price: "", offerPrice: "" }],
    }));
  }

  function removeWeight(index) {
    setForm((previous) => ({
      ...previous,
      weights: previous.weights.length <= 1
        ? previous.weights
        : previous.weights.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function handleHealthBenefitChange(index, value) {
    setForm((previous) => ({
      ...previous,
      healthBenefits: previous.healthBenefits.map((benefit, benefitIndex) =>
        benefitIndex === index ? value : benefit
      ),
    }));
  }

  function addHealthBenefit() {
    setForm((previous) => ({
      ...previous,
      healthBenefits: [...previous.healthBenefits, ""],
    }));
  }

  function removeHealthBenefit(index) {
    setForm((previous) => ({
      ...previous,
      healthBenefits:
        previous.healthBenefits.length <= 1
          ? [""]
          : previous.healthBenefits.filter((_, benefitIndex) => benefitIndex !== index),
    }));
  }
  function handleImageChange(event, setImage, setPreview, oldPreview) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image file.");
      setMessageType("error");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be 5 MB or less.");
      setMessageType("error");
      event.target.value = "";
      return;
    }
    clearPreview(oldPreview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
    setMessageType("");
  }
  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    if (!form.productName.trim()) {
      setMessage("Please enter a product name.");
      setMessageType("error");
      return;
    }
    if (!editingProduct && !form.productKeyword.trim()) {
      setMessage("Please enter a product keyword.");
      setMessageType("error");
      return;
    }
    if (!Array.isArray(form.weights) || form.weights.length === 0) {
      setMessage("Please add at least one product weight.");
      setMessageType("error");
      return;
    }
    for (let index = 0; index < form.weights.length; index += 1) {
      const item = form.weights[index];
      if (!String(item.weight).trim() || Number(item.weight) <= 0) {
        setMessage(`Enter a valid weight in row ${index + 1}.`);
        setMessageType("error");
        return;
      }
      if (item.price === "" || Number(item.price) < 0) {
        setMessage(`Enter a valid price for weight row ${index + 1}.`);
        setMessageType("error");
        return;
      }
      if (item.offerPrice !== "" && Number(item.offerPrice) > Number(item.price)) {
        setMessage(`Offer price cannot exceed price in weight row ${index + 1}.`);
        setMessageType("error");
        return;
      }
    }
    setLoading(true);
    setMessage("");
    setMessageType("");
    try {
      const formData = new FormData();
      formData.append("productName", form.productName.trim());
      formData.append("productKeyword", form.productKeyword.trim());
      formData.append("category", form.category);
      formData.append("brand", form.brand);
      formData.append("description", form.description);
      formData.append(
        "weights",
        JSON.stringify(
          form.weights.map((item) => ({
            weight: Number(item.weight),
            unit: item.unit || "g",
            price: Number(item.price),
            offerPrice: item.offerPrice === "" ? null : Number(item.offerPrice),
          }))
        )
      );
      formData.append("stockStatus", form.stockStatus);
      formData.append(
        "healthBenefits",
        JSON.stringify(
          form.healthBenefits.map((benefit) => benefit.trim()).filter(Boolean)
        )
      );
      formData.append("nutrition", JSON.stringify(form.nutrition));
      if (image1) formData.append("image1", image1);
      if (image2) formData.append("image2", image2);
      if (image3) formData.append("image3", image3);
      const isEditing = Boolean(editingProduct);
      if (isEditing) {
        const productId = editingProduct._id || editingProduct.id;
        if (!productId) {
          throw new Error("Product ID is missing.");
        }
        formData.append("productId", String(productId));
      }
      const response = await fetch("/api/admin/products", {
        method: isEditing ? "PUT" : "POST",
        body: formData,
      });
      const data = await readJson(response);
      if (!data.success) {
        throw new Error(data.message || "Failed to save product");
      }
      await loadProducts();
      setMessage(isEditing ? "Product updated successfully!" : "Product added successfully!");
      setMessageType("success");
      closeTimerRef.current = window.setTimeout(() => {
        setShowModal(false);
        setEditingProduct(null);
        resetForm();
        setMessage("");
        setMessageType("");
        closeTimerRef.current = null;
      }, 900);
    } catch (error) {
      console.error("PRODUCT SAVE ERROR:", error);
      setMessage(error.message || "Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }
  function openDeleteModal(product) {
    setDeleteProduct(product);
    setShowDeleteModal(true);
  }
  function closeDeleteModal() {
    if (loading) return;
    setDeleteProduct(null);
    setShowDeleteModal(false);
  }
  async function handleDelete() {
    if (!deleteProduct || loading) return;
    const productId = deleteProduct._id || deleteProduct.id;
    if (!productId) {
      window.alert("Product ID is missing.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId }),
      });
      const data = await readJson(response);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete product");
      }
      await loadProducts();
      setDeleteProduct(null);
      setShowDeleteModal(false);
    } catch (error) {
      console.error("PRODUCT DELETE ERROR:", error);
      window.alert(error.message || "Failed to delete product.");
    } finally {
      setLoading(false);
    }
  }
  function getImage(product) {
    if (Array.isArray(product.images) && product.images.length > 0) {
      return product.images[0] || "";
    }
    return product.image || product.imageUrl || product.image_url || "";
  }
  function getCategoryName(product) {
    return getCategoryValue(product.category);
  }
  function getBrandName(product) {
    return getBrandValue(product.brand);
  }
  function getStockClass(status) {
    return /available/i.test(status || "") && !/unavailable|out of stock|sold out/i.test(status || "")? "available": "unavailable";
  }
  return (
    <>
      <style jsx>{`
        * {
          box-sizing: border-box;
        }
        .page {
          width: 100%;
          min-height: 100vh;
          padding: 30px;
          background: #f6f7f9;
          overflow-x: hidden;
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 25px;
        }
        .page-header h1 {
          margin: 0;
          color: #171717;
          font-size: 28px;
          font-weight: 700;
        }
        .page-header p {
          margin: 7px 0 0;
          color: #777;
          font-size: 14px;
        }
        .add-btn {
          min-height: 44px;
          padding: 12px 22px;
          color: #fff;
          background: #111;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: 0.2s;
        }
        .add-btn:hover, .save-btn:hover {
          background: #333;
        }
        .table-card {
          width: 100%;
          background: #fff;
          border: 1px solid #e5e5e5;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04);
        }
        .table-wrapper {
          width: 100%;
          overflow-x: hidden;
        }
        th:nth-child(5), td:nth-child(5), th:nth-child(6), td:nth-child(6) {
          display: none;
        }
        table {
          width: 100%;
          table-layout: fixed;
          border-collapse: collapse;
        }
        th {
          padding: 15px 12px;
          text-align: left;
          color: #555;
          background: #fafafa;
          border-bottom: 1px solid #e5e5e5;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }
        td {
          padding: 14px 12px;
          color: #333;
          border-bottom: 1px solid #eee;
          font-size: 13px;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        tr:last-child td {
          border-bottom: none;
        }
        .product-image, .no-image {
          width: 58px;
          height: 58px;
          border-radius: 8px;
        }
        .product-image {
          display: block;
          object-fit: cover;
          border: 1px solid #ddd;
          background: #f5f5f5;
        }
        .no-image {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f1f1f1;
          color: #999;
          font-size: 11px;
        }
        .product-name, .price {
          color: #222;
          font-weight: 600;
        }
        .offer-price {
          color: #16803c;
          font-weight: 600;
          white-space: nowrap;
        }
        .stock {
          display: inline-block;
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }
        .available {
          color: #147a39;
          background: #eaf8ef;
        }
        .unavailable {
          color: #c62828;
          background: #fff0f0;
        }
        .actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .edit-btn, .delete-btn {
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }
        .edit-btn {
          color: #222;
          background: #f1f1f1;
          border: 1px solid #ddd;
        }
        .edit-btn:hover {
          background: #e5e5e5;
        }
        .delete-btn {
          color: #c62828;
          background: #fff0f0;
          border: 1px solid #f2c5c5;
        }
        .delete-btn:hover {
          background: #ffe0e0;
        }
        .empty {
          padding: 60px 20px;
          text-align: center;
          color: #888;
          font-size: 14px;
        }
        .page-error {
          margin-bottom: 16px;
          padding: 12px 15px;
          border: 1px solid #f1c0c0;
          border-radius: 8px;
          background: #fff0f0;
          color: #c62828;
          font-size: 13px;
        }
        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.58);
          backdrop-filter: blur(3px);
        }
        .modal {
          width: 100%;
          max-width: 950px;
          max-height: 92vh;
          overflow-y: auto;
          overflow-x: hidden;
          background: #fff;
          border-radius: 14px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
          animation: modalIn 0.2s ease;
        }
        .keyword-text {
          display: block;
          width: 220px;
          max-width: 100%;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .modal-header {
          position: sticky;
          top: 0;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 18px 25px;
          background: #fff;
          border-bottom: 1px solid #eee;
        }
        .modal-header h2 {
          margin: 0;
          color: #222;
          font-size: 20px;
          font-weight: 700;
        }
        .close-btn {
          flex-shrink: 0;
          width: 36px;
          height: 36px;
          border: none;
          border-radius: 50%;
          background: #f1f1f1;
          color: #333;
          font-size: 22px;
          cursor: pointer;
        }
        .close-btn:hover {
          background: #e5e5e5;
        }
        .modal-body {
          padding: 25px;
        }
        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .full {
          grid-column: 1 / -1;
        }
        .form-group label, .image-card label {
          margin-bottom: 8px;
          color: #333;
          font-size: 13px;
          font-weight: 600;
        }
        .required {
          color: #e53935;
        }
        .form-group input, .form-group select, .form-group textarea, .file-input {
          width: 100%;
          min-height: 43px;
          padding: 11px 13px;
          color: #222;
          background: #fff;
          border: 1px solid #d7d7d7;
          border-radius: 7px;
          outline: none;
          font-size: 13px;
        }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
          border-color: #111;
          box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.05);
        }
        .form-group textarea {
          min-height: 110px;
          resize: vertical;
          font-family: inherit;
        }
        .price-grid {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .nutrition-section {
          grid-column: 1 / -1;
          padding: 20px;
          background: #fafafa;
          border: 1px solid #e5e5e5;
          border-radius: 10px;
        }
        .benefits-section {
          grid-column: 1 / -1;
          padding: 20px;
          background: #fafafa;
          border: 1px solid #e5e5e5;
          border-radius: 10px;
        }
        .weights-section {
          grid-column: 1 / -1;
          padding: 20px;
          background: #fafafa;
          border: 1px solid #e5e5e5;
          border-radius: 10px;
        }
        .weight-row {
          display: grid;
          grid-template-columns: 1fr 0.8fr 1fr 1fr 42px;
          gap: 10px;
          align-items: end;
          margin-bottom: 12px;
        }
        .weight-row .form-group {
          min-width: 0;
        }
        .weight-row input, .weight-row select {
          width: 100%;
          min-height: 43px;
          padding: 11px 10px;
          color: #222;
          background: #fff;
          border: 1px solid #d7d7d7;
          border-radius: 7px;
          font-size: 13px;
        }
        .weight-hint {
          margin: 0 0 16px;
          color: #777;
          font-size: 12px;
        }
        .benefit-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }
        .benefit-row input {
          flex: 1;
          min-width: 0;
        }
        .remove-benefit-btn {
          flex-shrink: 0;
          width: 42px;
          height: 43px;
          border: 1px solid #f2c5c5;
          border-radius: 7px;
          background: #fff0f0;
          color: #c62828;
          font-size: 20px;
          cursor: pointer;
        }
        .add-benefit-btn {
          min-height: 40px;
          padding: 9px 14px;
          border: 1px solid #222;
          border-radius: 7px;
          background: #fff;
          color: #222;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .add-benefit-btn:hover {
          background: #f1f1f1;
        }
        .nutrition-title {
          margin: 0 0 6px;
          color: #222;
          font-size: 16px;
          font-weight: 700;
        }
        .nutrition-description {
          margin: 0 0 18px;
          color: #777;
          font-size: 12px;
        }
        .nutrition-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .images-title {
          grid-column: 1 / -1;
          margin-top: 5px;
          color: #222;
          font-size: 15px;
          font-weight: 700;
        }
        .images-grid {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
        }
        .image-card {
          min-width: 0;
          padding: 14px;
          background: #fafafa;
          border: 1px solid #ddd;
          border-radius: 9px;
        }
        .file-input {
          min-height: auto;
          padding: 8px;
          background: #fff;
          font-size: 12px;
        }
        .preview {
          width: 100%;
          height: 150px;
          margin-top: 10px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eee;
          border-radius: 7px;
        }
        .preview img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .preview-empty {
          color: #999;
          font-size: 12px;
        }
        .message {
          margin-bottom: 18px;
          padding: 11px 14px;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 500;
        }
        .success {
          color: #147a39;
          background: #eaf8ef;
          border: 1px solid #bde7ca;
        }
        .error {
          color: #c62828;
          background: #fff0f0;
          border: 1px solid #f1c0c0;
        }
        .modal-footer {
          position: sticky;
          bottom: 0;
          z-index: 5;
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding: 16px 25px;
          background: #fff;
          border-top: 1px solid #eee;
        }
        .cancel-btn, .save-btn {
          min-height: 42px;
          padding: 11px 22px;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .cancel-btn {
          color: #333;
          background: #f1f1f1;
          border: 1px solid #ddd;
        }
        .save-btn {
          color: #fff;
          background: #111;
          border: 1px solid #111;
        }
        .save-btn:disabled, .yes-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .delete-modal {
          width: 100%;
          max-width: 420px;
          padding: 25px;
          background: #fff;
          border-radius: 14px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
        }
        .delete-modal h2 {
          margin: 0 0 10px;
          color: #222;
          font-size: 20px;
        }
        .delete-modal p {
          margin: 0;
          color: #666;
          font-size: 14px;
          line-height: 1.6;
        }
        .delete-product-name {
          color: #222;
          font-weight: 700;
        }
        .delete-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 25px;
        }
        .no-btn, .yes-btn {
          min-height: 40px;
          padding: 10px 20px;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .no-btn {
          color: #333;
          background: #f1f1f1;
          border: 1px solid #ddd;
        }
        .yes-btn {
          color: #fff;
          background: #d32f2f;
          border: 1px solid #d32f2f;
        }
        @media (max-width: 900px) {
          .page {
            padding: 22px;
          }
          .price-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .images-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          th, td {
            padding: 11px 8px;
            font-size: 12px;
          }
          .edit-btn, .delete-btn {
            padding: 7px 9px;
          }
        }
        @media (max-width: 600px) {
          .page {
            width: 100%;
            padding: 14px;
            overflow-x: hidden;
          }
          .page-header {
            align-items: stretch;
            flex-direction: column;
            gap: 15px;
            margin-bottom: 18px;
          }
          .page-header h1 {
            font-size: 23px;
          }
          .page-header p {
            font-size: 13px;
          }
          .add-btn {
            width: 100%;
            min-height: 46px;
          }
          .table-card {
            width: 100%;
            border-radius: 10px;
          }
          .table-wrapper {
            width: 100%;
            overflow: hidden;
          }
          table {
            width: 100%;
            min-width: 0;
            table-layout: fixed;
          }
          th:nth-child(3), th:nth-child(4), th:nth-child(5), th:nth-child(6), th:nth-child(8), 
          td:nth-child(3), td:nth-child(4), td:nth-child(5), td:nth-child(6), td:nth-child(8) {
            display: none;
          }
          th:nth-child(1), td:nth-child(1) {
            width: 54px;
          }
          th:nth-child(2), td:nth-child(2) {
            width: 34%;
            text-align: left;
          }
          th:nth-child(7), td:nth-child(7) {
            width: 20%;
            text-align: left;
            padding-left: 4px;
          }
          th:nth-child(9), td:nth-child(9) {
            width: 88px;
          }
          th {
            padding: 12px 5px;
            font-size: 10px;
            white-space: normal;
          }
          td {
            padding: 10px 5px;
            font-size: 11px;
            overflow-wrap: anywhere;
          }
          .product-image, .no-image {
            width: 43px;
            height: 43px;
            border-radius: 6px;
          }
          .no-image {
            font-size: 9px;
          }
          .product-name {
            display: block;
            font-size: 11px;
            line-height: 1.4;
            overflow-wrap: anywhere;
          }
          .offer-price {
            font-size: 10px;
            white-space: normal;
            overflow-wrap: anywhere;
          }
          .actions {
            flex-direction: column;
            gap: 5px;
            align-items: stretch;
          }
          .edit-btn, .delete-btn {
            width: 100%;
            min-height: 29px;
            padding: 5px 3px;
            font-size: 10px;
            border-radius: 5px;
          }
          .empty {
            padding: 40px 12px;
            font-size: 13px;
          }
          .modal-overlay {
            align-items: flex-start;
            justify-content: center;
            padding: 10px;
            overflow-y: auto;
          }
          .modal {
            width: 100%;
            max-height: calc(100dvh - 20px);
            margin: auto 0;
            border-radius: 11px;
          }
          .modal-header {
            padding: 14px;
          }
          .modal-header h2 {
            font-size: 17px;
          }
          .modal-body {
            padding: 15px;
          }
          .form-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 16px;
          }
          .full, .price-grid, .images-grid, .images-title, .nutrition-section, .benefits-section {
            grid-column: 1;
          }
          .price-grid, .images-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 15px;
          }
          .weights-section {
            grid-column: 1;
            padding: 14px;
          }
          .weight-row {
            grid-template-columns: 1fr 1fr;
            padding: 12px;
            border: 1px solid #e5e5e5;
            border-radius: 8px;
            background: #fff;
          }
          .weight-row .weight-remove-wrap {
            grid-column: 1 / -1;
          }
          .weight-row .remove-benefit-btn {
            width: 100%;
          }
          .nutrition-section {
            padding: 14px;
          }
          .nutrition-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .form-group input, .form-group select, .form-group textarea {
            font-size: 14px;
          }
          .preview {
            height: 150px;
          }
          .modal-footer {
            padding: 12px 15px;
            gap: 8px;
          }
          .cancel-btn, .save-btn {
            flex: 1;
            padding: 10px 8px;
          }
          .delete-modal {
            max-width: 100%;
            padding: 20px;
            margin: auto 0;
          }
        }
        @media (max-width: 360px) {
          .page {
            padding: 10px;
          }
          th, td {
            padding: 9px 3px;
          }
          th:nth-child(1), td:nth-child(1) {
            width: 48px;
          }
          th:nth-child(7), td:nth-child(7) {
            width: 68px;
          }
          th:nth-child(9), td:nth-child(9) {
            width: 82px;
          }
          .product-image, .no-image {
            width: 39px;
            height: 39px;
          }
          .modal-overlay {
            padding: 7px;
          }
          .modal-body {
            padding: 12px;
          }
          .modal-header {
            padding: 12px;
          }
          .modal-footer {
            padding: 10px 12px;
          }
        }
      `}</style>
      <div className="page">
        <div className="page-header">
          <div>
            <h1>Products</h1>
            <p>Manage your store products.</p>
          </div>
          <button type="button" className="add-btn" onClick={openAddModal}>
            + Add Product
          </button>
        </div>
        {pageError && (
          <div className="page-error" role="alert">
            {pageError}
          </div>
        )}
        <div className="table-card">
          {pageLoading ? (
            <div className="empty">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="empty">No products found.</div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Product Name</th>
                    <th>Keyword</th>
                    <th>Category</th>
                    <th>Brand</th>
                    <th>Price</th>
                    <th>Offer Price</th>
                    <th>Stock Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, index) => (
                    <tr key={product._id || product.id || index}>
                      <td>
                        {getImage(product) ? (
                          <img src={getImage(product)} alt={product.productName || "Product"} className="product-image"/>
                        ) : (
                          <div className="no-image">No Image</div>
                        )}
                      </td>
                      <td>
                        <span className="product-name">
                          {product.productName || product.name || "-"}
                        </span>
                      </td>
                      <td>
                        <span className="keyword-text" title={product.productKeyword || ""}>
                          {product.productKeyword || "-"}
                        </span>
                      </td>
                      <td>{getCategoryName(product) || "-"}</td>
                      <td>{getBrandName(product) || "-"}</td>
                      <td>
                        <span className="price">
                          ₹{Number(product.weights?.[0]?.price ?? product.price ?? 0).toFixed(2)}
                        </span>
                      </td>
                      <td>
                        {
                          (product.weights?.[0]?.offerPrice ?? product.offerPrice) !== "" && (product.weights?.[0]?.offerPrice ?? product.offerPrice) != null && Number(product.weights?.[0]?.offerPrice ?? product.offerPrice) > 0 ? (
                            <span className="offer-price">
                              ₹{Number(product.weights?.[0]?.offerPrice ?? product.offerPrice).toFixed(2)}
                            </span>
                          ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        <span className={`stock ${getStockClass(product.stockStatus)}`}>
                          {product.stockStatus || "Unknown"}
                        </span>
                      </td>
                      <td>
                        <div className="actions">
                          <button type="button" className="edit-btn" onClick={() => openEditModal(product)}>
                            Edit
                          </button>
                          <button type="button" className="delete-btn" onClick={() => openDeleteModal(product)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeModal();
          }
        }}>
          <div className="modal">
            <div className="modal-header">
              <h2>
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>
              <button type="button" className="close-btn" onClick={closeModal} disabled={loading} aria-label="Close modal">
                ×
              </button>
            </div>
            <div className="modal-body">
              {message && (
                <div className={`message ${
                  messageType === "success" ? "success" : "error"
                }`} role="status">
                  {message}
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="productName">
                      Product Name <span className="required">*</span>
                    </label>
                    <input id="productName" type="text" name="productName" value={form.productName} onChange={handleChange} placeholder="Enter product name" required/>
                  </div>
                  {!editingProduct && (
                    <div className="form-group">
                      <label htmlFor="productKeyword">
                        Product Keyword <span className="required">*</span>
                      </label>
                      <input id="productKeyword" type="text" name="productKeyword" value={form.productKeyword} onChange={handleChange} placeholder="Enter product keyword" required/>
                    </div>
                  )}
                  <div className="form-group">
                    <label htmlFor="category">
                      Category <span className="required">*</span>
                    </label>
                    <select id="category" name="category" value={form.category} onChange={handleChange} required>
                      <option value="">Select Category</option>
                      {categories.map((category, index) => {
                        const name = category.name || category.categoryName || "";
                        return (
                          <option key={category._id || category.id || index} value={name}>
                            {name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="brand">
                      Brand <span className="required">*</span>
                    </label>
                    <select id="brand" name="brand" value={form.brand} onChange={handleChange} required>
                      <option value="">Select Brand</option>
                      {brands.map((brand, index) => {
                        const name = brand.name || brand.brandName || "";
                        return (
                          <option key={brand._id || brand.id || index} value={name}>
                            {name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label htmlFor="description">Description</label>
                    <textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="Enter product description" />
                  </div>
                  <div className="form-group full">
                    <label htmlFor="stockStatus">
                      Stock Status <span className="required">*</span>
                    </label>
                    <select id="stockStatus" name="stockStatus" value={form.stockStatus} onChange={handleChange} required>
                      <option value="">Select Stock Status</option>
                      <option value="Currently Available">Currently Available</option>
                      <option value="Currently Unavailable">Currently Unavailable</option>
                    </select>
                  </div>
                  <div className="weights-section">
                    <h3 className="nutrition-title">Product Weights & Prices</h3>
                    <p className="weight-hint">
                      Add different pack sizes such as 50 g, 100 g, and 250 g. Each size can have its own price and offer price.
                    </p>
                    {form.weights.map((item, index) => (
                      <div className="weight-row" key={index}>
                        <div className="form-group">
                          <label htmlFor={`weight-${index}`}>Weight</label>
                          <input id={`weight-${index}`} type="number" min="0.01" step="any" value={item.weight}
                            onChange={(event) => handleWeightChange(index, "weight", event.target.value)} placeholder="50"
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor={`weight-unit-${index}`}>Unit</label>
                          <select id={`weight-unit-${index}`} value={item.unit} onChange={(event) => handleWeightChange(index, "unit", event.target.value)}>
                            <option value="g">g</option>
                            <option value="kg">kg</option>
                            <option value="ml">ml</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label htmlFor={`weight-price-${index}`}>Price (₹)</label>
                          <input id={`weight-price-${index}`} type="number" min="0" step="0.01" value={item.price}
                            onChange={(event) => handleWeightChange(index, "price", event.target.value)} placeholder="Price"
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor={`weight-offer-${index}`}>Offer Price (₹)</label>
                          <input id={`weight-offer-${index}`} type="number" min="0" step="0.01" value={item.offerPrice}
                            onChange={(event) => handleWeightChange(index, "offerPrice", event.target.value)} placeholder="Optional"
                          />
                        </div>
                        <div className="weight-remove-wrap">
                          <button type="button" className="remove-benefit-btn" onClick={() => removeWeight(index)}
                            disabled={form.weights.length === 1} aria-label={`Remove weight row ${index + 1}`} title="Remove weight"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                    <button type="button" className="add-benefit-btn" onClick={addWeight}>
                      + Add Another Weight
                    </button>
                  </div>
                  <div className="benefits-section">
                    <h3 className="nutrition-title">Health Benefits</h3>
                    <p className="nutrition-description">
                      Add the health benefits for this product. These will appear
                      in the product page description.
                    </p>
                    {form.healthBenefits.map((benefit, index) => (
                      <div className="benefit-row" key={index}>
                        <input type="text" value={benefit} onChange={(event) => handleHealthBenefitChange(index, event.target.value)
                        } placeholder={`Enter health benefit ${index + 1}`} aria-label={`Health benefit ${index + 1}`} style={{ color: "#000000" }}/>
                        <button type="button" className="remove-benefit-btn" onClick={() => removeHealthBenefit(index)} aria-label={`Remove health benefit ${index + 1}`} title="Remove benefit">
                          ×
                        </button>
                      </div>
                    ))}
                    <button type="button" className="add-benefit-btn" onClick={addHealthBenefit}>
                      + Add Another Benefit
                    </button>
                  </div>
                  <div className="nutrition-section">
                    <h3 className="nutrition-title">
                      Nutrition Facts
                    </h3>
                    <p className="nutrition-description">
                      Enter nutritional values per 100 g.
                    </p>
                    <div className="nutrition-grid">
                      <div className="form-group">
                        <label htmlFor="energy">Energy (kcal)</label>
                        <input id="energy" type="number" name="energy" min="0" step="any" 
                          value={form.nutrition.energy} onChange={handleNutritionChange} placeholder="Enter energy" 
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="protein">Protein (g)</label>
                        <input id="protein" type="number" name="protein" min="0" step="any" 
                          value={form.nutrition.protein} onChange={handleNutritionChange} placeholder="Enter protein"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="carbohydrates">
                          Carbohydrates (g)
                        </label>
                        <input id="carbohydrates" type="number" name="carbohydrates" min="0" step="any" 
                          value={form.nutrition.carbohydrates} onChange={handleNutritionChange} placeholder="Enter carbohydrates" 
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="sugar">Sugar (g)</label>
                        <input id="sugar" type="number" name="sugar" min="0" step="any"
                          value={form.nutrition.sugar} onChange={handleNutritionChange} placeholder="Enter sugar"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="totalFat">Total Fat (g)</label>
                        <input id="totalFat" type="number" name="totalFat" min="0" step="any"
                          value={form.nutrition.totalFat} onChange={handleNutritionChange} placeholder="Enter total fat"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="saturatedFat">
                          Saturated Fat (g)
                        </label>
                        <input id="saturatedFat" type="number" name="saturatedFat" min="0" step="any"
                          value={form.nutrition.saturatedFat} onChange={handleNutritionChange} placeholder="Enter saturated fat"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="transFat">Trans Fat (g)</label>
                        <input id="transFat" type="number" name="transFat" min="0" step="any"
                          value={form.nutrition.transFat} onChange={handleNutritionChange} placeholder="Enter trans fat"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="monounsaturatedFattyAcids">
                          Monounsaturated Fatty Acids (g)
                        </label>
                        <input
                          id="monounsaturatedFattyAcids" type="number" name="monounsaturatedFattyAcids" min="0" step="any"
                          value={form.nutrition.monounsaturatedFattyAcids} onChange={handleNutritionChange} placeholder="Enter Monounsaturated Fatty Acids" 
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="polyunsaturatedFattyAcids">
                          Polyunsaturated Fatty Acids (g)
                        </label>
                        <input id="polyunsaturatedFattyAcids" type="number" name="polyunsaturatedFattyAcids" min="0" step="any"
                          value={form.nutrition.polyunsaturatedFattyAcids} onChange={handleNutritionChange} placeholder="Enter Polyunsaturated Fatty Acids"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="cholesterol">
                          Cholesterol (mg)
                        </label>
                        <input id="cholesterol" type="number" name="cholesterol" min="0" step="any"
                          value={form.nutrition.cholesterol} onChange={handleNutritionChange} placeholder="Enter Cholesterol"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="images-title">Product Images</div>
                  <div className="images-grid">
                    <div className="image-card">
                      <label htmlFor="image1">Image 1</label>
                      <input id="image1" ref={image1Ref} className="file-input" type="file" accept="image/*"
                        onChange={(event) => handleImageChange(event, setImage1, setPreview1, preview1)}
                      />
                      <div className="preview">
                        {preview1 ? (
                          <img src={preview1} alt="Product image 1" />
                        ) : (
                          <span className="preview-empty">
                            No image selected
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="image-card">
                      <label htmlFor="image2">Image 2</label>
                      <input id="image2" ref={image2Ref} className="file-input" type="file" accept="image/*" onChange={(event) =>
                        handleImageChange(event, setImage2, setPreview2, preview2)
                      }/>
                      <div className="preview">
                        {preview2 ? (
                          <img src={preview2} alt="Product image 2" />
                        ) : (
                          <span className="preview-empty">
                            No image selected
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="image-card">
                      <label htmlFor="image3">Image 3</label>
                      <input id="image3" ref={image3Ref} className="file-input" type="file" accept="image/*" onChange={(event) =>
                        handleImageChange(event, setImage3, setPreview3, preview3)
                      }/>
                      <div className="preview">
                        {preview3 ? (
                          <img src={preview3} alt="Product image 3" />
                        ) : (
                          <span className="preview-empty">
                            No image selected
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="cancel-btn" onClick={closeModal} disabled={loading}>
                    Cancel
                  </button>
                  <button type="submit" className="save-btn" disabled={loading}>
                    {
                      loading? "Saving...": editingProduct? "Update Product": "Add Product"
                    }
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showDeleteModal && deleteProduct && (
        <div className="modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeDeleteModal();
          }
        }}>
          <div className="delete-modal">
            <h2>Delete Product?</h2>
            <p>
              Are you sure you want to delete{" "}
              <span className="delete-product-name">
                {deleteProduct.productName || deleteProduct.name}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="delete-actions">
              <button type="button" className="no-btn" onClick={closeDeleteModal} disabled={loading}>
                No
              </button>
              <button type="button" className="yes-btn" onClick={handleDelete} disabled={loading}>
                {loading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}