/*
# Storage RLS policies for payment-slips bucket

1. Security
- Allow anon + authenticated users to upload files to payment-slips bucket.
- Allow anon + authenticated users to read files from payment-slips bucket.
*/

DROP POLICY IF EXISTS "allow_anon_upload_slips" ON storage.objects;
CREATE POLICY "allow_anon_upload_slips" ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'payment-slips');

DROP POLICY IF EXISTS "allow_anon_select_slips" ON storage.objects;
CREATE POLICY "allow_anon_select_slips" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'payment-slips');

DROP POLICY IF EXISTS "allow_anon_update_slips" ON storage.objects;
CREATE POLICY "allow_anon_update_slips" ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'payment-slips');

DROP POLICY IF EXISTS "allow_anon_delete_slips" ON storage.objects;
CREATE POLICY "allow_anon_delete_slips" ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'payment-slips');
