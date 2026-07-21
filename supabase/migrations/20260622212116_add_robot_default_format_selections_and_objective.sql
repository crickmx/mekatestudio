ALTER TABLE content_robots
  ADD COLUMN IF NOT EXISTS default_format_selections JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS default_objective TEXT DEFAULT '';
