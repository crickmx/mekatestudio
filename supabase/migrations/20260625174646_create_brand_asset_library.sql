-- Brand Asset Library: Central catalog of reusable PNG assets for composition
CREATE TABLE IF NOT EXISTS brand_asset_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES content_brands(id) ON DELETE CASCADE,
  
  asset_type text NOT NULL CHECK (asset_type IN (
    'mascot', 'logo', 'icon', 'illustration', 'pattern', 'background',
    'character_pose', 'graphic_element', 'shape', 'badge', 'frame',
    'overlay', 'texture', 'sticker', 'cta', 'decoration', 'photograph'
  )),
  name text NOT NULL,
  description text,
  
  storage_path text NOT NULL,
  public_url text NOT NULL,
  
  width_px integer,
  height_px integer,
  has_transparency boolean DEFAULT true,
  
  safe_margin_px integer DEFAULT 20,
  suggested_max_width_percent integer DEFAULT 50,
  suggested_positions text[] DEFAULT ARRAY['center'],
  
  layer_priority integer DEFAULT 100,
  
  tags text[] DEFAULT ARRAY[]::text[],
  is_primary boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_brand_asset_library_brand ON brand_asset_library(brand_id, is_active);
CREATE INDEX idx_brand_asset_library_type ON brand_asset_library(brand_id, asset_type);

ALTER TABLE brand_asset_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_brand_assets" ON brand_asset_library FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "insert_own_brand_assets" ON brand_asset_library FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "update_own_brand_assets" ON brand_asset_library FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "delete_own_brand_assets" ON brand_asset_library FOR DELETE
  TO authenticated USING (user_id = auth.uid());
