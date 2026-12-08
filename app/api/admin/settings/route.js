import clientPromise from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
export const runtime = "nodejs";
const uploadDir = path.join(process.cwd(), "public", "uploads");
const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
function isValidImage(file) {
  return (file && typeof file !== "string" && file.size > 0 && file.type && Object.prototype.hasOwnProperty.call(imageExtensions, file.type));
}
async function saveImage(file, prefix) {
  const extension = imageExtensions[file.type];
  const fileName = `${prefix}-${Date.now()}-${randomUUID()}${extension}`;
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);
  return `/uploads/${fileName}`;
}
async function deleteUploadedImage(imageUrl) {
  try {
    if (typeof imageUrl !== "string") return;
    if (!imageUrl.startsWith("/uploads/")) return;
    const fileName = path.basename(imageUrl);
    if (!fileName || fileName === "." || fileName === "..") return;
    const filePath = path.join(uploadDir, fileName);
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("IMAGE DELETE ERROR:", error);
    }
  }
}
function parseJsonArray(value, fieldName) {
  if (value === null || value === undefined || value === "") {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      throw new Error(`${fieldName} must be an array`);
    }
    return parsed.filter((item) => typeof item === "string" && item.trim() !== "");
  } catch {
    throw new Error(`Invalid ${fieldName} format`);
  }
}
function normalizeBanners(banners) {
  if (!Array.isArray(banners)) return [];
  return banners.map((banner) => {
    if (typeof banner === "string") {
      return banner;
    }
      return banner?.url || banner?.image || "";
  }).filter((url) => typeof url === "string" && url.trim() !== "");
}
export async function GET() {
  try {
    const { getSession } = await import("@/lib/session");
    const session = await getSession();
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    let admin;
    if (session?.isLoggedIn && session?.adminId && ObjectId.isValid(session.adminId)) {
      admin = await db.collection("admins").findOne({
        _id: new ObjectId(session.adminId),
      });
    } else {
      admin = await db.collection("admins").findOne(
        {},
        {
          projection: {
            phone: 1,
            gst: 1,
            fssai: 1,
            freeShippingAmount: 1,
            shippingCharges: 1,
            address: 1,
            logo: 1,
            bannerImages: 1,
          },
        }
      );
    }
    if (!admin) {
      return Response.json({
        success: true,
        settings: {
          phone: "",
          gst: "",
          fssai: "",
          freeShippingAmount: "",
          shippingCharges: "",
          address: "",
          logo: "",
          bannerImages: [],
          username: "",
          email: "",
        },
      });
    }
    const isAdminLoggedIn = session?.isLoggedIn && session?.adminId;
    return Response.json({
      success: true,
      settings: {
        phone: admin.phone || "",
        gst: admin.gst || "",
        fssai: admin.fssai || "",
        freeShippingAmount: admin.freeShippingAmount != null ? String(admin.freeShippingAmount) : "",
        shippingCharges: admin.shippingCharges != null ? String(admin.shippingCharges) : "",
        address: admin.address || "",
        logo: admin.logo || "",
        bannerImages: normalizeBanners(admin.bannerImages),
        username: isAdminLoggedIn ? admin.username || "" : "",
        email: isAdminLoggedIn ? admin.email || "" : "",
      },
    });
  } catch (error) {
    console.error("Settings GET error:", error);
    return Response.json(
      {
        success: false,
        message: "Failed to fetch settings",
      },
      { status: 500 }
    );
  }
}
export async function PUT(request) {
  let uploadedFiles = [];
  try {
    const { getSession } = await import("@/lib/session");
    const session = await getSession();
    if (!session?.isLoggedIn || !session?.adminId) {
      return Response.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }
    if (!ObjectId.isValid(session.adminId)) {
      return Response.json(
        {
          success: false,
          message: "Invalid admin session",
        },
        { status: 401 }
      );
    }
    const formData = await request.formData();
    const phone = String(formData.get("phone") || "");
    const gst = String(formData.get("gst") || "");
    const fssai = String(formData.get("fssai") || "");
    const address = String(formData.get("address") || "");
    const username = String(formData.get("username") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const freeShippingAmount = formData.get("freeShippingAmount");
    const shippingCharges = formData.get("shippingCharges");
    const logoFile = formData.get("logo");
    function validateAmount(value, fieldName) {
      if (value === null || String(value).trim() === "") {
        return "";
      }
      const amount = Number(value);
      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error(`Please enter a valid ${fieldName}.`);
      }
      return amount;
    }
    let freeShippingValue;
    let shippingChargesValue;
    try {
      freeShippingValue = validateAmount(freeShippingAmount, "free shipping amount");
      shippingChargesValue = validateAmount(shippingCharges, "shipping charges");
    } catch (error) {
      return Response.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }
    if (!username) {
      return Response.json(
        {
          success: false,
          message: "Username is required.",
        },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        {
          success: false,
          message: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }
    const client = await clientPromise;
    const db = client.db("crackncrunch");
    const adminsCollection = db.collection("admins");
    const admin = await adminsCollection.findOne({
      _id: new ObjectId(session.adminId),
    });
    if (!admin) {
      return Response.json(
        {
          success: false,
          message: "Admin not found",
        },
        { status: 404 }
      );
    }
    const updateData = {
      phone,
      gst,
      fssai,
      address,
      freeShippingAmount: freeShippingValue,
      shippingCharges: shippingChargesValue,
      username,
      email,
      updatedAt: new Date(),
    };
    const existingEmail = await adminsCollection.findOne({
      email, _id: { $ne: admin._id },
    });
    if (existingEmail) {
      return Response.json(
        {
          success: false,
          message: "This email is already used by another admin.",
        },
        { status: 409 }
      );
    }
    if (logoFile && typeof logoFile !== "string" && logoFile.size > 0) {
      if (!isValidImage(logoFile)) {
        return Response.json(
          {
            success: false,
            message: "Please upload a valid image (JPG, PNG, WEBP or GIF).",
          },
          { status: 400 }
        );
      }
      if (logoFile.size > 5 * 1024 * 1024) {
        return Response.json(
          {
            success: false,
            message: "Logo size must be less than 5MB.",
          },
          { status: 400 }
        );
      }
      const logoUrl = await saveImage(logoFile, "logo");
      uploadedFiles.push(logoUrl);
      updateData.logo = logoUrl;
    }
    const bannerFiles = formData.getAll("bannerImages").filter((file) => file && typeof file !== "string" && file.size > 0);
    for (const file of bannerFiles) {
      if (!isValidImage(file)) {
        return Response.json(
          {
            success: false,
            message: "Please upload valid banner images (JPG, PNG, WEBP or GIF).",
          },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return Response.json(
          {
            success: false,
            message: `${file.name || "Banner image"} must be less than 5MB.`,
          },
          { status: 400 }
        );
      }
    }
    const hasExistingBanners = formData.has("existingBannerImages");
    let existingBannerImages = normalizeBanners(admin.bannerImages);
    if (hasExistingBanners) {
      try {
        existingBannerImages = parseJsonArray(formData.get("existingBannerImages"), "existingBannerImages");
      } catch (error) {
        return Response.json(
          {
            success: false,
            message: error.message,
          },
          { status: 400 }
        );
      }
    }
    try {
      parseJsonArray(formData.get("deletedBannerImages"), "deletedBannerImages");
    } catch (error) {
      return Response.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }
    const newBannerImages = [];
    for (const file of bannerFiles) {
      const bannerUrl = await saveImage(file, "banner");
      uploadedFiles.push(bannerUrl);
      newBannerImages.push(bannerUrl);
    }
    if (hasExistingBanners || bannerFiles.length > 0) {
      updateData.bannerImages = [
        ...existingBannerImages,
        ...newBannerImages,
      ];
    }
    if (password && password.trim() !== "") {
      if (password.length < 6) {
        return Response.json(
          {
            success: false,
            message: "Password must contain at least 6 characters.",
          },
          { status: 400 }
        );
      }
      updateData.password = await bcrypt.hash(password, 10);
    }
    await adminsCollection.updateOne(
      {
        _id: admin._id,
      },
      {
        $set: updateData,
      }
    );
    session.username = username;
    await session.save();
    if (hasExistingBanners) {
      const oldBannerImages = normalizeBanners(admin.bannerImages);
      const finalBannerImages = updateData.bannerImages || [];
      const removedBannerImages = oldBannerImages.filter((url) => !finalBannerImages.includes(url));
      for (const imageUrl of removedBannerImages) {
        await deleteUploadedImage(imageUrl);
      }
    }
    return Response.json({
      success: true,
      message: "Settings saved successfully!",
      logo: updateData.logo || admin.logo || "",
      freeShippingAmount: freeShippingValue,
      shippingCharges: shippingChargesValue,
      bannerImages: updateData.bannerImages || normalizeBanners(admin.bannerImages),
    });
  } catch (error) {
    console.error("UPDATE SETTINGS ERROR:", error);
    for (const imageUrl of uploadedFiles) {
      await deleteUploadedImage(imageUrl);
    }
    return Response.json(
      {
        success: false,
        message: error.message || "Failed to save settings",
      },
      { status: 500 }
    );
  }
}