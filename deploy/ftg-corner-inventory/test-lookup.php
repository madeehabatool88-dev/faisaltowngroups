<?php
require __DIR__.'/corner-lookup.php';
$i=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
function ck($r,$m){if(!$r)throw new Exception($m);}
ck(ftgCornerMatch(['sector'=>'OE-6','plot'=>'019','type'=>'Commercial','size'=>'60x50'],$i)==='FT2-19-8396-2494','Exact known example');
ck(ftgCornerMatch(['sector'=>'Overseas Enclave 6','plot'=>'19','type'=>'Commercial','size'=>'50x60'],$i)==='FT2-19-8396-2494','Alias');
ck(ftgCornerMatch(['sector'=>'OE-6','plot'=>'19','type'=>'Commercial','size'=>'40x40'],$i)===null,'Wrong size');
ck(ftgCornerMatch(['sector'=>'OE-6','plot'=>'19','type'=>'Residential','size'=>'50x60'],$i)!=='FT2-19-8396-2494','Wrong property type');
ck(ftgCornerMatch(['sector'=>'Not a sector','plot'=>'19','type'=>'Commercial','size'=>'50x60'],$i)===null,'Unknown sector');
echo "Corner lookup tests passed.\n";
