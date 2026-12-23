#!/bin/bash
S=vendor/TeXCast/tools/html/stills.js; mkdir -p /tmp/pics
case $1 in new) S=probe/new/stills.js;; wrap) export CHROME_FOR_STILLS=google-chrome CHROME=$PWD/probe/chrome-stills.sh;; esac; chmod +x probe/*.sh
R=$PWD; cd lessons/05-galaxy; bad=0
for i in 1 2 3 4 5 6 7 8; do rm -rf /tmp/s; t=$(date +%s%N)
  timeout -k 2 100 node $R/$S $R/probe/deck.jsonl . /tmp/s >/tmp/log 2>&1; rc=$?; [ $rc = 0 ] || { bad=$((bad+1)); pkill -9 -f chrome; }
  echo "RESULT $1 rc=$rc $(( ($(date +%s%N)-t)/1000000 )) ms, $(tr '\n' ' ' </tmp/log) $(cd /tmp/s; md5sum *.png | cut -c1-6 | tr '\n' ' ')"
  [ $rc = 0 ] && cp /tmp/s/*.png /tmp/pics/
  [ "$1" = old ] && [ $i = 2 ] && break
done; echo "TOTAL $1: $bad stalled of $i builds"
