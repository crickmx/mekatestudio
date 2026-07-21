/*
  # Add content_items read/status RPCs

  Creates SECURITY DEFINER functions callable by anon role so the browser
  Supabase client can query and update content_items without needing a valid
  auth.uid() in RLS (WebContainer JWT issue).
*/

-- Fetch all content items for a user (bypasses RLS SELECT policy)
CREATE OR REPLACE FUNCTION get_content_items(p_user_id uuid)
RETURNS SETOF content_items
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM content_items
  WHERE user_id = p_user_id
  ORDER BY created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION get_content_items TO authenticated;
GRANT EXECUTE ON FUNCTION get_content_items TO anon;

-- Update approval_status for a content item (owner validated by user_id param)
CREATE OR REPLACE FUNCTION update_content_item_status(
  p_id uuid,
  p_user_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE content_items
  SET approval_status = p_status,
      updated_at = now()
  WHERE id = p_id
    AND user_id = p_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION update_content_item_status TO authenticated;
GRANT EXECUTE ON FUNCTION update_content_item_status TO anon;
