// Runs every 10 minutes from pg_cron (see sql/6-cart-recovery-cron.sql). Protected by the CRON_SECRET header.
// Job 1: cart recovery. ONE approved WhatsApp template per checkout, CART_RECOVERY_MINUTES (default 390 = 6h 30m) after the last
//        activity, only if the customer ticked the WhatsApp box, has not paid / ordered since, and has not opted out.
// Job 2: retry "order confirmed" WhatsApp for paid orders whose first send failed (for example the template was still in review).
import { confirmVars, db, digits10, env, firstName, orderItemCount, preflight, reply, safeEq, SHOP, sendTemplate, sleep, validPhone } from "../_shared/common.ts";

const MINUTES = Number(env("CART_RECOVERY_MINUTES")) || 390;
const MAX_AGE_H = Number(env("CART_RECOVERY_MAX_AGE_HOURS")) || 48;   // never message about a cart older than this
const PER_RUN = 50;
const ms = (v: unknown) => { const t = typeof v === "number" ? v : new Date(String(v ?? "")).getTime(); return Number.isFinite(t) ? t : 0; };

async function cartRecovery() {
  const d = db();
  const now = Date.now();
  const base = () => d.from("rec_checkouts").select("*").in("status", ["active", "abandoned"]).eq("whatsapp_opt_in", true);
  // narrow in SQL when the column exists, otherwise fall back to filtering in code
  let q = await base().lte("last_activity_at", new Date(now - MINUTES * 60_000).toISOString()).gte("last_activity_at", new Date(now - MAX_AGE_H * 3600_000).toISOString()).limit(300);
  if (q.error) q = await base().limit(500);
  if (q.error) { console.error("cart-recovery query", q.error.message); return { error: q.error.message }; }

  let sent = 0, skipped = 0, failed = 0;
  const why: Record<string, number> = {};   // why each cart was skipped, returned in the response and logged
  const skip = (r: string) => { skipped++; why[r] = (why[r] ?? 0) + 1; };
  for (const c of (q.data ?? []) as any[]) {
    if (sent + failed >= PER_RUN) break;
    const last = ms(c.last_activity_at ?? c.updated_at ?? c.created_at);
    const phone = digits10(c.phone);
    if (!last) { skip("no_activity_time"); continue; }
    if (now - last < MINUTES * 60_000) { skip("too_recent"); continue; }
    if (now - last > MAX_AGE_H * 3600_000) { skip("older_than_max_age"); continue; }
    if (c.payment_status === "paid" || c.order_number) { skip("already_paid_or_ordered"); continue; }
    if (!validPhone(phone)) { skip("invalid_phone"); continue; }
    if (!(c.items ?? []).length) { skip("empty_cart"); continue; }

    // already followed up on WhatsApp for this checkout (manual or automatic)? failed sends do not count, so they are retried
    const { data: prev } = await d.from("rec_messages").select("id").eq("checkout_id", c.id).eq("channel", "whatsapp").neq("status", "failed").limit(1);
    if (prev?.length) { skip("already_followed_up"); continue; }
    const { data: oo } = await d.rpc("wa_is_opted_out", { p: phone });
    if (oo) { skip("opted_out"); continue; }

    // placed an order after leaving this cart? then do not nag (orders.created_at is a timestamp)
    const { data: mine } = await d.from("orders").select("id,created_at").ilike("phone", `%${phone}`).limit(30);
    if ((mine ?? []).some((o: any) => ms(o.created_at) > last)) { skip("ordered_since"); continue; }

    const items = (c.items ?? []).map((i: any) => `${i.name}${i.qty > 1 ? " x" + i.qty : ""}`).join(", ") || "your items";
    const r = await sendTemplate({ to: phone, template: env("WA_TPL_FOLLOWUP") || "toa_cart_followup", params: [firstName(c.name), items, `${SHOP()}/#r=${c.token}`], names: ["customer_name", "items", "link"], ref: "followup:" + c.id });
    await d.from("rec_messages").insert({ checkout_id: c.id, channel: "whatsapp", status: r.ok ? "sent" : "failed", detail: r.ok ? "Automatic reminder" : String(r.error ?? "failed").slice(0, 200), provider_id: r.id });
    r.ok ? sent++ : failed++;
    await sleep(150);
  }
  const out = { due: q.data?.length ?? 0, sent, skipped, failed, why };
  console.log("cart-recovery run", JSON.stringify(out));
  return out;
}

async function retryConfirmations() {
  const d = db();
  const since = Date.now() - 24 * 3600_000;
  const { data, error } = await d.from("orders").select("*").eq("paid", true).not("razorpay_payment_id", "is", null).is("wa_confirm_sent_at", null).limit(100);
  if (error) { console.error("confirm retry query", error.message); return { error: error.message }; }
  let retried = 0, failed = 0, skipped = 0;
  for (const o of (data ?? []) as any[]) {
    const t = ms(o.created_at ?? o.ts);
    if (!t || t < since || Date.now() - t < 10 * 60_000 || o.status === "cancelled" || !validPhone(o.phone)) { skipped++; continue; }
    // give up after 3 failed attempts so a broken template does not spam the log
    const { count } = await d.from("wa_messages").select("id", { count: "exact", head: true }).eq("ref", o.number).eq("status", "failed");
    if ((count ?? 0) >= 3) { skipped++; continue; }
    const claim = await d.from("orders").update({ wa_confirm_sent_at: new Date().toISOString() }).eq("id", o.id).is("wa_confirm_sent_at", null).select("id");
    if (!claim.data?.length) continue;
    const amount = Number(o.pay_amount ?? o.total ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
    const v = confirmVars(firstName(o.customer_name), o.number, amount, await orderItemCount(o.id));
    const r = await sendTemplate({ to: o.phone, template: env("WA_TPL_ORDER") || "toa_order_confirmed", params: v.params, names: v.names, ref: o.number });
    if (r.ok) retried++; else { failed++; await d.from("orders").update({ wa_confirm_sent_at: null }).eq("id", o.id); }
    await sleep(150);
  }
  return { retried, failed, skipped };
}

Deno.serve(async (req) => {
  const pf = preflight(req); if (pf) return pf;
  const secret = env("CRON_SECRET");
  if (!secret || !safeEq(req.headers.get("x-cron-secret") ?? "", secret)) return reply(req, { error: "Not allowed." }, 401);
  try { return reply(req, { ok: true, cart: await cartRecovery(), confirmations: await retryConfirmations() }); }
  catch (e) { console.error("cart-recovery", e); return reply(req, { error: "Something went wrong." }, 500); }
});
