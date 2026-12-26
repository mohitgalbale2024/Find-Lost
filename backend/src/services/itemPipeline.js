import Item from "../models/Item.js";
import * as embedding from "./embeddingService.js";
import { runMatchingForItem } from "./matchingEngine.js";

/**
 * Full AI pipeline for a newly created or updated item:
 *  1. Gemini attribute extraction (best-effort).
 *  2. Text + image embedding generation.
 *  3. Candidate retrieval + hybrid matching + match persistence.
 *
 * Runs out-of-band from the HTTP request. Failures are logged, never thrown,
 * so a flaky AI service can never break item reporting.
 */
export async function runItemAiPipeline(itemId) {
  const item = await Item.findById(itemId).select("+textEmbedding +imageEmbedding");
  if (!item) return { ok: false, reason: "item-not-found" };

  const result = { ok: true, extraction: false, text: false, image: false, matches: 0, errors: [] };

  // 1. Attribute extraction (non-fatal)
  try {
    const extracted = await embedding.extractItemAttributes(item);
    item.ai = item.ai || {};
    item.ai.attributes = extracted.attributes;
    item.ai.ocrText = extracted.ocr_text;
    item.ai.visionSummary = extracted.vision_summary;
    item.ai.processedAt = new Date();
    await item.save();
    result.extraction = true;
  } catch (err) {
    result.errors.push(`extraction: ${err.message}`);
  }

  // 2. Embeddings
  try {
    const embReport = await embedding.generateAndStoreEmbeddings(item);
    result.text = embReport.text;
    result.image = embReport.image;
    result.errors.push(...embReport.errors);
  } catch (err) {
    result.errors.push(`embeddings: ${err.message}`);
  }

  // 3. Matching (only if at least one vector exists)
  if (result.text || result.image) {
    try {
      const matchReport = await runMatchingForItem(item);
      result.matches = matchReport.created + matchReport.updated;
    } catch (err) {
      result.errors.push(`matching: ${err.message}`);
      result.ok = false;
    }
  } else {
    result.ok = false;
    result.reason = "no-embeddings";
  }

  if (result.errors.length) {
    console.warn(`[pipeline] item ${itemId} finished with warnings:`, result.errors.join("; "));
  }
  return result;
}

export default { runItemAiPipeline };
