#!/bin/bash
# Temporary: where does the first Chrome start of a build wait? (removed before the pull request)
cd lessons/05-galaxy; S=../../vendor/TeXCast/tools/html/stills.js
google-chrome --version; ls -la "$(command -v google-chrome)"; tail -20 /opt/google/chrome/google-chrome
case $1 in plain) ;; profile) printf '#!/bin/sh\nexec google-chrome --user-data-dir="$(mktemp -d)" --no-first-run --disable-background-networking --disable-component-update --disable-sync --disable-extensions "$@"\n' >/tmp/c; chmod +x /tmp/c; export CHROME=/tmp/c;; esac
t0=$(date +%s); node $S ../../probe/deck.jsonl . /tmp/stills >/tmp/out 2>&1 & n=$!
seen=
while kill -0 $n 2>/dev/null; do sleep 2; t=$(( $(date +%s)-t0 ))
  if [ $t -ge 45 ] && [ -z "$seen" ] || [ $t -ge 170 -a "$seen" = 1 ]; then seen=$((${seen:-0}+1)); echo "=== still going after $t s"
    ls -la /tmp/stills; ps -eo pid,ppid,etimes,stat,wchan:30,args --forest | grep -v '\]$' | cut -c1-330 | tail -40
    sudo ss -tnp | cut -c1-200
    for p in $(pgrep -f 'chrome|node'); do echo "-- $p $(tr '\0' ' ' </proc/$p/cmdline | cut -c1-90)"; sudo ls -l /proc/$p/fd 2>/dev/null | grep -E 'pipe|socket' | awk '{print $9,$11}' | head -5 | tr '\n' ' '; echo; done
  fi; [ $t -gt 240 ] && { echo "=== given up at $t s"; pkill -f chrome; sleep 2; kill $n; break; }
done
echo "=== $1: $(( $(date +%s)-t0 )) s"; cat /tmp/out; ls -la /tmp/stills
