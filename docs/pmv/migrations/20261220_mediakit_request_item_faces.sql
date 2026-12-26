-- Persist the public Media Kit face selection alongside each support line.
-- Additive and backwards-compatible: existing requests retain an empty selection.
ALTER TABLE mediakit_request_items
  ADD COLUMN IF NOT EXISTS selected_face_keys jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'mediakit_request_items_selected_face_keys_array') THEN
    ALTER TABLE mediakit_request_items
      ADD CONSTRAINT mediakit_request_items_selected_face_keys_array
      CHECK (jsonb_typeof(selected_face_keys) = 'array');
  END IF;
END $$;
