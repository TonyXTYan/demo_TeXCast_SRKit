#!/bin/sh
# Screenshots of every step of the showcase's HTML player, taken with headless Chrome, so the
# live scenes can be checked by eye without opening a browser:
#   sh showcase/screens.sh [OUT-DIR]       (after ./build.sh showcase; default showcase/build/screens)
# Each slide and step is opened by its address (#<slide>.<step>) and drawn for a few seconds of
# virtual time, so the scenes have moved a little; ?static turns the player's fades off, so no
# picture is caught half way through one. Needs Chrome or Chromium (CHROME=...).
# Part of demo_TeXCast_SRKit. MIT licence (see LICENSE).
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
out=${1:-$root/showcase/build/screens}
html=$root/showcase/build/showcase.html
manifest=$root/showcase/build/showcase.texcast.jsonl
chrome=${CHROME:-}
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  [ -n "$chrome" ] && break; command -v "$c" >/dev/null 2>&1 && chrome=$c
done
[ -n "$chrome" ] || { echo "screens: no Chrome found (set CHROME)"; exit 1; }
mkdir -p "$out"
python3 -c 'import json,sys
seen=[]
for l in open(sys.argv[1]):
  r=json.loads(l)
  if "slide" in r and "steps" in r and not any(k in r for k in ("tween","anim","kind")) and r["slide"] not in seen:
    seen.append(r["slide"]); print(len(seen), r["slide"], r["steps"])' "$manifest" |
while read -r n name steps; do
  k=1
  while [ "$k" -le "$steps" ]; do
    png=$(printf '%s/%02d-%s-%d.png' "$out" "$n" "$name" "$k")
    timeout 60 "$chrome" --headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader \
      --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,900 --virtual-time-budget=4000 \
      --screenshot="$png" "file://$html?static#$name.$k" >/dev/null 2>&1 || echo "screens: $name.$k failed"
    echo "  $(basename "$png")"
    k=$((k+1))
  done
done
