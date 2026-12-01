/* Hides the floating "?" help button while scrolling down, shows it again on scroll up or near the top. */
(function(){
 var last=window.pageYOffset||0,tick=false;
 function upd(){tick=false;var y=window.pageYOffset||0;
  if(y<80||y<last-4)document.body.classList.remove("wa-hide");
  else if(y>last+8)document.body.classList.add("wa-hide");
  last=y}
 window.addEventListener("scroll",function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
})();
