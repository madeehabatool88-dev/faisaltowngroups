<?php
if ($argc !== 4) exit(1);
[$_, $logicPath, $clientPath, $stage] = $argv;
$logic=file_get_contents($logicPath);
$client=file_get_contents($clientPath);
$anchor="if(\$action==='winwinInventory'){";
$insert=<<<'CODE'
if($action==='mergeWinwinInventory'){
 check($admin);
 $inventoryPath=__DIR__.'/winwin-inventory.json';
 $inventory=json_decode(file_get_contents($inventoryPath),true,512,JSON_THROW_ON_ERROR);
 check(isset($inventory['plots'])&&is_array($inventory['plots']),'Inventory unavailable',503);
 check(valid($x['asOf']??null)&&($inventory['asOf']??null)===$x['asOf'],'Snapshot has changed. Refresh and verify the source date.',409);
 $incoming=$x['plots']??null;
 check(is_array($incoming)&&count($incoming)>0&&count($incoming)<=200,'Provide 1–200 available plot rows.',400);
 $key=fn($r)=>strtoupper($r['type'].'|'.$r['sector'].'|'.$r['plot']);
 $existing=[];foreach($inventory['plots'] as $r)$existing[$key($r)]=$r;
 $added=0;
 foreach($incoming as $r){
  check(is_array($r)&&count($r)===4&&isset($r['type'],$r['sector'],$r['plot'],$r['size']),'Only type, sector, plot and size are allowed.',400);
  check(in_array($r['type'],['Commercial','Residential'],true)&&is_string($r['sector'])&&preg_match('/^[A-Z0-9 .-]{1,50}$/D',$r['sector'])&&is_string($r['plot'])&&preg_match('/^[A-Z0-9 .\/-]{1,25}$/D',$r['plot'])&&is_string($r['size'])&&preg_match('/^[0-9]{1,3}x[0-9]{1,3}$/D',$r['size']),'Invalid inventory row.',400);
  $k=$key($r);
  if(isset($existing[$k])){check($existing[$k]['size']===$r['size'],'Conflicting plot size. No changes saved.',409);continue;}
  $existing[$k]=$r;$inventory['plots'][]=$r;$added++;
 }
 if($added){
  $backup=$inventoryPath.'.backup-'.bin2hex(random_bytes(8));
  atomic($backup,file_get_contents($inventoryPath));
  atomic($inventoryPath,json_encode($inventory,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE));
 }
 out(['added'=>$added,'total'=>count($inventory['plots']),'asOf'=>$inventory['asOf']]);
}
CODE;
if(substr_count($logic,$anchor)!==1||str_contains($logic,"'mergeWinwinInventory'"))exit(2);
$logic=str_replace($anchor,$insert."\n".$anchor,$logic);
$anchor='<button id=invRefresh>Refresh inventory</button></div><div id=invResults';
$replacement=<<<'CODE'
<button id=invRefresh>Refresh inventory</button></div>'+(me==='Fahd Khan'?'<details class="card pad"><summary>Add missing available plots (admin)</summary><p>Add only verified available stock from the same snapshot. Paste JSON with asOf and plots; existing plots remain unchanged.</p><label>Inventory correction<textarea id=invCorrection rows=5 placeholder="Paste correction JSON"></textarea></label><button id=invMerge>Add verified plots</button><p id=invMergeStatus role=status></p></details>':'')+'<div id=invResults
CODE;
if(substr_count($client,$anchor)!==1)exit(3);
$client=str_replace($anchor,$replacement,$client);
$anchor=" $('invRefresh').onclick=loadInventory;";
$replacement=<<<'CODE'
 $('invRefresh').onclick=loadInventory;
 if($('invMerge'))$('invMerge').onclick=async()=>{
  const b=$('invMerge'),s=$('invMergeStatus');b.disabled=true;
  try{
   const d=JSON.parse($('invCorrection').value);
   if(!d||!Array.isArray(d.plots)||typeof d.asOf!=='string')throw Error('Provide an inventory correction with asOf and plots.');
   const a=await request({action:'mergeWinwinInventory',asOf:d.asOf,plots:d.plots});
   if(!Number.isInteger(a.added))throw Error('Server did not confirm the update.');
   s.textContent=a.added+' plots added · '+a.total+' available in total.';$('invCorrection').value='';await loadInventory();
  }catch(e){s.textContent=e.message;}finally{b.disabled=false;}
 };
CODE;
if(substr_count($client,$anchor)!==1)exit(4);
$client=str_replace($anchor,$replacement,$client);
file_put_contents($stage.'/logic.php',$logic);
file_put_contents($stage.'/client.js',$client);
