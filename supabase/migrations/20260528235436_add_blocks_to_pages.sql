/*
  # Add blocks column to pages table

  ## Summary
  Adds a `blocks` JSONB column to the `pages` table to support the new block-based
  content system (Phase 1.3). Existing `content` column is preserved for full
  backward compatibility with legacy HTML content.

  ## Changes
  - `pages.blocks` (jsonb, default '[]') — ordered array of typed content blocks

  ## Block types supported
  hero, text_section, feature_grid, cta, contact_form, faq, image_text, testimonials

  ## Notes
  - No data migration needed; existing rows get an empty array by default
  - The application renders blocks if present and non-empty, otherwise falls back to content
  - RLS policies are unchanged; the column inherits all existing row-level rules
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pages' AND column_name = 'blocks'
  ) THEN
    ALTER TABLE pages ADD COLUMN blocks jsonb NOT NULL DEFAULT '[]'::jsonb;
  END IF;
END $$;
