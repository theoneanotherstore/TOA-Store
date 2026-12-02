-- One-line description under each product category (set in Admin > Items > Manage categories). Run once in Supabase SQL Editor. Safe to re-run.
alter table public.categories add column if not exists tagline text;
alter table public.categories drop constraint if exists categories_tagline_len;
alter table public.categories add constraint categories_tagline_len check (tagline is null or char_length(tagline) <= 120);
