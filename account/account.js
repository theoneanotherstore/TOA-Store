/* /account/ page.
   1. Customer enters their mobile number          -> wa-otp "send"   (6-digit code arrives on WhatsApp)
   2. Customer enters the code                      -> wa-otp "verify" (creates the account the first time, or finds it), then a session
   3. New customer (no name saved yet) enters name + delivery address
   4. Account page: Profile, My Orders (their previous orders), Address Book, Help Center, Wishlist, Logout
   Uses the same Supabase project and Edge Function as the rest of the shop, so the login also works on the shop pages (checkout fills in name and address). */
(function () {
  "use strict";
  var app = document.getElementById("app");
  var URL_ = "https://eymxrutbkbtglynynokb.supabase.co", KEY = "sb_publishable_wyqPB_t2uyQjEN_JFDdQLA_vAPUV79U";
  var WA = "917397193050";
  if (typeof supabase === "undefined") { app.innerHTML = '<p class="mut acc-load">Could not load. Check your internet connection and refresh the page.</p>'; return; }
  var s = supabase.createClient(URL_, KEY);

  var E = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];
  var TABS = ["profile", "orders", "address", "help"];
  var PHONE = /^(\+91|91|0)?[6-9][0-9]{9}$/;
  var SITEKEY = ((document.querySelector('meta[name="turnstile-sitekey"]') || {}).content || "").trim();
  var tel = function (v) { return String(v || "").replace(/\D/g, "").slice(-10); };

  var user = null, info = null, ready = false, verifying = false, pend = null, tick = null, flash = "", ordersTok = 0;
  var cap = { id: null, tok: "" };

  /* ---------- small helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var isCust = function (u) { return !!(u && u.user_metadata && u.user_metadata.account_type === "customer"); };
  var nameOf = function () { return ((info && info.name) || (user && user.user_metadata && user.user_metadata.name) || "").trim(); };
  var phoneOf = function () { return tel((info && info.phone) || (user && user.user_metadata && user.user_metadata.phone) || ""); };
  var addrOf = function () { return (user && user.user_metadata && user.user_metadata.address) || {}; };
  var tabNow = function () { var t = new URLSearchParams(location.search).get("tab"); return TABS.indexOf(t) >= 0 ? t : "profile"; };
  var inr = function (n) { return "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); };
  var fd = function (t) { return t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""; };
  function nice(m) {
    m = String(m || "");
    if (/rate limit|too many/i.test(m)) return "Too many tries. Please wait a few minutes and try again.";
    if (/failed to fetch|network/i.test(m)) return "Network problem. Check your internet and try again.";
    return m || "Something went wrong. Please try again.";
  }
  function msg(id, t, ok) { var el = $(id); if (el) { el.className = ok ? "okm" : "er"; el.textContent = t || ""; } }

  /* calls the wa-otp Edge Function; always resolves to {data} or {error:"readable text"} */
  function call(body) {
    return s.functions.invoke("wa-otp", { body: body }).then(function (r) {
      if (!r.error) return { data: r.data };
      var c = r.error.context;
      if (c && typeof c.json === "function") return c.json().then(function (j) { return { error: (j && j.error) || nice(r.error.message) }; }, function () { return { error: nice(r.error.message) }; });
      return { error: nice(r.error.message) };
    }, function (err) { return { error: nice(err && err.message) }; });
  }

  /* ---------- captcha (only when a Turnstile site key is set in the page) ---------- */
  function mountCaptcha() {
    cap.tok = ""; cap.id = null;
    var box = $("cf"); if (!SITEKEY || !box) return;
    function r() { cap.id = window.turnstile.render(box, { sitekey: SITEKEY, callback: function (t) { cap.tok = t; }, "expired-callback": function () { cap.tok = ""; } }); }
    if (window.turnstile) return r();
    var sc = document.createElement("script"); sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true; sc.onload = r; document.head.appendChild(sc);
  }
  function resetCaptcha() { cap.tok = ""; try { if (window.turnstile && cap.id != null) window.turnstile.reset(cap.id); } catch (_) { } }

  /* ---------- header avatar ---------- */
  function paintHeader() {
    var h = $("hAcct"); if (!h) return;
    if (user && nameOf()) { h.innerHTML = '<span class="av">' + E(nameOf().charAt(0)) + "</span>"; }
    else if (user) { h.innerHTML = '<span class="av">' + E(phoneOf().charAt(0) || "?") + "</span>"; }
  }

  function loadInfo() {
    if (!user) { info = null; paintHeader(); return Promise.resolve(); }
    return s.from("customer_accounts").select("name,phone").eq("id", user.id).maybeSingle().then(function (r) { info = (r && r.data) || null; paintHeader(); }, function () { paintHeader(); });
  }

  /* ---------- routing: ?tab=orders etc. ---------- */
  function nav(tab, replace) {
    var u = "/account/?tab=" + tab;
    try { history[replace ? "replaceState" : "pushState"]({}, "", u); } catch (_) { }
    render();
  }
  window.addEventListener("popstate", function () { render(); });

  /* ---------- render ---------- */
  function render() {
    clearInterval(tick);
    if (!ready) return;
    if (user && !verifying) {
      if (nameOf().length < 2) return viewSetup();
      return viewAccount(tabNow());
    }
    if (pend) return viewOtp(false);
    viewLogin();
  }

  /* step 1: mobile number */
  function artPanel() {
    return '<div class="auth-art"><span class="brand">theoneanother</span><p>The one you never were</p><small>Custom posters, stickers, polaroids and UNO cards printed from your own photos.</small></div>';
  }
  function viewLogin() {
    document.title = "Sign up or log in – theoneanother";
    app.innerHTML = '<section class="auth">' + artPanel() + '<div class="auth-form"><h1>Signup or login</h1>' +
      '<form id="f" novalidate><label class="fl ph"><span class="lb">Mobile*</span><b>+91</b><input id="p" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" aria-label="Mobile number" required></label>' +
      '<p class="terms">We will send a 6-digit code on WhatsApp. By continuing, I agree to the <a href="/policies/terms-of-service/">Terms of Use</a> and <a href="/policies/privacy-policy/">Privacy Policy</a>.</p>' +
      '<div id="cf"></div><div id="m" class="er" role="alert"></div><button class="pri" id="go" type="submit" disabled>Continue</button></form></div></section>';
    mountCaptcha();
    var p = $("p"), go = $("go");
    p.focus();
    p.oninput = function () { p.value = p.value.replace(/[^\d+\s-]/g, ""); go.disabled = !PHONE.test(p.value.replace(/[\s-]/g, "")); msg("m", ""); };
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      var v = p.value.replace(/[\s-]/g, "");
      if (!PHONE.test(v)) return msg("m", "Enter a valid 10-digit Indian mobile number.");
      if (SITEKEY && !cap.tok) return msg("m", "Please complete the check above.");
      var d = { purpose: "auth", phone: tel(v) };
      go.disabled = true; msg("m", "");
      call(Object.assign({ action: "send", captcha: cap.tok }, d)).then(function (r) {
        resetCaptcha();
        if (r.error) { go.disabled = false; return msg("m", r.error); }
        pend = d; viewOtp(false);
      });
    };
  }

  /* step 2: the code from WhatsApp */
  function viewOtp(resent) {
    clearInterval(tick);
    document.title = "Verify OTP – theoneanother";
    app.innerHTML = '<section class="auth">' + artPanel() + '<div class="auth-form"><h1>Verify OTP</h1>' +
      '<p class="lead">Enter the OTP sent on WhatsApp to <b>+91' + E(pend.phone) + '</b>. It expires in 5 minutes.</p>' +
      '<form id="f" novalidate><label class="fl otp"><input id="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Enter OTP" aria-label="6-digit OTP" required></label>' +
      '<div id="cf"></div><div id="m" class="' + (resent ? "okm" : "er") + '" role="alert">' + (resent ? "A new code was sent." : "") + '</div>' +
      '<button class="pri" id="go" type="submit" disabled>Verify and proceed</button>' +
      '<div class="row2 c"><button type="button" class="lnk" id="rs" disabled>Resend OTP</button></div>' +
      '<div class="row2 c"><button type="button" class="lnk" id="ch">Change number</button></div></form></div></section>';
    mountCaptcha();
    var go = $("go"), c = $("c"), rs = $("rs"), left = 30;
    c.focus();
    function t() { rs.disabled = left > 0; rs.textContent = left > 0 ? "Resend OTP in " + left + "s" : "Resend OTP"; }
    t(); tick = setInterval(function () { if (!$("rs")) { clearInterval(tick); return; } left--; t(); if (left <= 0) clearInterval(tick); }, 1000);
    $("ch").onclick = function () { pend = null; clearInterval(tick); viewLogin(); };
    rs.onclick = function () {
      if (SITEKEY && !cap.tok) return msg("m", "Please complete the check above first.");
      rs.disabled = true;
      call(Object.assign({ action: "send", captcha: cap.tok }, pend)).then(function (r) {
        if (r.error) { resetCaptcha(); rs.disabled = false; return msg("m", r.error); }
        viewOtp(true);
      });
    };
    c.oninput = function () { c.value = c.value.replace(/\D/g, "").slice(0, 6); go.disabled = c.value.length !== 6; if (c.value.length === 6 && !go.disabled) $("f").requestSubmit ? $("f").requestSubmit() : go.click(); };
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      if (go.dataset.busy) return;
      if (!/^\d{6}$/.test(c.value)) return msg("m", "Enter the 6-digit code.");
      go.disabled = true; go.dataset.busy = "1"; msg("m", ""); verifying = true;
      var fail = function (t) { verifying = false; delete go.dataset.busy; go.disabled = false; msg("m", t); };
      call({ action: "verify", purpose: "auth", phone: pend.phone, code: c.value }).then(function (r) {
        if (r.error) return fail(r.error);
        return s.auth.verifyOtp({ token_hash: r.data.token_hash, type: "magiclink" }).then(function (v) {
          if (v.error || !v.data || !v.data.user) return fail("Could not log you in. Please try again.");
          user = v.data.user; pend = null; clearInterval(tick);
          return loadInfo().then(function () { verifying = false; render(); });
        });
      }, function () { fail("Network problem. Check your internet and try again."); });
    };
  }

  /* shared by step 3 and the Address Book tab */
  function addrFields(ad) {
    return '<label class="fl"><span class="lb">Door / Flat / Building no.</span><input id="a-h" autocomplete="shipping address-line1" maxlength="100" value="' + E(ad.h) + '"></label>' +
      '<label class="fl"><span class="lb">Street and area</span><input id="a-s" autocomplete="shipping address-line2" maxlength="150" value="' + E(ad.s) + '"></label>' +
      '<div class="fld2"><label class="fl"><span class="lb">City</span><input id="a-c" autocomplete="shipping address-level2" maxlength="60" value="' + E(ad.c) + '"></label>' +
      '<label class="fl"><span class="lb">PIN code</span><input id="a-z" autocomplete="shipping postal-code" inputmode="numeric" maxlength="6" value="' + E(ad.pin) + '"></label></div>' +
      '<label class="fl"><span class="lb">State</span><select id="a-st" autocomplete="shipping address-level1"><option value="">Choose state</option>' + STATES.map(function (x) { return "<option" + (ad.st === x ? " selected" : "") + ">" + E(x) + "</option>"; }).join("") + "</select></label>" +
      '<label class="fl"><span class="lb">Landmark (optional)</span><input id="a-l" maxlength="100" value="' + E(ad.lm) + '"></label>';
  }
  function readAddr(required) {
    var v = function (i) { return $(i).value.trim(); };
    var a = { h: v("a-h"), s: v("a-s"), c: v("a-c"), pin: v("a-z"), st: v("a-st"), lm: v("a-l") };
    if (required && !(a.h && a.s && a.c && a.pin && a.st)) return { error: "Please fill in your full delivery address." };
    if ((a.h || a.s || a.c || a.pin || a.st) && !/\d/.test(a.h)) return { error: "Enter your door / flat number (it must include a number, e.g. 12, 4B or 7/3)." };
    if (a.pin && !/^\d{6}$/.test(a.pin)) return { error: "Enter a 6-digit PIN code." };
    return { addr: a };
  }

  /* step 3: new customer enters their details */
  function viewSetup() {
    document.title = "Create your profile – theoneanother";
    app.innerHTML = '<section class="auth wide">' + artPanel() + '<div class="auth-form"><h1>Create your profile</h1>' +
      '<p class="lead">Your number is verified. Tell us where to deliver your orders. You can change this any time.</p>' +
      '<form id="f" novalidate><label class="fl"><span class="lb">Name*</span><input id="n" autocomplete="name" maxlength="100" value="' + E(nameOf()) + '" required></label>' +
      '<label class="fl"><span class="lb">Mobile no.</span><input type="tel" value="+91 ' + E(phoneOf()) + '" readonly aria-label="Mobile number (verified on WhatsApp)"></label>' +
      '<h2 class="sec-h">Delivery address</h2>' + addrFields(addrOf()) +
      '<label class="ck"><input type="checkbox" id="mk" required><span>I agree to receive offers on WhatsApp. Reply STOP any time to stop.</span></label>' +
      '<div id="m" class="er" role="alert"></div><button class="pri" id="go" type="submit">Save and continue</button></form></div></section>';
    $("n").focus();
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      var nn = $("n").value.trim();
      if (nn.length < 2) return msg("m", "Enter your name.");
      if (!$("mk").checked) { $("mk").focus(); return msg("m", "Please agree to receive offers on WhatsApp to continue."); }
      var a = readAddr(true); if (a.error) return msg("m", a.error);
      var mk = $("mk").checked, go = $("go"); go.disabled = true; msg("m", "");
      saveAll(nn, a.addr).then(function (er) {
        go.disabled = false;
        if (er) return msg("m", nice(er.message));
        if (mk) call({ action: "marketing" });
        flash = "Your account is ready, " + nn.split(" ")[0] + ".";
        nav("profile", true);
      });
    };
  }
  /* writes the name to customer_accounts (shown in the admin) and name + address to the login profile (used to fill in checkout) */
  function saveAll(nn, addr) {
    return Promise.all([s.from("customer_accounts").update({ name: nn }).eq("id", user.id), s.auth.updateUser({ data: { name: nn, address: addr } })]).then(function (r) {
      var er = r[0].error || r[1].error; if (er) return er;
      info = Object.assign({}, info, { name: nn }); if (r[1].data && r[1].data.user) user = r[1].data.user; paintHeader(); return null;
    }, function (e) { return { message: e && e.message }; });
  }

  /* ---------- the account page ---------- */
  function viewAccount(tab) {
    document.title = ({ profile: "My account", orders: "My orders", address: "Address book", help: "Help center" }[tab]) + " – theoneanother";
    var mi = function (t, label) { return '<button type="button" class="mi' + (tab === t ? " on" : "") + '" data-tab="' + t + '"' + (tab === t ? ' aria-current="page"' : "") + ">" + label + "</button>"; };
    app.innerHTML = '<h1 class="acct-title">My account</h1><div class="acct"><aside class="side"><button type="button" class="who' + (tab === "profile" ? " on" : "") + '" data-tab="profile"><span class="av">' + E((nameOf() || "?").charAt(0)) + '</span><span class="t"><b>' + E(nameOf() || "Your account") + '</b><small>+91 ' + E(phoneOf()) + '</small></span></button>' +
      '<div class="tabs">' + mi("orders", "My orders") + mi("help", "Help center") + '<a class="mi" href="/index.html?wishlist=1">Wishlist</a>' + mi("address", "Address book") + '<button type="button" class="mi" id="lo">Logout</button></div></aside>' +
      '<section class="pane" id="pane" tabindex="-1"></section></div>';
    app.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { nav(b.dataset.tab); }; });
    $("lo").onclick = function () { s.auth.signOut().then(function () { user = null; info = null; pend = null; flash = ""; try { history.replaceState({}, "", "/account/"); } catch (_) { } var h = $("hAcct"); if (h) h.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>'; render(); }); };
    var pane = $("pane"), fl = flash ? '<p class="flash" role="status">' + E(flash) + "</p>" : ""; flash = "";
    if (tab === "orders") return paneOrders(pane);
    if (tab === "address") return paneAddress(pane, fl);
    if (tab === "help") return paneHelp(pane);
    paneProfile(pane, fl);
  }

  function paneProfile(pane, fl) {
    pane.innerHTML = fl + '<h2>Profile</h2><form class="save" id="f" novalidate>' +
      '<label class="fl"><span class="lb">Name</span><input id="n" autocomplete="name" maxlength="100" value="' + E(nameOf()) + '"></label>' +
      '<label class="fl"><span class="lb">Mobile no.</span><input type="tel" value="+91 ' + E(phoneOf()) + '" readonly aria-describedby="phn"></label><p class="mut" id="phn" style="margin:-8px 0 18px">Verified on WhatsApp. This is the number you log in with, so it cannot be changed here.</p>' +
      '<div id="m" class="er" role="alert"></div><button class="pri" id="go" type="submit">Save</button></form>';
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      var nn = $("n").value.trim(); if (nn.length < 2) return msg("m", "Enter your name.");
      var go = $("go"); go.disabled = true; msg("m", "");
      saveAll(nn, addrOf()).then(function (er) { go.disabled = false; if (er) return msg("m", nice(er.message)); msg("m", "Saved.", true); var b = app.querySelector(".who b"); if (b) b.textContent = nn; var av = app.querySelector(".who .av"); if (av) av.textContent = nn.charAt(0); });
    };
  }

  function paneAddress(pane, fl) {
    pane.innerHTML = fl + '<h2>Address book</h2><p class="mut" style="margin:-10px 0 20px;max-width:520px">This address is filled in for you at checkout.</p><form class="save" id="f" novalidate>' + addrFields(addrOf()) + '<div id="m" class="er" role="alert"></div><button class="pri" id="go" type="submit">Save address</button></form>';
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      var a = readAddr(false); if (a.error) return msg("m", a.error);
      var go = $("go"); go.disabled = true; msg("m", "");
      s.auth.updateUser({ data: { address: a.addr } }).then(function (r) { go.disabled = false; if (r.error) return msg("m", nice(r.error.message)); if (r.data && r.data.user) user = r.data.user; msg("m", "Saved.", true); }, function (e) { go.disabled = false; msg("m", nice(e && e.message)); });
    };
  }

  function paneHelp(pane) {
    var wa = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hi theoneanother, I need help with my order. (via shop.theoneanother.in)");
    pane.innerHTML = '<h2>Help center</h2><ul class="hl">' +
      '<li><a href="' + wa + '" target="_blank" rel="noopener">Chat with us on WhatsApp <small>Orders, photos, replacements</small></a></li>' +
      '<li><a href="/index.html#orders">Track an order with its ID <small>Without logging in</small></a></li>' +
      '<li><a href="/policies/shipping-policy/">Shipping policy</a></li><li><a href="/policies/refund-policy/">Refund policy</a></li>' +
      '<li><a href="/policies/contact-information/">Contact information</a></li></ul>';
  }

  /* ---------- My orders: the customer's previous orders, matched on their verified phone number ---------- */
  var FLOW = ["pending", "confirmed", "shipped", "delivered"], LABEL = { pending: "Placed", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
  function paneOrders(pane) {
    var tok = ++ordersTok;
    pane.innerHTML = '<h2>My orders</h2><div class="ord-sk"></div><div class="ord-sk"></div>';
    function fail() {
      if (tok !== ordersTok) return;
      pane.innerHTML = '<h2>My orders</h2><div class="empty"><h3>We could not load your orders</h3><p>Check your connection and try again, or message us on WhatsApp.</p><button type="button" class="ghost dark" id="rt">Try again</button></div>';
      $("rt").onclick = function () { paneOrders(pane); };
    }
    s.rpc("my_account_orders").then(function (r) {
      if (tok !== ordersTok) return;
      if (r.error) { console.error(r.error.message); return fail(); }
      var L = Array.isArray(r.data) ? r.data : [];
      if (!L.length) { pane.innerHTML = '<h2>My orders</h2><div class="empty"><h3>No orders yet</h3><p>Orders placed with +91 ' + E(phoneOf()) + ' will show up here.</p><a class="ghost dark" href="/index.html#shopgrid">Start shopping</a></div>'; return; }
      pane.innerHTML = '<h2>My orders</h2>' + L.map(orderCard).join("");
    }, fail);
  }
  function orderCard(o) {
    var st = String(o.status || "pending").toLowerCase(), i = FLOW.indexOf(st), cancelled = st === "cancelled";
    var chips = '<span class="chip s-' + E(st) + '">' + E(LABEL[st] || st) + "</span>" + (o.refunded ? ' <span class="chip s-refunded">Refunded</span>' : "");
    var items = (o.items || []).map(function (x) { return "<li><span>" + E(x.n) + (x.v && x.v !== "Each" ? " – " + E(x.v) : "") + "</span><span>× " + E(x.q) + "</span></li>"; }).join("");
    var steps = cancelled ? "" : '<ol class="stp" aria-label="Order progress">' + FLOW.map(function (k, n) { return '<li class="' + (n <= i ? "on" : "") + '">' + E(LABEL[k]) + "</li>"; }).join("") + "</ol>";
    var trk = (o.courier || o.tracking) ? '<p class="trk">' + (o.courier ? E(o.courier) + " · " : "") + (o.tracking ? "Tracking ID: <b>" + E(o.tracking) + "</b>" : "") + "</p>" : "";
    var tl = /^[a-f0-9]{32}$/.test(o.track_token || "") ? '<a class="ghost" href="/track/?t=' + o.track_token + '">Track order</a>' : "";
    var wa = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hi theoneanother, about my order " + o.number);
    return '<article class="ord"><div class="ord-h"><div><b>' + E(o.number) + '</b><span class="mut">Placed ' + E(fd(o.placed)) + "</span></div><div>" + chips + '</div></div><div class="ord-b"><ul class="ord-items">' + items + "</ul>" + steps +
      '<div class="ord-f"><span class="tot">' + inr(o.total) + "</span>" + '<div class="acts">' + tl + '<a class="ghost" href="' + wa + '" target="_blank" rel="noopener">Need help?</a></div>' + trk + "</div></div></article>";
  }

  /* ---------- start ---------- */
  s.auth.onAuthStateChange(function (ev, sess) {
    setTimeout(function () {                       /* never call Supabase directly inside this callback */
      var u = sess && sess.user && isCust(sess.user) ? sess.user : null;
      if (ev === "SIGNED_OUT") { user = null; info = null; if (!verifying) render(); return; }
      if (verifying) return;
      if (u && !user && ev === "SIGNED_IN") { user = u; loadInfo().then(render); }   /* logged in from another tab */
      else if (u && user) user = u;
    }, 0);
  });
  s.auth.getSession().then(function (r) {
    var u = r && r.data && r.data.session && r.data.session.user;
    user = isCust(u) ? u : null;
    return loadInfo();
  }, function () { user = null; }).then(function () { ready = true; render(); });
})();
