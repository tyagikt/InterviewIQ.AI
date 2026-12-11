import mongoose from "mongoose";

const connectDb = async () => {
  const mongoUrl = process.env.MONGODB_URL?.trim();

  if (
    !mongoUrl ||
    mongoUrl.includes("<KHUSHI>") ||
    mongoUrl.includes("<db_username>") ||
    mongoUrl.includes("<password>") ||
    mongoUrl.includes("<db_password>")
  ) {
    console.warn(
      "[MongoDB] MONGODB_URL is missing or contains a placeholder password. Database connection skipped."
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error(`[MongoDB] Connection Error: ${error.message}`);
    return false;
  }
};

export default connectDb;
