#!/usr/bin/env bash
# Aurora · vydani verze pro iPhone appku.
# Lab (koren repa) je dilna a test. Appka (aurora-native) nacita jen slozku rel/,
# takze do appky se dostane jen to, co se timhle skriptem vyda.
# Pouziti:  bash tools/release.sh      (z korene repa, po otestovani Labu)
set -euo pipefail
cd "$(dirname "$0")/.."
VER=$(grep -o 'js/core.js?v=[0-9]*' index.html | head -1 | sed 's/.*v=//')
[ -n "$VER" ] || { echo "verze nenalezena v index.html" >&2; exit 1; }
rm -rf rel.tmp && mkdir rel.tmp
cp index.html n.html soukromi.html rel.tmp/
cp ./*.css ./*.webmanifest logo.svg sig.png orb-mark.png icon-*.png ./*.jpg ./*.mp4 rel.tmp/ 2>/dev/null || true
cp -r js img fonts n rel.tmp/   # n = novy vzhled (n.html)
printf '%s\n' "$VER" > rel.tmp/VERSION
rm -rf rel && mv rel.tmp rel
echo "vydano: rel/ = v$VER ($(du -sh rel | cut -f1))"
