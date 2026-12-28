<?php
declare(strict_types=1);
if($argc!==4)exit(1);
[, $crm, $stage, $private]=$argv;
$js=file_get_contents($crm.'/client.js');
if(!$js||str_contains($js,'ftg-caller-lookup-v1'))exit(2);
function replaceOne(string &$s,string $a,string $b):void{
 if(substr_count($s,$a)!==1){fwrite(STDERR,"Unexpected app version; anchor mismatch. No deployment.\n");exit(3);}
 $s=str_replace($a,$b,$s);
}
$lookup=file_get_contents($stage.'/lookup.js');
replaceOne($js,'function startupStatus(message){',$lookup."\nfunction startupStatus(message){");
$old=<<<'JS'
if(res.status===401||res.redirected)throw Error('Sign in again in this tab and open Add within 30 minutes of your last edit.')
JS;
$new=<<<'JS'
if(res.status===401||res.status===403||res.redirected)throw Object.assign(Error(a?.error||'Your session or access needs refreshing. Sign in again if necessary.'),{denied:true,known:true})
JS;
replaceOne($js,$old,$new);
replaceOne($js,'if(!a.records){','if(!a.records){clearLookup();');
$old=<<<'JS'
let a=auto?await request(null,true):await api(body);if(a.unchanged)return
JS;
$new=<<<'JS'
let a=auto?await request(null,true):await api(body);if(a.unchanged){lastConfirmed=Date.now();if(me&&Date.now()-lookupWrittenAt>5*60*1000)rememberLookup({records:data,selfId:auth.currentUser?.uid});return}
JS;
replaceOne($js,$old,$new);
replaceOne($js,'confirmed=!!save;if(accept(a)){','confirmed=!!save;if(accept(a)){finishLookup();rememberLookup(a);');
$old=<<<'JS'
if(!me)$('app').innerHTML='<p>'+esc(e.message)+'</p>'+btn('Retry','location.reload()');
JS;
$new=<<<'JS'
if(e.denied)clearLookup();if(!me){if(lookupActive&&$('lookupStatus')){$('lookupStatus').textContent='Live connection unavailable · read-only cached lookup from '+new Date(lookupAt).toLocaleTimeString('en-PK',{hour:'2-digit',minute:'2-digit'});$('lookupRetry').hidden=false}else $('app').innerHTML='<p>'+esc(e.message)+'</p>'+btn('Retry','location.reload()');}
JS;
replaceOne($js,$old,$new);
$old=<<<'JS'
if(e.target.closest('a[href="#logout"]')){e.preventDefault();await signOut(auth);location.replace('/crm/')}
JS;
$new=<<<'JS'
if(e.target.closest('a[href="#logout"]')){e.preventDefault();clearLookup();await signOut(auth);location.replace('/crm/')}
JS;
replaceOne($js,$old,$new);
$old=<<<'JS'
if(activeUser&&activeUser!==user?.uid){location.replace('/crm/');return}
 if(user){startupStatus('Loading leads and follow-ups…');activeUser=user.uid;document.body.classList.add('ready');sync(undefined,()=>{render();notifyDue()});return}
JS;
$new=<<<'JS'
if(activeUser&&activeUser!==user?.uid){clearLookup();location.replace('/crm/');return}
 if(user){startupStatus('Loading leads and follow-ups…');activeUser=user.uid;document.body.classList.add('ready');restoreLookup(user.uid);sync(undefined,()=>{render();notifyDue()});return}
 clearLookup();
JS;
replaceOne($js,$old,$new);
$old=<<<'JS'
setInterval(()=>{if(me&&!document.hidden)sync(undefined,null,true)},30000)
JS;
$new=<<<'JS'
setInterval(()=>{if(me&&!document.hidden)sync(undefined,null,true)},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me&&!writing&&Date.now()-lastConfirmed>20000)sync(undefined,null,true)})
JS;
replaceOne($js,$old,$new);
$old=<<<'JS'
if('serviceWorker' in navigator)setTimeout(()=>navigator.serviceWorker.register('/crm/ftg-reminders.js').catch(()=>{}),5000)
JS;
$new=<<<'JS'
if('serviceWorker' in navigator)navigator.serviceWorker.register('/crm/ftg-reminders.js').then(()=>navigator.serviceWorker.ready).then(reg=>reg.active?.postMessage({type:'ftg-warm-static',urls:[import.meta.url,'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js','https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js']})).catch(()=>{})
JS;
replaceOne($js,$old,$new);
file_put_contents($stage.'/client.js',$js);
$worker=file_get_contents($crm.'/ftg-reminders.js');
if($worker===false)exit(4);
if(!preg_match('/(?:addEventListener\s*\(\s*[\x22\x27]fetch[\x22\x27]|\bonfetch\b)/',$worker)){
 file_put_contents($stage.'/ftg-reminders.js',$worker."\n".file_get_contents($stage.'/static-worker.js'));
 echo "Public static assets cache staged.\n";
}else echo "Existing fetch handler preserved; no worker change.\n";
