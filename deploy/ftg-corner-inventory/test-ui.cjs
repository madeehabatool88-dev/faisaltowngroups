const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8');
const start=s.indexOf('function inventoryMapLink(r){'),load=s.indexOf('async function loadInventory(){',start);
assert(start>=0&&load>start);
const end=s.indexOf('\n}',load)+2;assert(end>load);
const ids=['invResults','invRefresh','invQuery','invSector','invSize','invType','invPosition','invCornerNote'];
const els=Object.fromEntries(ids.map(x=>[x,{value:'',innerHTML:'',textContent:'',options:[],replaceChildren(...v){this.options=v},add(v){this.options.push(v)}}]));
els.invPosition.options=[{value:''},{value:'corner'},{value:'unknown'}];
const fixtures=[
 {plot:'19',sector:'OE-6',type:'Commercial',size:'50x60',mapCornerId:'FT2-19-8396-2494'},
 {plot:'20',sector:'OE-6',type:'Commercial',size:'50x60'},
 {plot:'21',sector:'T-2',type:'Residential',size:'50x90',mapCornerId:'FT2-21-7344-2549'}
];
let ready=true;
const ctx={URLSearchParams,encodeURIComponent,Option:function(text,value){this.text=text;this.value=value},$:id=>els[id],esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),me:'Team member',request:async()=>({asOf:'2026-12-25',plots:ready?fixtures:fixtures.map(({mapCornerId,...r})=>r),cornerLookup:{available:ready,asOf:'2027-01-02'}})};
vm.createContext(ctx);
vm.runInContext(s.slice(start,end),ctx);
(async()=>{
 assert(ctx.inventoryView().includes('id=invPosition'));
 await ctx.loadInventory();
 assert(els.invResults.innerHTML.includes('3 available plots'));
 assert(els.invResults.innerHTML.includes('2 possible corners'));
 assert(els.invResults.innerHTML.includes('#plot=FT2-19-8396-2494'));
 els.invPosition.value='corner';els.invPosition.oninput();
 assert(els.invResults.innerHTML.includes('2 available plots'));
 assert(!els.invResults.innerHTML.includes('Plot 20'));
 els.invSector.value='OE-6';els.invSector.oninput();
 assert(els.invResults.innerHTML.includes('1 available plots'));
 els.invPosition.value='';els.invQuery.value='corner';els.invQuery.oninput();
 assert(els.invResults.innerHTML.includes('1 available plots'));
 els.invPosition.value='unknown';els.invQuery.value='';els.invPosition.oninput();
 assert(els.invResults.innerHTML.includes('Plot 20'));
 assert(!els.invResults.innerHTML.includes('Plot 19'));
 ready=false;await ctx.loadInventory();
 assert(els.invCornerNote.textContent.includes('unavailable'));
 assert(els.invPosition.options[1].disabled);
 assert(els.invResults.innerHTML.includes('2 available plots'));
 console.log('Inventory corner filter, combined filters, direct map links, and unavailable-classification fallback passed.');
})().catch(e=>{console.error(e);process.exit(1)});
