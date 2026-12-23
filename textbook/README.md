# Special Relativity

A first course in spacetime geometry, adapted from [the eight SR Kit lessons](https://github.com/TonyXTYan/demo_TeXCast_SRKit) at b359e9b. The book assumes basic algebra, trigonometry and some introductory calculus for accelerated motion. It covers kinematics and light propagation. The Galaxy is treated as an inertial frame.

Read the standalone HTML in a browser. **Contents** opens the chapter sidebar. Each chapter has a small experiment, links to its original slides and handout, and two questions with links to the worked answers. Choose **View → Light background → Paper** or **White**. The choice applies to light mode and persists when browser storage is available. Dark mode has its own palette. The diagrams resize their SVG text for the available width and use the reader's text size. The enlarged view has its own scale.

The 12 stepped diagrams crossfade over 450 ms during playback and manual stepping, including in the enlarged view. The system’s reduced-motion setting skips the fades. Five spacetime charts have a coordinate probe. Point, click or tap to sample the plot, or focus the chart and press the arrow keys. Hold Shift for whole units. Click or use the keys to pause at a step. Each of the eight margin experiments has a slider, a live plot and Play, Pause and Reset controls. These animations start on request and stop when scrolled out of view. **View → Animate figures** controls automatic presentation of the stepped diagrams. The book, figures, calculations and embedded PDF work offline. External lesson and Navigator links require the internet.

## Build

Use a recent full TeX Live installation with pdfLaTeX and latexmk, LaTeXML (tested with 0.8.8), Poppler, librsvg with rsvg-convert, DejaVu Sans, Python 3 and lxml. Check that `python3 -I -c 'import lxml.html'` works. From this directory run

    sh build.sh

The main course build copies the reviewed HTML and PDF in [docs/textbook](../docs/textbook/) to the public site. It does not regenerate the book. To refresh that snapshot, use kaobook on TEXINPUTS and set TEXCAST_ROOT to a checkout of TeXCast's main branch (tried with bbadc3c) and TEXCAST_CONVERTER to latexml. TeXCast otherwise uses latexml-oxide when it is installed, and the book's srprint.sty.ltxml is written for LaTeXML. The copy in `vendor/TeXCast` builds the slides; it is newer than bbadc3c and has not been tried on the book. After building and testing the book, run these commands from this directory.

    cp build/relativity.html ../docs/textbook/index.html
    cp build/relativity.pdf ../docs/textbook/relativity.pdf

- Edit relativity.tex and chapters/ for both editions. srprint.sty defines the print cover.
- diagrams.py generates additional SVG charts, vector PDFs and TeXCast figure definitions. The l01 through l07 assets in art/ are the original generated lesson inputs. To regenerate them in a full demo checkout, run the Rust figure generator described in the parent project, then refresh the matching files from build/figures/ in that project.
- reader.py uses the TeXCast output to add the cover, cross-links, PDF download and exercises. Edit course.css, labs.js, scenes.js, probe.js or vector_steps.py and run python3 -I reader.py to refresh these alone.
- build/relativity.html and build/relativity.pdf are the textbook. The two relativity-figures files give the diagrams as a separate presentation.
- Optional checks use python3 -I check.py with Playwright and Chromium (set CHROMIUM if needed). The test serves the output on loopback. python3 -I proof.py makes a print contact sheet using PyMuPDF and Pillow.

## Credits

The lesson material and SR Kit diagrams are © 2026 TonyXTYan under CC BY 4.0. This adaptation includes new prose, derivations, problems and figures, also under CC BY 4.0. Course code follows the demo's MIT license. TeXCast and kaobook retain their LPPL licenses. This edition uses kaobook from fmarotta/kaobook at 22225a174f1b667a50c0a80afb48c498e8126dc1.
