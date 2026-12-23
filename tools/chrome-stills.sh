#!/bin/sh
# Chrome for the PDF stills of the Navigator panels, without their opening animations. build.sh sets CHROME to this.
# A map opens with a 0.9 s turn, and on the virtual clock that stills are taken with, the turn could take 40 minutes.
# TeXCast's own stills.js does this too, in versions after the one pinned in vendor/TeXCast: with such a version, remove
# this file and its lines in build.sh.
case ${CHROME_FOR_STILLS:?is not set. build.sh sets it to the browser} in
  */chrome-stills.sh) echo "chrome-stills.sh: CHROME_FOR_STILLS has to be the browser, not this script" >&2; exit 2;;
esac
exec "$CHROME_FOR_STILLS" --force-prefers-reduced-motion "$@"
