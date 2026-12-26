import axios from "axios";
import env from "../config/env.js";
import AppError from "../utils/AppError.js";

/**
 * Thin HTTP client for the Python FastAPI AI microservice. The AI service is
 * never exposed to the frontend — only the backend calls it, authenticated by
 * a shared internal token.
 */
const client = axios.create({
  baseURL: env.ai.url,
  timeout: env.ai.timeoutMs,
  headers: {
    "Content-Type": "application/json",
    ...(env.ai.token ? { "X-Internal-Token": env.ai.token } : {}),
  },
});

function wrapError(err, endpoint) {
  if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND") {
    return new AppError(`AI service unreachable (${endpoint}). Is ai-service running?`, 503);
  }
  if (err.code === "ECONNABORTED") {
    return new AppError(`AI service timed out (${endpoint})`, 504);
  }
  const upstream = err.response?.data?.detail || err.response?.data?.message || err.message;
  return new AppError(`AI service error (${endpoint}): ${upstream}`, err.response?.status || 502);
}

/** Extracts structured attributes (and OCR) from free text via Gemini. */
export async function extractAttributes(payload) {
  try {
    const { data } = await client.post("/extract/attributes", payload);
    return data;
  } catch (err) {
    throw wrapError(err, "/extract/attributes");
  }
}

/** Generates a 384-d semantic text embedding. */
export async function embedText(text) {
  try {
    const { data } = await client.post("/embeddings/text", { text });
    return data.embedding;
  } catch (err) {
    throw wrapError(err, "/embeddings/text");
  }
}

/** Generates a 512-d CLIP image embedding from an image URL. */
export async function embedImage(imageUrl) {
  try {
    const { data } = await client.post("/embeddings/image", { image_url: imageUrl });
    return data.embedding;
  } catch (err) {
    throw wrapError(err, "/embeddings/image");
  }
}

/**
 * Scores and ranks a batch of candidate items against the source item.
 * The authoritative hybrid-scoring service lives in the AI microservice so
 * there is a single implementation of the formula.
 */
export async function rank(payload) {
  try {
    const { data } = await client.post("/matching/rank", payload);
    return data;
  } catch (err) {
    throw wrapError(err, "/matching/rank");
  }
}

/** Optional Gemini image-to-image visual comparison of the top candidates. */
export async function visualCompare(payload) {
  try {
    const { data } = await client.post("/matching/visual-compare", payload);
    return data;
  } catch (err) {
    throw wrapError(err, "/matching/visual-compare");
  }
}

export async function health() {
  try {
    const { data } = await client.get("/health");
    return data;
  } catch (err) {
    throw wrapError(err, "/health");
  }
}

export default { extractAttributes, embedText, embedImage, rank, visualCompare, health };
