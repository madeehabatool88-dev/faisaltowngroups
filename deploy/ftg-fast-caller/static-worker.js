
/* Versioned public assets only. No navigations, API requests, credentials or CRM data. */
const FTG_STATIC_CACHE='ftg-static-public-v1';
function ftgStaticAllowed(url){
 const u=new URL(url);
 return (u.origin===self.location.origin&&/^\/crm\/(?:client|update-banner)\.js$/.test(u.pathname)&&/^\?v=[a-f0-9]{64}$/.test(u.search))||
 (u.origin==='https://www.gstatic.com'&&/^\/firebasejs\/11\.10\.0\/[a-zA-Z0-9_.-]+\.js$/.test(u.pathname)&&!u.search);
}
async function ftgStaticFetch(request){
 const cache=await caches.open(FTG_STATIC_CACHE);
 const cached=await cache.match(request);if(cached)return cached;
 const response=await fetch(request);
 if(response.ok&&/javascript|ecmascript/i.test(response.headers.get('Content-Type')||'')){
  try{await cache.put(request,response.clone());const u=new URL(request.url);
   if(u.origin===self.location.origin){for(const old of await cache.keys()){const k=new URL(old.url);if(k.origin===u.origin&&k.pathname===u.pathname&&old.url!==request.url)await cache.delete(old)}}
  }catch{}
 }
 return response;
}
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET'&&event.request.mode!=='navigate'&&ftgStaticAllowed(event.request.url)){
  event.respondWith(ftgStaticFetch(event.request).catch(()=>fetch(event.request)));
 }
});
self.addEventListener('message',event=>{
 if(event.data?.type!=='ftg-warm-static'||!Array.isArray(event.data.urls))return;
 const urls=event.data.urls.slice(0,8).filter(u=>typeof u==='string'&&ftgStaticAllowed(u));
 event.waitUntil(Promise.allSettled(urls.map(url=>ftgStaticFetch(new Request(url,{mode:'cors',credentials:'omit'})))));
});
