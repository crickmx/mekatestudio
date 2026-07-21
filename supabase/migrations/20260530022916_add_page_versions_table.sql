/*
  # Add page_versions table

  1. New Tables
    - `page_versions`
      - `id` (uuid, primary key)
      - `page_id` (uuid, foreign key to pages)
      - `site_id` (uuid, foreign key to sites)
      - `user_id` (uuid, foreign key to auth.users)
      - `blocks_snapshot` (jsonb) — full blocks array at save time
      - `label` (text) — optional human label
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Users can only access versions for their own pages
    - Maximum 20 versions per page enforced via trigger

  3. Notes
    - Old versions pruned automatically beyond 20 per page
    - Useful for restoring previous page states from the builder
*/

CREATE TABLE IF NOT EXISTS page_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocks_snapshot jsonb NOT NULL DEFAULT '[]',
  label text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE page_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own page versions"
  ON page_versions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own page versions"
  ON page_versions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own page versions"
  ON page_versions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_page_versions_page_id ON page_versions(page_id);
CREATE INDEX IF NOT EXISTS idx_page_versions_created_at ON page_versions(created_at DESC);

-- Function to prune versions beyond 20 per page
CREATE OR REPLACE FUNCTION prune_page_versions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM page_versions
  WHERE page_id = NEW.page_id
    AND id NOT IN (
      SELECT id FROM page_versions
      WHERE page_id = NEW.page_id
      ORDER BY created_at DESC
      LIMIT 20
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prune_page_versions ON page_versions;
CREATE TRIGGER trg_prune_page_versions
  AFTER INSERT ON page_versions
  FOR EACH ROW EXECUTE FUNCTION prune_page_versions();
