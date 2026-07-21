/*
  # Brand Files — file library for site brand assets

  1. New Tables
     - `brand_files`
       - `id` (uuid, primary key)
       - `site_id` (uuid, FK to sites)
       - `user_id` (uuid, FK to auth.users)
       - `filename` (text) — original file name
       - `storage_path` (text) — path inside the brand-assets bucket
       - `public_url` (text) — full CDN URL
       - `mime_type` (text) — e.g. image/png
       - `size_bytes` (int) — file size
       - `created_at` (timestamptz)

  2. Security
     - RLS enabled
     - Users can only CRUD their own site's files
     - SELECT/INSERT/UPDATE/DELETE policies all check auth.uid() = user_id

  3. Notes
     - The actual binary is stored in Supabase Storage bucket "brand-assets"
     - This table is the metadata registry; the AI reads public_url + filename to infer purpose
*/

CREATE TABLE IF NOT EXISTS brand_files (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id     uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  filename    text NOT NULL DEFAULT '',
  storage_path text NOT NULL DEFAULT '',
  public_url  text NOT NULL DEFAULT '',
  mime_type   text NOT NULL DEFAULT '',
  size_bytes  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS brand_files_site_id_idx ON brand_files(site_id);

ALTER TABLE brand_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own brand files"
  ON brand_files FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own brand files"
  ON brand_files FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own brand files"
  ON brand_files FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own brand files"
  ON brand_files FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
