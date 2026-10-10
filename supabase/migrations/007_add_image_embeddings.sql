-- Add 512-dimensional vector column for Xenova/clip-vit-base-patch32 image embeddings
ALTER TABLE public.lost_items 
ADD COLUMN IF NOT EXISTS image_embedding vector(512);

ALTER TABLE public.found_items 
ADD COLUMN IF NOT EXISTS image_embedding vector(512);

-- Create a function to find similar items based on image cosine distance
CREATE OR REPLACE FUNCTION match_images(
  query_embedding vector(512),
  match_threshold float,
  match_count int,
  target_table text
)
RETURNS TABLE (
  id bigint,
  item_name text,
  description text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  IF target_table = 'lost_items' THEN
    RETURN QUERY
    SELECT
      lost_items.id,
      lost_items.item_name,
      lost_items.description,
      1 - (lost_items.image_embedding <=> query_embedding) AS similarity
    FROM public.lost_items
    WHERE 1 - (lost_items.image_embedding <=> query_embedding) > match_threshold
    ORDER BY lost_items.image_embedding <=> query_embedding
    LIMIT match_count;
  ELSIF target_table = 'found_items' THEN
    RETURN QUERY
    SELECT
      found_items.id,
      found_items.item_name,
      found_items.description,
      1 - (found_items.image_embedding <=> query_embedding) AS similarity
    FROM public.found_items
    WHERE 1 - (found_items.image_embedding <=> query_embedding) > match_threshold
    ORDER BY found_items.image_embedding <=> query_embedding
    LIMIT match_count;
  END IF;
END;
$$;

-- Restrict execution to authenticated users only
REVOKE EXECUTE ON FUNCTION public.match_images(vector(512), float, int, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.match_images(vector(512), float, int, text) TO authenticated;
