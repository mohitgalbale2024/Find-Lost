"use server"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { generateEmbedding } from "@/lib/ai"

export async function performSemanticSearch(query: string) {
  try {
    const cookieStore = await cookies()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    
    const client = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // If query is empty, we don't need semantic search. The client should just fetch all or we return all.
    // However, usually the client handles empty query by calling a basic fetch.
    if (!query.trim()) {
        return { ok: true, data: [] }
    }

    let queryEmbedding: number[] | null = null;
    try {
      queryEmbedding = await generateEmbedding(query);
    } catch (err) {
      console.error("Embedding generation failed, falling back to keyword search only:", err);
    }

    // Prepare arrays to store results
    let lostItems: Record<string, unknown>[] = [];
    let foundItems: Record<string, unknown>[] = [];
    
    // Map to keep track of similarity scores for sorting
    const similarityMap = new Map<string, number>();

    // 1. Semantic Search
    if (queryEmbedding) {
      const { data: lostMatches, error: lostError } = await client.rpc('match_items', {
        query_embedding: queryEmbedding,
        match_threshold: 0.1, // A lower threshold to catch more potential matches
        match_count: 50,
        target_table: 'lost_items'
      });

      const { data: foundMatches, error: foundError } = await client.rpc('match_items', {
        query_embedding: queryEmbedding,
        match_threshold: 0.1,
        match_count: 50,
        target_table: 'found_items'
      });

      if (!lostError && lostMatches && lostMatches.length > 0) {
        const ids = lostMatches.map((m: { id: string | number }) => m.id);
        const { data } = await client.from("lost_items").select("*").in("id", ids);
        if (data) {
          lostItems = [...lostItems, ...data];
          lostMatches.forEach((m: { id: string | number; similarity: number }) => similarityMap.set(`lost_${m.id}`, m.similarity));
        }
      }

      if (!foundError && foundMatches && foundMatches.length > 0) {
        const ids = foundMatches.map((m: { id: string | number }) => m.id);
        const { data } = await client.from("found_items").select("*").in("id", ids);
        if (data) {
          foundItems = [...foundItems, ...data];
          foundMatches.forEach((m: { id: string | number; similarity: number }) => similarityMap.set(`found_${m.id}`, m.similarity));
        }
      }
    }

    // 2. Keyword Fallback (for items without embeddings, or to supplement)
    const ilikeQuery = `%${query}%`;
    const orCondition = `item_name.ilike.${ilikeQuery},description.ilike.${ilikeQuery},category.ilike.${ilikeQuery}`;

    const { data: kwLost } = await client.from("lost_items").select("*").or(orCondition).limit(50);
    const { data: kwFound } = await client.from("found_items").select("*").or(orCondition).limit(50);

    // Combine and deduplicate
    const combinedLost = new Map();
    lostItems.forEach(item => combinedLost.set(item.id, item));
    kwLost?.forEach(item => {
        if (!combinedLost.has(item.id)) {
            combinedLost.set(item.id, item);
            // Give keyword matches a default similarity if not found in vector search
            similarityMap.set(`lost_${item.id}`, 0.5); 
        }
    });

    const combinedFound = new Map();
    foundItems.forEach(item => combinedFound.set(item.id, item));
    kwFound?.forEach(item => {
        if (!combinedFound.has(item.id)) {
            combinedFound.set(item.id, item);
            similarityMap.set(`found_${item.id}`, 0.5);
        }
    });

    // Format the results to match what SearchPage expects
    const formatted = [
      ...Array.from(combinedLost.values()).map(item => ({
        ...item,
        type: "Lost",
        itemName: item.item_name,
        date: item.date_lost,
        time: item.time_lost,
        _similarity: similarityMap.get(`lost_${item.id}`) || 0
      })),
      ...Array.from(combinedFound.values()).map(item => ({
        ...item,
        type: "Found",
        itemName: item.item_name,
        date: item.date_found,
        time: item.time_found,
        _similarity: similarityMap.get(`found_${item.id}`) || 0
      }))
    ];

    // Sort by similarity descending
    formatted.sort((a, b) => b._similarity - a._similarity);

    return { ok: true, data: formatted }
  } catch (err) {
    console.error("Semantic search failed:", err);
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}
