<?php
declare(strict_types=1);
if($argc!==4)exit(1);
[, $logicPath,$clientPath,$stage]=$argv;
$logic=file_get_contents($logicPath);$client=file_get_contents($clientPath);
function replaceOne(string &$s,string $old,string $new): void {
    if(substr_count($s,$old)!==1){fwrite(STDERR,"Expected source anchor not found; no production files changed.\n");exit(2);}
    $s=str_replace($old,$new,$s);
}
replaceOne($logic, "out(['plots'=>\$plots,'asOf'=>\$inventory['asOf']??'']);",
"require_once __DIR__.'/ftg-corner-lookup.php';\n out(ftgEnrichInventoryCorners(['plots'=>\$plots,'asOf'=>\$inventory['asOf']??'']));");
replaceOne($client, "const url='https://faisaltownmaps.com/map/#'+params.toString();", "const url='https://faisaltownmaps.com/map/#'+(r.mapCornerId?'plot='+encodeURIComponent(r.mapCornerId):params.toString());");
replaceOne($client,'placeholder="e.g. 180 or P-1"','placeholder="e.g. 180, P-1, corner"');
replaceOne($client,'<button id=invRefresh>Refresh inventory</button>', '<label>Plot position<select id=invPosition><option value="">All plots</option><option value="corner">Possible corner plots</option><option value="unknown">Corner not identified</option></select></label><p id=invCornerNote class=sub role=status>Checking map corner candidates…</p><button id=invRefresh>Refresh inventory</button>');
$old=<<<'JS'
 function draw(){if(target!==$('invResults'))return;const q=$('invQuery').value.trim().toLowerCase().replace(/[-. ]/g,'');const matches=rows.filter(r=>(!$('invSector').value||r.sector===$('invSector').value)&&(!$('invSize').value||r.size===$('invSize').value)&&(!$('invType').value||r.type===$('invType').value)&&(!q||[r.plot,r.sector,r.sector+r.plot,r.plot+r.sector,r.size].some(v=>v.toLowerCase().replace(/[-. ]/g,'').includes(q))));target.innerHTML='<p><b>'+matches.length+' available plots</b> · snapshot '+esc(a.asOf)+'</p><div class=card>'+matches.map(r=>'<div class="row"><b>Plot '+esc(r.plot)+' · '+esc(r.sector)+'</b><p>'+esc(r.size)+' ft · '+esc(r.type)+(r.type==='Residential'&&sizes[r.size]?' · '+esc(sizes[r.size]):'')+'</p>'+inventoryMapLink(r)+'</div>').join('')+'</div>';}
 for(const id of ['invQuery','invSector','invSize','invType'])$(id).oninput=draw;draw();
JS;
$new=<<<'JS'
 const cornerReady=a.cornerLookup?.available===true;
 const position=$('invPosition'),note=$('invCornerNote');
 for(const option of position.options)if(option.value)option.disabled=!cornerReady;
 if(!cornerReady)position.value='';
 note.textContent=cornerReady?'Possible corners from FT Maps · map index '+a.cornerLookup.asOf+'. Verify the allotment plan; short corners are not confirmed.':'Corner classification unavailable. Available stock is still shown.';
 function draw(){
  if(target!==$('invResults'))return;
  const raw=$('invQuery').value.trim().toLowerCase(),cornerSearch=/\bcorners?\b/.test(raw);
  const q=raw.replace(/\bcorners?\b/g,'').trim().replace(/[-. ]/g,'');
  const base=rows.filter(r=>(!$('invSector').value||r.sector===$('invSector').value)&&(!$('invSize').value||r.size===$('invSize').value)&&(!$('invType').value||r.type===$('invType').value)&&(!q||[r.plot,r.sector,r.sector+r.plot,r.plot+r.sector,r.size].some(v=>v.toLowerCase().replace(/[-. ]/g,'').includes(q))));
  const cornerCount=base.filter(r=>!!r.mapCornerId).length;
  const pos=cornerSearch?'corner':position.value;
  const matches=base.filter(r=>pos==='corner'?cornerReady&&!!r.mapCornerId:pos==='unknown'?!r.mapCornerId:true);
  const count='<p><b>'+matches.length+' available plots</b> · snapshot '+esc(a.asOf)+(cornerReady?' · <b>'+cornerCount+' possible corners</b>':'')+'</p>';
  const empty=pos==='corner'?(!cornerReady?'Corner classification unavailable. Clear the corner search to view stock.':'No possible corner plots matched these filters. Corner status may be unconfirmed; try another sector or size.'):'No available plots match these filters.';
  target.innerHTML=count+(matches.length?'<div class=card>'+matches.map(r=>'<div class="row"><b>Plot '+esc(r.plot)+' · '+esc(r.sector)+(r.mapCornerId?' <span style="display:inline-block;font-size:.8em;background:#e4f5ed;color:#075c47;border-radius:6px;padding:3px 6px;margin-top:4px">Possible corner</span>':'')+'</b><p>'+esc(r.size)+' ft · '+esc(r.type)+(r.type==='Residential'&&sizes[r.size]?' · '+esc(sizes[r.size]):'')+'</p>'+inventoryMapLink(r)+'</div>').join('')+'</div>':'<p class="card pad">'+esc(empty)+'</p>');
 }
 for(const id of ['invQuery','invSector','invSize','invType','invPosition'])$(id).oninput=draw;draw();
JS;
replaceOne($client,$old,$new);
if(file_put_contents($stage.'/logic.php',$logic)===false||file_put_contents($stage.'/client.js',$client)===false)exit(3);
echo "Inventory-only backend and frontend patches staged. No records changed.\n";
