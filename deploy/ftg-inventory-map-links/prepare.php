<?php
if($argc!==3)exit(1);
[, $source, $destination]=$argv;
$js=file_get_contents($source);
$anchor='function inventoryView(){';
$helper=<<<'JS'
function inventoryMapLink(r){
 const params=new URLSearchParams({findplot:r.plot,sector:r.sector,type:r.type,size:r.size});
 const url='https://faisaltownmaps.com/map/#'+params.toString();
 return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="View plot '+esc(r.plot)+' '+esc(r.sector)+' on FaisalTownMaps (opens in new tab)" style="display:inline-flex;align-items:center;gap:6px;min-height:44px;color:#08695f;font-weight:600;text-decoration:underline;text-underline-offset:3px">View on map ↗</a>';
}
JS;
if(substr_count($js,$anchor)!==1||str_contains($js,'function inventoryMapLink('))exit(2);
$js=str_replace($anchor,$helper."\n".$anchor,$js);
$anchor=<<<'JS'
+(r.type==='Residential'&&sizes[r.size]?' · '+esc(sizes[r.size]):'')+'</p></div>').join('')+'</div>';}
JS;
$replacement=<<<'JS'
+(r.type==='Residential'&&sizes[r.size]?' · '+esc(sizes[r.size]):'')+'</p>'+inventoryMapLink(r)+'</div>').join('')+'</div>';}
JS;
if(substr_count($js,$anchor)!==1)exit(3);
$js=str_replace($anchor,$replacement,$js);
file_put_contents($destination,$js);
