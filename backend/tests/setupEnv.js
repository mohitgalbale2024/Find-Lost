/**
 * Runs before any test module (and therefore before src/config/env.js is
 * imported), so the app boots with deterministic, test-only configuration.
 * No real Atlas cluster, Cloudinary account or AI service is required.
 */
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-do-not-use-in-production";
process.env.JWT_EXPIRES_IN = "1h";
process.env.CLIENT_ORIGINS = "http://localhost:5173";
// Placeholder only — tests connect to an in-memory MongoDB instead.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/find_lost_ai_test";
process.env.AI_SERVICE_TOKEN = "test-internal-token";
process.env.AI_SERVICE_URL = "http://127.0.0.1:8000";
