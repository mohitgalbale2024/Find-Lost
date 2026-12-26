import Item from "../models/Item.js";
import * as ai from "./aiClient.js";
import env from "../config/env.js";

const EMBEDDING_VERSION = "v1";

/**
 * Builds the canonical text used for semantic embedding. Mirrors the ordering
 * used by the original scoring engine: title, category, color, brand, marks,
 * then the full user description.
 */
export function buildEmbeddingText(item) {
  return [
    item.title,
    item.category,
    item.color,
    item.brand,
    item.shape,
    item.distinguishingMarks,
    item.description,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

/**
 * Runs Gemini attribute extraction for an item. Failures are non-fatal — the
 * original user data is always preserved.
 */
export async function extractItemAttributes(item) {
  const payload = {
    title: item.title,
    description: item.description,
    category: item.category,
    brand: item.brand,
    color: item.color,
    shape: item.shape,
    distinguishing_marks: item.distinguishingMarks,
    image_urls: (item.images || []).map((i) => i.url),
  };

  const result = await ai.extractAttributes(payload);
  return {
    attributes: result.attributes || {},
    ocr_text: result.ocr_text || "",
    vision_summary: result.vision_summary || "",
  };
}

/**
 * Generates and persists text + image embeddings for an item. Individual
 * modalities fail independently so a partial success is still useful.
 * Returns a report describing what succeeded.
 */
export async function generateAndStoreEmbeddings(item) {
  const report = { text: false, image: false, errors: [] };

  // ---- Text embedding ----
  try {
    const text = buildEmbeddingText(item);
    if (text) {
      item.textEmbedding = await ai.embedText(text);
      report.text = true;
    }
  } catch (err) {
    report.errors.push(`text: ${err.message}`);
  }

  // ---- Image embedding (first image only, by design) ----
  const firstImage = (item.images || [])[0];
  if (firstImage?.url) {
    try {
      item.imageEmbedding = await ai.embedImage(firstImage.url);
      report.image = true;
    } catch (err) {
      report.errors.push(`image: ${err.message}`);
    }
  }

  item.ai = item.ai || {};
  item.ai.embeddedAt = new Date();
  item.ai.embeddingVersion = EMBEDDING_VERSION;
  item.ai.embeddingFailed = !report.text && !report.image;

  await item.save();
  return report;
}

/** Dimension guards so we never send malformed vectors to Atlas. */
export function vectorDims() {
  return { text: env.atlas.vectorDimText, image: env.atlas.vectorDimImage };
}

export default {
  buildEmbeddingText,
  extractItemAttributes,
  generateAndStoreEmbeddings,
  vectorDims,
};
