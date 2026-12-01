-- Shipping charged on each order (Chennai Rs 40, rest Rs 70). Run once in the Supabase SQL editor.
alter table public.orders add column if not exists shipping_amount numeric not null default 0;
