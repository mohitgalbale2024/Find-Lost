import mongoose from "mongoose";
import env from "./env.js";

/**
 * Connect to MongoDB Atlas. Mongoose buffers commands until the connection
 * is ready, so callers can proceed to register routes immediately.
 */
export async function connectDB() {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => {
    console.log("[db] MongoDB connected");
  });
  mongoose.connection.on("error", (err) => {
    console.error("[db] MongoDB connection error:", err.message);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("[db] MongoDB disconnected");
  });

  if (!env.mongoUri) {
    console.warn(
      "[db] MONGODB_URI is not set. Skipping database connection (development only)."
    );
    return null;
  }

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.connection.close();
}

export default connectDB;
