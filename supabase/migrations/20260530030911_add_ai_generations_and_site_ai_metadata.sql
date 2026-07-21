/*
  # Add AI generation infrastructure

  1. New Tables
    - `ai_generations` — logs every AI generation call with token counts and cost estimates

  2. Modified Tables
    - `sites` — adds `ai_metadata` (jsonb) for storing model used, prompt summary, image style, etc.

  3. Security
    - RLS enabled on `ai_generations`
    - Users can only read/insert their own generation logs
*/

-- ai_generations logging table
CREATE TABLE IF NOT EXISTS ai_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  site_id uuid REFERENCES sites(id) ON DELETE SET NULL,
  page_id uuid REFERENCES pages(id) ON DELETE SET NULL,
  task_type text NOT NULL,
  model text NOT NULL DEFAULT '',
  prompt_summary text NOT NULL DEFAULT '',
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  cost_estimate numeric(10, 6) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'success',
  error_message text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ai_generations"
  ON ai_generations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own ai_generations"
  ON ai_generations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS ai_generations_user_id_idx ON ai_generations (user_id);
CREATE INDEX IF NOT EXISTS ai_generations_site_id_idx ON ai_generations (site_id);

-- Add ai_metadata column to sites if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'ai_metadata'
  ) THEN
    ALTER TABLE sites ADD COLUMN ai_metadata jsonb;
  END IF;
END $$;

-- Add generation_prompt column to sites if not exists (for storing original prompt)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sites' AND column_name = 'generation_prompt'
  ) THEN
    ALTER TABLE sites ADD COLUMN generation_prompt text NOT NULL DEFAULT '';
  END IF;
END $$;
