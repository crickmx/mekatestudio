/*
  # Add site_versions table

  1. New Tables
    - `site_versions`
      - `id` (uuid, primary key)
      - `site_id` (uuid, FK to sites)
      - `user_id` (uuid, FK to auth.users)
      - `label` (text) — e.g. "Before AI changes: Cambia Coca Cola por Pepsi"
      - `pages_snapshot` (jsonb) — full pages array with blocks
      - `site_snapshot` (jsonb) — site row (colors, name, etc.)
      - `created_at` (timestamptz)

  2. Security
    - RLS enabled; users can only access their own site versions

  3. Notes
    - Saved automatically before applying AI changes
    - Max 10 versions per site enforced via trigger
*/

CREATE TABLE IF NOT EXISTS site_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text DEFAULT '',
  pages_snapshot jsonb NOT NULL DEFAULT '[]',
  site_snapshot jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE site_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own site versions"
  ON site_versions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own site versions"
  ON site_versions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own site versions"
  ON site_versions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_site_versions_site_id ON site_versions(site_id);
CREATE INDEX IF NOT EXISTS idx_site_versions_created_at ON site_versions(created_at DESC);

CREATE OR REPLACE FUNCTION prune_site_versions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM site_versions
  WHERE site_id = NEW.site_id
    AND id NOT IN (
      SELECT id FROM site_versions
      WHERE site_id = NEW.site_id
      ORDER BY created_at DESC
      LIMIT 10
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prune_site_versions ON site_versions;
CREATE TRIGGER trg_prune_site_versions
  AFTER INSERT ON site_versions
  FOR EACH ROW EXECUTE FUNCTION prune_site_versions();
