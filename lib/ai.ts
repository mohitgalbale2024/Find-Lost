// AI service utilities
import { supabase } from "./supabase";

// Import pipeline lazily or dynamically if needed, but we can do it like this
// using the Singleton pattern for the embedding pipeline.
import { pipeline, env, RawImage } from '@xenova/transformers';

// Configure transformers to not download models if running in an environment where we don't want to
// but for this phase, we let it download.
env.allowLocalModels = false;

// We use a singleton class for the pipeline to avoid re-initializing it on every request
import type { PipelineType } from '@xenova/transformers';

type ExtractorFn = (input: unknown, options?: Record<string, unknown>) => Promise<{ data: Iterable<number> | ArrayLike<number> }>;

class PipelineSingleton {
    static task: PipelineType = 'feature-extraction';
    static model = 'Xenova/all-MiniLM-L6-v2';
    static instance: ExtractorFn | null = null;

    static async getInstance(progress_callback: ((info: unknown) => void) | undefined = undefined): Promise<ExtractorFn> {
        if (this.instance === null) {
            this.instance = await pipeline(this.task, this.model, { progress_callback }) as unknown as ExtractorFn;
        }
        return this.instance;
    }
}

/**
 * Generate a deterministic numerical vector from a text description using a local embedding model.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!text || text.trim() === '') {
    throw new Error("Text input is required for embedding generation.");
  }

  try {
    const extractor = await PipelineSingleton.getInstance();
    
    // Generate the embedding, pooling='mean' and normalize=true for cosine similarity
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    
    // The output is a tensor, we convert it to a flat array
    return Array.from(output.data);
  } catch (err) {
    console.error("Failed to generate embedding:", err);
    throw new Error("Embedding model failure. " + (err instanceof Error ? err.message : String(err)));
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

class ImagePipelineSingleton {
    static task: PipelineType = 'image-feature-extraction';
    static model = 'Xenova/clip-vit-base-patch32';
    static instance: ExtractorFn | null = null;

    static async getInstance(progress_callback: ((info: unknown) => void) | undefined = undefined): Promise<ExtractorFn> {
        if (this.instance === null) {
            this.instance = await pipeline(this.task, this.model, { progress_callback }) as unknown as ExtractorFn;
        }
        return this.instance;
    }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function extractTextFromImage(_imageUrl: string): Promise<string> {
  // Mock OCR
  return "Extracted text from image (mock)";
}

export async function generateImageEmbedding(imageBase64: string): Promise<number[]> {
  if (!imageBase64 || imageBase64.trim() === '') {
    throw new Error("Image input is required for embedding generation.");
  }

  try {
    const extractor = await ImagePipelineSingleton.getInstance();
    
    // Convert base64 data URI to Blob
    const match = imageBase64.match(/^data:(image\/\w+);base64,/);
    if (!match) {
        throw new Error("Invalid image format. Expected base64 data URI.");
    }
    
    const mimeType = match[1];
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    
    // Check size limit (~5MB raw base64 approx)
    if (base64Data.length > 5 * 1024 * 1024 * 1.33) {
        throw new Error("Image exceeds 5MB size limit.");
    }
    
    const buffer = Buffer.from(base64Data, 'base64');
    const blob = new Blob([buffer], { type: mimeType });
    
    let image = await RawImage.fromBlob(blob);
    // Convert to RGB if it has 4 channels (e.g., PNG with alpha)
    if (image.channels !== 3) {
        image = image.convert(3);
    }
    
    const output = await extractor(image);
    return Array.from(output.data);
  } catch (err) {
    console.error("Failed to generate image embedding:", err);
    throw new Error("Image embedding model failure. " + (err instanceof Error ? err.message : String(err)));
  }
}

export interface MatchItem {
  id: string | number;
  item_name?: string;
  description?: string;
  category?: string;
  images?: string[];
  created_at?: string;
  status?: string;
  date_lost?: string;
  date_found?: string;
  [key: string]: unknown;
}

export interface SuggestedMatch {
  id: string | number;
  type: "lost" | "found";
  item: MatchItem;
  confidenceScore: number;
}

export async function findSuggestedMatches(
  newItem: Record<string, unknown>,
  itemType: "lost" | "found"
): Promise<SuggestedMatch[]> {
  const targetTable = itemType === "lost" ? "found_items" : "lost_items";
  const targetType = itemType === "lost" ? "found" : "lost";
  
  if (!newItem.semantic_embedding) {
    // If the new item doesn't have an embedding (e.g., failed to generate), 
    // fallback to keyword search based on item_name and category
    const { data: kwMatches } = await supabase
      .from(targetTable)
      .select("id, item_name, category, description, created_at, status")
      .or(`item_name.ilike.%${newItem.item_name}%,category.ilike.%${newItem.category}%`)
      .limit(5);

    if (!kwMatches) return [];

    return kwMatches.map(item => ({
      id: item.id,
      type: targetType,
      item: item,
      confidenceScore: 0.5 // Default score for keyword matches
    }));
  }

  // Use the semantic embedding to find matches
  const { data: matches, error } = await supabase.rpc('match_items', {
    query_embedding: newItem.semantic_embedding,
    match_threshold: 0.5,
    match_count: 5,
    target_table: targetTable
  });

  if (error || !matches || matches.length === 0) {
    return [];
  }

  const ids = matches.map((m: { id: string | number }) => m.id);
  const { data: items } = await supabase.from(targetTable).select("*").in("id", ids);

  if (!items) return [];

  const itemMap = new Map();
  items.forEach(item => itemMap.set(item.id, item));

  return matches.map((m: { id: string | number; similarity: number }) => ({
    id: m.id,
    type: targetType,
    item: itemMap.get(m.id),
    confidenceScore: m.similarity
  })).filter((m: SuggestedMatch) => m.item);
}

export async function findVisualMatches(
  newItem: Record<string, unknown>,
  itemType: "lost" | "found"
): Promise<SuggestedMatch[]> {
  const targetTable = itemType === "lost" ? "found_items" : "lost_items";
  const targetType = itemType === "lost" ? "found" : "lost";
  
  if (!newItem.image_embedding) {
      return [];
  }
  
  const { data: matches, error } = await supabase.rpc('match_images', {
    query_embedding: newItem.image_embedding,
    match_threshold: 0.1, // Visual thresholds might need tuning later
    match_count: 5,
    target_table: targetTable
  });

  if (error || !matches || matches.length === 0) {
    return [];
  }

  const ids = matches.map((m: { id: string | number }) => m.id);
  const { data: items } = await supabase.from(targetTable).select("*").in("id", ids);

  if (!items) return [];

  const itemMap = new Map();
  items.forEach(item => itemMap.set(item.id, item));

  // Deduplicate and map
  return matches.map((m: { id: string | number; similarity: number }) => ({
    id: m.id,
    type: targetType,
    item: itemMap.get(m.id),
    confidenceScore: m.similarity
  })).filter((m: SuggestedMatch) => m.item);
}

export interface UnifiedMatch extends SuggestedMatch {
  textScore?: number;
  imageScore?: number;
}


export function mergeUnifiedMatches(textMatches: SuggestedMatch[], visualMatches: SuggestedMatch[]): UnifiedMatch[] {
  const matchMap = new Map<string | number, UnifiedMatch>();

  // Process text matches
  for (const match of textMatches) {
    matchMap.set(match.id, {
      ...match,
      textScore: match.confidenceScore,
    });
  }

  // Process visual matches and combine scores
  for (const match of visualMatches) {
    const existing = matchMap.get(match.id);
    if (existing && existing.textScore !== undefined) {
      existing.imageScore = match.confidenceScore;
      // When both valid scores exist: combinedScore = 0.60 * textSimilarity + 0.40 * imageSimilarity
      existing.confidenceScore = 0.60 * existing.textScore + 0.40 * match.confidenceScore;
    } else {
      // When only one valid score exists, use that score alone
      matchMap.set(match.id, {
        ...match,
        imageScore: match.confidenceScore,
      });
    }
  }

  const unifiedMatches = Array.from(matchMap.values());
  
  // Sort descending by combined score and limit to top 5 candidates
  unifiedMatches.sort((a, b) => b.confidenceScore - a.confidenceScore);
  return unifiedMatches.slice(0, 5);
}

export async function findUnifiedMatches(
  newItem: Record<string, unknown>,
  itemType: "lost" | "found"
): Promise<UnifiedMatch[]> {
  // Retrieve semantic text candidates and visual image candidates in parallel
  const [textMatches, visualMatches] = await Promise.all([
    findSuggestedMatches(newItem, itemType),
    findVisualMatches(newItem, itemType)
  ]);

  return mergeUnifiedMatches(textMatches, visualMatches);
}

export async function sendNotification(userId: string, message: string) {
  // Mock notification send
  console.log(`Sending notification to user ${userId}: ${message}`);
}
