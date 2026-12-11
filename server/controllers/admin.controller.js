import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Admin from "../models/admin.model.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import {
  generateCsrfToken,
  signAdminToken,
} from "../middlewares/isAdmin.js";

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 12 * 60 * 60 * 1000,
    path: "/",
  };
};

const getCsrfCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 12 * 60 * 60 * 1000,
    path: "/",
  };
};

const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const adminLogin = async (req, res) => {
  try {
    const adminId =
      typeof req.body?.adminId === "string"
        ? req.body.adminId.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!adminId || !password) {
      return res
        .status(400)
        .json({ message: "Admin ID and password are required" });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database is not connected. Please configure MONGODB_URL.",
      });
    }

    const admin = await Admin.findOne({ adminId }).select("+passwordHash");
    if (!admin) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const csrfToken = generateCsrfToken();
    const token = signAdminToken(admin, csrfToken);

    res.cookie("admin_token", token, getCookieOptions());
    res.cookie("admin_csrf", csrfToken, getCsrfCookieOptions());

    return res.status(200).json({
      admin: {
        id: admin._id,
        adminId: admin.adminId,
        name: admin.name,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt,
      },
      csrfToken,
    });
  } catch (error) {
    console.error("adminLogin error:", error);
    return res.status(500).json({ message: "Admin login failed" });
  }
};

export const adminLogout = async (req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("admin_token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });
  res.clearCookie("admin_csrf", {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });

  return res.status(200).json({ message: "Admin logged out successfully" });
};

export const getAdminMe = async (req, res) => {
  return res.status(200).json({
    admin: {
      id: req.admin._id,
      adminId: req.admin.adminId,
      name: req.admin.name,
      role: req.admin.role,
      lastLoginAt: req.admin.lastLoginAt,
    },
    csrfToken: req.adminCsrf,
  });
};

export const getDashboardStats = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      activeUsers,
      totalInterviews,
      completedInterviews,
      scoreAgg,
      modeAgg,
      recentUsers,
      recentInterviews,
      interviewTrendAgg,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: { $ne: false } }),
      Interview.countDocuments(),
      Interview.countDocuments({ status: "completed" }),
      Interview.aggregate([
        { $match: { status: "completed" } },
        {
          $group: {
            _id: null,
            averageScore: { $avg: { $ifNull: ["$finalScore", 0] } },
          },
        },
      ]),
      Interview.aggregate([
        {
          $group: {
            _id: "$mode",
            count: { $sum: 1 },
          },
        },
      ]),
      User.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select("name email isActive createdAt"),
      Interview.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("userId", "name email")
        .select("userId role experience mode finalScore status createdAt"),
      Interview.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            interviews: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const interviewMap = new Map(
      interviewTrendAgg.map((item) => [item._id, item])
    );

    const dailyActivity = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const entry = interviewMap.get(key);
      dailyActivity.push({
        date: label,
        interviews: entry?.interviews || 0,
        completed: entry?.completed || 0,
      });
    }

    const modeCounts = { Technical: 0, HR: 0 };
    modeAgg.forEach((m) => {
      if (m._id === "Technical" || m._id === "HR") {
        modeCounts[m._id] = m.count;
      }
    });

    const averageScore = Number((scoreAgg[0]?.averageScore || 0).toFixed(1));

    return res.status(200).json({
      stats: {
        totalUsers,
        activeUsers,
        totalInterviews,
        completedInterviews,
        averageScore,
        technicalInterviews: modeCounts.Technical,
        hrInterviews: modeCounts.HR,
      },
      modeBreakdown: [
        { mode: "Technical", count: modeCounts.Technical },
        { mode: "HR", count: modeCounts.HR },
      ],
      recentUsers,
      recentInterviews,
      dailyActivity,
    });
  } catch (error) {
    console.error("getDashboardStats error:", error);
    return res
      .status(500)
      .json({ message: "Failed to load dashboard statistics" });
  }
};

export const getAdminUsers = async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status =
      typeof req.query.status === "string" ? req.query.status : "all";
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }
    if (status === "active") {
      filter.isActive = { $ne: false };
    } else if (status === "inactive") {
      filter.isActive = false;
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("name email photoURL isActive createdAt updatedAt"),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const interviewCounts = await Interview.aggregate([
      { $match: { userId: { $in: userIds } } },
      {
        $group: {
          _id: "$userId",
          totalInterviews: { $sum: 1 },
          completedInterviews: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(
      interviewCounts.map((c) => [String(c._id), c])
    );

    const enrichedUsers = users.map((u) => {
      const counts = countMap.get(String(u._id));
      return {
        ...u.toObject(),
        isActive: u.isActive !== false,
        totalInterviews: counts?.totalInterviews || 0,
        completedInterviews: counts?.completedInterviews || 0,
      };
    });

    return res.status(200).json({
      users: enrichedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("getAdminUsers error:", error);
    return res.status(500).json({ message: "Failed to load users" });
  }
};

export const getAdminUserDetail = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id).select("-__v");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const interviews = await Interview.find({ userId: id })
      .sort({ createdAt: -1 })
      .select("role experience mode finalScore status createdAt");

    return res.status(200).json({
      user: {
        ...user.toObject(),
        isActive: user.isActive !== false,
      },
      interviews,
    });
  } catch (error) {
    console.error("getAdminUserDetail error:", error);
    return res.status(500).json({ message: "Failed to load user details" });
  }
};

export const updateAdminUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (typeof req.body?.isActive !== "boolean") {
      return res
        .status(400)
        .json({ message: "isActive boolean field is required" });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { isActive: req.body.isActive } },
      { new: true }
    ).select("name email isActive createdAt");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: user.isActive
        ? "User activated successfully"
        : "User deactivated successfully",
      user,
    });
  } catch (error) {
    console.error("updateAdminUserStatus error:", error);
    return res.status(500).json({ message: "Failed to update user status" });
  }
};

export const deleteAdminUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await Promise.all([
      Interview.deleteMany({ userId: id }),
      User.findByIdAndDelete(id),
    ]);

    return res.status(200).json({
      message: "User and associated interviews deleted successfully",
    });
  } catch (error) {
    console.error("deleteAdminUser error:", error);
    return res.status(500).json({ message: "Failed to delete user" });
  }
};

export const getAdminInterviews = async (req, res) => {
  try {
    const { userId, mode, status, from, to, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const filter = {};

    if (userId && userId !== "all") {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: "Invalid userId filter" });
      }
      filter.userId = userId;
    }

    if (mode && mode !== "all") {
      if (!["HR", "Technical"].includes(mode)) {
        return res.status(400).json({ message: "Invalid mode filter" });
      }
      filter.mode = mode;
    }

    if (status && status !== "all") {
      if (!["completed", "Incompleted"].includes(status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (from || to) {
      filter.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        if (!Number.isNaN(fromDate.getTime())) {
          filter.createdAt.$gte = fromDate;
        }
      }
      if (to) {
        const toDate = new Date(to);
        if (!Number.isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = toDate;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }

    if (typeof search === "string" && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      }).select("_id");
      const matchingIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { role: regex },
        { experience: regex },
        ...(matchingIds.length ? [{ userId: { $in: matchingIds } }] : []),
      ];
    }

    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("userId", "name email isActive")
        .select("userId role experience mode finalScore status createdAt questions"),
      Interview.countDocuments(filter),
    ]);

    const formatted = interviews.map((item) => ({
      _id: item._id,
      user: item.userId || null,
      role: item.role,
      experience: item.experience,
      mode: item.mode,
      finalScore: Number((item.finalScore || 0).toFixed(1)),
      status: item.status,
      questionCount: item.questions?.length || 0,
      createdAt: item.createdAt,
    }));

    return res.status(200).json({
      interviews: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("getAdminInterviews error:", error);
    return res.status(500).json({ message: "Failed to load interviews" });
  }
};

export const getAdminInterviewDetail = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid interview ID" });
    }

    const interview = await Interview.findById(id).populate(
      "userId",
      "name email isActive"
    );

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const totalQuestions = interview.questions.length;
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });

    return res.status(200).json({
      _id: interview._id,
      user: interview.userId || null,
      role: interview.role,
      experience: interview.experience,
      mode: interview.mode,
      status: interview.status,
      resumeUrl: interview.resumeUrl || "",
      createdAt: interview.createdAt,
      finalScore: Number((interview.finalScore || 0).toFixed(1)),
      confidence: totalQuestions
        ? Number((totalConfidence / totalQuestions).toFixed(1))
        : 0,
      communication: totalQuestions
        ? Number((totalCommunication / totalQuestions).toFixed(1))
        : 0,
      correctness: totalQuestions
        ? Number((totalCorrectness / totalQuestions).toFixed(1))
        : 0,
      questions: interview.questions,
    });
  } catch (error) {
    console.error("getAdminInterviewDetail error:", error);
    return res
      .status(500)
      .json({ message: "Failed to load interview report" });
  }
};
