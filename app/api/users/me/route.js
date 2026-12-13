import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import clientPromise from "@/lib/mongodb";
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("cnc_session")?.value;
    if (!token) {
      return NextResponse.json({ success: false }, { status: 401 });
    }
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const session = await db.collection("user_sessions").findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });
    if (!session) {
      return NextResponse.json({ success: false }, { status: 401 });
    }
    const user = await db.collection("users").findOne({
      _id: session.userId,
    });
    if (!user) {
      return NextResponse.json({ success: false }, { status: 401 });
    }
    const getValue = (...keys) => {
      for (const key of keys) {
        const value = user[key];
        if (value !== undefined && value !== null && String(value).trim()) {
          return String(value).trim();
        }
      }
      return "";
    };
    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: getValue("name", "full_name", "fullName", "fullname"),
        email: getValue("email"),
      },
    });
  } catch (error) {
    console.error("User Me API Error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}