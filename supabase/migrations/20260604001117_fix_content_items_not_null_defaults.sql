/*
  # Fix content_items NOT NULL constraints

  Adds default values to NOT NULL columns that have no default,
  preventing silent insert failures when those fields are omitted.

  1. Changes
     - `secondary_brands` default → empty array (was NOT NULL, no default → always failed)
     - `robot_used` default → empty string (was NOT NULL, no default → would fail without value)
*/

ALTER TABLE content_items
  ALTER COLUMN secondary_brands SET DEFAULT '{}',
  ALTER COLUMN robot_used SET DEFAULT '';
