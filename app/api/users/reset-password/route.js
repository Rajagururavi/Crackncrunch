import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import crypto from "crypto";
export async function POST(request) {
  try {
    const { email: rawEmail, otp, password } = await request.json();
    const email = rawEmail?.trim().toLowerCase();
    if (!email || !otp || !password) {
      return NextResponse.json(
        { success: false, message: "All fields are required." },
        { status: 400 }
      );
    }
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const otpHash = crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
    const record = await db.collection("password_reset_otps").findOne({
      email,
      otpHash,
      verified: true,
      expiresAt: { $gt: new Date() },
    });
    if (!record) {
      return NextResponse.json(
        { success: false, message: "OTP verification expired. Please verify again." },
        { status: 400 }
      );
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.collection("users").updateOne(
      { email },
      { $set: { password: hashedPassword } }
    );
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 }
      );
    }
    await db.collection("password_reset_otps").deleteMany({ email });
    return NextResponse.json({
      success: true,
      message: "Password changed successfully. You can now login.",
    });
  } catch (error) {
    console.error("Reset Password API Error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to reset password." },
      { status: 500 }
    );
  }
}