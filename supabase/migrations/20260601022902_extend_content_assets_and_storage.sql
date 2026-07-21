/*
  # Extend content_assets table with missing columns

  Adds:
  - user_id (required for RLS)
  - storage_path
  - dimensions
  - is_carousel
  - slide_index
  
  Also enables RLS and creates bucket if missing.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'content_assets' AND column_name = 'user_id') THEN
    ALTER TABLE content_assets ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'content_assets' AND column_name = 'storage_path') THEN
    ALTER TABLE content_assets ADD COLUMN storage_path text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'content_assets' AND column_name = 'dimensions') THEN
    ALTER TABLE content_assets ADD COLUMN dimensions text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'content_assets' AND column_name = 'is_carousel') THEN
    ALTER TABLE content_assets ADD COLUMN is_carousel boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'content_assets' AND column_name = 'slide_index') THEN
    ALTER TABLE content_assets ADD COLUMN slide_index integer;
  END IF;
END $$;

ALTER TABLE content_assets ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'content_assets' AND policyname = 'Users can select own content assets') THEN
    CREATE POLICY "Users can select own content assets"
      ON content_assets FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'content_assets' AND policyname = 'Users can insert own content assets') THEN
    CREATE POLICY "Users can insert own content assets"
      ON content_assets FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'content_assets' AND policyname = 'Users can update own content assets') THEN
    CREATE POLICY "Users can update own content assets"
      ON content_assets FOR UPDATE TO authenticated
      USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'content_assets' AND policyname = 'Users can delete own content assets') THEN
    CREATE POLICY "Users can delete own content assets"
      ON content_assets FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('content-assets', 'content-assets', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Anyone can read content assets') THEN
    CREATE POLICY "Anyone can read content assets"
      ON storage.objects FOR SELECT TO public
      USING (bucket_id = 'content-assets');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Authenticated users can upload content assets') THEN
    CREATE POLICY "Authenticated users can upload content assets"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'content-assets');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Users can delete own content asset files') THEN
    CREATE POLICY "Users can delete own content asset files"
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'content-assets');
  END IF;
END $$;
