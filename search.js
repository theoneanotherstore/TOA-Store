/* Posterized-style search panel: click the header search box -> full-width panel with design chips,
   live product matches and suggestions. Enter / "See all" opens the results page (index.html?q=...). */
(function(){
 "use strict";
 var input=document.getElementById("productSearch"),form=document.getElementById("productSearchForm");
 if(!input||!form)return;
 input.placeholder="Search here…";
 var ico='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">',
  root=document.createElement("div");
 root.className="sx";root.id="sx";root.hidden=true;
 root.innerHTML='<div class="sx-back" data-sx-close></div><div class="sx-panel" role="dialog" aria-modal="true" aria-label="Search"><div class="sx-in">'+
  '<form class="sx-bar" action="index.html" method="get" role="search"><label class="sx-fld"><span>Search</span><input id="sxInput" type="search" name="q" placeholder="Search here…" autocomplete="off" enterkeyhint="search"><button type="submit" class="sx-go" aria-label="Search">'+ico+'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button></label>'+
  '<button type="button" class="sx-x" data-sx-close aria-label="Close search">'+ico+'<path d="M5 5l14 14M19 5L5 19"/></svg></button></form>'+
  '<div id="sxBody"></div></div></div>';
 document.body.appendChild(root);
 var sx=document.getElementById("sxInput"),body=document.getElementById("sxBody"),open=false,wait;
 var data=function(){try{return S&&S.P&&S.P.length}catch(e){return false}};
 var href=function(q){return "index.html?q="+encodeURIComponent(q)};
 var clean=function(n){return String(n||"").replace(/^[^\w]+/,"").trim()};
 function chips(){
  var seen={},list=[];
  var add=function(t){t=clean(t);var k=t.toLowerCase();if(t&&!seen[k]){seen[k]=1;list.push(t)}};
  S.C.forEach(function(c){add(c.name)});
  var count={};
  Object.keys(S.tags||{}).forEach(function(id){(S.tags[id]||[]).forEach(function(t){t=clean(String(t).replace(/^[#*]+/,""));if(t)count[t]=(count[t]||0)+1})});
  Object.keys(count).sort(function(a,b){return count[b]-count[a]}).slice(0,12).forEach(add);
  return list.slice(0,16);
 }
 function thumb(p){return p.img?'<img src="'+esc(tu(p.img,160))+'" data-o="'+esc(p.img)+'" alt="" width="70" height="70" loading="lazy">':'<span style="display:block;width:100%;height:100%;background:linear-gradient(135deg,'+p.c[0]+','+p.c[1]+')"></span>'}
 function card(p){var c=(S.C.find(function(x){return x.id==p.cat})||{}).name||"";
  return '<a class="sx-card" href="index.html?product='+encodeURIComponent(p.id)+'"><span class="sx-th">'+thumb(p)+'</span><span><b>'+esc(p.name)+'</b>'+(c?'<small>'+esc(clean(c))+'</small>':'')+'<em>from '+from(p)+'</em></span></a>'}
 function suggestions(found,q){
  var ids={},r=[],push=function(p){if(!ids[p.id]&&!p.cu&&!out(p)){ids[p.id]=1;r.push(p)}};
  found.forEach(function(p){ids[p.id]=1});
  found.slice(0,3).forEach(function(f){relatedProducts(f).forEach(push)});
  var terms=normSearch(q).split(/\s+/).filter(Boolean);
  if(terms.length)S.P.filter(function(p){var t=normSearch([p.name].concat(tagsFor(p)).join(" "));return terms.some(function(w){return t.indexOf(w)>-1})}).forEach(push);
  S.P.slice().sort(function(a,b){return b.id-a.id}).forEach(push);
  return r;
 }
 function render(){
  if(!data()){body.innerHTML='<p class="sx-none">Loading designs…</p>';clearTimeout(wait);wait=setTimeout(function(){if(open)render()},500);return}
  var q=sx.value.trim(),h='';
  if(!q){
   h+='<p class="sx-h">Choose the designs you like.</p><div class="sx-chips">'+chips().map(function(t){return '<a class="sx-chip" href="'+href(t)+'">'+esc(t)+'</a>'}).join("")+'</div>';
   h+='<p class="sx-h">Popular right now</p><div class="sx-cards">'+suggestions([],"").slice(0,6).map(card).join("")+'</div>';
  }else{
   var found=productsForQuery(q);
   if(found.length){
    h+='<p class="sx-h">Products</p><div class="sx-cards">'+found.slice(0,6).map(card).join("")+'</div><a class="sx-all" href="'+href(q)+'">See all '+found.length+' result'+(found.length==1?'':'s')+' for “'+esc(q)+'”</a>';
   }else{
    h+='<p class="sx-none">No products match “'+esc(q)+'”. Try a design name, category or hashtag.</p>';
   }
   var s=suggestions(found,q).slice(0,found.length?4:6);
   if(s.length)h+='<p class="sx-h">You may also like</p><div class="sx-cards">'+s.map(card).join("")+'</div>';
   h+='<p class="sx-h">Choose the designs you like.</p><div class="sx-chips">'+chips().map(function(t){return '<a class="sx-chip" href="'+href(t)+'">'+esc(t)+'</a>'}).join("")+'</div>';
  }
  body.innerHTML=h;
 }
 function openSx(){
  if(open)return;open=true;sx.value=input.value;root.hidden=false;document.body.classList.add("sx-lock");
  input.setAttribute("aria-expanded","true");render();
  requestAnimationFrame(function(){root.classList.add("on");sx.focus();try{sx.setSelectionRange(sx.value.length,sx.value.length)}catch(e){}});
 }
 function closeSx(){
  if(!open)return;open=false;clearTimeout(wait);root.classList.remove("on");document.body.classList.remove("sx-lock");
  input.setAttribute("aria-expanded","false");input.blur();
  setTimeout(function(){if(!open)root.hidden=true},220);
 }
 input.addEventListener("focus",openSx);
 input.addEventListener("click",openSx);
 sx.addEventListener("input",render);
 root.addEventListener("click",function(e){if(e.target.closest("[data-sx-close]"))closeSx();else if(e.target.closest("a"))document.body.classList.remove("sx-lock")});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSx()});
 root.querySelector("form").addEventListener("submit",function(e){if(!sx.value.trim()){e.preventDefault();sx.focus()}});
 window.addEventListener("pageshow",function(){open=false;root.hidden=true;root.classList.remove("on");document.body.classList.remove("sx-lock")});
})();
