const fs=require('fs'), vm=require('vm'), crypto=require('crypto');
const source=fs.readFileSync('map-source/index.html','utf8');
const config=fs.readFileSync('map-source/config.js','utf8');
const scripts=[...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
let js=scripts.at(-1);
const exportCode=`
const rows=plots.filter(r=>['Residential','Commercial','Apartments'].includes(kindV(r))&&!sectorSites.has(r)).map(r=>[
 blockOf(r),String(r[0]),kindV(r),reviewFlag(r)?'':linkedDimensions(planSize(r))||linkedDimensions(sizeV(r)),
 +hasCorner(r),+(!!(reviewFlag(r)||unresolved(r)||conflictLabel(r)||f3Former.has(r)||cbdOther.has(r)||estimates.has(r))),plotKey(r),String(conflictLabel(r)||""),[...(mergedHistory.get(r)||[]).map(id=>id.split("-")[1]),...(priorNumbers.has(r)?[priorNumbers.get(r)]:[])].filter(n=>linkedNumber(n)!==linkedNumber(r[0]))
]);
globalThis.result={source:'FaisalTownMaps December master plan',sourceCommit:'c6c42a6244aabacfd602e75f68135b753c40747f',asOf:'2027-01-02',rows,
 aliases:Object.fromEntries([...new Set([...Object.values(blockNames),'Model Block','Model Block Commercial','Model Block Commercials','Overseas Enclave','Lake District','District Lake','Ring Road','Education City','ED','EC','Silicon Oasis','SO','Sports City','SC','CBD','Central Business District','CD East','CD West',...tradeAreas,...'ABCDEFGHIJKLMNOPQRSTUVWXY'.split('')])].map(v=>[v,linkedArea(v)]))};
return;
`;
if(js.split('directoryReady=true').length!==2)throw Error('bad export anchor');
js=js.replace('directoryReady=true',exportCode+'\ndirectoryReady=true');
// Skip launching any map UI / networking after all declarations are initialized.
const anchor='// Paint the plan first. No external basemap or plot geometry is required at startup.';
const pos=js.indexOf(anchor);if(pos<0)throw Error('missing startup anchor');
js=js.slice(0,pos)+'\nglobalThis.runExport=loadDirectory;\n}';
const dummy=new Proxy(function(){return dummy},{get(t,k){if(k===Symbol.iterator)return function*(){};if(k===Symbol.toPrimitive)return ()=>'';if(k==='length')return 0;if(k==='contains'||k==='matches'||k==='hasAttribute')return ()=>false;if(k==='value'||k==='textContent'||k==='innerHTML')return '';if(k==='clientWidth'||k==='clientHeight'||k==='width'||k==='height')return 600;if(k==='checked'||k==='hidden'||k==='open')return false;if(k==='getContext')return ()=>dummy;return dummy},set(){return true},apply(){return dummy},construct(){return dummy}});
const elements=new Map(); const getElementById=x=>{if(!elements.has(x))elements.set(x,dummy);return elements.get(x)};
const ctx={fetch:async()=>new Response("{}"),console,URL,URLSearchParams,TextDecoder,TextEncoder,Blob,Response,DecompressionStream,CompressionStream,Uint8Array,ArrayBuffer,DataView,atob,btoa,performance,crypto, navigator:{},localStorage:{getItem:()=>null,setItem:()=>{}},location:{protocol:'file:',pathname:'/map/',hash:'',search:'',href:'http://localhost/map/'},history:dummy,document:{documentElement:dummy,getElementById,querySelector:()=>dummy,querySelectorAll:()=>[],createElement:()=>dummy,addEventListener:()=>{}},Image:dummy,Path2D:dummy,ResizeObserver:dummy,IntersectionObserver:dummy,requestAnimationFrame:()=>0,setTimeout:()=>0,setInterval:()=>0,clearInterval:()=>{},clearTimeout:()=>{},addEventListener:()=>{},devicePixelRatio:1,innerWidth:600,innerHeight:800,matchMedia:()=>({matches:false}),alert:()=>{},confirm:()=>false};
ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
vm.runInContext(config,ctx,{filename:'config.js'});
try{vm.runInContext(scripts.at(-2),ctx,{filename:'inflate.js'})}catch(e){console.log('inflate script:',e.message)}
vm.runInContext(js,ctx,{filename:'map.js'});
ctx.runExport().then(()=>{
 const o=ctx.result;if(!o||o.rows.length<1000)throw Error('No rows');
 let count=o.rows.filter(r=>r[4]).length;
 console.log('Rows',o.rows.length,'corner candidates',count,'review candidates',o.rows.filter(r=>r[4]&&r[5]).length);
 console.log('Aliases',o.aliases);console.log('Samples',o.rows.filter(r=>r[4]&&!r[5]).slice(0,5));
 fs.writeFileSync('ftg-corner/map-corners.json',JSON.stringify(o));
}).catch(e=>{console.error(e.stack);process.exit(1)});
