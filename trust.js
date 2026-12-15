/* Section 5: trust and conversion. Loaded with defer, after the main script. */
(function(){
 var WA="917397193050",IG="https://www.instagram.com/theoneanother.in",FB="https://www.facebook.com/people/Theoneanother/61596827168250/?sk=about",POST="https://www.indiapost.gov.in/#trackandtrace";
 var $=function(i){return document.getElementById(i)};
 var E=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
 var say=function(m){typeof toast=="function"?toast(m):alert(m)};
 var db=function(){return typeof sb!="undefined"&&sb?sb:null};
 var stars=function(n){return"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n)};
 var hero=document.getElementById("intro")||document.querySelector(".hero"),shopgrid=$("shopgrid"),faq=$("faq");

 /* 1. Trust strip under the hero */
 /* 1. Trust strip removed */

 /* 2. Recently viewed (under the shop) */
 if(shopgrid)shopgrid.insertAdjacentHTML("afterend",'<section class="t5s" id="t5-recent" hidden><div class="hd"><div><h2>Still on your mind?</h2></div></div><div class="t5-rv" id="t5-rvg"></div></section>');

 /* 3. Reviews and Instagram gallery (before the FAQ) */
 if(faq)faq.insertAdjacentHTML("beforebegin",
  '<section class="t5s" id="reviews"><div class="hd"><div><h2>Straight from our customers</h2></div><div class="t5-avg" id="t5-avg"></div></div><div class="rv-feed" id="t5-rg" aria-label="Customer reviews"></div><p class="t5-empty" id="t5-none" hidden>No reviews yet. Bought something from us? Be the first to share how it went.</p><p class="rv-cta" style="margin-top:12px"><button type="button" id="t5-wr">Drop your review</button><a class="rv-viewall" href="/reviews/">View more reviews &rarr;</a></p>'+
  '<form class="t5-form" id="t5-form" hidden><input id="t5-n" placeholder="Your name" maxlength="60" required><div class="t5-pick" id="t5-pick" role="radiogroup" aria-label="Rating"></div><textarea id="t5-b" rows="3" maxlength="600" placeholder="How was your order?" required minlength="5"></textarea><div class="rv-thumbs" id="rv-thumbs" hidden></div><input type="file" id="rv-file" accept="image/*" multiple hidden><div class="rv-actions"><button type="button" class="rv-btn rv-up" id="rv-up"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10.5" r="1.8"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/></svg><span id="rv-uplbl">Upload photos</span></button><button class="rv-btn rv-send pri" id="rv-send">Send review</button></div><p class="mut">Up to 4 photos. Reviews appear on the site after we approve them.</p></form><p class="t5-ok" id="t5-thx" hidden>Thank you! Your review will show up once we approve it.</p></section>'+
  '<section class="t5s t5-social" id="t5-social"><div class="t5-social__panel t5-social__instagram" id="t5-insta" hidden><a class="t5-social__panel-link" href="'+IG+'" target="_blank" rel="noopener noreferrer" aria-label="Visit our Instagram page"></a><div class="hd"><div><span class="eyebrow">Instagram</span><h2>Straight from the feed</h2></div><a class="t5-social__profile" href="'+IG+'" target="_blank" rel="noopener noreferrer">Follow @theoneanother.in</a></div><div class="t5-carousel" id="t5-ig-carousel" role="region" aria-label="Instagram photo feed" hidden></div></div>'+
  '<div class="t5-social__panel t5-social__facebook"><a class="t5-social__panel-link" href="'+FB+'" target="_blank" rel="noopener noreferrer" aria-label="Visit our Facebook page"></a><div class="hd"><div><span class="eyebrow">Facebook</span><h2>Straight from the feed</h2></div><a class="t5-social__profile" href="'+FB+'" target="_blank" rel="noopener noreferrer">Follow on Facebook</a></div><div class="t5-carousel" id="t5-fb-carousel" role="region" aria-label="Facebook photo feed" hidden></div></div></section>');

 /* 4. Shipping, returns and payment policies, right before the FAQ */
 if(faq)faq.insertAdjacentHTML("beforebegin",'<section class="t5s" id="policies"><div class="hd"><div><h2>All about your order</h2></div></div><div class="t5-pol"><div><span class="t5-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3v3.5h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg></span><h3>Shipping</h3><p>Delivered across India in 5–7 working days, counted from when we confirm your photos and payment.</p></div><div><span class="t5-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L4.5 11.5 9 16"/><path d="M4.5 11.5H15a4.5 4.5 0 010 9h-3"/></svg></span><h3>Returns</h3><p>Custom products are non-refundable and non-returnable. If something arrives damaged or wrong, message us on WhatsApp straight away.</p></div><div><span class="t5-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/></svg></span><h3>Payment</h3><p>Pay by UPI directly to us. We verify your payment before anything is printed.</p></div><div><span class="t5-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-2.4-1.6-2.3 1.6-2.3-1.6-2.3 1.6L6 20.5z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/></svg></span><h3>Minimum order</h3><p class="t5-min">The minimum order is ₹249.</p></div></div></section>');

 /* 5. Footer link to order tracking */
 var fl=document.querySelectorAll("footer .fl");if(fl[1])fl[1].insertAdjacentHTML("beforeend",'<a href="#" id="t5-tr2">Track your order</a>');

 /* ---- Reviews ---- */
 var rate=5,pick=$("t5-pick");
 function drawPick(){if(!pick)return;pick.innerHTML=[1,2,3,4,5].map(function(n){return'<button type="button" class="'+(n<=rate?"on":"")+'" data-r="'+n+'" role="radio" aria-checked="'+(n==rate)+'" aria-label="'+n+' star'+(n>1?"s":"")+'">★</button>'}).join("")}
 drawPick();
 if(pick)pick.onclick=function(e){var b=e.target.closest("[data-r]");if(b){rate=+b.dataset.r;drawPick()}};
 if($("t5-wr"))$("t5-wr").onclick=function(){var f=$("t5-form");f.hidden=!f.hidden;if(!f.hidden)$("t5-n").focus()};
 /* ---- Review photos: pick, shrink in the browser, upload on send ---- */
 var RP=[],MAXP=4,rvf=$("rv-file"),rvt=$("rv-thumbs");
 function drawThumbs(){if(!rvt)return;rvt.hidden=!RP.length;rvt.innerHTML=RP.map(function(x,i){return'<div class="rv-th"><img src="'+x.url+'" alt="Photo '+(i+1)+'"><button type="button" data-rm="'+i+'" aria-label="Remove photo">×</button></div>'}).join("");
  var l=$("rv-uplbl");if(l)l.textContent=RP.length?"Add more ("+RP.length+"/"+MAXP+")":"Upload photos"}
 function clearThumbs(){RP.forEach(function(x){URL.revokeObjectURL(x.url)});RP=[];drawThumbs()}
 if($("rv-up"))$("rv-up").onclick=function(){if(RP.length>=MAXP)return say("You can add up to "+MAXP+" photos");rvf.click()};
 if(rvf)rvf.onchange=function(){Array.prototype.forEach.call(rvf.files,function(f){if(RP.length>=MAXP)return;if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name))return;RP.push({file:f,url:URL.createObjectURL(f)})});rvf.value="";drawThumbs()};
 if(rvt)rvt.onclick=function(e){var b=e.target.closest("[data-rm]");if(!b)return;var x=RP.splice(+b.dataset.rm,1)[0];if(x)URL.revokeObjectURL(x.url);drawThumbs()};
 function shrink(f){return new Promise(function(ok){if(!/^image\/(jpeg|png|webp)$/.test(f.type)){return ok(f)}var im=new Image(),u=URL.createObjectURL(f);im.onload=function(){URL.revokeObjectURL(u);var m=1400,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){ok(b?new File([b],f.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"}):f)},"image/jpeg",.82)};im.onerror=function(){URL.revokeObjectURL(u);ok(f)};im.src=u})}
 function uploadPhotos(s){return Promise.all(RP.map(function(x){return shrink(x.file).then(function(f){if(f.size>8*1048576)throw new Error("big");var path="uploads/"+(crypto.randomUUID?crypto.randomUUID():Date.now()+Math.random().toString(36).slice(2))+"/"+f.name.replace(/[^\w.\-]/g,"_");
   return s.storage.from("review-photos").upload(path,f,{contentType:f.type||"image/jpeg",cacheControl:"31536000"}).then(function(r){if(r.error)throw r.error;return{path:path,url:s.storage.from("review-photos").getPublicUrl(path).data.publicUrl}})})}))}
 if($("t5-form"))$("t5-form").onsubmit=function(e){e.preventDefault();var s=db();if(!s)return say("Store is not connected yet");var btn=$("rv-send"),up=$("rv-up");btn.disabled=up.disabled=true;btn.textContent=RP.length?"Uploading…":"Sending…";
  var done=function(){btn.disabled=up.disabled=false;btn.textContent="Send review"};
  (RP.length?uploadPhotos(s):Promise.resolve([])).then(function(ph){
   var row={name:$("t5-n").value.trim(),rating:rate,body:$("t5-b").value.trim()};if(ph.length)row.photo_urls=ph.map(function(x){return x.url});
   return s.from("reviews").insert(row).then(function(r){if(r.error){if(ph.length)s.storage.from("review-photos").remove(ph.map(function(x){return x.path}));throw r.error}})}).then(function(){
   done();e.target.reset();clearThumbs();e.target.hidden=true;rate=5;drawPick();$("t5-thx").hidden=false},function(){done();say("Could not send your review. Please try again.")})};

 /* ---- Review feed: continuously sliding cards, with a photo viewer ---- */
 var RV=[];
 function ago(d){if(!d)return"";var n=Math.floor((Date.now()-new Date(d))/864e5);return n<1?"Today":n<2?"Yesterday":n<30?n+" days ago":n<365?Math.floor(n/30)+" mo ago":Math.floor(n/365)+" yr ago"}
 function reviewPhotoSrc(value,bucket){var p=String(value||"").trim();if(!p)return"";if(/^https?:\/\//i.test(p))return p;if(/^[a-z][a-z0-9+.-]*:/i.test(p))return"";var s=db();return s?s.storage.from(bucket).getPublicUrl(p).data.publicUrl:""}
 function photosOf(x){var a=x.photo_urls;if(typeof a=="string"){try{a=JSON.parse(a)}catch(e){a=[a]}}var out=Array.isArray(a)?a.map(function(p){return reviewPhotoSrc(p,"review-photos")}).filter(Boolean):[],p=reviewPhotoSrc(x.photo_url,"product-images");if(p&&out.indexOf(p)<0)out.unshift(p);return out}
 function card(x,i,clone){var ph=photosOf(x),nm=E(x.name||"Customer"),ini=E((x.name||"C").trim().charAt(0).toUpperCase());
  return'<article class="rv-card'+(ph.length?" rv-has-photo":"")+'" '+(clone?'aria-hidden="true"':"")+'>'+(ph.length?'<button type="button" class="rv-ph" data-i="'+i+'" data-k="0" '+(clone?'tabindex="-1"':"")+' aria-label="View customer photos"><img src="'+E(ph[0])+'" alt="" loading="lazy" decoding="async" draggable="false">'+(ph.length>1?'<span class="rv-more">+'+(ph.length-1)+'</span>':"")+'</button>':"")+
  '<div class="rv-bd"><span class="t5-st" aria-label="'+x.rating+' out of 5">'+stars(x.rating)+'</span><p>'+E(x.body)+'</p></div><footer><span class="rv-av">'+ini+'</span><span><b>'+nm+'</b><small>'+(ago(x.created_at)||"Customer")+'</small></span></footer></article>'}
 function row(list,rev,dur){var base=list.map(function(x,i){return{x:x,i:i}}),rep=base;while(rep.length<6&&base.length)rep=rep.concat(base);
  var g=function(c){return'<div class="rv-group">'+rep.map(function(o){return card(o.x,o.i,c)}).join("")+'</div>'};
  return'<div class="rv-row'+(rev?" rv-rev":"")+'" style="--rv-dur:'+Math.max(30,rep.length*7+dur)+'s"><div class="rv-track">'+g(false)+g(true)+'</div></div>'}
 /* Touch devices (iPhone/iPad): iOS Safari drops CSS-animated layers and long scrolled areas, so the reviews are moved by JS instead.
    Same speed as the CSS slide. Only one set of cards exists; the first card is moved to the end as it leaves the screen, so the scroll position never gets large and the feed never runs out. Touch pauses it; it resumes 2.5s later. */
 var AR={on:false,rows:[],last:0};
 function arRot(r){var e=r.el,g=r.g,f,w,n=0;
  while(n++<30&&(f=g.firstElementChild)){w=f.offsetWidth+r.gap;if(w<=r.gap||r.x<w)break;g.appendChild(f);r.x-=w;e.scrollLeft=r.x}}
 function autoTick(t){var dt=Math.min(64,t-(AR.last||t));AR.last=t;
  AR.rows.forEach(function(r){var e=r.el;if(!e.isConnected||!r.vis||t<r.hold)return;
   r.x+=r.speed*dt/1000;e.scrollLeft=r.x;arRot(r)});
  requestAnimationFrame(autoTick)}
 function autoRun(){
  var touch=matchMedia("(hover:none),(pointer:coarse)").matches,calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!touch||calm)return;
  AR.rows=[].slice.call(document.querySelectorAll(".rv-row")).map(function(e){
   var gs=e.querySelectorAll(".rv-group"),g=gs[0];if(!g)return null;
   var dur=parseFloat(getComputedStyle(e).getPropertyValue("--rv-dur"))||48,speed=g.getBoundingClientRect().width/dur;
   for(var i=1;i<gs.length;i++)gs[i].remove();
   var r={el:e,g:g,speed:speed||45,gap:parseFloat(getComputedStyle(g).columnGap)||16,x:0,hold:0,vis:true};
   e.scrollLeft=0;
   var stop=function(){r.hold=Infinity},go=function(){r.x=e.scrollLeft;r.hold=performance.now()+2500};
   e.addEventListener("touchstart",stop,{passive:true});e.addEventListener("touchend",go,{passive:true});e.addEventListener("touchcancel",go,{passive:true});
   if("IntersectionObserver" in window)new IntersectionObserver(function(es){r.vis=es[es.length-1].isIntersecting}).observe(e);
   return r}).filter(Boolean);
  if(!AR.on){AR.on=true;requestAnimationFrame(autoTick)}}
 function drawFeed(L){var el=$("t5-rg");if(!el)return;if(!L.length){el.innerHTML="";return}
  el.innerHTML=row(L,false,0);keepRunning();autoRun()}
 var lb;function lightbox(i,k){var ph=photosOf(RV[i]);if(!ph.length)return;if(!lb){lb=document.createElement("div");lb.className="rv-lb";lb.hidden=true;lb.innerHTML='<button type="button" class="rv-lbx" aria-label="Close">×</button><button type="button" class="rv-lbn rv-lbp" aria-label="Previous">‹</button><img alt="Customer photo"><button type="button" class="rv-lbn rv-lbf" aria-label="Next">›</button><p></p>';document.body.appendChild(lb);
   lb.onclick=function(e){if(e.target===lb||e.target.classList.contains("rv-lbx"))lb.hidden=true;else if(e.target.closest(".rv-lbn")){lb._k=(lb._k+(e.target.classList.contains("rv-lbf")?1:-1)+lb._p.length)%lb._p.length;show()}};
   document.addEventListener("keydown",function(e){if(lb.hidden)return;if(e.key=="Escape")lb.hidden=true;if(e.key=="ArrowRight")lb.querySelector(".rv-lbf").click();if(e.key=="ArrowLeft")lb.querySelector(".rv-lbp").click()})}
  function show(){lb.querySelector("img").src=lb._p[lb._k];lb.querySelector("p").textContent=lb._n+(lb._p.length>1?"  ·  "+(lb._k+1)+"/"+lb._p.length:"");lb.querySelectorAll(".rv-lbn").forEach(function(b){b.hidden=lb._p.length<2})}
  lb._p=ph;lb._k=k||0;lb._n=RV[i].name||"";lb.hidden=false;show()}
 if($("t5-rg")){$("t5-rg").addEventListener("click",function(e){var b=e.target.closest(".rv-ph");if(b)lightbox(+b.dataset.i,+b.dataset.k)});$("t5-rg").addEventListener("error",function(e){var b=e.target.closest&&e.target.closest(".rv-ph");if(b)b.remove()},true)}
 function loadReviews(){var s=db();if(!s)return;
  var done=function(r){if(r.error){var m=$("t5-none");m.hidden=false;m.textContent="We could not load reviews right now. Please refresh in a moment.";return}var L=r.data||[];RV=L;$("t5-none").hidden=L.length>0;
   if(L.length){var avg=L.reduce(function(a,x){return a+x.rating},0)/L.length;
    $("t5-avg").innerHTML='<b>'+avg.toFixed(1)+'</b><span class="t5-st">'+stars(Math.round(avg))+'</span><span class="mut">'+L.length+(L.length==1?" review":" reviews")+'</span>'}
   drawFeed(L)};
  var photoCols=["photo_urls,photo_url","photo_urls","photo_url",""];
  function missingPhotoColumn(e){var m=e&&e.message||"";return/photo_urls?/i.test(m)&&(/column|schema cache|does not exist|not found/i.test(m)||e.code=="42703"||e.code=="PGRST204")}
  function request(i){var cols=photoCols[i],sel="name,rating,body,"+(cols?cols+",":"")+"created_at";s.from("reviews").select(sel).eq("approved",true).order("id",{ascending:false}).limit(24).then(function(r){if(r.error&&i<photoCols.length-1&&missingPhotoColumn(r.error))return request(i+1);done(r)},function(e){done({error:e})})}
  request(0)}

 /* ---- Instagram gallery (rows in the gallery table) ---- */
 function shuffle(list){var a=list.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
 function galleryTrack(items,url,platform,clone){return items.map(function(x){var alt=E(x.caption||"theoneanother on "+platform);return'<a class="t5-carousel__item" href="'+url+'" target="_blank" rel="noopener noreferrer" aria-label="View '+alt+' on '+platform+'" '+(clone?'tabindex="-1" aria-hidden="true"':"")+'><img src="'+E(x.src)+'" alt="'+(clone?"":alt)+'" decoding="async" draggable="false"></a>'}).join("")}
 /* iOS Safari can freeze a CSS animation after a touch or scroll; nudge the feeds to keep running (never pauses them) */
 var kr=0;function nudge(){document.querySelectorAll(".t5-carousel__track,.rv-track").forEach(function(t){try{(t.getAnimations?t.getAnimations():[]).forEach(function(a){if(a.playState!=="running")a.play()})}catch(e){}})}
 function keepRunning(){if(kr)return;kr=1;["touchend","touchcancel","scroll","pageshow","focus","visibilitychange","orientationchange"].forEach(function(ev){addEventListener(ev,function(){nudge();setTimeout(nudge,250)},{passive:true})});setInterval(nudge,4000)}
 function renderFeed(id,items,url,platform){var el=$(id);if(!items.length){el.hidden=true;return}var first=galleryTrack(items,url,platform,false),second=galleryTrack(items,url,platform,true);el.innerHTML='<div class="t5-carousel__track"><div class="t5-carousel__group">'+first+'</div><div class="t5-carousel__group" aria-hidden="true">'+second+'</div></div>';el.hidden=false;keepRunning()}
 function loadGallery(){var s=db();if(!s)return;
  s.from("gallery").select("image,caption").eq("active",true).order("position").order("id").limit(8).then(function(r){
   var L=r.error?[]:(r.data||[]).map(function(x){return{caption:x.caption,src:s.storage.from("product-images").getPublicUrl(x.image).data.publicUrl}});
   renderFeed("t5-ig-carousel",shuffle(L),IG,"Instagram");
   renderFeed("t5-fb-carousel",shuffle(L),FB,"Facebook");
   $("t5-insta").hidden=!L.length},function(){})}

 /* ---- Order tracking ---- */
 function openTrack(e){if(e)e.preventDefault();var d=$("dg");if(!d)return;d.className="";
  d.innerHTML='<h3 style="font:700 23.5px Roboto,sans-serif">Track your order</h3><p class="mut" style="margin-top:6px">Enter your order ID and the UTR, payment ID or tracking ID we sent you on WhatsApp or email.</p><form class="f" id="t5-tf"><input id="t5-on" placeholder="Order number (e.g. TOA-1001)" required><input id="t5-op" placeholder="UTR / payment ID / tracking ID" required minlength="6" maxlength="60" autocomplete="off"><button class="pri" style="font-size:13.5px">Track order</button><button type="button" id="t5-x">Close</button></form><p class="mut" style="margin-top:14px">For India Post parcel tracking, use your consignment/article number. A UTR is for payment tracking and will not work there.</p><a class="btn pri" target="_blank" rel="noopener noreferrer" href="'+POST+'">Track your order here</a><div id="t5-res"></div>';
  $("t5-x").onclick=function(){d.close()};
  $("t5-tf").onsubmit=function(ev){ev.preventDefault();var s=db(),res=$("t5-res");if(!s)return say("Store is not connected yet");var b=ev.target.querySelector(".pri");b.disabled=true;res.innerHTML="";
   var trackError=function(){res.innerHTML='<p class="mut" style="margin-top:14px">We could not retrieve tracking right now. Check your connection and try again, or <a target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent("Hi theoneanother, I need help tracking my order.")+'">message us on WhatsApp</a>.</p>'};
   s.rpc("track_order2",{num:$("t5-on").value.trim(),ref:$("t5-op").value.trim()}).then(function(r){b.disabled=false;
    if(r.error){trackError();return}
    var o=r.data;if(!o){res.innerHTML='<p class="mut" style="margin-top:14px">We could not find that order. Check the order ID and your UTR, payment ID or tracking ID, or message us on WhatsApp.</p>';return}
    var fd=function(t){return t?new Date(t).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):""};
    var S4=["pending","confirmed","shipped","delivered"],i=S4.indexOf(o.status);
    var h='<h4 style="margin-top:18px;font-size:15.5px">'+E(o.number)+' · placed '+fd(o.placed)+'</h4>';
    h+=o.status=="cancelled"?'<p style="margin-top:8px"><b>This order was cancelled.</b> Message us on WhatsApp if you have questions.</p>':'<div class="t5-steps">'+S4.map(function(x,k){return'<span class="'+(k<=i?"on":"")+'">'+x+'</span>'}).join("")+'</div><p class="mut">Payment: '+(o.paid?"received":"not received yet")+'</p>'+(o.shipped?'<p class="mut">Shipped '+fd(o.shipped)+'</p>':"")+(o.delivered?'<p class="mut">Delivered '+fd(o.delivered)+'</p>':"");
    if(o.courier||o.tracking)h+='<p style="margin-top:8px">'+(o.courier?'Courier: <b>'+E(o.courier)+'</b><br>':"")+(o.tracking?'Tracking number: <b>'+E(o.tracking)+'</b>':"")+'</p>';
    h+='<p style="margin-top:14px"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent("Hi theoneanother, about my order "+o.number)+'">Message us on WhatsApp</a></p>';
    res.innerHTML=h},function(){b.disabled=false;trackError()})};
  d.showModal()}
 window.openTrack=openTrack;if(location.hash=="#orders")setTimeout(function(){openTrack()},400);

 /* ---- Your orders: lives on the /account/ page (log in with the WhatsApp code, then see every order) ---- */
 function openOrders(e){if(e&&e.preventDefault)e.preventDefault();location.href="/account/?tab=orders"}
 window.openOrders=openOrders;
 ["t5-tr1","t5-tr2"].forEach(function(id){var n=$(id);if(n)n.onclick=openTrack});

 /* ---- Recently viewed ---- */
 var KEY="toa-rv",rv=[];try{rv=JSON.parse(localStorage.getItem(KEY)||"[]")}catch(e){}
 function remember(id){id=+id;rv=[id].concat(rv.filter(function(x){return x!=id})).slice(0,8);try{localStorage.setItem(KEY,JSON.stringify(rv))}catch(e){}}
 function drawRecent(){if(typeof S=="undefined"||!S.P)return;
  var L=rv.map(function(id){return S.P.find(function(p){return p.id==id})}).filter(Boolean).slice(0,6);
  $("t5-recent").hidden=!L.length;
  $("t5-rvg").innerHTML=L.map(function(p){return'<a data-rid="'+p.id+'">'+art(p)+'<b>'+E(p.name)+'</b><span class="mut">From '+from(p)+'</span></a>'}).join("")}
 if($("t5-rvg"))$("t5-rvg").onclick=function(e){var a=e.target.closest("[data-rid]");if(!a)return;var p=S.P.find(function(x){return x.id==a.dataset.rid});if(!p)return;p.cu?openB(p.id):openP(p.id)};
 ["openP","openB"].forEach(function(n){var o=window[n];if(typeof o!="function")return;window[n]=function(id){remember(id);var r=o.apply(this,arguments);drawRecent();return r}});

 /* Refresh the live parts whenever the shop (re)draws its data */
 function live(){drawRecent();loadReviews();loadGallery();var m=$("policies")&&typeof S!="undefined"&&S.set&&S.set.min;if(m)document.querySelector(".t5-min").textContent="The minimum order is ₹"+Number(m).toLocaleString("en-IN")+"."}
 if(typeof window.shop=="function"){var os=window.shop;window.shop=function(){var r=os.apply(this,arguments);live();return r}}
 if(typeof S!="undefined"&&S.P&&S.P.length)live();else{loadReviews();loadGallery()}
})();
