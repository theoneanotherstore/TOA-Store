// Automatic cart-recovery WhatsApp. Called by pg_cron every 10 minutes (see sql/6-cart-recovery-cron.sql).
// Sends the approved template (WA_TPL_FOLLOWUP, default toa_cart_followup) ONCE per checkout when:
//   - the customer has been idle for CART_RECOVERY_MINUTES (default 390 = 6 hours 30 minutes)
//   - they ticked "Send me order reminders on WhatsApp" (whatsapp_opt_in)
//   - the checkout is still open and unpaid, and they have not placed an order since
//   - they have not opted out of cart reminders
// Protected by the CRON_SECRET header, not by a user login.
import { db, digits10, env, firstName, preflight, reply, safeEq, SHOP, sendTemplate, sleep, validPhone } from "../_shared/common.ts";

const MINUTES = Number(env("CART_RECOVERY_MINUTES")) || 390;
const MAX_AGE_H = Number(env("CART_RECOVERY_MAX_AGE_HOURS")) || 48;   // never message about a cart older than this
const PER_RUN = 50;

Deno.serve(async (req) => {
  const pf = preflight(req); if (pf) return pf;
  const secret = env("CRON_SECRET");
  if (!secret || !safeEq(req.headers.get("x-cron-secret") ?? "", secret)) return reply(req, { error: "Not allowed." }, 401);
  try {
    const d = db();
    const idleBefore = new Date(Date.now() - MINUTES * 60_000).toISOString();
    const notOlder = new Date(Date.now() - MAX_AGE_H * 3600_000).toISOString();
    const { data: rows, error } = await d.from("rec_checkouts").select("*")
      .in("status", ["active", "abandoned"]).neq("payment_status", "paid").eq("whatsapp_opt_in", true)
      .lte("last_activity_at", idleBefore).gte("last_activity_at", notOlder).limit(200);
    if (error) { console.error("cart-recovery query", error.message); return reply(req, { error: error.message }, 500); }

    let sent = 0, skipped = 0, failed = 0;
    for (const c of rows ?? []) {
      if (sent + failed >= PER_RUN) break;
      const phone = digits10(c.phone);
      if (!validPhone(phone) || !(c.items ?? []).length) { skipped++; continue; }

      // already followed up on WhatsApp for this checkout (manual or automatic)? failed sends do not count, so they are retried
      const { data: prev } = await d.from("rec_messages").select("id").eq("checkout_id", c.id).eq("channel", "whatsapp").neq("status", "failed").limit(1);
      if (prev?.length) { skipped++; continue; }

      const { data: oo } = await d.rpc("wa_is_opted_out", { p: phone });
      if (oo) { skipped++; continue; }

      // placed an order after leaving this cart (e.g. paid from a different checkout)? then do not nag
      const { data: placed } = await d.from("orders").select("id").ilike("phone", `%${phone}`).gt("ts", c.last_activity_at).limit(1);
      if (placed?.length) { skipped++; continue; }

      const items = (c.items ?? []).map((i: any) => `${i.name}${i.qty > 1 ? " x" + i.qty : ""}`).join(", ") || "your items";
      const r = await sendTemplate({ to: phone, template: env("WA_TPL_FOLLOWUP") || "toa_cart_followup", params: [firstName(c.name), items, `${SHOP()}/#r=${c.token}`], names: ["customer_name", "items", "link"], ref: "followup:" + c.id });
      await d.from("rec_messages").insert({ checkout_id: c.id, channel: "whatsapp", status: r.ok ? "sent" : "failed", detail: r.ok ? "Automatic reminder" : String(r.error ?? "failed").slice(0, 200), provider_id: r.id });
      r.ok ? sent++ : failed++;
      await sleep(150);
    }
    return reply(req, { ok: true, due: rows?.length ?? 0, sent, skipped, failed });
  } catch (e) { console.error("cart-recovery", e); return reply(req, { error: "Something went wrong." }, 500); }
});
