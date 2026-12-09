-- Runs the automatic cart-recovery WhatsApp every 10 minutes.
--
-- BEFORE YOU RUN THIS
--  1) Supabase Dashboard > Database > Extensions: enable pg_cron and pg_net.
--  2) Pick ONE secret (letters and numbers only, e.g. the output of: openssl rand -hex 24).
--  3) Save that exact value as the Edge Function secret  CRON_SECRET
--     (Dashboard > Edge Functions > Secrets, or: supabase secrets set CRON_SECRET=yourvalue).
--  4) Type your project ref and the SAME secret in the two lines marked  <-- EDIT,  then run the whole script once.
--     Type only the values: no < > brackets, no extra quotes, no spaces.
--     A mismatch makes every call fail with 401 "Not allowed." and no reminder is ever sent.

do $setup$
declare
  v_ref    text := 'YOUR_PROJECT_REF';   -- <-- EDIT  (the part before .supabase.co)
  v_secret text := 'YOUR_CRON_SECRET';   -- <-- EDIT  (same value as the CRON_SECRET Edge Function secret)
begin
  if v_ref like '%YOUR\_%' escape '\' or v_secret like '%YOUR\_%' escape '\' then
    raise exception 'Edit v_ref and v_secret first.';
  end if;
  perform cron.unschedule('toa-cart-recovery') where exists (select 1 from cron.job where jobname = 'toa-cart-recovery');
  perform cron.schedule('toa-cart-recovery', '*/10 * * * *', format(
    $job$ select net.http_post(url := %L, headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', %L), body := '{}'::jsonb); $job$,
    'https://' || v_ref || '.supabase.co/functions/v1/cart-recovery', v_secret));
end
$setup$;

-- CHECK (run about 10 minutes later). You want status_code 200 and content like {"ok":true,"cart":{"due":0,"sent":0,...,"why":{...}}}
--   select status_code, content, created from net._http_response order by created desc limit 3;
-- 401 = the two secrets differ. 404 = the cart-recovery function is not deployed.
-- Inside the response, "why" lists the reason each cart was skipped (too_recent, older_than_max_age, opted_out, ...).
