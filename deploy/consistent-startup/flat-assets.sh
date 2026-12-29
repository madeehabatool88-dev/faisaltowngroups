#!/usr/bin/env bash
set -euo pipefail
export SSHPASS="$SSH_PASSWORD"
stage=".ftg-flat-brand-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
ssh_cmd=(sshpass -e ssh -p "$SSH_PORT" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=25 "$SSH_USERNAME@$SSH_HOST")
"${ssh_cmd[@]}" "bash -s -- '$stage'" <<'REMOTE'
set -euo pipefail
umask 077
target=$(readlink -f "$HOME/domains/faisaltowngroups.com/public_html")
case "$target" in /*/faisaltowngroups.com/public_html) ;; *) exit 1 ;; esac
crm="$target/crm"
private="$(dirname "$target")/ftg-private"
test -f "$private/shell.html" && test -f "$crm/manifest.webmanifest"
for size in 180 192 512; do
  src="$crm/brand-v2/$size.png"
  dest="$crm/ftg-brand-20261230-$size.png"
  test -s "$src"
  if [ -e "$dest" ]; then cmp "$src" "$dest"; else install -m 644 "$src" "$dest"; fi
done
REMOTE
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for size in 192 512; do
  url="https://faisaltowngroups.com/crm/ftg-brand-20261230-$size.png"
  curl -fsSL --retry 2 --max-time 30 "$url" -o "$tmp/live-$size.png"
  file "$tmp/live-$size.png"
  "${ssh_cmd[@]}" "cat \"\$HOME/domains/faisaltowngroups.com/public_html/crm/brand-v2/$size.png\"" > "$tmp/original-$size.png"
done
sudo apt-get install -y -qq python3-pil
/usr/bin/python3 - "$tmp" <<'PY'
from PIL import Image, ImageChops
from pathlib import Path
import sys
p=Path(sys.argv[1])
for size in (192,512):
    a=Image.open(p/f'original-{size}.png').convert('RGB')
    b=Image.open(p/f'live-{size}.png').convert('RGB')
    assert a.size==b.size==(size,size)
    assert ImageChops.difference(a,b).getbbox() is None
print('Public FTG icon pixels verified.')
PY
"${ssh_cmd[@]}" "bash -s -- '$stage'" <<'REMOTE'
set -euo pipefail
umask 077
target=$(readlink -f "$HOME/domains/faisaltowngroups.com/public_html")
case "$target" in /*/faisaltowngroups.com/public_html) ;; *) exit 1 ;; esac
crm="$target/crm"
private="$(dirname "$target")/ftg-private"
backup="$private/$1"
mkdir -m 700 "$backup"
cp -p "$private/shell.html" "$crm/manifest.webmanifest" "$backup/"
php /dev/stdin "$private/shell.html" "$crm/manifest.webmanifest" "$backup" <<'PHP'
<?php
[$script,$shell,$manifest,$stage]=$argv;
$html=file_get_contents($shell);
$m=json_decode(file_get_contents($manifest),true,512,JSON_THROW_ON_ERROR);
if(!str_contains($html,'/crm/brand-v2/512.png')||($m['start_url']??'')!=='/crm/'){exit(1);}
foreach([180,192,512] as $size){
  $html=str_replace("/crm/brand-v2/$size.png","/crm/ftg-brand-20261230-$size.png",$html);
}
foreach($m['icons'] as &$icon){
 $icon['src']=str_replace('/crm/brand-v2/','/crm/ftg-brand-20261230-',$icon['src']);
}
unset($icon);
file_put_contents($stage.'/new-shell.html',$html);
file_put_contents($stage.'/new-manifest.webmanifest',json_encode($m,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR)."\n");
PHP
rollback(){ cp -p "$backup/shell.html" "$private/shell.html"; cp -p "$backup/manifest.webmanifest" "$crm/manifest.webmanifest"; }
trap rollback ERR
install -m "$(stat -c %a "$crm/manifest.webmanifest")" "$backup/new-manifest.webmanifest" "$crm/.manifest-$1"
mv -f "$crm/.manifest-$1" "$crm/manifest.webmanifest"
install -m "$(stat -c %a "$private/shell.html")" "$backup/new-shell.html" "$private/.shell-$1"
mv -f "$private/.shell-$1" "$private/shell.html"
cmp "$backup/new-shell.html" "$private/shell.html"
cmp "$backup/new-manifest.webmanifest" "$crm/manifest.webmanifest"
trap - ERR
REMOTE
curl -fsSL --retry 2 "https://faisaltowngroups.com/crm/manifest.webmanifest?brand=flat20261230" | python3 -c "import sys,json; m=json.load(sys.stdin); assert m['start_url']=='/crm/'; assert all('ftg-brand-20261230-' in i['src'] for i in m['icons']); print('FTG live manifest verified with public icon URLs.')"
