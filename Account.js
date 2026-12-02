/* Customer account button in the shop header.
   Sign up / log in / orders / profile all live on the /account/ page now. This file only:
   - sends the person to /account/ when they press the account icon
   - shows their initial in the icon once they are logged in
   - gives checkout their saved name, phone and address (window.TOA_ACCOUNT)
   Uses the shop's existing Supabase client (sb). Loaded with defer. */
(function(){
 "use strict";
 var s=typeof sb!=="undefined"?sb:null,btn=document.getElementById("acctBtn");
 if(!btn)return;
 var E=function(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
 var user=null,info=null,ICON=btn.innerHTML;   /* the person icon from the page */

 function first(){return((info&&info.name)||(user&&user.user_metadata&&user.user_metadata.name)||"").split(" ")[0]}
 function paint(){
  if(user){btn.innerHTML='<span class="av">'+E((first()||"?").charAt(0))+'</span>';btn.setAttribute("aria-label","Your account");btn.title="Your account"}else{btn.innerHTML=ICON;btn.setAttribute("aria-label","Sign in or create account");btn.title="Account"}
  var n=(info&&info.name)||(user&&user.user_metadata&&user.user_metadata.name)||"";
  window.TOA_ACCOUNT=user?{name:n,phone:(info&&info.phone)||(user.user_metadata&&user.user_metadata.phone)||"",addr:(user.user_metadata&&user.user_metadata.address)||{}}:null}
 function loadInfo(){
  if(!s||!user){info=null;paint();return Promise.resolve()}
  return s.from("customer_accounts").select("name,phone").eq("id",user.id).maybeSingle().then(function(r){info=r&&r.data||null;paint()},function(){paint()})}
 function setUser(u){user=u||null;paint();loadInfo()}

 if(s){
  s.auth.getSession().then(function(r){setUser(r&&r.data&&r.data.session&&r.data.session.user)},function(){});
  s.auth.onAuthStateChange(function(ev,sess){setTimeout(function(){setUser(sess&&sess.user)},0)})}

 /* the account icon opens the account page (log in if needed, profile if already logged in) */
 btn.onclick=function(){location.href="/account/"};
 paint();
})();
