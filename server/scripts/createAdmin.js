import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import connectDb from "../config/connectDb.js";
import Admin from "../models/admin.model.js";

dotenv.config();

async function resolveCredentials() {
  let adminId = process.env.ADMIN_ID?.trim().toLowerCase() || "";
  let password = process.env.ADMIN_PASSWORD || "";
  let name = process.env.ADMIN_NAME?.trim() || "Administrator";

  if ((!adminId || !password) && process.stdin.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!adminId) {
        adminId = (await rl.question("Enter Admin ID (min 3 chars): "))
          .trim()
          .toLowerCase();
      }
      if (!password) {
        password = await rl.question("Enter Admin Password (min 8 chars): ");
      }
      const customName = await rl.question(
        `Enter Admin Display Name [${name}]: `
      );
      if (customName.trim()) {
        name = customName.trim();
      }
    } finally {
      rl.close();
    }
  }

  return { adminId, password, name };
}

async function main() {
  const replaceExisting = process.argv.includes("--replace");

  const connected = await connectDb();
  if (!connected) {
    console.error(
      "Cannot create admin: MongoDB connection failed. Check MONGODB_URL in server/.env."
    );
    process.exit(1);
  }

  try {
    const { adminId, password, name } = await resolveCredentials();

    if (!adminId || adminId.length < 3) {
      console.error("ADMIN_ID must be at least 3 characters.");
      process.exit(1);
    }

    if (!password || password.length < 8) {
      console.error("ADMIN_PASSWORD must be at least 8 characters.");
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const existingCount = await Admin.countDocuments();
    const sameAdmin = await Admin.findOne({ adminId });

    if (existingCount > 0 && !sameAdmin && !replaceExisting) {
      console.error(
        "An administrator already exists. Only one administrator is permitted. Pass --replace to replace the existing administrator."
      );
      process.exit(1);
    }

    if (existingCount > 0 && !sameAdmin && replaceExisting) {
      await Admin.deleteMany({});
    }

    if (sameAdmin) {
      sameAdmin.passwordHash = passwordHash;
      sameAdmin.name = name;
      await sameAdmin.save();
      console.log(`Administrator '${adminId}' password updated successfully.`);
    } else {
      await Admin.create({
        adminId,
        passwordHash,
        name,
        role: "superadmin",
      });
      console.log(`Administrator '${adminId}' created successfully.`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error("Admin setup failed:", err.message);
  process.exit(1);
});
