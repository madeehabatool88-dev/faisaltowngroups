<?php
declare(strict_types=1);
[$script,$shell,$manifest,$stage]=$argv;
function requireThat(bool $ok,string $msg):void{if(!$ok){fwrite(STDERR,$msg.PHP_EOL);exit(1);}}
$html=file_get_contents($shell);
requireThat(is_string($html)&&preg_match('/<main\b[^>]*\bid\s*=\s*["\']?app\b/i',$html)===1,'Unexpected existing app container; abort.');
$html=str_replace(['/crm/brand-v1/','/crm/ftg180.png','/crm/ftg192.png','/crm/ftg512.png'],['/crm/brand-v2/','/crm/brand-v2/180.png','/crm/brand-v2/192.png','/crm/brand-v2/512.png'],$html);
$html=preg_replace('~href=(["\'])/crm/manifest\.webmanifest(?:\?[^"\']*)?\1~','href="/crm/manifest.webmanifest?brand=20261230"',$html,-1,$links);
requireThat($links===1,'Manifest link not found.');
$html=str_replace('<link rel="preload" as="image" href="/crm/brand-v2/192.png">','<link rel="preload" as="image" href="/crm/brand-v2/512.png">',$html);
$css=<<<'CSS'
/* One centered brand mark, with status below it; no additional splash delay. */
#app>#startup{position:fixed;inset:0;z-index:1000;border:0;border-radius:0;margin:0;padding:20px;box-sizing:border-box;color:#fffaf0;text-align:center;display:flex;flex-direction:column;align-items:center;overflow:auto;background:#004740 url(/crm/brand-v2/512.png) center center/168px 168px no-repeat;justify-content:flex-start}
#startup:before{content:none;display:none}
#startup>b{font:400 14px/1.6 system-ui,sans-serif;color:#d1e5df;position:absolute;top:calc(50% + 95px);left:16px;right:16px;margin:0}
#startup>b:before{display:none}
body:has(#app>#startup)>:is(header,nav,#installBar){display:none!important}
#startup button,#startup a{color:#00473f;background:white;display:inline-block}
#startup>#waitHelp,#startup>#slowStart{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:14px;right:14px;margin:0}
@media(max-height:500px){#app>#startup{background-size:106px 106px;background-position:50% 35%}#startup>b{top:calc(35% + 60px)}#startup>#waitHelp,#startup>#slowStart{bottom:8px}}
CSS;
$end=stripos($html,'</head>');
if($end!==false){
    $html=substr_replace($html,"<style id=ftg-brand-consistency>".$css."</style>\n",$end,0);
}else{
    $end=strripos($html,'</style>');
    if($end!==false){$html=substr_replace($html,"\n".$css."\n",$end,0);}
    else{
        preg_match('/<main\b[^>]*\bid\s*=\s*["\']?app\b/i',$html,$anchor,PREG_OFFSET_CAPTURE);
        requireThat(isset($anchor[0][1]),'Cannot locate app style insertion point.');
        $html=substr_replace($html,"<style id=ftg-brand-consistency>".$css."</style>\n",$anchor[0][1],0);
    }
}
if (!preg_match('/id\s*=\s*["\']?startup\b/i',$html)){
    $html=preg_replace('/(<main\b[^>]*\bid\s*=\s*["\']?app["\']?[^>]*>)\s*<\/main>/i','$1<div id="startup" role="status"><b>Opening your workspace…</b></div></main>',$html,1,$initial);
    requireThat($initial===1,'Initial startup markup not recognized.');
}
$html=preg_replace('/name="theme-color" content="#[0-9a-fA-F]{6}"/','name="theme-color" content="#004740"',$html);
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
