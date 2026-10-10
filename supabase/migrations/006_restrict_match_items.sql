-- Restrict execution of match_items to authenticated users only
-- Revoke from PUBLIC to prevent unauthorized users from executing the function
REVOKE EXECUTE ON FUNCTION public.match_items(vector(384), float, int, text) FROM PUBLIC;

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION public.match_items(vector(384), float, int, text) TO authenticated;
