-- Unique tracking link per order: shop.theoneanother.in/track/?t=<token>
-- Run once in the Supabase SQL editor (safe to re-run). Existing orders get a token too.
alter table public.orders add column if not exists track_token text not null default replace(gen_random_uuid()::text, '-', '');
create unique index if not exists orders_track_token_uq on public.orders (track_token);

-- Public lookup: returns ONLY non-sensitive fields (no phone, address or email). The 32-character token is the key.
create or replace function public.track_order(tok text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', o.number, 'first_name', split_part(coalesce(o.customer_name,''), ' ', 1),
    'status', o.status, 'placed_at', o.ts, 'courier', o.courier, 'tracking', o.tracking, 'refunded', coalesce(o.refunded, false))
  from public.orders o where length(tok) = 32 and o.track_token = tok limit 1
$$;
revoke all on function public.track_order(text) from public;
grant execute on function public.track_order(text) to anon, authenticated;
