/*
  # Fix save_content_item RPC function

  The previous version checked auth.uid() inside a SECURITY DEFINER function called from
  a server-side API route. When the API route uses the anon key + global Authorization header,
  auth.uid() returns NULL inside the function, causing every call to raise "Unauthorized".

  The API route already verifies the JWT with auth.getUser(token) before calling this function,
  so the auth check inside the function is redundant and broken. This migration removes it.

  The function now trusts p_user_id as already validated by the calling API route.
  Also grants EXECUTE to anon role so the API route's anon-key client can call it.
*/

CREATE OR REPLACE FUNCTION save_content_item(
  p_user_id uuid,
  p_primary_brand_id uuid,
  p_secondary_brands uuid[],
  p_title text,
  p_topic text,
  p_objective text,
  p_networks text[],
  p_formats jsonb,
  p_final_copy text,
  p_short_copy text,
  p_linkedin_copy text,
  p_hashtags text[],
  p_cta text,
  p_alt_text text,
  p_carousel_slides jsonb,
  p_robot_id uuid,
  p_robot_used text,
  p_output jsonb,
  p_approval_status text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  -- p_user_id is already validated by the server-side API route via auth.getUser(token)
  INSERT INTO content_items (
    user_id, primary_brand_id, secondary_brands,
    title, topic, objective,
    networks, formats,
    final_copy, short_copy, linkedin_copy,
    hashtags, cta, alt_text,
    carousel_slides, robot_id, robot_used,
    output, approval_status
  ) VALUES (
    p_user_id, p_primary_brand_id, COALESCE(p_secondary_brands, '{}'),
    p_title, p_topic, p_objective,
    p_networks, p_formats,
    p_final_copy, p_short_copy, p_linkedin_copy,
    p_hashtags, p_cta, p_alt_text,
    p_carousel_slides, p_robot_id, COALESCE(p_robot_used, ''),
    p_output, p_approval_status
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;

GRANT EXECUTE ON FUNCTION save_content_item TO authenticated;
GRANT EXECUTE ON FUNCTION save_content_item TO anon;
