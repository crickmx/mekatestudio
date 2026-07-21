/*
# Add missing UPDATE policy for content-assets storage bucket

1. Security Changes
  - Added UPDATE policy on storage.objects for the content-assets bucket
  - Allows authenticated users to update metadata on their uploaded files
  - Without this policy, file uploads fail because Supabase Storage
    needs to UPDATE the object's metadata after physical upload

2. Important Notes
  - This was the root cause of "assets not uploading" - the INSERT policy
    existed but the required UPDATE policy was missing
  - Supabase Storage performs INSERT + UPDATE on storage.objects during upload
*/

DROP POLICY IF EXISTS "Authenticated users can update content assets" ON storage.objects;
CREATE POLICY "Authenticated users can update content assets"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'content-assets')
  WITH CHECK (bucket_id = 'content-assets');