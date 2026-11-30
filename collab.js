/* Collab form: posts one row to Supabase table collab_requests (see supabase/sql/4-collab-requests.sql). */
(function(){
 "use strict";
 var URL_="https://eymxrutbkbtglynynokb.supabase.co",KEY="sb_publishable_wyqPB_t2uyQjEN_JFDdQLA_vAPUV79U";
 var f=document.getElementById("cf"),go=document.getElementById("c-go"),fail=document.getElementById("c-fail"),thx=document.getElementById("thx");
 var $=function(i){return document.getElementById(i)};
 function err(id,inputId,msg){var e=$(id);if(e)e.textContent=msg||"";var i=inputId&&$(inputId);if(i){if(msg)i.setAttribute("aria-invalid","true");else i.removeAttribute("aria-invalid")}return !msg}
 function handle(v){v=String(v||"").trim();v=v.replace(/^https?:\/\/(www\.)?instagram\.com\//i,"").replace(/[\/?#].*$/,"").replace(/^@+/,"");return v}
 function phone(v){v=String(v||"").replace(/[\s\-()]/g,"").replace(/^\+?91/,"").replace(/^0+/,"");return v}
 function validate(){
  var ok=true,name=$("c-name").value.trim(),ig=handle($("c-ig").value),wa=phone($("c-wa").value),mail=$("c-mail").value.trim();
  ok=err("e-name","c-name",name.length>=2?"":"Please enter your name.")&&ok;
  ok=err("e-ig","c-ig",/^[A-Za-z0-9._]{1,30}$/.test(ig)?"":"Enter your Instagram handle, for example yourname.")&&ok;
  ok=err("e-fol",null,f.querySelector("input[name=followers]:checked")?"":"Please choose your follower range.")&&ok;
  ok=err("e-wa","c-wa",/^[6-9]\d{9}$/.test(wa)?"":"Enter a valid 10-digit mobile number.")&&ok;
  ok=err("e-mail","c-mail",!mail||/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)?"":"Enter a valid email or leave it empty.")&&ok;
  return ok;
 }
 f.addEventListener("submit",function(ev){
  ev.preventDefault();fail.hidden=true;
  if($("c-hp").value){thx.hidden=false;f.hidden=true;return}   /* bots fill the hidden field; pretend success */
  if(!validate()){var bad=f.querySelector("[aria-invalid=true]");if(bad)bad.focus();else $("e-fol").scrollIntoView({block:"center"});return}
  try{var last=+localStorage.getItem("toa-collab-t")||0;if(Date.now()-last<30000){fail.textContent="Please wait a few seconds before sending again.";fail.hidden=false;return}}catch(e){}
  var body={name:$("c-name").value.trim(),instagram:handle($("c-ig").value),followers:f.querySelector("input[name=followers]:checked").value,
   content_types:Array.prototype.map.call(f.querySelectorAll("input[name=types]:checked"),function(x){return x.value}),
   whatsapp:phone($("c-wa").value),email:$("c-mail").value.trim()||null,message:$("c-msg").value.trim()||null};
  go.disabled=true;go.textContent="Sending…";
  fetch(URL_+"/rest/v1/collab_requests",{method:"POST",headers:{"apikey":KEY,"Authorization":"Bearer "+KEY,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(body)})
  .then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);
   try{localStorage.setItem("toa-collab-t",String(Date.now()))}catch(e){}
   f.hidden=true;thx.hidden=false;thx.focus();window.scrollTo({top:0,behavior:"smooth"})})
  .catch(function(){go.disabled=false;go.textContent="Send to team";
   fail.innerHTML='We could not send your request. Please try again, or message us on <a class="lnk" href="https://wa.me/917397193050" target="_blank" rel="noopener" style="text-decoration:underline">WhatsApp</a>.';fail.hidden=false});
 });
 function clr(e){var t=e.target,box=t.closest&&t.closest(".fld,fieldset");if(!box)return;t.removeAttribute&&t.removeAttribute("aria-invalid");var m=box.querySelector(".err");if(m)m.textContent=""}
 f.addEventListener("input",clr);f.addEventListener("change",clr);
})();
