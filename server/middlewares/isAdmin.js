import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Admin from "../models/admin.model.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function getAdminJwtSecret() {
  const adminSecret = process.env.ADMIN_JWT_SECRET?.trim();
  if (adminSecret) return adminSecret;

  const baseSecret = process.env.JWT_SECRET?.trim();
  if (baseSecret) return `${baseSecret}_admin_scope`;

  throw new Error("ADMIN_JWT_SECRET or JWT_SECRET must be configured");
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function signAdminToken(admin, csrfToken) {
  return jwt.sign(
    {
      id: String(admin._id),
      adminId: admin.adminId,
      role: "admin",
      scope: "admin",
      csrf: csrfToken,
    },
    getAdminJwtSecret(),
    { expiresIn: "12h" }
  );
}

function timingSafeMatch(a, b) {
  if (!a || !b || typeof a !== "string" || typeof b !== "string") {
    return false;
  }
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export const isAdmin = async (req, res, next) => {
  try {
    const token = req.cookies?.admin_token;
    if (!token) {
      return res.status(401).json({ message: "Admin authentication required" });
    }

    const decoded = jwt.verify(token, getAdminJwtSecret());

    if (
      !decoded ||
      decoded.scope !== "admin" ||
      decoded.role !== "admin" ||
      !decoded.id
    ) {
      return res.status(403).json({ message: "Forbidden: Admin access only" });
    }

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const headerCsrf = req.headers["x-csrf-token"];
      if (!timingSafeMatch(headerCsrf, decoded.csrf)) {
        return res.status(403).json({ message: "Invalid or missing CSRF token" });
      }
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database is not connected. Please configure MONGODB_URL.",
      });
    }

    const admin = await Admin.findById(decoded.id).select(
      "_id adminId name role lastLoginAt"
    );

    if (!admin) {
      return res.status(401).json({ message: "Admin account not found" });
    }

    req.admin = admin;
    req.adminCsrf = decoded.csrf;
    return next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res
        .status(401)
        .json({ message: "Admin session expired or invalid" });
    }
    console.error("isAdmin middleware error:", error.message);
    return res.status(500).json({ message: "Admin authentication failed" });
  }
};
