import Item from "../models/Item.js";
import Match from "../models/Match.js";
import * as ai from "./aiClient.js";
import * as vector from "./vectorSearch.js";
import { createNotificationsForItemMatch } from "./notificationService.js";
import AppError from "../utils/AppError.js";

const STRONG_MATCH_THRESHOLD = 55;

/** Deterministic key so a given lost/found pair is only ever scored once. */
export function pairKey(lostId, foundId) {
  return `${String(lostId)}__${String(foundId)}`;
}

function toSourcePayload(item) {
  return {
    id: String(item._id),
    type: item.type,
    title: item.title,
    description: item.description,
    category: item.category,
    brand: item.brand,
    color: item.color,
    shape: item.shape,
    distinguishing_marks: item.distinguishingMarks,
    location: item.location,
    building: item.building,
    date: item.date ? new Date(item.date).toISOString() : null,
    ai_attributes: item.ai?.attributes || {},
    ocr_text: item.ai?.ocrText || "",
    has_image: (item.images || []).length > 0,
  };
}

function toCandidatePayload(item) {
  return {
    ...toSourcePayload(item),
    text_similarity_hint: undefined,
  };
}

/**
 * Orchestrates retrieval + scoring for a newly created/updated item and
 * persists the resulting Match documents. Safe to call repeatedly: pairs are
 * de-duplicated and only improved scores overwrite existing ones.
 *
 * @param {import('mongoose').Document} item  A saved Item document.
 * @returns {Promise<{created:number, updated:number, matches:Array}>}
 */
export async function runMatchingForItem(item) {
  // Re-load with vector fields (they are select:false by default).
  const source = await Item.findById(item._id).select("+textEmbedding +imageEmbedding");
  if (!source) throw new AppError("Item not found for matching", 404);

  const oppositeType = source.type === "lost" ? "found" : "lost";
  const candidateMap = new Map();

  // ---- Retrieval (any modality available) ----
  if (Array.isArray(source.textEmbedding) && source.textEmbedding.length) {
    const rows = await vector.findTextCandidates(source.textEmbedding, oppositeType);
    for (const r of rows) candidateMap.set(String(r.item._id), { item: r.item, textHint: r.similarity });
  }
  if (Array.isArray(source.imageEmbedding) && source.imageEmbedding.length) {
    const rows = await vector.findImageCandidates(source.imageEmbedding, oppositeType);
    for (const r of rows) {
      const key = String(r.item._id);
      const prev = candidateMap.get(key) || { item: r.item };
      prev.imageHint = r.similarity;
      candidateMap.set(key, prev);
    }
  }

  if (candidateMap.size === 0) return { created: 0, updated: 0, matches: [] };

  // ---- Load candidate vectors for the scoring service ----
  const candidateIds = [...candidateMap.keys()];
  const fullCandidates = await Item.find({ _id: { $in: candidateIds } }).select(
    "+textEmbedding +imageEmbedding"
  );

  const candidatesPayload = fullCandidates.map((c) => ({
    ...toCandidatePayload(c),
    text_embedding: c.textEmbedding || null,
    image_embedding: c.imageEmbedding || null,
  }));

  // ---- Score via the AI microservice (single source of truth) ----
  const ranked = await ai.rank({
    source: {
      ...toSourcePayload(source),
      text_embedding: source.textEmbedding || null,
      image_embedding: source.imageEmbedding || null,
    },
    candidates: candidatesPayload,
  });

  let created = 0;
  let updated = 0;
  const savedMatches = [];

  for (const result of ranked.matches || []) {
    if (result.score < 1) continue;

    const sourceIsLost = source.type === "lost";
    const lostItem = sourceIsLost ? source._id : result.item_id;
    const foundItem = sourceIsLost ? result.item_id : source._id;
    const key = pairKey(lostItem, foundItem);

    const payload = {
      lostItem,
      foundItem,
      score: result.score,
      textScore: result.text_score ?? 0,
      imageScore: result.image_score ?? 0,
      attributeScore: result.attribute_score ?? 0,
      breakdown: result.breakdown || {},
      matchedAttributes: result.matched_attributes || [],
      reason: result.reason || "",
      pairKey: key,
    };

    const existing = await Match.findOne({ pairKey: key });
    if (existing) {
      // Keep the highest-confidence evaluation for a pair.
      if (result.score > existing.score) {
        Object.assign(existing, payload);
        await existing.save();
        updated += 1;
        savedMatches.push(existing);
      }
    } else {
      const doc = await Match.create(payload);
      created += 1;
      savedMatches.push(doc);
    }
  }

  // ---- Status + notifications ----
  const strong = savedMatches.filter((m) => m.score >= STRONG_MATCH_THRESHOLD);
  if (strong.length > 0) {
    await Item.updateOne({ _id: source._id }, { $set: { status: "matched" } });
    await createNotificationsForItemMatch(source, strong);
  }

  return { created, updated, matches: savedMatches };
}

export default { runMatchingForItem, pairKey, STRONG_MATCH_THRESHOLD };
