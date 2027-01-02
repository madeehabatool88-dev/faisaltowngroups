<?php
// Uses public plan classifications only. Does not change stored inventory or customer data.
function ftgCornerCompact($value): string {
    return preg_replace('/[^A-Z0-9]/','',strtoupper((string)$value));
}
function ftgCornerSector($value, array $aliases): string {
    $n=ftgCornerCompact($value);
    $n=preg_replace('/^(SECTOR|BLOCK)/','',$n);
    if(isset($aliases[$n]))return $aliases[$n];
    if(preg_match('/^(?:MODELBLOCK(?:COMMERCIALS?)?|MODEL)0?([1-4])$/D',$n,$m))return 'O'.$m[1];
    if(preg_match('/^(?:OVERSEASENCLAVE|OE)0?([1-9])$/D',$n,$m))return 'OE'.$m[1];
    if(preg_match('/^(?:LAKEDISTRICT|DISTRICTLAKE|LD)0?([1-6])$/D',$n,$m))return 'LD'.$m[1];
    if(preg_match('/^(?:RINGROAD|W)0?([12])$/D',$n,$m))return 'W'.$m[1];
    if(preg_match('/^([A-Y])0([1-9])$/D',$n,$m))return $m[1].$m[2];
    return $n;
}
function ftgCornerNumber($value): string {
    return preg_replace('/^0+(?=\d)/','',preg_replace('/[-\s]/','',strtoupper((string)$value)));
}
function ftgCornerSize($value): string {
    if(!preg_match('/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/iu',(string)$value,$m))return '';
    $dims=[(float)$m[1],(float)$m[2]];sort($dims,SORT_NUMERIC);return implode('x',$dims);
}
function ftgCornerMatch(array $row,array $index): ?string {
    $type=$row['type']??'';
    if(!in_array($type,['Residential','Commercial','Apartments'],true))return null;
    $area=ftgCornerSector($row['sector']??'', $index['aliases']);
    $number=ftgCornerNumber($row['plot']??'');
    $size=ftgCornerSize($row['size']??'');
    $entry=$index['candidates'][$area.'|'.$number.'|'.$type]??null;
    if(!is_array($entry))return null;
    if(isset($entry['sizes']))return $size!==''?($entry['sizes'][$size]??null):null;
    if($entry['size']!==''&&$entry['size']!==$size)return null;
    return $entry['id']??null;
}
function ftgEnrichInventoryCorners(array $inventory): array {
    $indexPath=__DIR__.'/ftg-map-corners-20270102.json';
    $raw=is_readable($indexPath)?file_get_contents($indexPath):false;
    $idx=$raw!==false?json_decode($raw,true):null;
    if(!is_array($idx)||!isset($idx['aliases'],$idx['candidates'],$idx['asOf'],$idx['sourceCommit'])||!is_array($inventory['plots']??null)){
        $inventory['cornerLookup']=['available'=>false];return $inventory;
    }
    $count=0;
    foreach($inventory['plots'] as &$row){
        if(!is_array($row))continue;
        $id=ftgCornerMatch($row,$idx);
        if($id!==null){$row['mapCornerId']=$id;$count++;}
    }
    unset($row);
    $inventory['cornerLookup']=['available'=>true,'asOf'=>$idx['asOf'],'sourceCommit'=>$idx['sourceCommit'],'count'=>$count];
    return $inventory;
}
