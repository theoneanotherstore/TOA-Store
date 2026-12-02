/* Shared file rules (window.toaFiles): every common image format plus PDF is accepted, by MIME type OR file extension
   (browsers often report an empty/odd type for WebP, HEIC, TIFF, etc., so the type is never required to match the extension). */
(function(){
 const IMG="jpg,jpeg,jpe,jfif,pjpeg,pjp,png,apng,webp,gif,bmp,dib,tif,tiff,heic,heif,hif,avif,svg,ico,cur,jxl,jp2,j2k,jpx,psd,raw,dng,cr2,cr3,nef,arw,orf,rw2,raf,srw,pef".split(","),
  TYPE={jpg:"image/jpeg",jpeg:"image/jpeg",jpe:"image/jpeg",jfif:"image/jpeg",pjpeg:"image/jpeg",pjp:"image/jpeg",png:"image/png",apng:"image/apng",webp:"image/webp",gif:"image/gif",bmp:"image/bmp",dib:"image/bmp",tif:"image/tiff",tiff:"image/tiff",heic:"image/heic",heif:"image/heif",hif:"image/heif",avif:"image/avif",svg:"image/svg+xml",ico:"image/x-icon",cur:"image/x-icon",jxl:"image/jxl",jp2:"image/jp2",j2k:"image/jp2",jpx:"image/jpx",psd:"image/vnd.adobe.photoshop",pdf:"application/pdf"},
  ext=f=>{const m=/\.([^.\/\\]+)$/.exec(f.name||"");return m?m[1].toLowerCase():""},
  isPdf=f=>ext(f)=="pdf"||f.type=="application/pdf",
  isImg=f=>/^image\//i.test(f.type||"")||IMG.indexOf(ext(f))>-1,
  ok=f=>isPdf(f)||isImg(f),
  /* give the file a proper MIME type when the browser left it blank (keeps name, size and date identical) */
  norm=f=>{if(f.type)return f;const t=TYPE[ext(f)];if(!t)return f;try{return new File([f],f.name,{type:t,lastModified:f.lastModified})}catch(e){return f}};
 window.toaFiles={ext,isPdf,isImg,ok,norm,
  accept:"image/*,application/pdf,."+IMG.concat("pdf").join(",."),
  label:"JPG, PNG, WebP, HEIC, GIF, AVIF, TIFF, BMP and other image formats, or PDF",
  /* make an element a drop target for files dragged from the computer's file explorer */
  drop(el,cb){if(!el)return;let n=0;const on=v=>el.classList.toggle("over",v),has=e=>e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],"Files")>-1;
   el.addEventListener("dragenter",e=>{if(!has(e))return;e.preventDefault();n++;on(true)});
   el.addEventListener("dragover",e=>{if(!has(e))return;e.preventDefault();e.dataTransfer.dropEffect="copy";on(true)});
   el.addEventListener("dragleave",e=>{if(!has(e))return;n=Math.max(0,n-1);if(!n)on(false)});
   el.addEventListener("drop",e=>{if(!has(e))return;e.preventDefault();e.stopPropagation();n=0;on(false);const l=[...e.dataTransfer.files];if(l.length)cb(l)})}};
 /* a file dropped just outside a drop zone must not make the browser open it and leave the page */
 ["dragover","drop"].forEach(t=>addEventListener(t,e=>{if(e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],"Files")>-1)e.preventDefault()}));
})();
/* Background photo uploads. Loaded with defer, before cart.js.
   Photos start uploading to the order-photos bucket the moment the customer picks them on the product page,
   so by the time they reach checkout there is nothing left to wait for. Checkout, the cart and the product page
   all read the same state from window.toaUp. */
(function(){
 const KEY="toa-up-v1",TTL=6*24*3600*1000,PAR=3,TRIES=3;
 const sig=f=>[f.name,f.size,f.lastModified].join("|");
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){saved={}}
 const persist=()=>{const now=Date.now();Object.keys(saved).forEach(k=>{if(!saved[k]||now-saved[k].t>TTL)delete saved[k]});try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){}};
 persist();
 const S=new WeakMap(),queue=[];let running=0,tick=0;
 const emit=()=>{if(tick)return;tick=setTimeout(()=>{tick=0;dispatchEvent(new CustomEvent("toa:up"))},100)};
 const safe=n=>n.replace(/[^\w.\-]/g,"_");

 async function send(st){
  const f=st.file,session=await sb.auth.getSession(),token=session.data&&session.data.session?session.data.session.access_token:CFG.key;
  const path="uploads/"+crypto.randomUUID()+"/"+safe(f.name),url=CFG.url+"/storage/v1/object/order-photos/"+path.split("/").map(encodeURIComponent).join("/");
  return new Promise((resolve,reject)=>{const x=new XMLHttpRequest();st.xhr=x;x.open("POST",url);x.setRequestHeader("apikey",CFG.key);x.setRequestHeader("Authorization","Bearer "+token);x.setRequestHeader("Content-Type",f.type||"application/octet-stream");x.setRequestHeader("x-upsert","false");
   x.upload.onprogress=e=>{if(e.lengthComputable){st.loaded=e.loaded;emit();st.waiters.forEach(w=>w.p&&w.p(e.loaded))}};
   x.onload=()=>{if(x.status>=200&&x.status<300)return resolve(path);let m="The connection failed while uploading.";try{const d=JSON.parse(x.responseText);if(d.message)m=d.message}catch(e){}const er=new Error("Could not upload "+f.name+": "+m);er.fatal=x.status>=400&&x.status<500&&x.status!=408&&x.status!=429;reject(er)};
   x.onerror=()=>reject(new Error("Connection lost while uploading "+f.name+"."));
   x.onabort=()=>{const er=new Error("Upload cancelled");er.cancel=true;reject(er)};
   x.send(f)});
 }
 async function run(st){
  st.status="uploading";st.loaded=0;st.error="";emit();
  try{const path=await send(st);if(S.get(st.file)!==st)return;st.status="done";st.path=path;st.loaded=st.file.size;saved[sig(st.file)]={p:path,t:Date.now()};persist();st.waiters.splice(0).forEach(w=>w.ok(path))}
  catch(e){if(e.cancel||S.get(st.file)!==st)return;st.tries++;
   if(!e.fatal&&st.tries<TRIES){st.status="queued";setTimeout(()=>{if(S.get(st.file)===st){queue.push(st);pump()}},1500*st.tries)}
   else{st.status="error";st.error=e.message||"Upload failed";st.waiters.splice(0).forEach(w=>w.no(e))}}
  finally{st.xhr=null;running--;emit();pump()}
 }
 function pump(){while(running<PAR&&queue.length){const st=queue.shift();if(S.get(st.file)!==st||st.status=="done")continue;running++;run(st)}}
 function start(f){
  let st=S.get(f);if(st)return st;
  st={file:f,status:"queued",loaded:0,path:"",error:"",tries:0,waiters:[],xhr:null};S.set(f,st);
  const s=saved[sig(f)];if(s&&Date.now()-s.t<TTL){st.status="done";st.path=s.p;st.loaded=f.size;emit();return st}
  queue.push(st);pump();emit();return st}
 function retry(f){const st=S.get(f);if(!st)return start(f);if(st.status=="error"){st.status="queued";st.tries=0;st.error="";queue.push(st);pump();emit()}return st}
 /* resolves with the storage path; joins an upload already in flight instead of starting another */
 function ensure(f,onProgress){
  let st=start(f);if(st.status=="error")st=retry(f);
  if(st.status=="done")return Promise.resolve(st.path);
  return new Promise((ok,no)=>st.waiters.push({ok,no,p:onProgress}))}
 function forget(f){const st=S.get(f);if(!st)return;S.delete(f);const i=queue.indexOf(st);if(i>=0)queue.splice(i,1);if(st.xhr)try{st.xhr.abort()}catch(e){}st.waiters.splice(0).forEach(w=>w.no(new Error("Upload cancelled")));emit()}
 const inUse=f=>{try{return C.some(i=>(i.raw||[]).includes(f))||F.includes(f)}catch(e){return false}};
 /* stop uploading a photo the customer removed, unless the cart or the product page still holds it */
 function drop(f){if(f&&!inUse(f))forget(f)}
 /* an order was placed: its uploaded files now belong to the order, so never reuse them for a later one */
 function consumed(files){files.forEach(f=>{delete saved[sig(f)];const st=S.get(f);if(st)S.delete(f)});persist()}
 function summary(files){const r={n:files.length,done:0,err:0,busy:0,loaded:0,total:0,pct:100,state:"none"};
  files.forEach(f=>{const st=start(f);r.total+=f.size;if(st.status=="done"){r.done++;r.loaded+=f.size}else{if(st.status=="error")r.err++;else r.busy++;r.loaded+=Math.min(st.loaded,f.size)}});
  r.pct=r.total?Math.floor(r.loaded/r.total*100):100;if(r.busy==0&&r.err==0&&r.n)r.state="done";else if(r.err&&!r.busy)r.state="error";else if(r.n)r.state="busy";
  if(r.state=="busy"&&r.pct>=100)r.pct=99;return r}
 addEventListener("online",()=>{try{C.forEach(i=>(i.raw||[]).forEach(f=>{const st=S.get(f);if(st&&st.status=="error")retry(f)}));F.forEach(f=>{const st=S.get(f);if(st&&st.status=="error")retry(f)})}catch(e){}});
 window.toaUp={start,get:f=>S.get(f),ensure,retry,forget,drop,consumed,summary,sig};
})();
