-- "My orders" for a logged-in customer (the /account/ page). Run once in Supabase SQL Editor. Safe to re-run.
-- A customer proves their phone number with the WhatsApp code, so their orders are the ones placed with that same phone number
-- (last 10 digits, so "+91 95978 33705", "095978 33705" and "9597833705" all match). Older orders show up too.
-- The function takes no arguments: it can only ever return the orders of the person calling it. Nothing sensitive is returned
-- (no address, no email, no payment id).

-- speeds up the phone match
create index if not exists orders_phone10_idx on public.orders ((right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10)));

create or replace function public.my_account_orders() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare ph text;
begin
  if auth.uid() is null then return '[]'::jsonb; end if;
  select right(regexp_replace(coalesce(a.phone, ''), '\D', '', 'g'), 10) into ph
  from public.customer_accounts a where a.id = auth.uid();
  if ph is null or length(ph) < 10 then return '[]'::jsonb; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'number',      o.number,
      'placed',      o.created_at,
      'total',       o.total,
      'status',      o.status,
      'paid',        coalesce(o.paid, false),
      'refunded',    coalesce(o.refunded, false),
      'courier',     o.courier,
      'tracking',    o.tracking,
      'track_token', o.track_token,
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('n', i.product_name, 'v', i.variant_name, 'q', i.qty, 'p', i.price) order by i.id)
        from public.order_items i where i.order_id = o.id
      ), '[]'::jsonb)
    ) order by o.created_at desc)
    from (
      select * from public.orders
      where right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) = ph
      order by created_at desc limit 100
    ) o
  ), '[]'::jsonb);
end $$;

revoke all on function public.my_account_orders() from public, anon;
grant execute on function public.my_account_orders() to authenticated;
