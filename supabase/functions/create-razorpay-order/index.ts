// Browser -> { customer:{name,email,phone,address}, items:[{variant_id,qty,note,photos}], coupon_code? }  ->  { order_id, amount }
// The price is always worked out HERE from the variants table. Nothing the browser says about money is trusted.
import { db, env, preflight, reply, validEmail, validPhone } from "../_shared/common.ts";

// Shipping by PIN code: Chennai (600001-600130) Rs 40, every other PIN Rs 70. Keep in step with checkout.js (SHIP).
const SHIP_CHENNAI = 40, SHIP_OTHER = 70, CHENNAI_LO = 600001, CHENNAI_HI = 600130;
const shippingFor = (pin: string) => (Number(pin) >= CHENNAI_LO && Number(pin) <= CHENNAI_HI ? SHIP_CHENNAI : SHIP_OTHER);

Deno.serve(async (req) => {
  const pf = preflight(req); if (pf) return pf;
  try {
    const body = await req.json().catch(() => ({}));
    const c = body?.customer ?? {};
    const customer = { name: String(c.name ?? "").trim().slice(0, 100), email: String(c.email ?? "").trim().slice(0, 200), phone: String(c.phone ?? "").trim().slice(0, 30), address: String(c.address ?? "").slice(0, 600) };
    if (customer.name.length < 2 || !validPhone(customer.phone) || (customer.email && !validEmail(customer.email))) return reply(req, { error: "Please check your name, phone and email." }, 400);

    if (!/\d/.test(customer.address.split(/[,\n]/)[0] ?? "")) return reply(req, { error: "Please enter your door / flat number in the address." }, 400);

    const pincode = String(body?.pincode ?? "").trim();
    if (!/^[1-9]\d{5}$/.test(pincode) || !customer.address.includes(" - " + pincode)) return reply(req, { error: "Please enter a valid 6-digit PIN code." }, 400);
    const shipping = shippingFor(pincode);

    const raw = Array.isArray(body?.items) ? body.items : [];
    if (!raw.length || raw.length > 50) return reply(req, { error: "Your cart is empty." }, 400);
    const items = raw.map((i: any) => ({
      variant_id: Number(i?.variant_id), qty: Math.floor(Number(i?.qty)),
      note: i?.note ? String(i.note).slice(0, 500) : null,
      photos: Array.isArray(i?.photos) ? i.photos.slice(0, 60).map((p: unknown) => String(p).slice(0, 300)) : [],
    }));
    if (items.some((i: any) => !Number.isInteger(i.variant_id) || !(i.qty >= 1 && i.qty <= 100))) return reply(req, { error: "Invalid cart." }, 400);

    const d = db();
    const ids = [...new Set(items.map((i: any) => i.variant_id))];
    const { data: vs, error } = await d.from("variants").select("id,price,stock").in("id", ids);
    if (error || !vs || vs.length !== ids.length) return reply(req, { error: "Some items are no longer available." }, 409);
    // Minimum design files for customised products (same rules as the shop page): UNO 2, polaroid 5, sticker 10, poster / other custom 1.
    // Checked here too, so a changed browser cannot skip it. If the product lookup itself fails, the order is not blocked.
    try {
      const { data: prods } = await d.from("products").select("id,name,type,category_id,customizable,variants(id)");
      const { data: cats } = await d.from("categories").select("id,name");
      for (const i of items) {
        const p: any = (prods ?? []).find((x: any) => (x.variants ?? []).some((v: any) => v.id === i.variant_id));
        if (!p) continue;
        const cat = String((cats ?? []).find((c: any) => c.id == p.category_id)?.name ?? "").toLowerCase();
        const custom = !!p.customizable || /customi[sz]/.test(cat);
        if (!custom) continue;
        const kind = ["poster", "sticker", "polaroid", "uno"].includes(p.type) ? p.type : cat.includes("sticker") ? "sticker" : cat.includes("polaroid") ? "polaroid" : cat.includes("uno") ? "uno" : "poster";
        const min = kind === "uno" ? 2 : kind === "polaroid" ? 5 : kind === "sticker" ? 10 : 1;
        if (i.photos.length < min) return reply(req, { error: `${p.name} needs at least ${min} design${min > 1 ? "s" : ""}. Please add them and try again.` }, 400);
      }
    } catch (e) { console.error("photo minimum check skipped", e); }

    let total = 0;
    for (const i of items) {
      const v: any = vs.find((x: any) => x.id === i.variant_id);
      if (v.stock != null && i.qty > Number(v.stock)) return reply(req, { error: "Stock changed, please review your cart." }, 409);
      total += Number(v.price) * i.qty;
    }
    const { data: m } = await d.from("settings").select("value").eq("key", "min_order").maybeSingle();
    const min = Number(m?.value) || 249;
    if (total < min) return reply(req, { error: `Minimum order is ₹${min}` }, 400);

    // Coupon: re-validated here from the variants table. The browser only sends the code, never an amount.
    let discount = 0, couponCode: string | null = null;
    const codeIn = String(body?.coupon_code ?? "").trim().slice(0, 40);
    if (codeIn) {
      const { data: q, error: qe } = await d.rpc("quote_coupon", { p_code: codeIn, p_items: items.map((i: any) => ({ variant_id: i.variant_id, qty: i.qty })), p_phone: customer.phone });
      if (qe || !q?.valid) return reply(req, { error: q?.message ?? "This coupon could not be applied." }, 400);
      discount = Number(q.discount) || 0; couponCode = String(q.code);
    }
    const amount = Math.round((total - discount + shipping) * 100);   // paise
    const auth = "Basic " + btoa(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`);
    const r = await fetch("https://api.razorpay.com/v1/orders", { method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({ amount, currency: "INR", receipt: "toa_" + Date.now().toString(36), notes: { customer: customer.name, phone: customer.phone, coupon: couponCode ?? "", discount: String(discount), pincode, shipping: String(shipping) } }) });
    const o = await r.json().catch(() => ({}));
    if (!r.ok || !o?.id) { console.error("razorpay order failed", JSON.stringify(o)); return reply(req, { error: "Could not start the payment. Please try again." }, 502); }

    const ins = await d.from("razorpay_pending").insert({ rzp_order_id: o.id, status: "created", amount, customer: { ...customer, pincode, shipping }, items, coupon_code: couponCode, discount });
    if (ins.error) { console.error("pending insert failed", ins.error.message); return reply(req, { error: "Could not start the payment. Please try again." }, 500); }
    return reply(req, { order_id: o.id, amount });
  } catch (e) { console.error(e); return reply(req, { error: "Something went wrong." }, 500); }
});
