-- Add 384-dimensional vector column for Xenova/all-MiniLM-L6-v2 text embeddings
ALTER TABLE public.lost_items 
ADD COLUMN IF NOT EXISTS semantic_embedding vector(384);

ALTER TABLE public.found_items 
ADD COLUMN IF NOT EXISTS semantic_embedding vector(384);

-- Create a function to find similar items based on cosine distance
CREATE OR REPLACE FUNCTION match_items(
  query_embedding vector(384),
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
      1 - (lost_items.semantic_embedding <=> query_embedding) AS similarity
    FROM public.lost_items
    WHERE 1 - (lost_items.semantic_embedding <=> query_embedding) > match_threshold
    ORDER BY lost_items.semantic_embedding <=> query_embedding
    LIMIT match_count;
  ELSIF target_table = 'found_items' THEN
    RETURN QUERY
    SELECT
      found_items.id,
      found_items.item_name,
      found_items.description,
      1 - (found_items.semantic_embedding <=> query_embedding) AS similarity
    FROM public.found_items
    WHERE 1 - (found_items.semantic_embedding <=> query_embedding) > match_threshold
    ORDER BY found_items.semantic_embedding <=> query_embedding
    LIMIT match_count;
  END IF;
END;
$$;
