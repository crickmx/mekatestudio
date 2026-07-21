/*
  # Add GEO/Semantic fields to pages table

  ## Summary
  Adds optional GEO (Generative Engine Optimization) and semantic metadata fields
  to the `pages` table for Phase 1.3.5. These fields enable AI-friendly content
  extraction, structured data generation, and advanced SEO targeting.

  ## New Columns on `pages`
  - `semantic_keywords` (text[], default '{}') — keyword targets for semantic SEO
  - `topical_entities` (text[], default '{}') — named entities and topics for LLM context
  - `ai_summary` (text, default '') — short AI-generated or manual summary for overviews
  - `ai_context` (text, default '') — richer context for LLM parsing
  - `content_topics` (text[], default '{}') — high-level topic clusters

  ## Notes
  - All columns are optional and backward-compatible
  - Used by structured data generators (JSON-LD) and GEO meta layers
  - Existing pages get empty defaults; no data migration needed
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pages' AND column_name='semantic_keywords') THEN
    ALTER TABLE pages ADD COLUMN semantic_keywords text[] NOT NULL DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pages' AND column_name='topical_entities') THEN
    ALTER TABLE pages ADD COLUMN topical_entities text[] NOT NULL DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pages' AND column_name='ai_summary') THEN
    ALTER TABLE pages ADD COLUMN ai_summary text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pages' AND column_name='ai_context') THEN
    ALTER TABLE pages ADD COLUMN ai_context text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='pages' AND column_name='content_topics') THEN
    ALTER TABLE pages ADD COLUMN content_topics text[] NOT NULL DEFAULT '{}';
  END IF;
END $$;
