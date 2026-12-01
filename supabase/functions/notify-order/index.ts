// Admin only. Tells the customer when an order changes. Called by the admin as:
//   { number: "TOA-1005", event: "status" | "tracking" | "refund" | "cancelled" }
// Always answers 200 with { whatsapp, email, whatsapp_error?, email_error?, skipped?, reason?, error? }
// so the admin can show exactly what happened.
//
// Email goes out through Resend (RESEND_API_KEY + MAIL_FROM, the same secrets as the receipt email).
// WhatsApp is only sent when the matching approved template is named in a Supabase secret:
//   WA_TPL_SHIPPED   variables: customer_name, order_number, courier, tracking, tracking_url   (also used when tracking is added later)
//   WA_TPL_REFUND    variables: customer_name, order_number
//   (a manually confirmed order reuses WA_TPL_ORDER = toa_order_confirmed, once per order)
//   WA_TPL_DELIVERED variables: customer_name, order_number
//   WA_TPL_CANCELLED variables: customer_name, order_number
// A template secret that is not set is NOT an error: that update simply goes by email only.
import { confirmVars, db, env, firstName, orderItemCount, preflight, reply, SHOP, sendTemplate, validEmail, validPhone } from "../_shared/common.ts";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

async function sendMail(to: string, subject: string, html: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: [to], subject, html }),
  });
  if (r.ok) return { ok: true, error: null as string | null };
  const t = await r.text().catch(() => "");
  console.error("notify-order email failed", r.status, t);
  return { ok: false, error: `Email service said HTTP ${r.status}` };
}

type Kind = "confirmed" | "shipped" | "tracking" | "delivered" | "cancelled" | "refund";

Deno.serve(async (req) => {
  const pf = preflight(req); if (pf) return pf;
  try {
    const d = db();

    // staff only (same check as wa-send)
    const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = tok ? await d.auth.getUser(tok) : { data: null as any };
    if (!u?.user) return reply(req, { error: "Please log in to the admin again." }, 401);
    const { data: staff } = await d.from("profiles").select("id").eq("id", u.user.id).maybeSingle();
    if (!staff) return reply(req, { error: "Not allowed." }, 403);

    const b = await req.json().catch(() => ({}));
    const number = String(b.number ?? "").trim().slice(0, 40);
    const event = String(b.event ?? "");
    if (!number || !["status", "tracking", "refund", "cancelled"].includes(event)) return reply(req, { error: "Unknown request" }, 400);

    const { data: o } = await d.from("orders")
      .select("*")
      .eq("number", number).maybeSingle();
    if (!o) return reply(req, { error: "Order not found." }, 404);

    // what, if anything, should the customer hear about this change?
    let kind: Kind | null = null;
    if (event === "cancelled") kind = "cancelled";
    else if (event === "refund") kind = o.refunded ? "refund" : null;                              // un-marking a refund sends nothing
    else if (event === "tracking") kind = o.tracking && ["shipped", "delivered"].includes(o.status) ? "tracking" : null;
    else if (["confirmed", "shipped", "delivered"].includes(o.status)) kind = o.status as Kind;  // reversing to "pending" sends nothing
    if (!kind) return reply(req, { skipped: true, reason: "no message is needed for this change" });

    const name = firstName(o.customer_name);
    const courier = String(o.courier ?? "").trim();
    const tracking = String(o.tracking ?? "").trim();
    // India Post's page needs the number typed in (no public deep link), so the message carries both the number and the page.
    // every order has its own link (shop.theoneanother.in/track/?t=<token>): it shows status + the India Post number with a Track button
    const isPost = !courier || /india\s*post|speed\s*post|indiapost/i.test(courier);
    const indiaPostUrl = env("INDIAPOST_TRACK_URL") || "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
    const trackUrl = o.track_token ? `${SHOP()}/track/?t=${o.track_token}` : (isPost ? indiaPostUrl : SHOP());
    const trackLine = tracking ? `Courier: ${courier || "India Post"}. Tracking number: ${tracking}. Track it here: ${trackUrl}` : "";

    const copy: Record<Kind, { subject: string; text: string }> = {
      confirmed: { subject: `Order ${o.number} is confirmed`, text: "Good news: your order is confirmed and we are getting it ready." },
      shipped: { subject: `Order ${o.number} has shipped`, text: `Your order is on its way. ${trackLine || "We will share the tracking number soon."}` },
      tracking: { subject: `Tracking for order ${o.number}`, text: `Here is the tracking for your order. ${trackLine}` },
      delivered: { subject: `Order ${o.number} was delivered`, text: "Your order has been delivered. We hope you love it! If anything is not right, just reply to this email or message us on WhatsApp." },
      cancelled: { subject: `Order ${o.number} was cancelled`, text: "Your order has been cancelled. If you already paid, we will refund it and let you know. Questions? Reply to this email or message us on WhatsApp." },
      refund: { subject: `Refund for order ${o.number}`, text: "We have sent your refund. It usually shows in your account within a few working days depending on your bank." },
    };

    const out: Record<string, unknown> = { whatsapp: false, email: false };
    const why: string[] = [];

    // ---- WhatsApp (needs an approved template named in a secret) ----
    // These are transactional order updates, so they are NOT blocked by a STOP-to-offers or cart-reminder opt-out.
    const tplDefaults: Record<string, [string, string]> = { confirmed: ["WA_TPL_ORDER", "toa_order_confirmed"], shipped: ["WA_TPL_SHIPPED", "toa_order_shipped"], tracking: ["WA_TPL_SHIPPED", "toa_order_shipped"], delivered: ["WA_TPL_DELIVERED", "toa_order_delivered"], cancelled: ["WA_TPL_CANCELLED", "toa_order_cancelled"], refund: ["WA_TPL_REFUND", ""] };
    const [tplSecret, tplDefault] = tplDefaults[kind];
    const tpl = env(tplSecret) || tplDefault;
    if (kind === "confirmed" && o.wa_confirm_sent_at) why.push("the order-confirmed WhatsApp was already sent when payment was received");
    else if (!tpl) why.push("no WhatsApp template is set up for this update");
    else if (!validPhone(o.phone)) why.push("the customer's phone number is not valid for WhatsApp");
    else {
      const withTrack = kind === "shipped" || kind === "tracking";
      const cv = kind === "confirmed" ? confirmVars(name, o.number, Number(o.total ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }), await orderItemCount(o.id)) : null;
      const r = cv
        ? await sendTemplate({ to: o.phone, template: tpl, ref: o.number, params: cv.params, names: cv.names })
        : await sendTemplate({
            to: o.phone, template: tpl, ref: o.number,
            params: withTrack ? [name, o.number, courier || "India Post", tracking || "will be shared soon", trackUrl] : [name, o.number],
            names: withTrack ? ["customer_name", "order_number", "courier", "tracking", "tracking_url"] : ["customer_name", "order_number"],
          });
      out.whatsapp = r.ok;
      if (!r.ok) out.whatsapp_error = r.error;
      if (r.ok && kind === "confirmed") await d.from("orders").update({ wa_confirm_sent_at: new Date().toISOString() }).eq("id", o.id);
    }

    // ---- Email ----
    if (!env("RESEND_API_KEY") || !env("MAIL_FROM")) why.push("email is not set up");
    else if (!validEmail(o.email)) why.push("the customer gave no email address");
    else {
      const c = copy[kind];
      const html = `<div style="font-family:Arial,sans-serif;max-width:520px"><h2>Hi ${esc(name)},</h2><p>${esc(c.text)}</p>
<p><b>Order:</b> ${esc(o.number)}</p><p>- theoneanother</p></div>`;
      const r = await sendMail(String(o.email), c.subject, html);
      out.email = r.ok;
      if (!r.ok) out.email_error = r.error;
    }

    if (!out.whatsapp && !out.email && !out.whatsapp_error && !out.email_error) {
      out.skipped = true;
      out.reason = why.join("; ");
    }
    return reply(req, out);
  } catch (e) {
    console.error("notify-order", e);
    return reply(req, { error: "Could not send the update. Please try again." });
  }
});
