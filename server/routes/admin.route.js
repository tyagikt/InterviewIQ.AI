import express from "express";
import rateLimit from "express-rate-limit";
import { isAdmin } from "../middlewares/isAdmin.js";
import {
  adminLogin,
  adminLogout,
  deleteAdminUser,
  getAdminInterviewDetail,
  getAdminInterviews,
  getAdminMe,
  getAdminUserDetail,
  getAdminUsers,
  getDashboardStats,
  updateAdminUserStatus,
} from "../controllers/admin.controller.js";

const adminRouter = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many failed admin login attempts. Please try again in 15 minutes.",
  },
});

adminRouter.post("/login", adminLoginLimiter, adminLogin);
adminRouter.post("/logout", isAdmin, adminLogout);
adminRouter.get("/me", isAdmin, getAdminMe);

adminRouter.get("/dashboard", isAdmin, getDashboardStats);

adminRouter.get("/users", isAdmin, getAdminUsers);
adminRouter.get("/users/:id", isAdmin, getAdminUserDetail);
adminRouter.patch("/users/:id/status", isAdmin, updateAdminUserStatus);
adminRouter.delete("/users/:id", isAdmin, deleteAdminUser);

adminRouter.get("/interviews", isAdmin, getAdminInterviews);
adminRouter.get("/interviews/:id", isAdmin, getAdminInterviewDetail);

export default adminRouter;
