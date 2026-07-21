/*
  # Add parent_slug to pages and contact fields to sites

  1. pages table
     - Add `parent_slug` (text, nullable) — stores the slug of the parent page
       for building hierarchical navigation menus

  2. sites table
     - Add `ai_metadata` (jsonb) — stores AI generation metadata including
       navigation/footer columns, contact data, and site configuration
     - Add `phone` (text)
     - Add `whatsapp` (text)
     - Add `email` (text)
     - Add `address` (text)
     - Add `social_networks` (text[])
     - Add `generation_prompt` if not exists (text)

  These fields power the site-layout navigation and footer, enabling
  hierarchical menus and real contact data display.
*/

-- Add parent_slug to pages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pages' AND column_name = 'parent_slug'
  ) THEN
    ALTER TABLE pages ADD COLUMN parent_slug text DEFAULT NULL;
  END IF;
END $$;

-- Add ai_metadata to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'ai_metadata'
  ) THEN
    ALTER TABLE sites ADD COLUMN ai_metadata jsonb DEFAULT NULL;
  END IF;
END $$;

-- Add phone to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'phone'
  ) THEN
    ALTER TABLE sites ADD COLUMN phone text DEFAULT '';
  END IF;
END $$;

-- Add whatsapp to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'whatsapp'
  ) THEN
    ALTER TABLE sites ADD COLUMN whatsapp text DEFAULT '';
  END IF;
END $$;

-- Add email to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'email'
  ) THEN
    ALTER TABLE sites ADD COLUMN email text DEFAULT '';
  END IF;
END $$;

-- Add address to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'address'
  ) THEN
    ALTER TABLE sites ADD COLUMN address text DEFAULT '';
  END IF;
END $$;

-- Add social_networks to sites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'social_networks'
  ) THEN
    ALTER TABLE sites ADD COLUMN social_networks text[] DEFAULT '{}';
  END IF;
END $$;

-- Add nav_metadata to sites (stores mainMenu + footerColumns from AI generation)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'nav_metadata'
  ) THEN
    ALTER TABLE sites ADD COLUMN nav_metadata jsonb DEFAULT NULL;
  END IF;
END $$;
