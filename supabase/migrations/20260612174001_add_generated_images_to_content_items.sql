-- Add generated_images column to store image URLs inline on the item row
ALTER TABLE content_items
  ADD COLUMN IF NOT EXISTS generated_images jsonb DEFAULT '[]'::jsonb;

-- Add an update-timestamp function if not present, used below
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
