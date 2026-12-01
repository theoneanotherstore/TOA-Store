/* Shared footer: one source for index.html and every policy page. Place <script src="/footer.js"></script> where the footer should appear. */
(function(){
 var s=document.currentScript;if(!s)return;
 var WA="917397193050",IG="https://www.instagram.com/theoneanother.in",MAIL="theoneanotherstore@gmail.com";
 var wa="https://wa.me/"+WA+"?text="+encodeURIComponent("Hi theoneanother, I need help with my order. (via shop.theoneanother.in)");
 s.insertAdjacentHTML("beforebegin",
  '<footer id="contact" class="ft"><div class="ft-in">'+
  '<nav class="ft-links ft-cats" id="ftCats" aria-label="Shop by category" hidden></nav>'+
  '<nav class="ft-links" aria-label="Footer"><span>&copy; 2026, theoneanother</span>'+
  '<a href="/policies/refund-policy/">Refund policy</a>'+
  '<a href="/policies/privacy-policy/">Privacy policy</a>'+
  '<a href="/policies/terms-of-service/">Terms of service</a>'+
  '<a href="/policies/shipping-policy/">Shipping policy</a>'+
  '<a href="/policies/contact-information/">Contact information</a>'+
  '<a href="/index.html#orders" id="t5-tr2">Track your order</a></nav>'+
  '<a class="ft-help" id="waF2" href="https://wa.me/'+WA+'" target="_blank" rel="noopener">Need help with an order? <b>Help &amp; Support &rarr;</b></a>'+
  '<p class="ft-collab">Make reels or room tours? <a id="igF2" href="/collab/">Collab with us &rarr;</a></p>'+
  '</div></footer>'+
  '<div class="fband" id="band-bottom">Fan art, not official merchandise unless stated. Artwork concerns: <a href="mailto:'+MAIL+'">'+MAIL+'</a> &middot; Order help: <a href="'+wa+'" target="_blank" rel="noopener">WhatsApp us via shop.theoneanother.in</a> &middot; &copy; 2026 theoneanother</div>');
 /* Shop-by-category links: each category opens its own page (index.html?cat=<id>) */
 (function(){
  var box=document.getElementById("ftCats");if(!box)return;
  var esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  function paint(list){
   list=list.filter(function(c){return c&&c.name});if(!list.length)return;
   box.innerHTML='<span>Shop by category</span>'+list.map(function(c){return '<a href="/index.html?cat='+encodeURIComponent(c.id)+'">'+esc(String(c.name).replace(/^[^\w]+/,"").trim())+'</a>'}).join("");
   box.hidden=false}
  var cached=null;try{cached=JSON.parse(sessionStorage.getItem("toa-fcats"))}catch(e){}
  if(cached)paint(cached);
  fetch("https://eymxrutbkbtglynynokb.supabase.co/rest/v1/categories?select=id,name&order=position.asc,id.asc",{headers:{apikey:"sb_publishable_wyqPB_t2uyQjEN_JFDdQLA_vAPUV79U"}})
   .then(function(r){return r.ok?r.json():[]}).then(function(d){if(Array.isArray(d)&&d.length){paint(d);try{sessionStorage.setItem("toa-fcats",JSON.stringify(d))}catch(e){}}}).catch(function(){});
 })();
})();
