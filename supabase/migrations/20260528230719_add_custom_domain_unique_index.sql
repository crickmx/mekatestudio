/*
  # Add unique index on custom_domain and RLS for anon domain lookup

  ## Changes
  - Adds a unique partial index on sites.custom_domain (only for non-null values)
    so two sites cannot claim the same custom domain
  - Adds an anon RLS policy allowing public reads on sites by custom_domain
    (required for domain-based resolution without auth)
  - Adds index on custom_domain for fast lookups
*/

-- Unique partial index (nulls are not considered equal in standard SQL, but
-- Postgres allows only one null per unique index unless partial)
CREATE UNIQUE INDEX IF NOT EXISTS idx_sites_custom_domain_unique
  ON sites(custom_domain)
  WHERE custom_domain IS NOT NULL;

-- Index for fast domain lookups
CREATE INDEX IF NOT EXISTS idx_sites_custom_domain
  ON sites(custom_domain)
  WHERE custom_domain IS NOT NULL;

-- Allow anonymous reads so the public renderer can resolve sites by custom domain.
-- This is scoped to published sites only.
CREATE POLICY "Public can view published sites by custom domain"
  ON sites FOR SELECT
  TO anon
  USING (status = 'published' AND custom_domain IS NOT NULL);
