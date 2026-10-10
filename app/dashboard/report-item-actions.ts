"use server"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { generateEmbedding, generateImageEmbedding } from "@/lib/ai"

// No insert data needed anymore

export async function generateAndUpdateEmbedding(type: "lost" | "found", itemId: number) {
  try {
    const cookieStore = await cookies()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    
    // We use the authenticated client to enforce RLS
    const client = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: { user }, error: authError } = await client.auth.getUser()
    if (authError || !user) {
      return { ok: false, error: "Unauthorized" }
    }

    const tableName = type === "lost" ? "lost_items" : "found_items"

    // Fetch the specific item
    const { data: item, error: fetchError } = await client
      .from(tableName)
      .select("id, user_id, item_name, category, color, brand, description, images")
      .eq("id", itemId)
      .single()

    if (fetchError || !item) {
      return { ok: false, error: "Item not found" }
    }

    if (item.user_id !== user.id) {
       return { ok: false, error: "Unauthorized to update this item" }
    }

    // Generate meaningful text for the embedding
    const textToEmbed = `${item.item_name} ${item.category} ${item.color} ${item.brand || ''} ${item.description}`.trim()
    
    let semantic_embedding: number[] | null = null
    let image_embedding: number[] | null = null

    // Run text embedding
    try {
      if (textToEmbed) {
        semantic_embedding = await generateEmbedding(textToEmbed)
      }
    } catch (embErr) {
      console.error("Text embedding generation failed:", embErr)
    }

    // Run image embedding if images exist
    try {
      if (item.images && item.images.length > 0) {
        const firstImage = item.images[0];
        // Ensure it's a base64 string
        if (typeof firstImage === 'string' && firstImage.startsWith('data:image/')) {
           image_embedding = await generateImageEmbedding(firstImage);
        }
      }
    } catch (imgErr) {
      console.error("Image embedding generation failed:", imgErr)
    }

    if (semantic_embedding || image_embedding) {
      const updatePayload: { semantic_embedding?: number[]; image_embedding?: number[] } = {};
      if (semantic_embedding) updatePayload.semantic_embedding = semantic_embedding;
      if (image_embedding) updatePayload.image_embedding = image_embedding;

      const { error: updateError } = await client
        .from(tableName)
        .update(updatePayload)
        .eq("id", itemId)

      if (updateError) {
         return { ok: false, error: updateError.message }
      }
    }

    return { ok: true }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}
