import jwt from "jsonwebtoken";

const genToken = (id) => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET is not configured in environment variables");
  }

  return jwt.sign({ id: String(id) }, secret, { expiresIn: "7d" });
};

export default genToken;
