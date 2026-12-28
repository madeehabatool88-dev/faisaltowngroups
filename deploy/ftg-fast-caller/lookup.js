// Recent read-only caller lookup. Only a narrow projection of the authenticated
// response is kept, encrypted on this browser, for 30 minutes from verification.
const LOOKUP_TTL=30*60*1000;
let lookupDbPromise,lookupEpoch=0,lookupActive=false,lookupTerm='',lookupExpiry=0,lookupRows=[],lookupAt=0,lookupTimer,lastConfirmed=0,lookupWrittenAt=0;
function lookupDb(){
 if(!lookupDbPromise)lookupDbPromise=new Promise((resolve,reject)=>{
  const r=indexedDB.open('ftg-caller-lookup-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('recent');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Lookup cache busy'));
 }).catch(e=>{lookupDbPromise=null;throw e});
 return lookupDbPromise;
}
async function lookupStore(mode,op){
 const db=await lookupDb();
 return new Promise((resolve,reject)=>{
  const t=db.transaction('recent',mode),r=op(t.objectStore('recent'));
  t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);
 });
}
function clearLookup(){
 lookupEpoch++;lookupRows=[];lookupActive=false;lookupAt=lookupExpiry=0;clearTimeout(lookupTimer);
 lookupStore('readwrite',s=>s.delete('snapshot')).catch(()=>{});
}
function projectLookup(records){
 return records.map(r=>({name:String(r.name||'').slice(0,160),phone:String(r.phone||'').slice(0,32),query:String(r.query||'').slice(0,600),city:String(r.city||'').slice(0,100),stage:String(r.stage||'').slice(0,60),owner:String(r.owner||'').slice(0,100)}));
}
async function rememberLookup(a){
 if(!a||!Array.isArray(a.records)||!auth.currentUser||a.selfId!==auth.currentUser.uid)return;
 const uid=auth.currentUser.uid,epoch=++lookupEpoch,at=Date.now();lookupWrittenAt=at;
 try{
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12)),aad=new TextEncoder().encode(uid+'|'+at);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,new TextEncoder().encode(JSON.stringify(projectLookup(a.records))));
  if(epoch!==lookupEpoch||auth.currentUser?.uid!==uid)return;
  await lookupStore('readwrite',s=>s.put({uid,at,key,iv,encrypted},'snapshot'));
 }catch{} // unavailable storage must never interrupt the live CRM
}
async function restoreLookup(uid){
 const epoch=lookupEpoch;
 try{
  const item=await lookupStore('readonly',s=>s.get('snapshot'));
  if(!item)return;
  if(item.uid!==uid||!Number.isFinite(item.at)||Date.now()-item.at>LOOKUP_TTL||Date.now()<item.at){if(epoch===lookupEpoch)clearLookup();return}
  // Firebase must still have the same session, and its token must be usable.
  await auth.currentUser?.getIdToken();
  if(epoch!==lookupEpoch||me||auth.currentUser?.uid!==uid)return;
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:item.iv,additionalData:new TextEncoder().encode(uid+'|'+item.at)},item.key,item.encrypted);
  const rows=JSON.parse(new TextDecoder().decode(bytes));
  if(epoch!==lookupEpoch||me||auth.currentUser?.uid!==uid||!Array.isArray(rows)||Date.now()-item.at>LOOKUP_TTL)return;
  lookupRows=rows;lookupAt=item.at;lookupExpiry=item.at+LOOKUP_TTL;showLookup();
 }catch{} // fall back to the normal authenticated startup
}
function showLookup(){
 if(me||lookupActive||!lookupRows.length||Date.now()>=lookupExpiry)return;
 lookupActive=true;
 $('app').innerHTML='<section class="card pad"><h1 style="font-size:24px">Quick customer lookup</h1><p id="lookupStatus" class="sub">Refreshing live records… Read-only copy from '+esc(new Date(lookupAt).toLocaleTimeString('en-PK',{hour:'2-digit',minute:'2-digit'}))+'</p><label>Caller name or phone number<input id="lookupInput" type="search" autocomplete="off" inputmode="search" placeholder="Enter name or phone number" aria-label="Quick caller lookup"></label><div id="lookupResults"></div><button id="lookupRetry" hidden>Retry connection</button><button id="lookupLogout" style="margin-top:8px">Sign out</button></section>';
 $('lookupInput').value=lookupTerm;$('lookupInput').oninput=()=>{lookupTerm=$('lookupInput').value;drawLookup()};
 $('lookupRetry').onclick=()=>{$('lookupRetry').hidden=true;$('lookupStatus').textContent='Refreshing live records…';sync(undefined,()=>{render();notifyDue()})};
 $('lookupLogout').onclick=async()=>{clearLookup();$('app').textContent='Signing out…';await signOut(auth);location.replace('/crm/')};
 lookupTimer=setTimeout(()=>{if(lookupActive&&!me){clearLookup();startupStatus('Refreshing your secure session…');}},Math.max(0,lookupExpiry-Date.now()));
 drawLookup();
}
function drawLookup(){
 const target=$('lookupResults');if(!target||!lookupActive)return;
 const q=lookupTerm.trim().toLowerCase(),digits=q.replace(/\D/g,'');
 if(q.length<2||(/^\+?[\d ()-]+$/.test(q)&&digits.length<4)){target.textContent='Search by name or at least four phone digits.';return}
 const rows=lookupRows.filter(r=>[r.name,r.city,r.query].some(v=>v.toLowerCase().includes(q))||(digits.length>=4&&String(r.phone).replace(/\D/g,'').includes(digits))).slice(0,30);
 target.innerHTML=rows.length?rows.map(r=>'<article class="card pad"><b>'+esc(r.name)+'</b><p>'+esc(r.phone?'+'+r.phone:'No phone')+' · '+esc(r.city)+'</p><p><b>Requirement:</b> '+esc(r.query||'No requirement in saved lookup. Open live record for details.')+'</p><small>'+esc([r.stage,r.owner].filter(Boolean).join(' · '))+'</small></article>').join(''):'<p class="sub">No matching cached customers. Wait for live records.</p>';
}
function finishLookup(){
 if(lookupActive&&lookupTerm.trim()){const focused=document.activeElement===$('lookupInput');search=lookupTerm;page=0;current=null;if(focused)requestAnimationFrame(()=>{const input=$('homeSearch');if(input){input.focus({preventScroll:true});try{input.setSelectionRange(input.value.length,input.value.length)}catch{}}})}
 lookupActive=false;lookupRows=[];lookupAt=lookupExpiry=0;clearTimeout(lookupTimer);lastConfirmed=Date.now();
}
