-- Customer photos on reviews. Run once in the Supabase SQL Editor.

ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photo_urls text[];

-- Public bucket for review photos (images only, 8 MB each)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('review-photos', 'review-photos', true, 8388608, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 8388608;

DROP POLICY IF EXISTS "review photos upload" ON storage.objects;
CREATE POLICY "review photos upload" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'review-photos' AND name LIKE 'uploads/%');

DROP POLICY IF EXISTS "review photos read" ON storage.objects;
CREATE POLICY "review photos read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'review-photos');

-- Admin (signed in) can delete photos when a review is deleted
DROP POLICY IF EXISTS "review photos delete" ON storage.objects;
CREATE POLICY "review photos delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'review-photos');
