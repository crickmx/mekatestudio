/*
  # Update page_versions: add snapshot columns & increase version limit to 50

  1. Changes
    - Add `seo_snapshot` (jsonb) column to `page_versions` — stores SEO fields at time of save
    - Add `geo_snapshot` (jsonb) column to `page_versions` — stores GEO fields at time of save
    - Update auto-prune trigger to keep 50 versions per page (was 20)

  2. Notes
    - Existing rows will have NULL for the new columns (acceptable — historical data)
    - Trigger is replaced entirely to update the threshold
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'page_versions' AND column_name = 'seo_snapshot'
  ) THEN
    ALTER TABLE page_versions ADD COLUMN seo_snapshot jsonb;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'page_versions' AND column_name = 'geo_snapshot'
  ) THEN
    ALTER TABLE page_versions ADD COLUMN geo_snapshot jsonb;
  END IF;
END $$;

-- Replace the prune trigger function with 50-version limit
CREATE OR REPLACE FUNCTION prune_page_versions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM page_versions
  WHERE page_id = NEW.page_id
    AND id NOT IN (
      SELECT id FROM page_versions
      WHERE page_id = NEW.page_id
      ORDER BY created_at DESC
      LIMIT 50
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
