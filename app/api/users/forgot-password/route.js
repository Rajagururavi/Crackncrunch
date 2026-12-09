import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import nodemailer from "nodemailer";
import crypto from "crypto";
export async function POST(request) {
  try {
    const { email: rawEmail } = await request.json();
    const email = rawEmail?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email is required." },
        { status: 400 }
      );
    }
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const user = await db.collection("users").findOne({ email });
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Email address not found." },
        { status: 404 }
      );
    }
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    await db.collection("password_reset_otps").deleteMany({ email });
    await db.collection("password_reset_otps").insertOne({
      email,
      otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      verified: false,
      attempts: 0,
      createdAt: new Date(),
    });
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: "Crack n Crunch - Password Reset OTP",
      text: `Your password reset OTP is ${otp}. It expires in 5 minutes. Do not share this OTP with anyone.`,
      html: `
        <div style="font-family:Arial;padding:20px">
          <h2>Crack n Crunch</h2>
          <p>Your password reset OTP is:</p>
          <h1 style="letter-spacing:5px">${otp}</h1>
          <p>This OTP expires in 5 minutes.</p>
          <p>Do not share this OTP with anyone.</p>
        </div>
      `,
    });
    return NextResponse.json({
      success: true,
      message: "OTP sent to your email.",
    });
  } catch (error) {
    console.error("Forgot Password API Error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to send OTP. Please try again." },
      { status: 500 }
    );
  }
}