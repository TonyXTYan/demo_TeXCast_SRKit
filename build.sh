#!/bin/sh
# Build the course: draw the figures with SR Kit, then build every lesson with TeXCast.
#   ./build.sh            all lessons: slides PDF, handout PDF and HTML player
#                         (built with -S: anything that doesn't fit its place fails the build)
#   ./build.sh 01-light   one lesson
#   ./build.sh showcase   only the showcase talk (showcase/showcase.tex)
#   ./build.sh showcase-v2  only the showcase talk's version 2 (showcase-v2/showcase-v2.tex)
# Needs: Rust (cargo), rsvg-convert (librsvg), LuaLaTeX + latexmk, Python 3 with pypdf (for the
# links in the HTML), pdftocairo, Node.js
# and Chrome or Chromium (CHROME=...) for the PDF stills of the Navigator panels.
# Output: lessons/<name>/build/, showcase/build/ and showcase-v2/build/  (figures in build/figures/). A full build also puts the
# course site together in site/, laid out as it is published, so the links between lessons
# work there (open site/index.html).
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$root"
[ -f vendor/SRKit/Cargo.toml ] && [ -f vendor/Navigator/srkit-views.js ] && [ -f vendor/TeXCast/tools/texcast ] || {
  echo "Submodules missing: run  git submodule update --init" >&2; exit 1; }

# the stills' browser, asked not to animate (see tools/chrome-stills.sh)
for c in "${CHROME:-}" google-chrome google-chrome-stable chromium chromium-browser chrome; do
  case $c in */chrome-stills.sh) continue;; esac   # CHROME is this already, set by a build around this one
  if [ -n "$c" ] && command -v "$c" >/dev/null 2>&1; then
    export CHROME_FOR_STILLS="$c" CHROME="$root/tools/chrome-stills.sh"; break
  fi
done

only=${1:-}
status=0
if [ "$only" != showcase ] && [ "$only" != showcase-v2 ]; then
  echo "== figures (SR Kit, srkit-edu)"
  cargo run --release --quiet --manifest-path figures/Cargo.toml -- build/figures
  for svg in build/figures/*.svg; do
    rsvg-convert -f pdf -o "${svg%.svg}.pdf" "$svg"
  done
  ls build/figures/*.pdf | sed 's/^/  /'
  for dir in lessons/${only:-*}/; do
    echo "== $(basename "$dir") (TeXCast)"
    sh vendor/TeXCast/tools/texcast -m all -P -S "$dir/lesson.tex" || status=1
  done
fi
if [ -z "$only" ] || [ "$only" = showcase ]; then
  # the showcase talk: slides and handout PDFs, and the HTML player with the presenting
  # add-on (-P: filmstrip, overview grid, keyboard shortcuts, presenter window; -N: speaker notes, which are public on the site); its scenes are drawn by showcase/scenes.js
  echo "== showcase (TeXCast)"
  sh vendor/TeXCast/tools/texcast -m all -H -P -N -S showcase/showcase.tex || status=1
fi
if [ -z "$only" ] || [ "$only" = showcase-v2 ]; then
  # the showcase's version 2, built the same way; its scenes are drawn by showcase-v2/scenes.js
  echo "== showcase-v2 (TeXCast)"
  sh vendor/TeXCast/tools/texcast -m all -H -P -N -S showcase-v2/showcase-v2.tex || status=1
fi
if [ -z "${1:-}" ]; then
  echo "== site/"
  rm -rf site && mkdir -p site/lessons site/navigator
  for dir in lessons/*/; do
    name=$(basename "$dir")
    mkdir -p "site/lessons/$name"
    cp "$dir"build/*.pdf "$dir"build/*.html "site/lessons/$name/"
  done
  cp vendor/Navigator/relativistic-navigator.html web/play.html site/navigator/
  mkdir -p site/showcase
  cp showcase/build/*.pdf showcase/build/*.html site/showcase/
  mkdir -p site/showcase-v2
  cp showcase-v2/build/*.pdf showcase-v2/build/*.html site/showcase-v2/
  # The book uses a newer TeXCast reader than the pinned slides submodule.
  # Ship its tested standalone editions with every rebuild of the lessons.
  mkdir -p site/textbook
  cp docs/textbook/index.html docs/textbook/relativity.pdf site/textbook/
  cp docs/index.html site/index.html
  touch site/.nojekyll
fi
exit $status
