import jwt from "jsonwebtoken";

const isAuth = async (req, res, next) => {
  try {
    let token = null;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ message: "Authentication token required" });
    }

    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
      return res.status(500).json({ message: "Server JWT configuration error" });
    }

    const decoded = jwt.verify(token, secret);
    const userId = decoded?.id || decoded?.userId;

    if (!userId) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    req.userId = userId;
    return next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError"
    ) {
      return res.status(401).json({ message: "Session expired or invalid token" });
    }
    return res.status(500).json({ message: "Authentication check failed" });
  }
};

export default isAuth;
