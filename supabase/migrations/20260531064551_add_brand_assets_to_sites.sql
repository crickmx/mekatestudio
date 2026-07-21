/*
  # Add brand_assets column to sites

  Adds a `brand_assets` JSONB column to the `sites` table to store structured
  brand identity data for each site. This includes:

  1. Modified Tables
     - `sites`
       - `brand_assets` (jsonb, nullable) — stores:
         - logo_url: primary logo URL
         - logo_dark_url: dark-background variant logo URL
         - logo_icon_url: icon/favicon variant URL
         - font_primary: primary typeface name
         - font_secondary: secondary typeface name
         - color_palette: array of {hex, name, role} objects
         - brand_images: array of {url, label, type} objects (photos, illustrations, etc.)
         - brand_voice: object {tone, adjectives[], tagline, mission}
         - visual_style: string describing visual identity direction

  2. Security
     - Existing RLS policies on sites table cover this column automatically
       (no new policies needed)

  3. Notes
     - Nullable — existing sites remain unaffected
     - JSONB allows flexible schema evolution without future migrations
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'brand_assets'
  ) THEN
    ALTER TABLE sites ADD COLUMN brand_assets jsonb DEFAULT NULL;
  END IF;
END $$;
