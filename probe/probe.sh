#!/bin/bash
node probe/pages.js; google-chrome --version; nproc
B="--headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --force-device-scale-factor=1 --window-size=721,481 --enable-logging=stderr"
case $1 in now) X="--virtual-time-budget=3000";; still) X="--virtual-time-budget=3000 --force-prefers-reduced-motion";; real) X="--timeout=3000";; esac
bad=0; for i in 1 2 3 4 5; do for f in tc-component-1-2 tc-component-2-1; do t=$(date +%s%N); rm -f /tmp/o.png
  timeout -k 2 20 google-chrome $B $X --screenshot=/tmp/o.png file:///tmp/$f.html >/tmp/log 2>&1; rc=$?
  echo "RESULT $1 $f rc=$rc $(( ($(date +%s%N)-t)/1000000 )) ms, png $(md5sum /tmp/o.png 2>/dev/null | cut -c1-8), $(grep -c 'CONSOLE' /tmp/log) logs, last: $(grep CONSOLE /tmp/log | tail -1 | grep -o '"[^"]*"' | head -1)"
  [ $rc = 0 ] || { bad=$((bad+1)); [ $bad = 1 ] && { grep CONSOLE /tmp/log | grep -o '"[^"]*"' | head -12; echo ...; grep CONSOLE /tmp/log | grep -o '"[^"]*"' | tail -5; }; pkill -9 -f chrome; }
done; done; echo "TOTAL $1: $bad of 10 stalled"
