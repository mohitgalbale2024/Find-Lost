import Item from "../models/Item.js";
import env from "../config/env.js";
import { cosineSimilarity } from "../utils/vectorMath.js";

/**
 * MongoDB Atlas Vector Search retrieval.
 *
 * Two retrieval paths are supported:
 *  1. Atlas `$vectorSearch` aggregation (production) using a configured index.
 *  2. A bounded in-memory cosine scan (local dev / Atlas-unavailable), which
 *     keeps the pipeline functional without a real vector index.
 *
 * The caller receives normalised candidates: { item, similarity }.
 */

function basePipelineFilter(oppositeType, extra = {}) {
  const filter = { type: oppositeType, status: { $in: ["open", "matched"] }, ...extra };
  return filter;
}

async function atlasVectorSearch({ path, index, embedding, filter, limit }) {
  return Item.aggregate([
    {
      $vectorSearch: {
        index,
        path,
        queryVector: embedding,
        numCandidates: Math.max(env.atlas.numCandidates, limit * 10),
        limit,
        filter,
      },
    },
    {
      $project: {
        score: { $meta: "vectorSearchScore" },
        doc: "$$ROOT",
      },
    },
  ]);
}

/**
 * Fallback used when Atlas Vector Search is unavailable. Loads a bounded set
 * of opposite-type items (with vectors) and ranks them by cosine similarity.
 */
async function inMemorySearch({ path, embedding, filter, limit }) {
  const docs = await Item.find(filter)
    .select(`+${path} title description category color brand shape distinguishingMarks location building date images status type reporter ai createdAt`)
    .limit(env.atlas.numCandidates)
    .lean();

  const scored = [];
  for (const doc of docs) {
    const vec = doc[path];
    if (!Array.isArray(vec) || vec.length !== embedding.length) continue;
    scored.push({ score: cosineSimilarity(embedding, vec), doc });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

/**
 * Retrieve semantically similar opposite-type items by text embedding.
 * @returns {Promise<Array<{item:object, similarity:number}>>}
 */
export async function findTextCandidates(embedding, oppositeType, { limit = 20, extraFilter = {} } = {}) {
  if (!Array.isArray(embedding) || embedding.length !== env.atlas.vectorDimText) return [];
  return runSearch({
    path: "textEmbedding",
    index: env.atlas.textIndex,
    embedding,
    oppositeType,
    limit,
    extraFilter,
  });
}

/**
 * Retrieve visually similar opposite-type items by CLIP image embedding.
 */
export async function findImageCandidates(embedding, oppositeType, { limit = 20, extraFilter = {} } = {}) {
  if (!Array.isArray(embedding) || embedding.length !== env.atlas.vectorDimImage) return [];
  return runSearch({
    path: "imageEmbedding",
    index: env.atlas.imageIndex,
    embedding,
    oppositeType,
    limit,
    extraFilter,
  });
}

async function runSearch({ path, index, embedding, oppositeType, limit, extraFilter }) {
  const filter = basePipelineFilter(oppositeType, {
    // Only compare against documents that actually carry a vector.
    [`${path}`]: { $exists: true, $ne: null },
    ...extraFilter,
  });

  try {
    const rows = await atlasVectorSearch({ path, index, embedding, filter, limit });
    return rows.map((r) => ({ item: r.doc, similarity: r.score }));
  } catch (err) {
    // Atlas index missing / not supported → fall back to the in-memory scan.
    if (process.env.NODE_ENV !== "test") {
      console.warn(`[vector] $vectorSearch failed (${path}), using fallback scan: ${err.message}`);
    }
    const rows = await inMemorySearch({ path, embedding, filter, limit });
    return rows.map((r) => ({ item: r.doc, similarity: r.score }));
  }
}

export default { findTextCandidates, findImageCandidates };
