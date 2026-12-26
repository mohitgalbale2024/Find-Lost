import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod;

/** Boots an ephemeral in-memory MongoDB and connects Mongoose to it. */
export async function connectDatabase() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  return mongoose.connection;
}

/** Removes every document so each test starts from a clean slate. */
export async function clearDatabase() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

/** Drops the database, disconnects and stops the in-memory server. */
export async function disconnectDatabase() {
  if (!mongod) return;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongod.stop();
  mongod = undefined;
}

/**
 * Registers the outbound-integration mocks that every test file needs so that
 * no network calls to Cloudinary or the AI microservice ever happen.
 * Must be called (via jest.unstable_mockModule) BEFORE importing the app.
 *
 * NOTE: jest.unstable_mockModule resolves module specifiers relative to the
 * *test file* that triggers the call, so paths here are written for a test file
 * located directly in tests/ (i.e. ../src/...).
 */
export function externalServiceMocks(jest) {
  jest.unstable_mockModule("../src/services/cloudinaryService.js", () => ({
    uploadBuffer: jest.fn(async () => ({ url: "https://cdn.test/img.jpg", publicId: "test" })),
    uploadMany: jest.fn(async (files = []) =>
      files.map((_f, i) => ({ url: `https://cdn.test/${i}.jpg`, publicId: `test-${i}` }))
    ),
    destroyImage: jest.fn(async () => {}),
    isConfigured: () => true,
    default: {},
  }));

  // The AI pipeline runs out-of-band (setImmediate); stub it so tests never
  // wait on embeddings, Gemini or the FastAPI service.
  jest.unstable_mockModule("../src/services/itemPipeline.js", () => ({
    runItemAiPipeline: jest.fn(async () => ({ ok: true, matches: 0 })),
    default: {},
  }));

  // Disable rate limiting so repeated auth requests inside a suite never 429.
  jest.unstable_mockModule("../src/middleware/rateLimit.js", () => {
    const pass = (_req, _res, next) => next();
    return {
      apiLimiter: pass,
      authLimiter: pass,
      aiLimiter: pass,
      default: { apiLimiter: pass, authLimiter: pass, aiLimiter: pass },
    };
  });
}
