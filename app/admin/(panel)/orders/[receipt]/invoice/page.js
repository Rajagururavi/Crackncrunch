"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
export default function InvoicePage() {
  const params = useParams();
  const router = useRouter();
  const receipt = params?.receipt;
  const [order, setOrder] = useState(null);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!receipt) return;
    const fetchInvoiceData = async () => {
      try {
        setLoading(true);
        setError("");
        const [orderResponse, settingsResponse] = await Promise.all([
          fetch(`/api/admin/orders/${encodeURIComponent(receipt)}`, {
            cache: "no-store",
          }),
          fetch("/api/admin/settings", {
            cache: "no-store",
          }),
        ]);
        const orderData = await orderResponse.json();
        const settingsData = await settingsResponse.json();
        if (!orderResponse.ok || !orderData.success || !orderData.order) {
          throw new Error(orderData.message || "Order not found");
        }
        if (!settingsResponse.ok || !settingsData.success) {
          throw new Error("Unable to load company settings");
        }
        setOrder(orderData.order);
        setSettings(settingsData.settings || {});
      } catch (err) {
        console.error("Invoice error:", err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };
    fetchInvoiceData();
  }, [receipt]);
  const formatPrice = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  const formatDate = (date) => {
    if (!date) return "N/A";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return date;
    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };
  const numberToWords = (value) => {
    const number = Math.floor(Number(value) || 0);
    if (number === 0) return "Zero Rupees Only";
    const ones = [
      "", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
      "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen",
      "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
      "Nineteen",
    ];
    const tens = [
      "", "", "Twenty", "Thirty", "Forty", "Fifty",
      "Sixty", "Seventy", "Eighty", "Ninety",
    ];
    const underThousand = (n) => {
      let result = "";
      if (n >= 100) {
        result += `${ones[Math.floor(n / 100)]} Hundred `;
        n %= 100;
      }
      if (n >= 20) {
        result += `${tens[Math.floor(n / 10)]} `;
        n %= 10;
      }
      if (n > 0) result += `${ones[n]} `;
      return result;
    };
    let n = number;
    const parts = [];
    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    const lakh = Math.floor(n / 100000);
    n %= 100000;
    const thousand = Math.floor(n / 1000);
    n %= 1000;
    if (crore) parts.push(`${underThousand(crore)}Crore`);
    if (lakh) parts.push(`${underThousand(lakh)}Lakh`);
    if (thousand) parts.push(`${underThousand(thousand)}Thousand`);
    if (n) parts.push(underThousand(n).trim());
    return `${parts.join(" ").trim()} Rupees Only`;
  };
  const handlePrint = () => window.print();
  if (loading) {
    return (
      <div className="invoice-state">
        <div className="loading-spinner" />
        <p>Loading invoice...</p>
        <style jsx>{`
          .invoice-state {
            min-height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            color: #647067;
            font-family: Arial, sans-serif;
          }
          .loading-spinner {
            width: 38px;
            height: 38px;
            border: 4px solid #e5eee8;
            border-top-color: #1d6047;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }
  if (error || !order) {
    return (
      <div className="invoice-state">
        <h2>Invoice Not Available</h2>
        <p>{error || "Order details not found."}</p>
        <button onClick={() => router.back()}>Go Back</button>
        <style jsx>{`
          .invoice-state {
            min-height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            padding: 20px;
            text-align: center;
            font-family: Arial, sans-serif;
          }
          .invoice-state h2 { 
            color: #b42318; 
          }
          .invoice-state button {
            padding: 11px 22px;
            border: 0;
            border-radius: 5px;
            background: #1d6047;
            color: white;
            cursor: pointer;
          }
        `}</style>
      </div>
    );
  }
  const customer = order.customer || {};
  const items = order.items || [];
  const summary = order.summary || {};
  const subtotal = Number(summary.subtotal || 0);
  const shipping = Number(summary.shipping || 0);
  const grandTotal = Number(summary.total || subtotal + shipping);
  const transactionId = order.transactionId || order.razorpay_payment_id || "N/A";
  const paymentStatus = order.paymentStatus || "Pending";
  const sellerAddress = settings.address || "N/A";
  const customerAddress = [
    customer.address,
    customer.city,
    customer.state,
    customer.pincode,
    customer.country,
  ].filter(Boolean).join(", ");
  return (
    <>
      <main className="invoice-page">
        <div className="invoice-actions no-print">
          <button className="back-btn" onClick={() => router.back()}>
            ← Back
          </button>
          <button className="print-btn" onClick={handlePrint}>
            <span aria-hidden="true">⎙</span> Print / Save PDF
          </button>
        </div>
        <article className="invoice-sheet">
          <header className="invoice-header">
            <div className="brand-block">
              <h1>CRACK N CRUNCH</h1>
              <p className="tagline">PREMIUM NUTS &amp; DRY FRUITS</p>
              <p className="tagline">Small Bites. Big Goodness.</p>
            </div>
            <div className="invoice-heading">
              <h2>SALES INVOICE</h2>
              <span>NON-GST INVOICE</span>
              <div className="invoice-meta">
                <p><strong>Invoice No:</strong> CNC/{order.receipt || receipt}</p>
                <p><strong>Invoice Date:</strong> {formatDate(order.orderDate || order.createdAt)}</p>
                <p><strong>Order No:</strong> {order.receipt || receipt}</p>
              </div>
            </div>
          </header>
          <div className="gold-rule" />
          <section className="party-grid">
            <div className="party-card">
              <h3>SELLER DETAILS</h3>
              <p><strong>CRACK N CRUNCH</strong></p>
              <p>{sellerAddress}</p>
              <p>Phone: {settings.phone || "N/A"}</p>
              <p>Email: {settings.email || "N/A"}</p>
            </div>
            <div className="party-card">
              <h3>BILL TO</h3>
              <p><strong>{customer.fullname || "N/A"}</strong></p>
              <p>Phone: {customer.mobile || "N/A"}</p>
              <p>Email: {customer.email || "N/A"}</p>
              <p>Address: {customerAddress || "N/A"}</p>
            </div>
          </section>
          <section className="products-section">
            <h3 className="section-title">PRODUCT DETAILS</h3>
            <div className="table-wrap">
              <table className="product-table">
                <thead>
                  <tr>
                    <th className="serial-col">#</th>
                    <th>Product description</th>
                    <th className="weight-col">Weight</th>
                    <th className="qty-col">Qty</th>
                    <th className="unit-col">Unit price</th>
                    <th className="amount-col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length > 0 ? (
                    items.map((item, index) => {
                      const quantity = Number(item.quantity || 1);
                      const unitPrice = Number(item.final_price || 0);
                      const lineTotal = unitPrice * quantity;
                      return (
                        <tr key={item._id || index}>
                          <td>{index + 1}</td>
                          <td className="product-name">{item.product_title || "Product"}</td>
                          <td>{item.weight || "N/A"}</td>
                          <td>{quantity}</td>
                          <td className="money">{formatPrice(unitPrice)}</td>
                          <td className="money">{formatPrice(lineTotal)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="empty-row">No products found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <section className="totals">
            <div className="total-row">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div className="total-row">
              <span>Shipping charges</span>
              <strong>{formatPrice(shipping)}</strong>
            </div>
            <div className="total-row grand-total">
              <span>Grand Total</span>
              <strong>{formatPrice(grandTotal)}</strong>
            </div>
          </section>
          <section className="bottom-details">
            <div className="payment-card">
              <h3>PAYMENT DETAILS</h3>
              <p>Payment method: {order.paymentMethod || "N/A"}</p>
              <p>Transaction reference: {transactionId}</p>
              {order.razorpayOrderId && (
                <p>Razorpay Order ID: {order.razorpayOrderId}</p>
              )}
              <p>Payment status: <strong className="paid-status">{paymentStatus}</strong></p>
            </div>
            <div className="payment-card words-card">
              <h3>AMOUNT IN WORDS</h3>
              <p>{numberToWords(grandTotal)}</p>
            </div>
          </section>
          <p className="declaration">
            <strong>Declaration:</strong> The seller is not registered under GST.
            GST has not been charged separately on this invoice.
          </p>
          <footer className="invoice-footer">
            <h3>Thank you for shopping with CRACK N CRUNCH!</h3>
            <p>For queries, contact {settings.phone || "our customer support"} | {settings.email || ""}</p>
            <p className="footer-note">
              This is a computer-generated invoice. Please retain it for your records.
            </p>
          </footer>
        </article>
      </main>
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }
        html, body {
          margin: 0;
          padding: 0;
          background: #f0f2f1;
          color: #26332d;
          font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif;
        }
        .invoice-page {
          width: 100%;
          min-height: 100vh;
          padding: 24px 14px 40px;
          overflow-x: hidden;
        }
        .invoice-actions {
          width: 100%;
          max-width: 850px;
          margin: 0 auto 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .invoice-actions button {
          border: 0;
          border-radius: 6px;
          padding: 11px 17px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .back-btn {
          background: #e5e9e6;
          color: #26332d;
        }
        .print-btn {
          background: #1d6047;
          color: #fff;
        }
        .print-btn:hover {
          background: #164c38;
        }
        .print-btn span {
          margin-right: 7px;
          font-size: 16px;
        }
        .invoice-sheet {
          width: 100%;
          max-width: 850px;
          min-height: 0;
          margin: 0 auto;
          padding: 42px 48px;
          background: #ffffff;
          box-shadow: 0 3px 18px rgba(22, 45, 32, 0.09);
        }
        .invoice-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 25px;
        }
        .brand-block {
          min-width: 0;
          flex: 1;
        }
        .brand-block h1 {
          margin: 0 0 17px;
          color: #1d6047;
          font-size: 25px;
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: 0.2px;
        }
        .brand-logo {
          display: block;
          max-width: 190px;
          max-height: 62px;
          object-fit: contain;
          object-position: left center;
          margin-bottom: 12px;
        }
        .tagline {
          margin: 3px 0;
          color: #718078;
          font-size: 9px;
          line-height: 1.4;
        }
        .invoice-heading {
          min-width: 235px;
          text-align: right;
        }
        .invoice-heading h2 {
          margin: 0 0 5px;
          color: #26332d;
          font-size: 21px;
          line-height: 1.2;
          font-weight: 800;
        }
        .invoice-heading > span {
          display: block;
          margin-top: 5px;
          color: #68766e;
          font-size: 9px;
          font-weight: 700;
          text-align: right;
        }
        .invoice-meta {
          display: block;
          width: 100%;
          margin-top: 13px;
          text-align: right;
        }
        .invoice-meta p {
          margin: 3px 0;
          font-size: 9px;
          line-height: 1.4;
          overflow-wrap: anywhere;
          text-align: right;
        }
        .gold-rule {
          height: 1px;
          margin: 23px 0 17px;
          background: #c89b58;
        }
        .party-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          border: 1px solid #dce8e0;
          background: #f1f6f2;
        }
        .party-card {
          min-width: 0;
          padding: 13px 14px;
          overflow-wrap: anywhere;
        }
        .party-card + .party-card {
          border-left: 1px solid #dce8e0;
        }
        .party-card h3, .payment-card h3 {
          margin: 0 0 7px;
          color: #26332d;
          font-size: 10px;
          font-weight: 800;
        }
        .party-card p {
          margin: 3px 0;
          font-size: 9px;
          line-height: 1.45;
        }
        .products-section {
          margin-top: 23px;
        }
        .section-title {
          margin: 0 0 9px;
          color: #1d6047;
          font-size: 11px;
          font-weight: 800;
        }
        .table-wrap {
          width: 100%;
          overflow-x: auto;
        }
        .product-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 9px;
        }
        .product-table thead {
          background: #1d6047;
          color: #ffffff;
        }
        .product-table th {
          padding: 10px 8px;
          text-align: left;
          font-size: 9px;
          font-weight: 700;
        }
        .product-table td {
          padding: 9px 8px;
          border-bottom: 1px solid #e4ebe6;
          font-size: 9px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }
        .product-table tbody tr:nth-child(even) {
          background: #f0f5f1;
        }
        .product-table th:first-child, .product-table td:first-child {
          width: 5%;
          text-align: center;
        }
        .product-table th:nth-child(2) {
          width: 34%;
        }
        .product-table th.weight-col {
          width: 13%;
        }
        .product-table th.qty-col {
          width: 9%;
          text-align: center;
        }
        .product-table th.unit-col {
          width: 19%;
          text-align: right;
        }
        .product-table th.amount-col {
          width: 20%;
          text-align: right;
        }
        .product-table td:nth-child(3), .product-table td:nth-child(4) {
          text-align: center;
        }
        .product-table td.money {
          text-align: right;
          white-space: nowrap;
          font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif;
        }
        .product-name {
          font-weight: 500;
        }
        .empty-row {
          text-align: center !important;
          padding: 18px !important;
        }
        .totals {
          width: 48%;
          min-width: 245px;
          margin: 17px 0 22px auto;
        }
        .total-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 7px 5px;
          border-bottom: 1px solid #edf0ed;
          font-size: 10px;
        }
        .total-row strong {
          white-space: nowrap;
          font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif;
        }
        .grand-total {
          padding-top: 10px;
          border-top: 1px solid #c89b58;
          border-bottom: 0;
          color: #1d6047;
          font-size: 14px;
          font-weight: 800;
        }
        .bottom-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #f1f6f2;
          border: 1px solid #dce8e0;
        }
        .payment-card {
          min-width: 0;
          padding: 13px 14px;
          overflow-wrap: anywhere;
        }
        .payment-card + .payment-card {
          border-left: 1px solid #dce8e0;
        }
        .payment-card p {
          margin: 3px 0;
          font-size: 9px;
          line-height: 1.45;
        }
        .paid-status {
          color: #1d6047;
          text-transform: uppercase;
        }
        .declaration {
          margin: 19px 0 17px;
          color: #26332d;
          font-size: 9px;
          line-height: 1.5;
        }
        .invoice-footer {
          margin-top: 18px;
          padding-top: 16px;
          border-top: 1px solid #e5ebe7;
          text-align: center;
        }
        .invoice-footer h3 {
          margin: 0 0 5px;
          color: #26332d;
          font-size: 10px;
          font-weight: 800;
        }
        .invoice-footer p {
          margin: 3px 0;
          font-size: 9px;
          line-height: 1.4;
        }
        .footer-note {
          margin-top: 15px !important;
          color: #78847d;
          font-size: 8px !important;
          font-style: italic;
        }
        @media (max-width: 650px) {
          .invoice-page {
            padding: 12px 7px 25px;
          }
          .invoice-sheet {
            min-height: 0;
            padding: 25px 17px;
          }
          .invoice-header {
            gap: 12px;
          }
          .brand-block h1 {
            font-size: 17px;
          }
          .brand-logo {
            max-width: 115px;
            max-height: 45px;
          }
          .invoice-heading {
            min-width: 0;
            flex: 1;
          }
          .invoice-heading h2 {
            font-size: 15px;
          }
          .invoice-meta {
            margin-top: 10px;
          }
          .invoice-meta p {
            font-size: 8px;
          }
          .party-grid, .bottom-details {
            grid-template-columns: 1fr 1fr;
          }
          .party-card, .payment-card {
            padding: 10px 8px;
          }
          .party-card p, .payment-card p {
            font-size: 8px;
          }
          .product-table th {
            padding: 8px 4px;
            font-size: 8px;
          }
          .product-table td {
            padding: 8px 4px;
            font-size: 8px;
          }
          .product-table th:nth-child(2) {
            width: 29%;
          }
          .product-table th.weight-col {
            width: 13%;
          }
          .product-table th.qty-col {
            width: 8%;
          }
          .product-table th.unit-col {
            width: 22%;
          }
          .product-table th.amount-col {
            width: 23%;
          }
          .product-table td.money {
            white-space: normal;
          }
          .totals {
            width: 65%;
            min-width: 0;
          }
        }
        @media (max-width: 390px) {
          .invoice-sheet {
            padding: 20px 11px;
          }
          .invoice-header {
            gap: 8px;
          }
          .brand-block h1 {
            font-size: 14px;
          }
          .invoice-heading h2 {
            font-size: 13px;
          }
          .tagline {
            font-size: 7px;
          }
          .invoice-meta p {
            font-size: 7px;
          }
          .product-table th, .product-table td {
            font-size: 7px;
            padding: 7px 3px;
          }
          .totals {
            width: 75%;
          }
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            width: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          .invoice-sheet, .invoice-sheet * {
            visibility: visible !important;
          }
          .invoice-page {
            position: static !important;
            width: 210mm !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
          }
          .invoice-actions, .no-print {
            display: none !important;
          }
          .invoice-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            max-width: none !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 10mm 14mm !important;
            border: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          .invoice-header {
            display: flex !important;
            justify-content: space-between !important;
            align-items: flex-start !important;
            gap: 20px !important;
          }
          .invoice-heading {
            text-align: right !important;
          }
          .invoice-heading > span, .invoice-meta, .invoice-meta p {
            text-align: right !important;
          }
          .party-grid, .bottom-details {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
          }
          .table-wrap {
            overflow: visible !important;
          }
          .product-table {
            display: table !important;
            width: 100% !important;
            table-layout: fixed !important;
          }
          .product-table thead {
            display: table-header-group !important;
          }
          .product-table tbody {
            display: table-row-group !important;
          }
          .product-table tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .product-table th, .product-table td {
            font-size: 9px !important;
            padding: 8px 6px !important;
          }
          .invoice-header, .party-grid, .products-section, .totals, .bottom-details, .declaration, .invoice-footer {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .gold-rule, .product-table thead, .party-grid, .bottom-details, .grand-total {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </>
  );
}