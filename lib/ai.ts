// AI service utilities
import { supabase } from "./supabase";

// Mock AI functions (replace with actual API calls later)
export async function generateEmbedding(text: string): Promise<number[]> {
  // Mock embedding generation (1536-dimensional vector for demo)
  const embedding = Array.from({ length: 1536 }, () => (Math.random() - 0.5) * 2);
  return embedding;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const normA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const normB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (normA * normB);
}

export async function extractTextFromImage(imageUrl: string): Promise<string> {
  // Mock OCR
  return "Extracted text from image (mock)";
}

export async function generateImageEmbedding(imageUrl: string): Promise<number[]> {
  // Mock image embedding
  return Array.from({ length: 512 }, () => (Math.random() - 0.5) * 2);
}

export interface SuggestedMatch {
  id: string | number;
  type: "lost" | "found";
  item: any;
  confidenceScore: number;
}

export async function findSuggestedMatches(
  newItem: any,
  itemType: "lost" | "found"
): Promise<SuggestedMatch[]> {
  // Mock similarity search
  const tableName = itemType === "lost" ? "found_items" : "lost_items";
  
  // In real app, query Supabase and compare embeddings
  const mockMatches: SuggestedMatch[] = [
    {
      id: 1,
      type: itemType === "lost" ? "found" : "lost",
      item: { id: 1, item_name: "Matching Item 1" },
      confidenceScore: 0.92,
    },
    {
      id: 2,
      type: itemType === "lost" ? "found" : "lost",
      item: { id: 2, item_name: "Matching Item 2" },
      confidenceScore: 0.78,
    },
    {
      id: 3,
      type: itemType === "lost" ? "found" : "lost",
      item: { id: 3, item_name: "Matching Item 3" },
      confidenceScore: 0.65,
    },
  ];
  
  return mockMatches;
}

export async function sendNotification(userId: string, message: string) {
  // Mock notification send
  console.log(`Sending notification to user ${userId}: ${message}`);
}
