/*
# Extend brand_asset_library asset types

1. Modified Tables
  - `brand_asset_library`: Updated CHECK constraint to allow additional asset types
    - Added: mockup, approved_example, rejected_example
  
2. Important Notes
  - The original constraint only allowed 17 types
  - The UI exposes 20 types, causing silent insert failures for the 3 missing types
  - This migration drops and recreates the constraint to include all valid types
*/

ALTER TABLE brand_asset_library DROP CONSTRAINT IF EXISTS brand_asset_library_asset_type_check;

ALTER TABLE brand_asset_library ADD CONSTRAINT brand_asset_library_asset_type_check
  CHECK (asset_type IN (
    'mascot', 'logo', 'icon', 'illustration', 'pattern', 'background',
    'character_pose', 'graphic_element', 'shape', 'badge', 'frame',
    'overlay', 'texture', 'sticker', 'cta', 'decoration', 'photograph',
    'mockup', 'approved_example', 'rejected_example'
  ));