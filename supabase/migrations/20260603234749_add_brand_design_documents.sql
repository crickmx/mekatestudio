/*
  # Add brand design documents

  Adds a table for storing brand design inspiration documents (PDFs, images)
  that guide the AI image generation style.

  1. New Table
     - `brand_design_documents`
       - `id` (uuid, pk)
       - `brand_id` (uuid, fk → content_brands.id)
       - `user_id` (uuid, fk → auth.users.id)
       - `name` (text) — human-readable name given by the user
       - `description` (text) — optional description of what this document represents
       - `storage_path` (text) — path within content-assets bucket
       - `public_url` (text) — public URL of the stored file
       - `mime_type` (text) — file MIME type
       - `size_bytes` (integer)
       - `created_at` (timestamptz)

  2. Security
     - RLS enabled; users can only manage their own brand documents.

  3. Storage
     - Reuses the existing `content-assets` bucket under a `design-docs/` prefix.
*/

CREATE TABLE IF NOT EXISTS brand_design_documents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id      uuid NOT NULL REFERENCES content_brands(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name          text NOT NULL DEFAULT '',
  description   text NOT NULL DEFAULT '',
  storage_path  text NOT NULL DEFAULT '',
  public_url    text NOT NULL DEFAULT '',
  mime_type     text NOT NULL DEFAULT '',
  size_bytes    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE brand_design_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own brand design documents"
  ON brand_design_documents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own brand design documents"
  ON brand_design_documents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own brand design documents"
  ON brand_design_documents FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own brand design documents"
  ON brand_design_documents FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS brand_design_documents_brand_id_idx ON brand_design_documents(brand_id);
CREATE INDEX IF NOT EXISTS brand_design_documents_user_id_idx ON brand_design_documents(user_id);
