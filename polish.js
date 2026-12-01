/* Hides the floating "?" help button while scrolling down, shows it again on scroll up or near the top. */
(function(){
 var last=window.pageYOffset||0,tick=false;
 function upd(){tick=false;var y=window.pageYOffset||0;
  if(y<80||y<last-4)document.body.classList.remove("wa-hide");
  else if(y>last+8)document.body.classList.add("wa-hide");
  last=y}
 window.addEventListener("scroll",function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
})();

/* Swipe dots under the phone swipe rows ("How it works", "All about your order"), and the pinned-note layout of "A little note from us".
   Everything here only shows on phones (see polish.css); on bigger screens the markup is invisible / unchanged. */
(function(){
 function dots(box){
  if(!box||box.dataset.dots||box.children.length<2)return;box.dataset.dots="1";
  var n=box.children.length,d=document.createElement("div"),i;d.className="swipe-dots";d.setAttribute("aria-hidden","true");
  for(i=0;i<n;i++)d.appendChild(document.createElement("span"));
  box.parentNode.insertBefore(d,box.nextSibling);
  function upd(){var w=box.children[0].offsetWidth+12,k=Math.round(box.scrollLeft/(w||1));
   if(box.scrollLeft+box.clientWidth>=box.scrollWidth-4)k=n-1;
   k=Math.max(0,Math.min(n-1,k));
   for(i=0;i<n;i++)d.children[i].className=i===k?"on":""}
  box.addEventListener("scroll",upd,{passive:true});upd()}
 function note(){
  var s=document.getElementById("thanks"),p=s&&s.querySelector("p");
  if(!p||p.dataset.note)return;p.dataset.note="1";
  var t=p.textContent,m=t.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  if(m){p.innerHTML="";var l=document.createElement("strong");l.className="note-lead";l.textContent=m[1];
   p.appendChild(l);p.appendChild(document.createTextNode(m[2]))}
  var g=document.createElement("div");g.className="note-sign";
  g.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg><span>with love, <b>Team theoneanother</b></span>';
  p.parentNode.appendChild(g)}
 function run(){
  dots(document.querySelector("#how .steps"));
  dots(document.querySelector("#policies .t5-pol"));
  note();
  return document.querySelector("#policies .t5-pol")&&document.querySelector("#thanks .note-sign")}
 var tries=0;(function go(){if(!run()&&tries++<40)setTimeout(go,250)})();
})();
