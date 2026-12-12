"use client";
import { useEffect, useState } from "react";
export default function OTPManagementPage() {
  const [otps, setOtps] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const fetchOTPs = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");  
      const response = await fetch("/api/admin/otp-management", {
        method: "GET",
        cache: "no-store",
      });
      const contentType = response.headers.get("content-type");
      if (!contentType?.includes("application/json")) {
        const responseText = await response.text();
        console.error("OTP API Response:", responseText);
        throw new Error("OTP API not found or returned HTML. Please check API route.js");
      }
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load OTP records");
      }
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const filteredOTPs = (data.otps || []).filter((otp) => {
        const sentAt = new Date(otp.sentAt).getTime();
        return (Number.isFinite(sentAt) && Date.now() - sentAt >= twentyFourHours);
      });
      setOtps(filteredOTPs);
      setSelectedIds([]);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchOTPs();
  }, []);
  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(otps.map((otp) => String(otp._id)));
    } else {
      setSelectedIds([]);
    }
  };
  const handleSelect = (id) => {
    const recordId = String(id);
    setSelectedIds((previous) => {
      if (previous.includes(recordId)) {
        return previous.filter((item) => item !== recordId);
      }
      return [...previous, recordId];
    });
  };
  const handleDelete = async () => {
    if (selectedIds.length === 0) {
      alert("Please select at least one OTP record.");
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete ${selectedIds.length} selected OTP records?`);
    if (!confirmed) return;
    try {
      setDeleting(true);
      setError("");
      setMessage("");
      const response = await fetch("/api/admin/otp-management", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: selectedIds,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete OTP records");
      }
      setMessage(data.message || "Selected OTP records deleted successfully.");
      await fetchOTPs();
    } catch (err) {
      setError(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };
  const formatDate = (date) => {
    if (!date) return "-";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }
    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  const allSelected = otps.length > 0 && selectedIds.length === otps.length;
  return (
    <div className="otp-management-page">
      <div className="otp-header">
        <div>
          <h1>OTP Management</h1>
          <p>
            Manage OTP records older than 24 hours.
          </p>
        </div>
        <button className="refresh-btn" onClick={fetchOTPs} disabled={loading || deleting}>
          ↻ Refresh
        </button>
      </div>
      <div className="otp-stats">
        <div className="otp-stat-card">
          <div className="stat-icon">🔐</div>
          <div>
            <span>Total OTP Records</span>
            <h2>{otps.length}</h2>
          </div>
        </div>
        <div className="otp-stat-card">
          <div className="stat-icon">☑️</div>
          <div>
            <span>Selected Records</span>
            <h2>{selectedIds.length}</h2>
          </div>
        </div>
      </div>
      {message && (
        <div className="success-message">
          ✓ {message}
        </div>
      )}
      {error && (
        <div className="error-message">
          ⚠ {error}
        </div>
      )}
      <div className="otp-table-card">
        <div className="otp-table-header">
          <div>
            <h2>OTP Records</h2>
            <p>
              Records available after 24 hours.
            </p>
          </div>
          <button className="delete-btn" onClick={handleDelete} disabled={selectedIds.length === 0 || deleting}>
            {deleting ? "Deleting..." : `🗑 Delete Selected (${selectedIds.length})`}
          </button>
        </div>
        {loading ? (
          <div className="otp-empty">
            <div className="loader"></div>
            <p>Loading OTP records...</p>
          </div>
        ) : otps.length === 0 ? (
          <div className="otp-empty">
            <div className="empty-icon">🔐</div>
            <h3>No OTP Records Found</h3>
            <p>
              OTP records older than 24 hours will appear here.
            </p>
          </div>
        ) : (
          <div className="otp-table-wrapper">
            <table className="otp-table">
              <thead>
                <tr>
                  <th className="checkbox-column">
                    <input type="checkbox" checked={allSelected} onChange={(e) => handleSelectAll(e.target.checked)} aria-label="Select all OTP records" />
                  </th>
                  <th>S.No</th>
                  <th>Email</th>
                  <th>Sent At</th>
                  <th>Expires At</th>
                  <th>Attempts</th>
                  <th>Verified</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {otps.map((otp, index) => (
                  <tr key={otp._id}>
                    <td className="checkbox-column">
                      <input type="checkbox" checked={selectedIds.includes(String(otp._id))} onChange={() => handleSelect(otp._id)} aria-label={`Select OTP record ${index + 1}`} />
                    </td>
                    <td>{index + 1}</td>
                    <td className="email-cell">
                      {otp.email || "-"}
                    </td>
                    <td>{formatDate(otp.sentAt)}</td>
                    <td>{formatDate(otp.expiresAt)}</td>
                    <td>{otp.attempts ?? 0}</td>
                    <td>
                      <span className={otp.verified ? "verified-badge" : "not-verified-badge"}>
                        {otp.verified ? "Verified" : "Not Verified"}
                      </span>
                    </td>
                    <td>
                      <span className="expired-badge">
                        Older than 24 hours
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && otps.length > 0 && (
          <div className="otp-table-footer">
            Showing {otps.length} records
            <span>
              {selectedIds.length} selected
            </span>
          </div>
        )}
      </div>
      <style jsx>{`
        .otp-management-page {
          padding: 25px;
          min-height: 100vh;
          color: #222;
          background: #f8f9fb;
        }
        .otp-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 25px;
        }
        .otp-header h1 {
          font-size: 26px;
          font-weight: 700;
          margin: 0 0 7px;
          color: #222;
        }
        .otp-header p {
          color: #777;
          margin: 0;
          font-size: 14px;
        }
        .refresh-btn {
          background: #222;
          color: white;
          border: none;
          padding: 11px 18px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
        }
        .refresh-btn:hover {
          background: #444;
        }
        .refresh-btn:disabled, .delete-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .otp-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }
        .otp-stat-card {
          background: white;
          padding: 20px;
          border: 1px solid #eee;
          border-radius: 9px;
          display: flex;
          align-items: center;
          gap: 15px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }
        .stat-icon {
          width: 48px;
          height: 48px;
          background: #f1f5f9;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 23px;
        }
        .otp-stat-card span {
          color: #777;
          font-size: 14px;
        }
        .otp-stat-card h2 {
          margin: 7px 0 0;
          font-size: 27px;
          font-weight: 700;
        }
        .otp-table-card {
          background: white;
          border: 1px solid #eee;
          border-radius: 9px;
          overflow: hidden;
        }
        .otp-table-header {
          padding: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          border-bottom: 1px solid #eee;
        }
        .otp-table-header h2 {
          font-size: 18px;
          margin: 0 0 5px;
        }
        .otp-table-header p {
          color: #888;
          font-size: 13px;
          margin: 0;
        }
        .delete-btn {
          background: #dc2626;
          color: white;
          border: none;
          border-radius: 6px;
          padding: 11px 16px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
        }
        .delete-btn:hover:not(:disabled) {
          background: #b91c1c;
        }
        .otp-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }
        .otp-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1050px;
        }
        .otp-table th, .otp-table td {
          padding: 15px;
          text-align: left;
          border-bottom: 1px solid #eee;
          font-size: 13px;
          white-space: nowrap;
        }
        .otp-table th {
          background: #f8f8f8;
          color: #555;
          font-weight: 600;
        }
        .otp-table tbody tr:hover {
          background: #fafafa;
        }
        .otp-table input {
          width: 17px;
          height: 17px;
          cursor: pointer;
          accent-color: #222;
        }
        .checkbox-column {
          width: 45px;
          text-align: center !important;
        }
        .email-cell {
          font-weight: 600;
          color: #333;
        }
        .verified-badge, .not-verified-badge, .expired-badge {
          display: inline-block;
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
        }
        .verified-badge {
          background: #dcfce7;
          color: #15803d;
        }
        .not-verified-badge {
          background: #fef3c7;
          color: #b45309;
        }
        .expired-badge {
          background: #fff1f2;
          color: #dc2626;
        }
        .otp-empty {
          text-align: center;
          padding: 55px 20px;
          color: #777;
        }
        .empty-icon {
          font-size: 38px;
          margin-bottom: 12px;
        }
        .otp-empty h3 {
          color: #333;
          margin: 0 0 8px;
        }
        .otp-empty p {
          margin: 0;
          font-size: 14px;
        }
        .loader {
          width: 30px;
          height: 30px;
          border: 3px solid #eee;
          border-top-color: #222;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto 15px;
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        .success-message, .error-message {
          padding: 13px 16px;
          border-radius: 6px;
          margin-bottom: 18px;
          font-size: 14px;
        }
        .success-message {
          background: #dcfce7;
          color: #166534;
        }
        .error-message {
          background: #fee2e2;
          color: #b91c1c;
        }
        .otp-table-footer {
          padding: 14px 20px;
          display: flex;
          justify-content: space-between;
          color: #777;
          font-size: 13px;
          border-top: 1px solid #eee;
        }
        @media (max-width: 768px) {
          .otp-management-page {
            padding: 15px;
          }
          .otp-header h1 {
            font-size: 22px;
          }
          .otp-stats {
            gap: 10px;
          }
          .otp-stat-card {
            padding: 14px;
            gap: 9px;
          }
          .stat-icon {
            width: 38px;
            height: 38px;
            font-size: 18px;
          }
          .otp-stat-card h2 {
            font-size: 23px;
          }
          .otp-table-header {
            align-items: flex-start;
            flex-direction: column;
          }
          .delete-btn {
            width: 100%;
          }
        }
        @media (max-width: 400px) {
          .otp-stats {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}