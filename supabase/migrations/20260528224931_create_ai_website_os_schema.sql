/*
  # AI Website OS - Initial Schema

  ## Overview
  Creates the core multi-tenant schema for AI Website OS platform.

  ## New Tables

  ### sites
  - `id` (uuid, primary key)
  - `user_id` (uuid, FK to auth.users) - owner of the site
  - `name` (text) - display name of the site
  - `slug` (text, unique) - URL-safe identifier for internal routing
  - `custom_domain` (text, nullable) - future custom domain support
  - `description` (text) - short site description
  - `logo_url` (text) - logo image URL
  - `primary_color` (text) - hex color for primary branding
  - `secondary_color` (text) - hex color for secondary branding
  - `status` (text) - 'draft' or 'published'
  - `created_at`, `updated_at` (timestamps)

  ### pages
  - `id` (uuid, primary key)
  - `site_id` (uuid, FK to sites) - parent site
  - `title` (text) - page display title
  - `slug` (text) - URL-safe identifier, unique within site
  - `content` (text) - page body content (HTML/rich text)
  - `meta_title` (text) - SEO title
  - `meta_description` (text) - SEO description
  - `og_title` (text) - Open Graph title
  - `og_description` (text) - Open Graph description
  - `og_image_url` (text) - Open Graph image
  - `canonical_url` (text) - canonical URL override
  - `status` (text) - 'draft' or 'published'
  - `sort_order` (int) - ordering within site nav
  - `created_at`, `updated_at` (timestamps)

  ## Security
  - RLS enabled on both tables
  - Authenticated users can only CRUD their own sites
  - Pages are accessed through site ownership
  - Published pages are publicly readable

  ## Indexes
  - sites: user_id, slug (unique)
  - pages: site_id, slug unique per site

  ## Triggers
  - auto-update updated_at on both tables
*/

-- ============================================================
-- SITES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  custom_domain text,
  description text DEFAULT '',
  logo_url text DEFAULT '',
  primary_color text DEFAULT '#2563eb',
  secondary_color text DEFAULT '#64748b',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT sites_slug_unique UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS idx_sites_user_id ON sites(user_id);
CREATE INDEX IF NOT EXISTS idx_sites_slug ON sites(slug);
CREATE INDEX IF NOT EXISTS idx_sites_status ON sites(status);

-- ============================================================
-- PAGES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text NOT NULL,
  content text DEFAULT '',
  meta_title text DEFAULT '',
  meta_description text DEFAULT '',
  og_title text DEFAULT '',
  og_description text DEFAULT '',
  og_image_url text DEFAULT '',
  canonical_url text DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT pages_site_slug_unique UNIQUE (site_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_pages_site_id ON pages(site_id);
CREATE INDEX IF NOT EXISTS idx_pages_status ON pages(status);
CREATE INDEX IF NOT EXISTS idx_pages_sort_order ON pages(site_id, sort_order);

-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sites_updated_at
  BEFORE UPDATE ON sites
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_pages_updated_at
  BEFORE UPDATE ON pages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;

-- SITES policies
CREATE POLICY "Users can view own sites"
  ON sites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sites"
  ON sites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sites"
  ON sites FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sites"
  ON sites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Public can read published sites (for public rendering)
CREATE POLICY "Public can view published sites"
  ON sites FOR SELECT
  TO anon
  USING (status = 'published');

-- PAGES policies
CREATE POLICY "Users can view pages of own sites"
  ON pages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert pages to own sites"
  ON pages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update pages of own sites"
  ON pages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete pages of own sites"
  ON pages FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.user_id = auth.uid()
    )
  );

-- Public can read published pages from published sites
CREATE POLICY "Public can view published pages"
  ON pages FOR SELECT
  TO anon
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = pages.site_id
      AND sites.status = 'published'
    )
  );
