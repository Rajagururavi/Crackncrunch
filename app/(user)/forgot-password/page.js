"use client";
import { useState } from "react";
import Link from "next/link";
export default function ForgotPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const sendOTP = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        setError("");
        try {
            const response = await fetch("/api/users/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                setError(data.message || "Unable to send OTP.");
                return;
            }
            setStep(2);
            setMessage(data.message || "OTP sent to your email.");
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    const verifyOTP = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        setError("");
        try {
            const response = await fetch("/api/users/verify-reset-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                setError(data.message || "Invalid OTP.");
                return;
            }
            setStep(3);
            setMessage("OTP verified successfully.");
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    const resetPassword = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        setError("");
        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            setLoading(false);
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            setLoading(false);
            return;
        }
        try {
            const response = await fetch("/api/users/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim(),
                    otp: otp.trim(),
                    password,
                }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                setError(data.message || "Unable to reset password.");
                return;
            }
            setMessage("Password changed successfully. You can now login.");
            setPassword("");
            setConfirmPassword("");
            setStep(4);
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    return (
        <div className="forgot-page">
            <div className="forgot-card">
                <h2>Forgot Password?</h2>
                <p className="subtitle" style={{ color: "#000" }}>
                    {step === 1 && "Enter your registered email address."}
                    {step === 2 && "Enter the OTP sent to your email."}
                    {step === 3 && "Create your new password."}
                    {step === 4 && "Your password has been updated."}
                </p>
                <div className="steps">
                    <span className={step >= 1 ? "active" : ""}>1</span>
                    <span className={step >= 2 ? "active" : ""}>2</span>
                    <span className={step >= 3 ? "active" : ""}>3</span>
                </div>
                {message && <div className="success-message">{message}</div>}
                {error && <div className="error-message">{error}</div>}
                {step === 1 && (
                    <form onSubmit={sendOTP}>
                        <label style={{ color: "#000" }}>Email Address</label>
                        <input type="email" placeholder="Enter your registered email" value={email}
                            onChange={(e) => setEmail(e.target.value)} required style={{ color: "#000" }}
                        />
                        <button disabled={loading} style={{ color: "#000" }}>
                            {loading ? "SENDING OTP..." : "SEND OTP"}
                        </button>
                    </form>
                )}
                {step === 2 && (
                    <form onSubmit={verifyOTP}>
                        <label style={{ color: "#000" }}>Enter OTP</label>
                        <input type="text" placeholder="Enter 6 digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)}
                            maxLength={6} required style={{ color: "#000" }}
                        />
                        <button disabled={loading} style={{ color: "#000" }}>
                            {loading ? "VERIFYING..." : "VERIFY OTP"}
                        </button>
                        <button type="button" className="back-button" onClick={() => {
                            setStep(1);
                            setError("");
                            setMessage("");
                        }} style={{ color: "#000" }}>
                            Change Email
                        </button>
                    </form>
                )}
                {step === 3 && (
                    <form onSubmit={resetPassword}>
                        <label style={{ color: "#000" }}>New Password</label>
                        <input type="password" placeholder="Enter new password" value={password}
                            onChange={(e) => setPassword(e.target.value)} minLength={8} required style={{ color: "#000" }}
                        />
                        <label style={{ color: "#000" }}>Confirm Password</label>
                        <input type="password" placeholder="Confirm new password" value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)} minLength={8} required style={{ color: "#000" }}
                        />
                        <button disabled={loading} style={{ color: "#000" }}>
                            {loading ? "UPDATING..." : "RESET PASSWORD"}
                        </button>
                    </form>
                )}
                {step === 4 && (
                    <Link href="/" className="login-link" style={{ color: "#000" }}>
                        GO TO HOME & LOGIN
                    </Link>
                )}
                {step !== 4 && (
                    <div className="bottom-link">
                        <Link href="/" className="back-home-btn" style={{ color: "#000" }}>Back to Home</Link>
                    </div>
                )}
            </div>
            <style jsx>{`
                .forgot-page {
                    margin-top: 100px;
                    margin-bottom: -70px;
                    min-height: 75vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: #f8f8f8;
                }
                .forgot-card {
                    width: 100%;
                    max-width: 440px;
                    background: #fff;
                    padding: 35px;
                    border-radius: 10px;
                    box-shadow: 0 5px 25px rgba(0, 0, 0, 0.08);
                }
                h2 {
                    text-align: center;
                    margin: 0 0 10px;
                    color: #222;
                }
                .subtitle {
                    text-align: center;
                    color: #777;
                    font-size: 14px;
                    margin-bottom: 25px;
                }
                .steps {
                    display: flex;
                    justify-content: center;
                    gap: 35px;
                    margin-bottom: 25px;
                }
                .steps span {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background: #ddd;
                    color: #555;
                    font-weight: 600;
                }
                .steps span.active {
                    background: #d69b35;
                    color: #fff;
                }
                label {
                    display: block;
                    margin: 15px 0 7px;
                    font-size: 14px;
                    font-weight: 600;
                }
                input {
                    width: 100%;
                    padding: 13px;
                    border: 1px solid #ddd;
                    border-radius: 5px;
                    outline: none;
                    font-size: 14px;
                    box-sizing: border-box;
                }
                input:focus {
                    border-color: #d69b35;
                }
                button {
                    width: 100%;
                    padding: 13px;
                    margin-top: 20px;
                    border: none;
                    border-radius: 5px;
                    background: #d69b35;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                }
                button:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }
                .back-button {
                    margin-top: 10px;
                    background: #555;
                }
                .success-message {
                    padding: 10px;
                    margin-bottom: 15px;
                    color: #16833b;
                    background: #eaf7ed;
                    font-size: 13px;
                    border-radius: 5px;
                }
                .error-message {
                    padding: 10px;
                    margin-bottom: 15px;
                    color: #c62828;
                    background: #ffebee;
                    font-size: 13px;
                    border-radius: 5px;
                }
                .bottom-link {
                    text-align: center;
                    margin-top: 20px;
                }
                .bottom-link a, .login-link {
                    color: #b77b19;
                    text-decoration: none;
                    font-size: 14px;
                    font-weight: 600;
                }
                .login-link {
                    display: block;
                    text-align: center;
                    margin-top: 25px;
                }
                .back-home-btn {
                    display: inline-block;
                    background-color: #000 !important;
                    color: #fff !important;
                    padding: 10px 22px;
                    border-radius: 5px;
                    text-decoration: none !important;
                    font-size: 14px;
                    font-weight: 600;
                }
                .back-home-btn:hover {
                    background-color: #333 !important;
                    color: #fff !important;
                }
                @media (max-width: 768px) {
                    .forgot-page {
                        margin-top: 50px;
                        margin-bottom: -50px;
                        min-height: 70vh;
                        padding: 20px 15px;
                        box-sizing: border-box;
                    }
                    .forgot-card {
                        width: 100%;
                        max-width: 440px;
                        padding: 25px 20px;
                        box-sizing: border-box;
                    }
                }
                @media (max-width: 480px) {
                    .forgot-page {
                        margin-top: 50px;
                        margin-bottom: -40px;
                        min-height: 65vh;
                        padding: 15px 12px;
                    }
                    .forgot-card {
                        padding: 22px 16px;
                        border-radius: 8px;
                    }
                    h2 {
                        font-size: 22px;
                    }
                    .subtitle {
                        font-size: 13px;
                        margin-bottom: 20px;
                    }
                    .steps {
                        gap: 25px;
                        margin-bottom: 20px;
                    }
                    .steps span {
                        width: 30px;
                        height: 30px;
                        font-size: 13px;
                    }
                    input {
                        padding: 12px;
                        font-size: 14px;
                    }
                    button {
                        padding: 12px;
                        font-size: 14px;
                    }
                    .back-home-btn {
                        padding: 10px 20px;
                        font-size: 13px;
                    }
                }
        `}</style>
        </div>
    );
}