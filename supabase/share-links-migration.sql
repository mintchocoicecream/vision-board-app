-- Run this in Supabase SQL Editor for an existing Vision Board project.
-- The full-resolution image remains in the public Storage bucket; this column
-- stores a 1200x630 JPEG used by social-link previews.

alter table public.vision_boards
  add column if not exists social_preview_image_url text;

-- A public share URL is intentionally readable by anyone who has the link.
-- The browser viewer and the Vercel share-page function use the anon key.
alter table public.vision_boards enable row level security;

drop policy if exists "Allow anonymous share insert response" on public.vision_boards;
create policy "Allow public shared board reads"
on public.vision_boards
for select
to anon
using (true);

-- Keep the existing anonymous insert policy used by the editor:
-- create policy "Allow anonymous share inserts"
-- on public.vision_boards for insert to anon with check (true);

-- The vision-boards Storage bucket must be PUBLIC, and anon uploads must be allowed:
-- create policy "Allow anonymous vision board preview uploads"
-- on storage.objects for insert to anon
-- with check (bucket_id = 'vision-boards');
