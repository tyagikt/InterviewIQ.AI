import mongoose from "mongoose";
import genToken from "../config/token.js";
import { verifyFirebaseIdToken } from "../config/firebaseAdmin.js";
import User from "../models/user.model.js";

const isProd = process.env.NODE_ENV === "production";

export const googleAuth = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const idToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : req.body?.idToken;

    if (!idToken) {
      return res
        .status(401)
        .json({ message: "Firebase ID token is required" });
    }

    const decodedToken = await verifyFirebaseIdToken(idToken);
    const verifiedEmail = decodedToken.email?.toLowerCase()?.trim();

    if (!verifiedEmail) {
      return res
        .status(400)
        .json({ message: "Verified email not found in Firebase token" });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message:
          "MongoDB database is not connected. Please set a valid MONGODB_URL in server/.env.",
      });
    }

    const verifiedName =
      decodedToken.name?.trim() ||
      req.body?.name?.trim() ||
      verifiedEmail.split("@")[0];
    const verifiedPhoto = decodedToken.picture || req.body?.photoURL || "";

    let user = await User.findOne({ email: verifiedEmail });

    if (!user) {
      user = await User.create({
        name: verifiedName,
        email: verifiedEmail,
        firebaseUid: decodedToken.uid,
        photoURL: verifiedPhoto,
      });
    } else {
      if (user.isActive === false) {
        return res.status(403).json({
          message: "Your account has been deactivated by an administrator.",
        });
      }
      let dirty = false;
      if (!user.firebaseUid && decodedToken.uid) {
        user.firebaseUid = decodedToken.uid;
        dirty = true;
      }
      if (verifiedPhoto && user.photoURL !== verifiedPhoto) {
        user.photoURL = verifiedPhoto;
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    }

    const token = genToken(user._id);

    res.cookie("token", token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      token,
      user,
    });
  } catch (error) {
    console.error("Google auth error:", error.code || "no-code", error.message);
    if (error.statusCode === 503) {
      return res.status(503).json({ message: error.message });
    }
    if (
      error.code?.startsWith("auth/") ||
      error.message?.includes("Firebase ID token")
    ) {
      return res.status(401).json({ message: "Invalid or expired Firebase token" });
    }
    return res.status(500).json({
      message: "Authentication failed. Please try again.",
    });
  }
};

export const logOut = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
    });

    return res.status(200).json({
      message: "Logout Successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: `Logout error ${error.message}`,
    });
  }
};
