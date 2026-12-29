<?php
declare(strict_types=1);
[$script,$shell,$manifest,$stage]=$argv;
function requireThat(bool $ok,string $msg):void{if(!$ok){fwrite(STDERR,$msg.PHP_EOL);exit(1);}}
$html=file_get_contents($shell);
requireThat(is_string($html)&&str_contains($html,'#app>#startup')&&str_contains($html,'/crm/brand-v1/192.png'),'Unexpected existing startup markup; abort.');
$html=str_replace('/crm/brand-v1/','/crm/brand-v2/',$html);
$html=str_replace('href="/crm/manifest.webmanifest"','href="/crm/manifest.webmanifest?brand=20261230"',$html,$links);
requireThat($links===1,'Manifest link not found.');
$html=str_replace('<link rel="preload" as="image" href="/crm/brand-v2/192.png">','<link rel="preload" as="image" href="/crm/brand-v2/512.png">',$html);
$css=<<<'CSS'
/* One centered brand mark, with status below it; no additional splash delay. */
#app>#startup{background:#004740 url(/crm/brand-v2/512.png) center center/168px 168px no-repeat;justify-content:flex-start}
#startup:before{content:none;display:none}
#startup>b{position:absolute;top:calc(50% + 95px);left:16px;right:16px;margin:0}
#startup>b:before{display:none}
#startup>#waitHelp,#startup>#slowStart{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:14px;right:14px;margin:0}
@media(max-height:500px){#app>#startup{background-size:106px 106px;background-position:50% 35%}#startup>b{top:calc(35% + 60px)}#startup>#waitHelp,#startup>#slowStart{bottom:8px}}
CSS;
$html=str_replace('</style>',$css."\n</style>",$html,$count);
requireThat($count===1,'Unexpected style blocks.');
$html=str_replace('name="theme-color" content="#00473f"','name="theme-color" content="#004740"',$html);
$m=json_decode(file_get_contents($manifest),true,512,JSON_THROW_ON_ERROR);
requireThat(($m['start_url']??null)==='/crm/','Manifest identity not recognized.');
$m['theme_color']=$m['background_color']='#004740';
$m['icons']=[
 ['src'=>'/crm/brand-v2/192.png','sizes'=>'192x192','type'=>'image/png','purpose'=>'any'],
 ['src'=>'/crm/brand-v2/512.png','sizes'=>'512x512','type'=>'image/png','purpose'=>'any']
];
requireThat(file_put_contents($stage.'/shell.html',$html)!==false,'Staging shell failed');
requireThat(file_put_contents($stage.'/manifest.webmanifest',json_encode($m,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR)."\n")!==false,'Staging manifest failed');
echo "Validated matching FTG startup logo and manifest; installation identity unchanged.\n";
