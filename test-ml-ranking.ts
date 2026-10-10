import { UnifiedMatch } from './lib/ai';
import * as fs from 'fs';

export interface MLFeatures {
  text_score: number;
  has_text: number;
  image_score: number;
  has_image: number;
  category_match: number;
  color_match: number;
  building_match: number;
}

export function extractRankingFeatures(sourceItem: any, candidateItem: any, unifiedMatch: UnifiedMatch): MLFeatures {
  const textScore = unifiedMatch.textScore ?? 0.0;
  const hasText = unifiedMatch.textScore !== undefined ? 1 : 0;
  
  const imageScore = unifiedMatch.imageScore ?? 0.0;
  const hasImage = unifiedMatch.imageScore !== undefined ? 1 : 0;

  const categoryMatch = (sourceItem.category && candidateItem.category && sourceItem.category === candidateItem.category) ? 1 : 0;
  const colorMatch = (sourceItem.color && candidateItem.color && sourceItem.color === candidateItem.color) ? 1 : 0;
  const buildingMatch = (sourceItem.building && candidateItem.building && sourceItem.building === candidateItem.building) ? 1 : 0;

  return {
    text_score: textScore,
    has_text: hasText,
    image_score: imageScore,
    has_image: hasImage,
    category_match: categoryMatch,
    color_match: colorMatch,
    building_match: buildingMatch
  };
}

export function baselinePredict(features: MLFeatures): number {
  if (features.has_text && features.has_image) {
    return 0.60 * features.text_score + 0.40 * features.image_score;
  } else if (features.has_text) {
    return features.text_score;
  } else if (features.has_image) {
    return features.image_score;
  }
  return 0.0;
}

// ---------------------------------------------------------
// Metrics
// ---------------------------------------------------------

export function calculateMRR(rankedIds: any[], relevantIds: Set<any>): number {
  if (relevantIds.size === 0 || rankedIds.length === 0) return 0.0;
  for (let i = 0; i < rankedIds.length; i++) {
    if (relevantIds.has(rankedIds[i])) {
      return 1.0 / (i + 1);
    }
  }
  return 0.0;
}

export function calculatePrecisionAtK(rankedIds: any[], relevantIds: Set<any>, k: number): number {
  if (k <= 0) return 0.0;
  const topK = rankedIds.slice(0, k);
  let relevantCount = 0;
  for (const id of topK) {
    if (relevantIds.has(id)) {
      relevantCount++;
    }
  }
  return topK.length > 0 ? relevantCount / topK.length : 0.0;
}

export function calculateRecallAtK(rankedIds: any[], relevantIds: Set<any>, k: number): number {
  if (relevantIds.size === 0) return 0.0;
  const topK = rankedIds.slice(0, k);
  let relevantCount = 0;
  for (const id of topK) {
    if (relevantIds.has(id)) {
      relevantCount++;
    }
  }
  return relevantCount / relevantIds.size;
}

// ---------------------------------------------------------
// Evaluation Pipeline
// ---------------------------------------------------------

interface EvaluationQuery {
  queryId: any;
  sourceItem: any;
  relevantCandidateIds: any[];
  uncertainCandidateIds?: any[];
  candidates: {
    item: any;
    unifiedMatch: UnifiedMatch;
  }[];
}

function evaluateQueries(queries: EvaluationQuery[]) {
  let totalMRR = 0;
  let totalP3 = 0;
  let totalR3 = 0;
  let validQueries = 0;

  for (const q of queries) {
    const relevantIds = new Set(q.relevantCandidateIds);
    if (relevantIds.size === 0) {
      continue;
    }

    const uncertainIds = new Set(q.uncertainCandidateIds || []);

    validQueries++;

    const candidateMap = new Map();
    for (const c of q.candidates) {
      if (!candidateMap.has(c.item.id)) {
        // Skip uncertain candidates entirely to prevent penalizing models
        if (!uncertainIds.has(c.item.id)) {
          candidateMap.set(c.item.id, c);
        }
      }
    }

    const uniqueCandidates = Array.from(candidateMap.values());

    const scored = uniqueCandidates.map(c => {
      const features = extractRankingFeatures(q.sourceItem, c.item, c.unifiedMatch);
      const score = baselinePredict(features);
      return { id: c.item.id, score };
    });

    scored.sort((a, b) => {
      if (Math.abs(b.score - a.score) > 1e-9) return b.score - a.score;
      return String(a.id).localeCompare(String(b.id));
    });

    const rankedIds = scored.map(s => s.id);

    totalMRR += calculateMRR(rankedIds, relevantIds);
    totalP3 += calculatePrecisionAtK(rankedIds, relevantIds, 3);
    totalR3 += calculateRecallAtK(rankedIds, relevantIds, 3);
  }

  if (validQueries === 0) {
    console.log("No valid queries with relevant items found.");
    return;
  }

  console.log(`Evaluated ${validQueries} valid queries.`);
  console.log(`Mean Reciprocal Rank (MRR): ${(totalMRR / validQueries).toFixed(4)}`);
  console.log(`Mean Precision@3: ${(totalP3 / validQueries).toFixed(4)}`);
  console.log(`Mean Recall@3: ${(totalR3 / validQueries).toFixed(4)}`);
}

async function run() {
  console.log("Starting Phase 4D Offline Ranking Evaluation Framework...");
  
  const args = process.argv.slice(2);
  const datasetPath = args[0];

  if (datasetPath) {
    console.log(`Loading external dataset from ${datasetPath}...`);
    try {
      const raw = fs.readFileSync(datasetPath, 'utf-8');
      const queries: EvaluationQuery[] = JSON.parse(raw);
      if (!Array.isArray(queries)) {
        throw new Error("Dataset must be an array of EvaluationQuery objects.");
      }
      evaluateQueries(queries);
    } catch (err: any) {
      console.error(`Failed to load or process external dataset: ${err.message}`);
    }
    return;
  }

  console.log("No external dataset provided. Running with synthetic mock fixtures.");
  console.warn("WARNING: These results are synthetic and DO NOT demonstrate real-world accuracy.");

  // Mock Edge Cases
  const queries: EvaluationQuery[] = [
    {
      queryId: "q1",
      sourceItem: { id: 100, category: "Electronics" },
      relevantCandidateIds: [1],
      uncertainCandidateIds: [3],
      candidates: [
        { item: { id: 1, category: "Electronics" }, unifiedMatch: { id: 1, type: 'found', item: { id: 1 } as any, confidenceScore: 0, textScore: 0.9, imageScore: 0.9 } },
        { item: { id: 2, category: "Accessories" }, unifiedMatch: { id: 2, type: 'found', item: { id: 2 } as any, confidenceScore: 0, textScore: 0.2, imageScore: 0.1 } },
        { item: { id: 3, category: "Electronics" }, unifiedMatch: { id: 3, type: 'found', item: { id: 3 } as any, confidenceScore: 0, textScore: 0.9, imageScore: 0.9 } }
      ]
    }
  ];

  evaluateQueries(queries);
}

run().catch(console.error);
