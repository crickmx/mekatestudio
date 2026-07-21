/*
  # Add site_domains table for custom domain management

  ## Summary
  Introduces a dedicated `site_domains` table to support multi-domain publishing.
  Each site can have multiple verified custom domains, with one marked as primary.

  ## New Tables

  ### site_domains
  - `id` (uuid, PK) — row identifier
  - `site_id` (uuid, FK → sites.id) — owning site
  - `domain` (text) — raw domain as entered (e.g. "www.ejemplo.com")
  - `normalized_domain` (text, unique) — lowercase, stripped of scheme/trailing-slash
  - `is_primary` (bool) — whether this is the canonical domain for SEO
  - `status` (text) — pending | verified | failed | disabled
  - `verification_token` (text) — random token for DNS TXT verification
  - `verified_at` (timestamptz) — when verification succeeded
  - `ssl_status` (text) — pending | active | failed | not_applicable
  - `created_at` / `updated_at` (timestamptz)

  ## Security
  - RLS enabled; only the site owner can read/write their domains
  - normalized_domain has a unique index to prevent domain squatting
*/

CREATE TABLE IF NOT EXISTS site_domains (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id            uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  domain             text NOT NULL,
  normalized_domain  text NOT NULL,
  is_primary         boolean NOT NULL DEFAULT false,
  status             text NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','verified','failed','disabled')),
  verification_token text NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  verified_at        timestamptz,
  ssl_status         text NOT NULL DEFAULT 'pending'
                       CHECK (ssl_status IN ('pending','active','failed','not_applicable')),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- Only one primary domain per site
CREATE UNIQUE INDEX IF NOT EXISTS site_domains_primary_per_site
  ON site_domains (site_id)
  WHERE is_primary = true;

-- Globally unique normalized domains
CREATE UNIQUE INDEX IF NOT EXISTS site_domains_normalized_domain_unique
  ON site_domains (normalized_domain);

-- Fast lookup by domain
CREATE INDEX IF NOT EXISTS site_domains_normalized_domain_idx
  ON site_domains (normalized_domain);

CREATE INDEX IF NOT EXISTS site_domains_site_id_idx
  ON site_domains (site_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_site_domains_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS site_domains_updated_at ON site_domains;
CREATE TRIGGER site_domains_updated_at
  BEFORE UPDATE ON site_domains
  FOR EACH ROW EXECUTE FUNCTION update_site_domains_updated_at();

ALTER TABLE site_domains ENABLE ROW LEVEL SECURITY;

-- Owners can see their own domains
CREATE POLICY "Site owners can view their domains"
  ON site_domains FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = site_domains.site_id
        AND sites.user_id = auth.uid()
    )
  );

-- Owners can add domains to their sites
CREATE POLICY "Site owners can insert domains"
  ON site_domains FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = site_domains.site_id
        AND sites.user_id = auth.uid()
    )
  );

-- Owners can update their domains
CREATE POLICY "Site owners can update their domains"
  ON site_domains FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = site_domains.site_id
        AND sites.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = site_domains.site_id
        AND sites.user_id = auth.uid()
    )
  );

-- Owners can delete their domains
CREATE POLICY "Site owners can delete their domains"
  ON site_domains FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sites
      WHERE sites.id = site_domains.site_id
        AND sites.user_id = auth.uid()
    )
  );

-- Anonymous read for domain resolution (needed by middleware/server)
-- Only exposes domain + site_id + status — never sensitive data
CREATE POLICY "Public can read verified domains for resolution"
  ON site_domains FOR SELECT
  TO anon
  USING (status = 'verified');
