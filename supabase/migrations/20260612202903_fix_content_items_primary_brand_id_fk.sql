/*
  # Fix content_items.primary_brand_id FK

  The FK was pointing to the web-builder `brands` table instead of
  the Content Factory `content_brands` table. This caused every insert
  from the generate page to fail silently with a FK violation.
*/

ALTER TABLE content_items
  DROP CONSTRAINT IF EXISTS content_items_primary_brand_id_fkey;

ALTER TABLE content_items
  ADD CONSTRAINT content_items_primary_brand_id_fkey
    FOREIGN KEY (primary_brand_id)
    REFERENCES content_brands(id)
    ON DELETE SET NULL;
