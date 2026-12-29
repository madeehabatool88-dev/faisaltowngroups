#!/usr/bin/env bash
set -euo pipefail
export SSHPASS="$SSH_PASSWORD"
stage=".ftg-brand-consistency-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
ssh_cmd=(sshpass -e ssh -p "$SSH_PORT" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=20 "$SSH_USERNAME@$SSH_HOST")
"${ssh_cmd[@]}" "umask 077; mkdir ~/$stage; cat > ~/$stage/prepare.php" < deploy/consistent-startup/prepare.php
"${ssh_cmd[@]}" "bash -s -- '$stage'" <<'REMOTE'
set -euo pipefail
umask 077
stage="$HOME/$1"
target=$(readlink -f "$HOME/domains/faisaltowngroups.com/public_html")
case "$target" in /*/faisaltowngroups.com/public_html) ;; *) exit 1 ;; esac
crm="$target/crm"
private="$(dirname "$target")/ftg-private"
test -f "$private/shell.html" && test -f "$crm/manifest.webmanifest"
cd "$crm/brand-v1"
sha256sum -c <<'HASHES'
d7108c98cdebe8f2679533cf9bc6dc1d15e3febb807559997e1d4e87d4e945da  180.png
b7a71be399dca2653709f64c69028d897e94d4e30c848ff394f2b66a9d58b19b  192.png
e1fa799ca5fa898406b4e0f4201624f0b8068d5d8cfe3d453a033dfa36ea41e8  512.png
HASHES
php -l "$stage/prepare.php"
php "$stage/prepare.php" "$private/shell.html" "$crm/manifest.webmanifest" "$stage"
backup="$private/brand-consistency-backup-$1"
mkdir -m 700 "$backup"
cp -p "$private/shell.html" "$crm/manifest.webmanifest" "$backup/"
if [ -d "$crm/brand-v2" ]; then
  diff -qr "$crm/brand-v1" "$crm/brand-v2"
else
  mkdir -m 755 "$crm/brand-v2"
  for name in 180.png 192.png 512.png .htaccess; do
    install -m 644 "$crm/brand-v1/$name" "$crm/brand-v2/$name"
  done
fi
rollback(){ cp -p "$backup/shell.html" "$private/shell.html"; cp -p "$backup/manifest.webmanifest" "$crm/manifest.webmanifest"; }
trap rollback ERR
install -m "$(stat -c %a "$crm/manifest.webmanifest")" "$stage/manifest.webmanifest" "$crm/.manifest-$1"
mv -f "$crm/.manifest-$1" "$crm/manifest.webmanifest"
install -m "$(stat -c %a "$private/shell.html")" "$stage/shell.html" "$private/.shell-$1"
mv -f "$private/.shell-$1" "$private/shell.html"
cmp "$stage/shell.html" "$private/shell.html"
cmp "$stage/manifest.webmanifest" "$crm/manifest.webmanifest"
trap - ERR
echo 'FTG startup aligned; no lead, inventory or login changes.'
REMOTE
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL --retry 2 "https://faisaltowngroups.com/crm/manifest.webmanifest?brand=20261230" -o "$tmp/manifest"
python3 - "$tmp/manifest" <<'PY'
import sys,json
m=json.load(open(sys.argv[1]))
assert m['start_url']=='/crm/' and m['background_color']=='#004740'
assert all('/crm/brand-v2/' in i['src'] for i in m['icons'])
print('Live FTG manifest verified.')
PY
curl -fsSL --retry 2 'https://faisaltowngroups.com/crm/brand-v2/512.png' -o "$tmp/512.png"
echo "e1fa799ca5fa898406b4e0f4201624f0b8068d5d8cfe3d453a033dfa36ea41e8  $tmp/512.png" | sha256sum -c
