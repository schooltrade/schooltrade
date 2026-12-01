CREATE POLICY "Chat photos can be uploaded" ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'chat-photos' AND name ~ '^chat/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|gif)$');
CREATE POLICY "Chat photos can be opened by path" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'chat-photos');