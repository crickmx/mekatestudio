/*
  # Add robot_id to content_brand_memory and auto-memory on approve/reject

  1. Changes to content_brand_memory
     - Add `robot_id` (uuid, nullable) to link memories to the robot that generated the content
     - Index on robot_id for faster queries

  2. New function + trigger on content_items
     - When approval_status changes to 'approved' or 'rejected', automatically insert a record
       in content_brand_memory with type 'approved_copy' or 'rejected_copy'
     - Links to both brand and robot for richer context
*/

-- Add robot_id column to content_brand_memory
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'content_brand_memory' AND column_name = 'robot_id'
  ) THEN
    ALTER TABLE content_brand_memory ADD COLUMN robot_id uuid REFERENCES content_robots(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS content_brand_memory_robot_id_idx ON content_brand_memory(robot_id);

-- Function to auto-insert memory when content is approved/rejected
CREATE OR REPLACE FUNCTION auto_insert_content_memory()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire when approval_status actually changes to approved or rejected
  IF (OLD.approval_status IS DISTINCT FROM NEW.approval_status)
     AND NEW.approval_status IN ('approved', 'rejected') THEN

    INSERT INTO content_brand_memory (
      brand_id,
      user_id,
      robot_id,
      type,
      title,
      content,
      created_at
    )
    VALUES (
      NEW.primary_brand_id,
      NEW.user_id,
      NEW.robot_id,
      CASE WHEN NEW.approval_status = 'approved' THEN 'approved_copy' ELSE 'rejected_copy' END,
      COALESCE(NEW.title, LEFT(NEW.topic, 100)),
      LEFT(COALESCE(NEW.final_copy, ''), 500),
      now()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists then recreate
DROP TRIGGER IF EXISTS trg_auto_insert_content_memory ON content_items;

CREATE TRIGGER trg_auto_insert_content_memory
  AFTER UPDATE OF approval_status ON content_items
  FOR EACH ROW
  EXECUTE FUNCTION auto_insert_content_memory();
