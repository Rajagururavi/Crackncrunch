import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import clientPromise from "@/lib/mongodb";
export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("cnc_session")?.value;
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      const client = await clientPromise;
      const db = client.db("crackncrunch");
      await db.collection("user_sessions").deleteOne({ tokenHash });
    }
    const response = NextResponse.json({ success: true });
    response.cookies.set("cnc_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("User Logout API Error:", error);
    return NextResponse.json(
      { success: false, message: "Logout failed." },
      { status: 500 }
    );
  }
}