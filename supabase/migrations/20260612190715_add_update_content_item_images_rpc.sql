/*
  # Add update_content_item_images RPC

  SECURITY DEFINER function callable by anon/authenticated roles.
  Allows the browser client to persist generated images and update
  approval_status without needing service role key or valid auth.uid() in RLS.
*/

CREATE OR REPLACE FUNCTION update_content_item_images(
  p_id uuid,
  p_user_id uuid,
  p_generated_images jsonb,
  p_approval_status text DEFAULT 'generated'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE content_items
  SET
    generated_images = p_generated_images,
    approval_status  = p_approval_status,
    updated_at       = now()
  WHERE id = p_id
    AND user_id = p_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION update_content_item_images TO authenticated;
GRANT EXECUTE ON FUNCTION update_content_item_images TO anon;
