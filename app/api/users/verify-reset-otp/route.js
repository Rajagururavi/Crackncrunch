import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import crypto from "crypto";
export async function POST(request) {
  try {
    const { email: rawEmail, otp } = await request.json();
    const email = rawEmail?.trim().toLowerCase();
    if (!email || !otp) {
      return NextResponse.json(
        { success: false, message: "Email and OTP are required." },
        { status: 400 }
      );
    }
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const record = await db.collection("password_reset_otps").findOne({
      email,
    });
    if (!record || record.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, message: "OTP expired. Please request a new OTP." },
        { status: 400 }
      );
    }
    if (record.attempts >= 5) {
      await db.collection("password_reset_otps").deleteMany({ email });
      return NextResponse.json(
        { success: false, message: "Too many attempts. Please request a new OTP." },
        { status: 429 }
      );
    }
    const otpHash = crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
    if (record.otpHash !== otpHash) {
      await db.collection("password_reset_otps").updateOne(
        { _id: record._id },
        { $inc: { attempts: 1 } }
      );
      return NextResponse.json(
        { success: false, message: "Invalid OTP." },
        { status: 400 }
      );
    }
    await db.collection("password_reset_otps").updateOne(
      { _id: record._id },
      { $set: { verified: true } }
    );
    return NextResponse.json({
      success: true,
      message: "OTP verified successfully.",
    });
  } catch (error) {
    console.error("Verify OTP API Error:", error);
    return NextResponse.json(
      { success: false, message: "OTP verification failed." },
      { status: 500 }
    );
  }
}