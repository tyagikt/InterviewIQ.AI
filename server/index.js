import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import multer from "multer";

import connectDb from "./config/connectDb.js";
import { initFirebaseAdmin, isFirebaseAdminReady } from "./config/firebaseAdmin.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import adminRouter from "./routes/admin.route.js";
import voiceRouter from "./routes/voice.route.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    process.env.CLIENT_URL,
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : []),
  ]
    .map((origin) => origin?.trim().replace(/\/$/, ""))
    .filter(Boolean)
);

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, server-to-server, mobile apps)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
    exposedHeaders: [
      "X-Voice-Provider",
      "X-Voice-Used",
      "X-Detected-Mode",
      "X-Voice-Cached",
    ],
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  skip: (req) => req.path.startsWith("/voice"),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts, please try again later." },
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "InterviewIQ.AI Backend is running" });
});

app.get("/api/health", (req, res) => {
  const dbStates = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  res.json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    database: dbStates[mongoose.connection.readyState] || "unknown",
    firebaseAdmin: isFirebaseAdminReady() ? "configured" : "not_configured",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/admin", adminRouter);
app.use("/api/voice", voiceRouter);

app.use((req, res) => {
  res.status(404).json({ message: "API route not found" });
});

// Global error handler (including Multer and CORS errors)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ message: "File is too large. Maximum size is 5MB." });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err.message?.includes("not allowed by CORS")) {
    return res.status(403).json({ message: err.message });
  }

  console.error("Unhandled Server Error:", err);
  return res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  initFirebaseAdmin();
  connectDb();
});
