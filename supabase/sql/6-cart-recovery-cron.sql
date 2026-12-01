-- Runs the automatic cart-recovery WhatsApp every 10 minutes.
-- 1) Supabase Dashboard > Database > Extensions: enable pg_cron and pg_net.
-- 2) Replace <PROJECT_REF> and <CRON_SECRET> below (the same value you set as the CRON_SECRET secret), then run once.
select cron.unschedule('toa-cart-recovery') where exists (select 1 from cron.job where jobname = 'toa-cart-recovery');
select cron.schedule('toa-cart-recovery', '*/10 * * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/cart-recovery',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  );
$$);
