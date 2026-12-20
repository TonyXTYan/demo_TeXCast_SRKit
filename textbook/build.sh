#!/bin/sh
set -eu
cd "$(dirname "$0")"
TC="${TEXCAST_ROOT:-../../TeXCast}"
if [ -d toolchain/TeXCast ] && [ -z "${TEXCAST_ROOT:-}" ]; then TC=toolchain/TeXCast; fi
export TEXINPUTS="$PWD/toolchain/kaobook:${TEXINPUTS:-}"
python3 -I diagrams.py
sh "$TC/tools/texcast" -S -W -e pdflatex relativity.tex
python3 -I reader.py
