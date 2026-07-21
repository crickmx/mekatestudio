/*
  # Create site_templates and site_template_categories tables

  ## Summary
  Adds the template system for Phase 1.4. Templates allow users to create
  full websites from pre-built layouts with professional blocks, SEO, and GEO data.

  ## New Tables

  ### site_template_categories
  - `id` (uuid, PK)
  - `name` (text) — display name
  - `slug` (text, unique) — URL identifier
  - `description` (text)
  - `sort_order` (int)
  - `created_at` (timestamptz)

  ### site_templates
  - `id` (uuid, PK)
  - `name` (text)
  - `slug` (text, unique)
  - `category` (text) — references category slug
  - `description` (text)
  - `preview_image_url` (text)
  - `primary_color` (text)
  - `secondary_color` (text)
  - `default_pages` (jsonb) — array of page configs with blocks
  - `default_seo` (jsonb) — base SEO settings
  - `default_geo` (jsonb) — base GEO/semantic settings
  - `status` (text) — 'draft' | 'published'
  - `created_at`, `updated_at` (timestamptz)

  ## Security
  - RLS enabled on both tables
  - Templates are publicly readable (for gallery)
  - Only service role can insert/update/delete
*/

-- ── Categories ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_template_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT site_template_categories_slug_unique UNIQUE (slug)
);

ALTER TABLE site_template_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read template categories"
  ON site_template_categories FOR SELECT
  TO anon, authenticated
  USING (true);

-- ── Templates ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  description text NOT NULL DEFAULT '',
  preview_image_url text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#2563eb',
  secondary_color text NOT NULL DEFAULT '#64748b',
  default_pages jsonb NOT NULL DEFAULT '[]'::jsonb,
  default_seo jsonb NOT NULL DEFAULT '{}'::jsonb,
  default_geo jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT site_templates_slug_unique UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS idx_site_templates_category ON site_templates(category);
CREATE INDEX IF NOT EXISTS idx_site_templates_status ON site_templates(status);

ALTER TABLE site_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read published templates"
  ON site_templates FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

-- Trigger for updated_at
CREATE TRIGGER trigger_site_templates_updated_at
  BEFORE UPDATE ON site_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
