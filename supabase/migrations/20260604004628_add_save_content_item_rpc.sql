/*
  # Add save_content_item RPC function

  Creates a security definer function that allows the API route to insert
  content items on behalf of an authenticated user without needing the
  service role key. The function runs with elevated privileges but validates
  the calling user via auth.uid().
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
  -- Only allow a user to insert on their own behalf
  IF auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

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
