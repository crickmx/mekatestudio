/*
  # Add generation_prompt to sites table

  ## Changes
  - Adds `generation_prompt` (text, nullable) to `sites` table to store the original
    AI prompt used to generate the site, separate from the short `description` field.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'generation_prompt'
  ) THEN
    ALTER TABLE sites ADD COLUMN generation_prompt text;
  END IF;
END $$;
