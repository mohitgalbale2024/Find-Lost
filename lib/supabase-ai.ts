// Supabase AI integration helpers
import { generateEmbedding, generateImageEmbedding, findSuggestedMatches, sendNotification } from "./ai";

export async function processNewItem(
  item: { item_name?: string; description?: string; color?: string; brand?: string; images?: string[] } & Record<string, unknown>,
  itemType: "lost" | "found",
  userId: string
) {
  // 1. Generate and store text embedding
  const textEmbedding = await generateEmbedding(
    `${item.item_name} ${item.description} ${item.color} ${item.brand || ""}`
  );
  
  // 2. Generate and store image embeddings (if any images)
  const imageEmbeddings: number[][] = [];
  if (item.images && item.images.length > 0) {
    for (const imageUrl of item.images) {
      const imgEmbedding = await generateImageEmbedding(imageUrl);
      imageEmbeddings.push(imgEmbedding);
    }
  }
  
  // 3. Find suggested matches
  const matches = await findSuggestedMatches(item, itemType);
  
  // 4. Send notifications for high-confidence matches
  for (const match of matches) {
    if (match.confidenceScore >= 0.8) {
      await sendNotification(
        userId,
        `High-confidence match found for your ${itemType} item!`
      );
    }
  }
  
  return { matches, textEmbedding, imageEmbeddings };
}
