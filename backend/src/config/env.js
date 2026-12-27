import dotenv from "dotenv";

dotenv.config();

/**
 * Centralised, validated environment configuration.
 * Fails fast in production when required secrets are missing.
 * CLIENT_ORIGINS and AI_SERVICE_URL are included so the localhost fallbacks
 * below can never be used silently in a production deployment.
 */
const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_ORIGINS", "AI_SERVICE_URL"];

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  clientOrigins: (process.env.CLIENT_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  mongoUri: process.env.MONGODB_URI,
  atlas: {
    textIndex: process.env.ATLAS_TEXT_INDEX || "item_text_vector",
    imageIndex: process.env.ATLAS_IMAGE_INDEX || "item_image_vector",
    vectorDimText: Number(process.env.VECTOR_DIM_TEXT || 384),
    vectorDimImage: Number(process.env.VECTOR_DIM_IMAGE || 512),
    numCandidates: Number(process.env.VECTOR_NUM_CANDIDATES || 200),
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || "find-lost-ai",
    maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB || 5),
  },

  ai: {
    url: process.env.AI_SERVICE_URL || "http://localhost:8000",
    token: process.env.AI_SERVICE_TOKEN || "",
    timeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS || 30000),
  },

  match: {
    weightText: Number(process.env.MATCH_W_TEXT || 0.6),
    weightImage: Number(process.env.MATCH_W_IMAGE || 0.4),
  },
};

export function assertEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length > 0 && env.nodeEnv === "production") {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  return env;
}

export default env;
