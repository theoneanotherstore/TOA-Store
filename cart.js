/* Section 8: cart and mini cart. Loaded with defer, after trust.js. */
(function(){
 const $=i=>document.getElementById(i),E=s=>esc(s==null?"":s),money=n=>inr(n),say=m=>toast(m);
 const dg=$("dg"),html=document.documentElement;
 let Q=0,last=0,isOpen=false,eat=false,lastAdded="",SL=[],fileDb=null,storageWarning=false;
 try{SL=JSON.parse(localStorage.getItem("toa-sl")||"[]")}catch(e){}
 const keep=()=>{try{localStorage.setItem("toa-sl",JSON.stringify(SL))}catch(e){}};
 const CART_KEY="toa-cart-v1";
 function openFileDb(){if(fileDb)return fileDb;fileDb=new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(new Error("File storage is unavailable"));const r=indexedDB.open("toa-store",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("uploads"))r.result.createObjectStore("uploads",{keyPath:"key"})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||new Error("Could not open file storage"))});return fileDb}
 function saveCart(){
  const saved=C.map(i=>{i.raw=Array.isArray(i.raw)?i.raw:[];i.fileKeys=Array.isArray(i.fileKeys)?i.fileKeys:[];if(i.raw.length)i.fileKeys=i.raw.map((f,n)=>i.fileKeys[n]||crypto.randomUUID());return{pid:i.pid,vi:i.vi,q:i.q,fq:Array.isArray(i.fq)?i.fq:null,files:i.files||[],fileKeys:i.fileKeys,note:i.note||""}});
  try{localStorage.setItem(CART_KEY,JSON.stringify(saved))}catch(e){say("Your cart could not be saved in this browser. Keep this page open while you shop.");return}
  const hasFiles=saved.some(i=>i.fileKeys.length);if(!hasFiles&&!fileDb)return;
  openFileDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction("uploads","readwrite"),store=tx.objectStore("uploads"),active=new Set();C.forEach(i=>(i.fileKeys||[]).forEach(key=>active.add(key)));const all=store.getAllKeys();all.onsuccess=()=>{const existing=new Set(all.result);C.forEach(i=>(i.raw||[]).forEach((f,n)=>{const key=i.fileKeys[n];active.add(key);if(!existing.has(key))store.put({key,file:f,name:f.name,type:f.type,lastModified:f.lastModified})}));all.result.forEach(key=>{if(!active.has(key))store.delete(key)})};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("Could not save photo files"));tx.onabort=()=>reject(tx.error||new Error("Could not save photo files"))})).catch(()=>{if(hasFiles&&!storageWarning){storageWarning=true;say("Your cart is saved, but photo files could not be saved by this browser. Please keep this page open.");}});
 }
 async function restoreCart(){
  let saved;try{saved=JSON.parse(localStorage.getItem(CART_KEY)||"[]")}catch(e){say("Your saved cart could not be read. You can continue shopping.");return}
  if(!Array.isArray(saved)||!saved.length)return;
  let db=null;try{db=await openFileDb()}catch(e){}
  const restored=[];
  for(const item of saved){const p=prod(item.pid),v=p&&p.v[item.vi];if(!v||!Number.isFinite(+item.q)||+item.q<1)continue;const raw=[];
   if(db&&Array.isArray(item.fileKeys)){for(const key of item.fileKeys){const rec=await new Promise(resolve=>{const r=db.transaction("uploads","readonly").objectStore("uploads").get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null)});if(rec&&rec.file)raw.push(new File([rec.file],rec.name,{type:rec.type||"",lastModified:rec.lastModified||Date.now()}))}}
   const files=Array.isArray(item.files)?item.files:[];
   restored.push({pid:p.id,vi:item.vi,q:Math.min(+item.q,v.s),fq:Array.isArray(item.fq)&&item.fq.length==files.length&&item.fq.reduce((a,b)=>a+b,0)==Math.min(+item.q,v.s)?item.fq:null,files,raw,note:item.note||"",fileKeys:Array.isArray(item.fileKeys)?item.fileKeys:[],missingFiles:!!p.cu&&(!files.length||raw.length!==files.length)});
  }
  C.splice(0,C.length,...restored);if(window.toaUp)restored.forEach(i=>(i.raw||[]).forEach(f=>toaUp.start(f)));$("cartBtn").innerHTML=ic("bag")+" "+count();last=count();saveCart();
 }
 window.restoreCart=restoreCart;
 const prod=id=>S.P.find(p=>p.id==id);
 /* per-design quantities: for customised items with one quantity per uploaded design, the item quantity is their sum */
 const hasFq=(i,p)=>p&&p.cu&&p.t!="uno"&&Array.isArray(i.fq)&&i.fq.length==(i.raw||[]).length&&i.fq.length>0&&i.fq.length==(i.files||[]).length;
 window.toaSyncFq=i=>{if(Array.isArray(i.fq))i.q=i.fq.reduce((a,b)=>a+b,0)};
 const need=p=>p.t=="uno"?2:p.t=="polaroid"?5:p.t=="sticker"?10:1;
 const bad=()=>C.map(i=>({i,p:prod(i.pid)})).find(x=>x.p&&x.p.cu&&((x.i.raw||[]).length!==(x.i.files||[]).length||(x.i.raw||[]).length<need(x.p)));
 const rows=()=>C.map((i,k)=>{const p=prod(i.pid);return p&&p.v[i.vi]?{k,i,p,v:p.v[i.vi]}:null}).filter(Boolean);
 const count=()=>C.reduce((a,i)=>a+i.q,0);
 const sub=()=>rows().reduce((a,r)=>a+r.v.p*r.i.q,0);
 const tot=()=>{const s=sub();return{s,t:s}};
 const quiet=()=>{Q=1;cartBtn();Q=0};

 /* ---------- markup ---------- */
 /* every uploaded design shown in the cart, each with its per-piece price */
 const urls=new WeakMap(),furl=f=>{let u=urls.get(f);if(!u){u=URL.createObjectURL(f);urls.set(f,u)}return u},isImg=f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp)$/i.test(f.name);
 const productHref=p=>"index.html?product="+encodeURIComponent(p.id);
 const productLink=(p,content)=>`<a class="c8-product-link" href="${productHref(p)}">${content}</a>`;
 const line0=(r,full)=>{const cu=r.p.cu,q=r.i.q;return`<div class="c8-it" data-k="${r.k}"><div class="c8-th">${productLink(r.p,art(r.p))}</div><div class="c8-in"><b>${productLink(r.p,E(r.p.name))}</b><span class="mut">${E(r.v.n)} · ${money(r.v.p)}${cu?" per piece":""}${cu?" · "+(r.p.t=="uno"?"2 PDFs":r.i.files.length+" photo(s)"):""}</span>${cu&&r.i.missingFiles?'<span class="mut">Photo files need to be selected again before checkout.</span>':""}${cu&&r.i.note?`<span class="mut">Note: ${E(r.i.note)}</span>`:""}<div class="c8-q"><div class="c8-qs"><button type="button" data-a="dec" aria-label="Decrease quantity" ${q<=(r.v.m||1)?"disabled":""}>−</button><span aria-live="polite">${q}</span><button type="button" data-a="inc" aria-label="Increase quantity">+</button></div><b>${money(r.v.p*q)}</b></div><div class="c8-ac"><button type="button" class="c8-lk" data-a="rm">Remove</button>${!cu&&full?'<button type="button" class="c8-lk" data-a="sv">Save for later</button>':""}</div></div></div>`};
 /* Customised products: every uploaded file is its own row (own thumbnail, name, per-piece price); one control row (quantity, total, remove) closes the set */
 const qc=(q,min,d)=>`<div class="c8-qs"><button type="button" data-a="dec"${d!=null?` data-f="${d}"`:""} aria-label="Decrease quantity" ${q<=min?"disabled":""}>−</button><span aria-live="polite">${q}</span><button type="button" data-a="inc"${d!=null?` data-f="${d}"`:""} aria-label="Increase quantity">+</button></div>`;
 /* upload status for a set of photos: they upload in the background from the product page */
 const upInfo=F=>{if(!window.toaUp||!F.length)return{state:"none",pct:100};return toaUp.summary(F)};
 const upText=r=>r.state=="done"?"✓ Photos uploaded and ready":r.state=="error"?"Some photos did not upload":"Uploading photos · "+r.pct+"%";
 const upStrip=(k,F)=>{const r=upInfo(F);if(r.state=="none")return"";return`<div class="c8-up" data-uk="${k}" data-s="${r.state}"><span>${upText(r)}</span><button type="button" class="c8-lk" data-a="uprt" ${r.state=="error"?"":"hidden"}>Try again</button><i><b style="width:${r.pct}%"></b></i></div>`};
 const paintUpC=()=>{if(!isOpen)return;dr.querySelectorAll(".c8-up").forEach(n=>{const i=C[+n.dataset.uk];if(!i)return;const r=upInfo(i.raw||[]);n.dataset.s=r.state;n.querySelector("span").textContent=upText(r);n.querySelector("b").style.width=r.pct+"%";n.querySelector("button").hidden=r.state!="error"})};
 addEventListener("toa:up",paintUpC);
 const line=(r,full)=>{const F=r.i.raw||[];if(!r.p.cu||!F.length||F.length!==(r.i.files||[]).length)return line0(r,full);
  const uno=r.p.t=="uno",pr=money(r.v.p),q=r.i.q,N=F.length,per=hasFq(r.i,r.p);
  if(!per&&!uno&&Array.isArray(r.i.fq)===false){/* old saved carts: spread the existing quantity across the designs */r.i.fq=F.map(()=>1);for(let n=0;n<Math.max(0,q-N);n++)r.i.fq[n%N]++;r.i.q=r.i.fq.reduce((a,b)=>a+b,0)}
  const P=hasFq(r.i,r.p);
  const rowsH=F.map((f,n)=>{const lab=uno?(/^PACKAGING_/.test(f.name)?"Packaging PDF":"Card designs PDF"):"Design "+(n+1)+" of "+N;
   const th=isImg(f)?`<img class="c8-pi" src="${E(furl(f))}" alt="${E(f.name)}" loading="lazy">`:'<span class="c8-pdf">PDF</span>';
   if(P){const fq=r.i.fq[n];return`<div class="c8-ph c8-pf" data-f="${n}"><div class="c8-pt">${th}</div><div class="c8-in"><b>${productLink(r.p,E(r.p.name))}</b><span class="mut">${lab} · ${E(r.v.n)} · ${pr} per piece</span><div class="c8-q">${qc(fq,1,n)}<b>${money(r.v.p*fq)}</b></div><div class="c8-ac"><button type="button" class="c8-lk" data-a="rpl" data-f="${n}">Replace</button><button type="button" class="c8-lk" data-a="rmf" data-f="${n}">Remove</button></div></div></div>`}
   return`<div class="c8-ph"><div class="c8-pt">${th}</div><div class="c8-in"><b>${productLink(r.p,E(r.p.name))}</b><span class="mut">${lab}${uno?"":" · "+E(r.v.n)+" · "+pr+" per piece"}</span></div>${uno?"":`<b class="c8-pp">${pr}</b>`}</div>`}).join("");
  return`<div class="c8-it c8-grp" data-k="${r.k}">${rowsH}${r.i.note?`<span class="mut c8-nt">Note: ${E(r.i.note)}</span>`:""}${upStrip(r.k,F)}${P?`<div class="c8-gt"><span>${q} piece${q==1?"":"s"} in this set</span><b>${money(r.v.p*q)}</b></div>`:`<div class="c8-q">${qc(q,r.v.m||1,null)}<b>${money(r.v.p*q)}</b></div>`}<div class="c8-ac"><button type="button" class="c8-lk" data-a="rm">Remove all ${N} ${uno?"files":"designs"}</button></div></div>`};
 const meter=s=>{const m=S.set.min,ok=s>=m;return`<div class="c8-mt"><div class="c8-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${m}" aria-valuenow="${Math.min(s,m)}"><i style="width:${Math.min(100,Math.round(s/m*100))}%"></i></div><p>${ok?"✓ You have reached the minimum order of "+money(m):"Add "+money(m-s)+" more to reach the minimum order of "+money(m)}</p></div>`};
 const sum=t=>`<div class="c8-row"><span>Subtotal</span><b>${money(t.s)}</b></div><div class="c8-row"><span>Shipping</span><b class="mut">Added at checkout by PIN code</b></div><div class="c8-row c8-tot"><span>Total</span><b>${money(t.t)}</b></div>`;
 const empty=()=>`<div class="c8-em"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#fff5ec"/><path d="M36 44h48l-4 44H40l-4-44z" fill="#fff" stroke="#17120e" stroke-width="3" stroke-linejoin="round"/><path d="M48 44c0-9 5-15 12-15s12 6 12 15" stroke="#ff6a00" stroke-width="4" stroke-linecap="round"/><circle cx="52" cy="62" r="2.5" fill="#17120e"/><circle cx="68" cy="62" r="2.5" fill="#17120e"/><path d="M53 73c4 4 10 4 14 0" stroke="#17120e" stroke-width="3" stroke-linecap="round"/></svg><h3>Your cart is empty</h3><p class="mut">Add a poster, sticker or polaroid and it will show up here.</p><button type="button" class="pri big" data-go="shop">Continue shopping</button></div>`;
 const savedHTML=()=>{const L=SL.map((s,n)=>{const p=prod(s.pid),v=p&&p.v[s.vi];return p&&v?{n,p,v}:null}).filter(Boolean);return L.length?`<div class="c8-sv"><h4>Saved for later (${L.length})</h4>${L.map(x=>`<div class="c8-it c8-sm" data-n="${x.n}"><div class="c8-th">${productLink(x.p,art(x.p))}</div><div class="c8-in"><b>${productLink(x.p,E(x.p.name))}</b><span class="mut">${E(x.v.n)} · ${money(x.v.p)}${x.v.s<=0?" · sold out":""}</span><div class="c8-ac"><button type="button" class="c8-lk" data-s="mv" ${x.v.s<=0?"disabled":""}>Move to cart</button><button type="button" class="c8-lk" data-s="del">Remove</button></div></div></div>`).join("")}</div>`:""};

 /* ---------- mini cart drawer ---------- */
 const dr=document.createElement("aside"),ov=document.createElement("div");
 dr.id="c8-dr";dr.setAttribute("role","dialog");dr.setAttribute("aria-modal","true");dr.setAttribute("aria-label","Your cart");dr.inert=true;
 ov.id="c8-ov";ov.hidden=true;document.body.append(ov,dr);
 const dHead=()=>`<div class="c8-h"><h3>Your cart <span class="mut">(${count()})</span></h3><button type="button" class="c8-x" id="c8-x" aria-label="Close cart">×</button></div>`;
 const dHTML=()=>{const R=rows();if(!R.length)return dHead()+`<div class="c8-body">${empty()}${savedHTML()}</div>`;const t=tot(),ok=t.s>=S.set.min&&!bad();
  return dHead()+`<div class="c8-body">${lastAdded?`<div class="c8-ad" role="status">✓ <span><b>${E(lastAdded)}</b> added to your cart</span></div>`:""}${R.map(r=>line(r,true)).join("")}${savedHTML()}</div><div class="c8-foot">${meter(t.s)}${sum(t)}<div class="c8-btns"><button type="button" class="pri" data-go="co" ${ok?"":"disabled"}>Checkout</button></div></div>`};
 const paintDr=()=>{const b=dr.querySelector(".c8-body"),y=b?b.scrollTop:0;dr.innerHTML=dHTML();const n=dr.querySelector(".c8-body");if(n)n.scrollTop=y};
 function openDr(pid){const p=pid&&prod(pid);lastAdded=p?p.name:"";eat=!!p;setTimeout(()=>{eat=false},60);dr.innerHTML=dHTML();ov.hidden=false;dr.inert=false;isOpen=true;html.classList.add("lock");
  requestAnimationFrame(()=>requestAnimationFrame(()=>{dr.classList.add("open");ov.classList.add("show")}));setTimeout(()=>{const x=$("c8-x");if(x)x.focus()},120)}
 function closeDr(back){if(!isOpen)return;isOpen=false;dr.classList.remove("open");ov.classList.remove("show");dr.inert=true;html.classList.remove("lock");setTimeout(()=>{if(!isOpen)ov.hidden=true},320);if(back)$("cartBtn").focus()}
 ov.onclick=()=>closeDr(true);
 document.addEventListener("keydown",e=>{if(!isOpen)return;if(e.key=="Escape"){e.preventDefault();closeDr(true)}
  if(e.key=="Tab"){const f=[...dr.querySelectorAll("a,button:not([disabled]),input")].filter(x=>x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement==a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement==z){e.preventDefault();a.focus()}}});

 /* ---------- cart entry points open the right-side drawer ---------- */
 window.openCart=()=>openDr();
 $("cartBtn").onclick=()=>openDr();

 /* ---------- actions ---------- */
 function refresh(sel){if(isOpen)paintDr();if(sel){const n=document.querySelector(sel);if(n&&!n.disabled)n.focus()}}
 /* Replace one design with another photo, keeping its quantity */
 let pend=null;const rp=document.createElement("input");rp.type="file";rp.hidden=true;rp.accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";document.body.append(rp);
 rp.onchange=()=>{const f=rp.files[0],t=pend;rp.value="";pend=null;if(!f||!t)return;const i=C[t.k],p=i&&prod(i.pid);if(!i||!hasFq(i,p)||t.fi>=i.raw.length)return;
  const ext=f.name.split(".").pop().toLowerCase(),mime={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",pdf:"application/pdf"}[ext];
  if(!mime||(f.type&&f.type!==mime))return say("Unsupported file. Accepted formats: JPG, JPEG, PNG, WebP and PDF.");
  if(f.size>52428800)return say("That file is over 50 MB. Choose a smaller file.");
  if(i.raw.some((x,n)=>n!=t.fi&&x.name==f.name&&x.size==f.size))return say("That photo is already in this set.");
  const old=i.raw[t.fi];if(old){const u=urls.get(old);if(u){URL.revokeObjectURL(u);urls.delete(old)}}
  i.raw[t.fi]=f;if(window.toaUp){toaUp.start(f);if(old)toaUp.drop(old)}i.files[t.fi]=f.name;i.fileKeys[t.fi]=crypto.randomUUID();i.missingFiles=false;say("Design "+(t.fi+1)+" replaced");quiet();refresh(`[data-k="${t.k}"] [data-f="${t.fi}"][data-a="rpl"]`)};
 function itemAct(e){const b=e.target.closest("[data-a]");if(!b)return false;const it=b.closest("[data-k]");if(!it)return false;
  const k=+it.dataset.k,i=C[k];if(!i)return true;const p=prod(i.pid),v=p&&p.v[i.vi],a=b.dataset.a;let sel="";
  const fi=b.dataset.f!=null?+b.dataset.f:-1,per=fi>=0&&hasFq(i,p);
  if(a=="inc"){if(!v||i.q+1>v.s){say("Only "+(v?v.s:0)+" in stock");return true}if(per){i.fq[fi]++;window.toaSyncFq(i)}else i.q++;sel=`[data-k="${k}"] ${per?`[data-f="${fi}"] `:""}[data-a="inc"]`}
  else if(a=="dec"){const mn=(v&&v.m)||1;if(per){if(i.fq[fi]<=1)return true;if(i.q-1<mn){say("Minimum "+mn+" pieces for this item");return true}i.fq[fi]--;window.toaSyncFq(i)}else{if(i.q<=mn){if(mn>1)say("Minimum "+mn+" pieces for this item");return true}i.q--}sel=`[data-k="${k}"] ${per?`[data-f="${fi}"] `:""}[data-a="dec"]`}
  else if(a=="uprt"){if(window.toaUp)(i.raw||[]).forEach(f=>toaUp.retry(f));return true}
  else if(a=="rpl"&&per){pend={k,fi};rp.click();return true}
  else if(a=="rmf"&&per){const need_=i.fq.length-1,min_=p.t=="polaroid"?5:p.t=="sticker"?10:1;if(need_<min_){if(!window.confirm(p.name+" needs at least "+min_+" design"+(min_>1?"s":"")+", so removing this one removes the whole item from your cart. Remove it?"))return true;const gone=(i.raw||[]).slice();gone.forEach(f=>{const u=urls.get(f);if(u){URL.revokeObjectURL(u);urls.delete(f)}});C.splice(k,1);if(window.toaUp)gone.forEach(f=>toaUp.drop(f));quiet();refresh();return true}
   if(!window.confirm("Remove this design from your cart?"))return true;const f=i.raw[fi];if(f){const u=urls.get(f);if(u){URL.revokeObjectURL(u);urls.delete(f)}}
   i.raw.splice(fi,1);if(f&&window.toaUp)toaUp.drop(f);i.files.splice(fi,1);i.fq.splice(fi,1);if(Array.isArray(i.fileKeys))i.fileKeys.splice(fi,1);window.toaSyncFq(i)}
  else if(a=="rm"){if(!window.confirm("Remove this item from your cart?"))return true;(i.raw||[]).forEach(f=>{const u=urls.get(f);if(u){URL.revokeObjectURL(u);urls.delete(f)}});const gone=(i.raw||[]).slice();C.splice(k,1);if(window.toaUp)gone.forEach(f=>toaUp.drop(f))}
  else if(a=="sv"&&p&&!p.cu){SL=SL.filter(s=>!(s.pid==i.pid&&s.vi==i.vi));SL.push({pid:i.pid,vi:i.vi,q:i.q});keep();C.splice(k,1)}
  quiet();refresh(sel);return true}
 function slAct(b){const n=+b.closest("[data-n]").dataset.n,s=SL[n];if(!s)return;
  if(b.dataset.s=="del"){SL.splice(n,1);keep();refresh();return}
  const p=prod(s.pid),v=p&&p.v[s.vi];if(!v||v.s<=0)return say("Sorry, that item is out of stock");
  const ex=C.find(i=>i.pid==s.pid&&i.vi==s.vi);if(ex)ex.q=Math.min(v.s,ex.q+s.q);else C.push({pid:s.pid,vi:s.vi,q:Math.min(s.q,v.s),files:[],raw:[],note:""});
  SL.splice(n,1);keep();quiet();refresh()}
 function checkout(){if(!C.length)return;if(tot().s<S.set.min)return say("Minimum order is "+money(S.set.min));const b=bad();if(b)return say("Please add all required photos for "+b.p.name+" (remove it and add it again).");closeDr();
  if(typeof window.openCheckout=="function"){window.openCheckout();return}
  say("Checkout is unavailable right now. Please try again.")}
 function go(a){if(a=="shop"){closeDr();if(dg.open)dg.close();$("shopgrid").scrollIntoView({behavior:"smooth"})}else if(a=="co")checkout()}
 dr.addEventListener("click",e=>{if(e.target.closest("#c8-x"))return closeDr(true);const g=e.target.closest("[data-go]");if(g)return go(g.dataset.go);const sv=e.target.closest("[data-s]");if(sv)return slAct(sv);itemAct(e)});

 /* ---------- add to cart: merge repeats, open the mini cart ---------- */
 const dedupe=()=>{for(let a=0;a<C.length;a++){const x=C[a],p=prod(x.pid);if(!p||p.cu)continue;for(let b=C.length-1;b>a;b--){const y=C[b];if(y.pid==x.pid&&y.vi==x.vi){x.q=Math.min(Math.max(1,p.v[x.vi].s),x.q+y.q);C.splice(b,1)}}}};
 const prev=window.cartBtn;
 window.cartBtn=function(){const pid=C.length?C[C.length-1].pid:0;dedupe();saveCart();prev.apply(this,arguments);const n=count();if(!Q&&n>last)openDr(pid);else if(isOpen)paintDr();last=n};
 last=count();
 /* The drawer already confirms the add, so drop the centre toast for it */
 new MutationObserver(m=>m.forEach(r=>r.addedNodes.forEach(n=>{if(eat&&n.classList&&n.classList.contains("toast")&&n.textContent=="Added to cart")n.remove()}))).observe(document.body,{childList:true});
})();
