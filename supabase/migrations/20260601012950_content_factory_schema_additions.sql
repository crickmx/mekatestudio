/*
  # Content Factory Schema Additions

  Adds missing columns to content_brands and content_items to support
  the full Content Factory feature set.

  1. content_brands — adds font, slug, whatsapp, address
  2. content_items — adds brand_context_snapshot, secondary_brands, feedback
  3. content_brand_memory — creates table if not exists (may already exist)
*/

-- content_brands: add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='slug') THEN
    ALTER TABLE content_brands ADD COLUMN slug text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='font_primary') THEN
    ALTER TABLE content_brands ADD COLUMN font_primary text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='font_secondary') THEN
    ALTER TABLE content_brands ADD COLUMN font_secondary text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='logo_icon_url') THEN
    ALTER TABLE content_brands ADD COLUMN logo_icon_url text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='contact_whatsapp') THEN
    ALTER TABLE content_brands ADD COLUMN contact_whatsapp text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_brands' AND column_name='contact_address') THEN
    ALTER TABLE content_brands ADD COLUMN contact_address text NOT NULL DEFAULT '';
  END IF;
END $$;

-- content_items: add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_items' AND column_name='brand_context_snapshot') THEN
    ALTER TABLE content_items ADD COLUMN brand_context_snapshot jsonb DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_items' AND column_name='secondary_brands') THEN
    ALTER TABLE content_items ADD COLUMN secondary_brands text[] NOT NULL DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='content_items' AND column_name='robot_used') THEN
    ALTER TABLE content_items ADD COLUMN robot_used text NOT NULL DEFAULT '';
  END IF;
END $$;

-- content_brand_memory
CREATE TABLE IF NOT EXISTS content_brand_memory (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id   uuid NOT NULL REFERENCES content_brands(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type       text NOT NULL DEFAULT 'approved_design',
  title      text NOT NULL DEFAULT '',
  content    text NOT NULL DEFAULT '',
  metadata   jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename='content_brand_memory' AND indexname='content_brand_memory_brand_idx') THEN
    CREATE INDEX content_brand_memory_brand_idx ON content_brand_memory(brand_id);
  END IF;
END $$;

ALTER TABLE content_brand_memory ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='content_brand_memory' AND policyname='Users can view own brand memory') THEN
    CREATE POLICY "Users can view own brand memory" ON content_brand_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='content_brand_memory' AND policyname='Users can insert own brand memory') THEN
    CREATE POLICY "Users can insert own brand memory" ON content_brand_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='content_brand_memory' AND policyname='Users can update own brand memory') THEN
    CREATE POLICY "Users can update own brand memory" ON content_brand_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='content_brand_memory' AND policyname='Users can delete own brand memory') THEN
    CREATE POLICY "Users can delete own brand memory" ON content_brand_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);
  END IF;
END $$;
