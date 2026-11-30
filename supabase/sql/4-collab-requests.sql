-- Reel / room-tour collab requests from /collab/. Run once in Supabase SQL Editor (safe to re-run).
-- Visitors can only INSERT a request; staff (anyone with a profiles row) can read and update status.

create table if not exists public.collab_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 100),
  instagram text not null check (char_length(instagram) between 1 and 40),
  followers text not null check (followers in ('Under 5K','5K to 20K','20K to 100K','100K+')),
  content_types text[] not null default '{}' check (cardinality(content_types) <= 5),
  whatsapp text not null check (whatsapp ~ '^[6-9][0-9]{9}$'),
  email text check (email is null or char_length(email) <= 150),
  message text check (message is null or char_length(message) <= 1000),
  status text not null default 'new' check (status in ('new','contacted','accepted','declined'))
);

alter table public.collab_requests enable row level security;

drop policy if exists "Anyone can send a collab request" on public.collab_requests;
create policy "Anyone can send a collab request" on public.collab_requests
  for insert to anon, authenticated with check (status = 'new');

drop policy if exists "Staff read collab requests" on public.collab_requests;
create policy "Staff read collab requests" on public.collab_requests
  for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid()));

drop policy if exists "Staff update collab requests" on public.collab_requests;
create policy "Staff update collab requests" on public.collab_requests
  for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

revoke all on public.collab_requests from anon, authenticated;
grant insert (name, instagram, followers, content_types, whatsapp, email, message) on public.collab_requests to anon, authenticated;
grant select, update on public.collab_requests to authenticated;
