import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const DB_NAME = "crackncrunch";
const OTP_COLLECTION = "email_otps";
async function checkAdmin() {
  const { getSession } = await import("@/lib/session");
  const session = await getSession();
  if (!session?.isLoggedIn || !session?.adminId || !ObjectId.isValid(session.adminId)) {
    return null;
  }
  return session;
}
function getTwentyFourHoursAgo() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000);
}
export async function GET() {
  try {
    const session = await checkAdmin();
    if (!session) {
      return Response.json(
        {
          success: false,
          message: "Unauthorized. Admin login required.",
        },
        { status: 401 }
      );
    }
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const otpCollection = db.collection(OTP_COLLECTION);
    const cutoffDate = getTwentyFourHoursAgo();
    const otps = await otpCollection
      .find(
        {
          sentAt: { $lte: cutoffDate },
        },
        {
          projection: {
            email: 1,
            sentAt: 1,
            expiresAt: 1,
            attempts: 1,
            verified: 1,
          },
        }
      ).sort({ sentAt: -1 }).toArray();
    return Response.json(
      {
        success: true,
        count: otps.length,
        otps: otps.map((otp) => ({
          ...otp,
          _id: otp._id.toString(),
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("OTP GET ERROR:", error);
    return Response.json(
      {
        success: false,
        message: "Failed to fetch OTP records.",
      },
      { status: 500 }
    );
  }
}
export async function DELETE(request) {
  try {
    const session = await checkAdmin();
    if (!session) {
      return Response.json(
        {
          success: false,
          message: "Unauthorized. Admin login required.",
        },
        { status: 401 }
      );
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        {
          success: false,
          message: "Invalid request body.",
        },
        { status: 400 }
      );
    }
    const ids = body?.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json(
        {
          success: false,
          message: "Please select OTP records to delete.",
        },
        { status: 400 }
      );
    }
    if (ids.length > 500 || ids.some((id) => typeof id !== "string" || !/^[0-9a-fA-F]{24}$/.test(id))) {
      return Response.json(
        {
          success: false,
          message: "Invalid OTP record IDs.",
        },
        { status: 400 }
      );
    }
    const uniqueIds = [...new Set(ids)];
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const otpCollection = db.collection(OTP_COLLECTION);
    const cutoffDate = getTwentyFourHoursAgo();
    const result = await otpCollection.deleteMany({
      _id: {
        $in: uniqueIds.map((id) => new ObjectId(id)),
      },
      sentAt: {
        $lte: cutoffDate,
      },
    });
    return Response.json({
      success: true,
      deletedCount: result.deletedCount,
      message: `${result.deletedCount} OTP records deleted successfully.`,
    });
  } catch (error) {
    console.error("OTP DELETE ERROR:", error);
    return Response.json(
      {
        success: false,
        message: "Failed to delete OTP records.",
      },
      { status: 500 }
    );
  }
}