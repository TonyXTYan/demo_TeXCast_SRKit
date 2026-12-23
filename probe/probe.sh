#!/bin/bash
R=$PWD; cd lessons/05-galaxy
for h in old new; do S=$R/vendor/TeXCast/tools/html/stills.js; [ $h = new ] && S=$R/probe/new/stills.js
  timeout -k 2 200 node $S $R/probe/deck.jsonl . /tmp/$h; for f in tc-component-2-1 tc-component-2-2; do echo "PIC $h-$f $(base64 -w0 /tmp/$h/$f.png)"; done
done
