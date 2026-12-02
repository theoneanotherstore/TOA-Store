/* /reviews/ page: loads approved reviews from Supabase (table: reviews) and draws a photo wall. */
(function(){
 "use strict";
 var URL_="https://eymxrutbkbtglynynokb.supabase.co",KEY="sb_publishable_wyqPB_t2uyQjEN_JFDdQLA_vAPUV79U",PAGE=24;
 var $=function(i){return document.getElementById(i)};
 var E=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
 var stars=function(n){n=Math.max(0,Math.min(5,+n||0));return"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n)};
 var H={apikey:KEY,Authorization:"Bearer "+KEY};
 var ALL=[],filter="all",from=0,ended=false,busy=false,photoMode=0,photoFields=["photo_urls,photo_url","photo_urls","photo_url",""];

 function ago(d){if(!d)return"";var n=Math.floor((Date.now()-new Date(d))/864e5);return n<1?"Today":n<2?"Yesterday":n<30?n+" days ago":n<365?Math.floor(n/30)+" mo ago":Math.floor(n/365)+" yr ago"}
 function photoSrc(value,bucket){var p=String(value||"").trim();if(!p)return"";if(/^https?:\/\//i.test(p))return p;if(/^[a-z][a-z0-9+.-]*:/i.test(p))return"";return URL_+"/storage/v1/object/public/"+bucket+"/"+p.split("/").map(encodeURIComponent).join("/")}
 function photosOf(x){var a=x.photo_urls;if(typeof a=="string"){try{a=JSON.parse(a)}catch(e){a=[a]}}var out=Array.isArray(a)?a.map(function(p){return photoSrc(p,"review-photos")}).filter(Boolean):[],p=photoSrc(x.photo_url,"product-images");if(p&&out.indexOf(p)<0)out.unshift(p);return out}
 function api(q){return fetch(URL_+"/rest/v1/"+q,{headers:H}).then(function(r){return r.json().then(function(data){if(!r.ok){var e=new Error(data.message||("Request failed ("+r.status+")"));e.code=data.code;e.status=r.status;throw e}return data})})}
 function missingPhotoColumn(e){var m=e&&e.message||"";return/photo_urls?/i.test(m)&&(/column|schema cache|does not exist|not found/i.test(m)||e.code=="42703"||e.code=="PGRST204")}

 function card(x,i){
  var ph=photosOf(x),nm=E(x.name||"Customer"),ini=E((x.name||"C").trim().charAt(0).toUpperCase());
  return'<article class="rvp-card'+(ph.length?" rvp-has-photo":"")+'">'+(ph.length?'<button type="button" class="rvp-ph" data-i="'+i+'" aria-label="View photos from '+nm+'"><img src="'+E(ph[0])+'" alt="Photo from '+nm+'" loading="lazy" decoding="async" draggable="false">'+(ph.length>1?'<span class="rvp-n">+'+(ph.length-1)+'</span>':"")+'</button>':"")+
  '<div class="rvp-bd"><span class="rvp-st" aria-label="'+(+x.rating||0)+' out of 5">'+stars(x.rating)+'</span><p>'+E(x.body)+'</p></div>'+
  '<footer><span class="rvp-av">'+ini+'</span><span><b>'+nm+'</b><small>'+(ago(x.created_at)||"Customer")+'</small></span></footer></article>'}

 function draw(){
  var list=ALL.map(function(x,i){return{x:x,i:i}}).filter(function(o){return filter=="all"||photosOf(o.x).length});
  $("rvp-grid").innerHTML=list.map(function(o){return card(o.x,o.i)}).join("");
  var m=$("rvp-msg");
  if(!list.length){m.hidden=false;m.textContent=ALL.length?"No photo reviews yet.":"No reviews yet. Bought something from us? Be the first to share how it went."}else m.hidden=true;
  $("rvp-tabs").hidden=!ALL.length;
  $("rvp-more").hidden=ended}

 function fetchPage(){
  var cols=photoFields[photoMode],sel="name,rating,body,"+(cols?cols+",":"")+"created_at";
  return api("reviews?select="+sel+"&approved=eq.true&order=id.desc&limit="+PAGE+"&offset="+from).catch(function(e){
   if(photoMode<photoFields.length-1&&missingPhotoColumn(e)){photoMode++;return fetchPage()}throw e})}

 function load(){
  if(busy||ended)return;busy=true;var b=$("rvp-more");b.disabled=true;
  fetchPage().then(function(r){ALL=ALL.concat(r);from+=r.length;if(r.length<PAGE)ended=true;busy=false;b.disabled=false;draw()},
   function(){busy=false;b.disabled=false;var m=$("rvp-msg");if(!ALL.length){m.hidden=false;m.textContent="We could not load reviews right now. Please refresh in a moment."}else{b.hidden=false}})}

 /* Average and total across every approved review, not just the page shown */
 function loadAvg(){
  api("reviews?select=rating&approved=eq.true&limit=5000").then(function(r){
   if(!r.length)return;var avg=r.reduce(function(a,x){return a+(+x.rating||0)},0)/r.length,el=$("rvp-avg");
   el.innerHTML='<b>'+avg.toFixed(1)+'</b><span class="rvp-st">'+stars(Math.round(avg))+'</span><span class="mut">'+r.length+(r.length==1?" review":" reviews")+'</span>';el.hidden=false},function(){})}

 $("rvp-tabs").addEventListener("click",function(e){var b=e.target.closest("[data-f]");if(!b)return;filter=b.dataset.f;
  Array.prototype.forEach.call($("rvp-tabs").children,function(t){var on=t===b;t.classList.toggle("on",on);t.setAttribute("aria-selected",on)});draw()});
 $("rvp-more").onclick=load;

 /* Photo viewer */
 var lb;
 function open(i,k){var ph=photosOf(ALL[i]);if(!ph.length)return;
  if(!lb){lb=document.createElement("div");lb.className="rv-lb";lb.hidden=true;
   lb.innerHTML='<button type="button" class="rv-lbx" aria-label="Close">×</button><button type="button" class="rv-lbn rv-lbp" aria-label="Previous">‹</button><img alt="Customer photo"><button type="button" class="rv-lbn rv-lbf" aria-label="Next">›</button><p></p>';
   document.body.appendChild(lb);
   lb.onclick=function(e){if(e.target===lb||e.target.classList.contains("rv-lbx"))lb.hidden=true;else if(e.target.closest(".rv-lbn")){lb._k=(lb._k+(e.target.classList.contains("rv-lbf")?1:-1)+lb._p.length)%lb._p.length;show()}};
   document.addEventListener("keydown",function(e){if(lb.hidden)return;if(e.key=="Escape")lb.hidden=true;if(e.key=="ArrowRight")lb.querySelector(".rv-lbf").click();if(e.key=="ArrowLeft")lb.querySelector(".rv-lbp").click()})}
  function show(){lb.querySelector("img").src=lb._p[lb._k];lb.querySelector("p").textContent=lb._n+(lb._p.length>1?"  ·  "+(lb._k+1)+"/"+lb._p.length:"");lb.querySelectorAll(".rv-lbn").forEach(function(b){b.hidden=lb._p.length<2})}
  lb._p=ph;lb._k=k||0;lb._n=ALL[i].name||"";lb.hidden=false;show()}
 $("rvp-grid").addEventListener("click",function(e){var b=e.target.closest(".rvp-ph");if(b)open(+b.dataset.i,0)});
 $("rvp-grid").addEventListener("error",function(e){var b=e.target.closest&&e.target.closest(".rvp-ph");if(b)b.remove()},true);

 loadAvg();load();
})();
