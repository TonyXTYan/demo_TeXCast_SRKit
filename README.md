# demo_TeXCast_SRKit

A first course in special relativity, built from two tools:

- **[SR Kit](https://github.com/TonyXTYan/SRKit)** draws the spacetime (Minkowski) diagrams.
  Its `srkit-edu` crate turns worldlines, light cones and clocks into SVG that comes out the
  same, byte for byte, on every run.
- **[TeXCast](https://github.com/TonyXTYan/TeXCast)** turns one LaTeX source into stepped
  slides, a handout and an HTML player.

This is a demo: it shows how the two fit together, one lesson at a time.

**Site:** https://tonyxtyan.github.io/demo_TeXCast_SRKit/ (the HTML player, slides and handouts,
rebuilt from `main` on every push).

## Textbook

[Read Special Relativity](https://tonyxtyan.github.io/demo_TeXCast_SRKit/textbook/) or
[download the PDF](https://tonyxtyan.github.io/demo_TeXCast_SRKit/textbook/relativity.pdf).
The [kaobook source](textbook/) follows the eight lessons and adds interactive diagrams,
worked solutions and a flight lab. The full site build copies the reviewed editions from
`docs/textbook/`. See [the book build instructions](textbook/README.md) for updates.

## The showcase

Next to the lessons, [`showcase/`](showcase/) holds one talk made to show off what the two
tools do together: "How far could you go in one lifetime?", seventeen slides on dark live
scenes. It opens on the real sky facing Andromeda, builds the relativity needed, from a clock made
of light to the Penrose diamond, then flies a 1 g ride past the centre of the Galaxy to Andromeda:
48.1 years on board, 2,538,622 years in the Galaxy. Its scenes ([`showcase/scenes.js`](showcase/scenes.js))
are TeXCast components drawn behind the slide's text, and their physics and every number the text
quotes come from SR Kit ([`showcase/numbers.js`](showcase/numbers.js) prints them and checks the
scenes against SR Kit). See [`showcase/README.md`](showcase/README.md).

## Lessons

| # | Lesson | Figures |
|---|--------|---------|
| 1 | [Light and the postulates, c = 1](lessons/01-light/lesson.tex) | srkit-edu: a ship at 0.6 c, built up in four steps; the boost into the ship's frame as one smooth turn |
| 2 | [Events, light cones and simultaneity](lessons/02-simultaneity/lesson.tex) | srkit-edu: timelike, lightlike and spacelike events; two flashes, simultaneous only for the station |
| 3 | [The twins](lessons/03-twins/lesson.tex) | srkit-edu: to a star and back at 0.6 c, with the ship's "now" swinging at the turn; srkit-edu's `twin_paradox` to Proxima Centauri at one gravity |
| 4 | [Acceleration and horizons](lessons/04-horizons/lesson.tex) | srkit-edu's `rindler_chase`: the horizon behind a ship holding one gravity |
| 5 | [Across the galaxy](lessons/05-galaxy/lesson.tex) | srkit-core's one-gravity trips (Proxima to Andromeda); the Navigator crossing the galaxy, reaching Andromeda and on a log-distance chart |
| 6 | [The sky ahead](lessons/06-sky/lesson.tex) | srkit-core's aberration and Doppler on a 360° sky at 0, 0.5, 0.9 and 0.99 c; the Navigator's sky and change of frame |
| 7 | [Round trips and circles](lessons/07-loops/lesson.tex) | the Navigator's twins round trip, a circular orbit and the orbit's radar, with srkit-core's orbit numbers |
| 8 | [Spacetime charts and histories](lessons/08-charts/lesson.tex) | the Navigator's 2+1D light cones, frozen-home histories, "which now?" and the Penrose diagram |

Lessons 5 to 8 show panels of SR Kit's Relativistic Navigator (the sky, the maps, the
spacetime charts and the histories), drawn by SR Kit itself: SR Kit ships them as components,
[`srkit-views.js`](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/main/README.md#views) (from the
Navigator's own repository, pinned in `vendor/Navigator`), and
[`web/srkit-texcast.js`](web/srkit-texcast.js) registers each as a TeXCast component
(`srkit-sky`, `srkit-map`, ...). `\NavView` in [`lessons/navigator.tex`](lessons/navigator.tex)
places one, opened on one of the Navigator's "Things to try" presets; TeXCast tweens its ship
time, so the ship flies between steps in the HTML player, and the PDFs show a still of each
step, drawn by the same code in a headless Chrome. The preset numbers follow the order of the
Navigator's list in the pinned Navigator, so check them when `vendor/Navigator` moves. The full Navigator,
with [`web/play.html`](web/play.html), which opens a preset by number (`play.html?preset=7`),
is still published in the site's `navigator/` folder, and slides link to it.

Lesson 1 has five slides. On "A ship at 0.6 c" the diagram grows one layer per step: the
light cone of the launch, the ship's worldline, the ship's clock (it reads 8 years when 10
have passed at home), then the ship's own axes, tilted towards the light cone. On "Turning
into the ship's frame" the same events are redrawn by an observer who speeds up from the
station to the ship, evenly in rapidity, the way SR Kit's Navigator turns its spacetime chart
between frames: the ship's worldline stands up, the station's tips over, and light stays at 45°.
That diagram is a TeXCast component, [`web/boost.js`](web/boost.js), whose observer speed is a
`speed` parameter: the HTML player turns it smoothly, and the PDF shows 0, 1/3 and 0.6 c. The
handout shows the final state of each slide.

## Build

You need Rust (`cargo`), `rsvg-convert` (librsvg), a TeX distribution with LuaLaTeX and
`latexmk`, Python 3 with `pypdf` (for the links in the HTML), `pdftocairo` (Poppler), Node.js, and Chrome or Chromium for the PDF
stills of the Navigator panels (set `CHROME` if it isn't on the path). Without Chrome the
build stops at those stills (`-S`); `tools/texcast` without `-S` builds with placeholders.

```sh
git clone --recurse-submodules https://github.com/TonyXTYan/demo_TeXCast_SRKit.git
cd demo_TeXCast_SRKit
./build.sh             # every lesson
./build.sh 01-light    # one lesson
```

`build.sh` does four things:

1. Runs [`figures/`](figures/src/main.rs), a small Rust program on top of `srkit-edu` with one
   module per lesson, which writes one SVG per animation step into `build/figures/`.
2. Converts each SVG to PDF with `rsvg-convert`.
3. Builds each lesson with TeXCast's `tools/texcast -m all -P -S`, which writes into
   `lessons/<name>/build/`:
   - `lesson.pdf`: slides, one page per step
   - `lesson-handout.pdf`: one page per slide, in its final state
   - `lesson.html`: an HTML player that steps through the slides, with TeXCast's presenting
     tools (`-P`): presentation remote keys, an overview grid (G), a filmstrip (S), a presenter
     window with the next step and a timer (P), black and white screens (B, W) and help (?)

   `-S` makes the build fail if any text or figure doesn't fit its place on the slide.
4. When it builds every lesson, puts the course site together in `site/`, laid out as it is
   published, so the links between lessons work locally too (open `site/index.html`).

Every lesson ends on a "Where next" slide ([`lessons/course.tex`](lessons/course.tex)) with
links to the next lesson, the previous one and the contents. They are TeXCast deck links
(`\DeckLink`): the slides PDF opens the other lesson's PDF, and the HTML player its HTML.

CI runs the same build on every push to `main` and every pull request, checks that the figures are deterministic, that the
Navigator stills were drawn and that every lesson links to its neighbours
([`tools/check_links.py`](tools/check_links.py)), and keeps
the PDFs and HTML as a build artifact. What TeXCast lacked while building these lessons is
listed in [`docs/TEXCAST_GAPS.md`](docs/TEXCAST_GAPS.md). A second workflow publishes them to GitHub Pages, with
[`docs/index.html`](docs/index.html) as the front page.

## How the pieces fit

- **Figures:** each lesson's diagrams are drawn in Rust with `srkit-edu`. A stepped figure is
  drawn as several SVGs with the same window, so the layers line up exactly.
- **Animation:** most slides show one SVG per step with TeXCast's `only` preset; the last one
  is the final state used in the handout. Where something moves (lesson 1's boost, the
  Navigator's ship), a TeXCast component takes key values per step and TeXCast tweens between
  them. Where text changes place (lesson 1's first postulate), the two versions share a
  `morph=` name and glide into each other in the HTML.
- **Text:** the slide's own words name each line, in the same colour roles as the diagram, so
  the diagrams need no legend.

## Versions

SR Kit, the Relativistic Navigator (TonyXTYan/demo_SRKit_Navigator, which left SR Kit on 15 December
2026) and TeXCast are pinned as git submodules in `vendor/`. To move to newer versions:

```sh
git -C vendor/SRKit pull origin main
git -C vendor/Navigator pull origin claude/dev
git -C vendor/TeXCast pull origin main
./build.sh && git add vendor && git commit -m "Update SR Kit, the Navigator and TeXCast"
```

## Licence

- **Lesson and showcase text, slides, handouts and figures** (everything under `lessons/`, the
  showcase's `.tex` files and the diagrams the build produces): [Creative Commons Attribution 4.0 International](LICENSE-CC-BY-4.0)
  (CC BY 4.0).
- **Code** (`figures/`, `web/`, the showcase's `.js` and `.sh` files, `build.sh`, the workflows, the
  site's front page): [MIT](LICENSE).

Copyright (c) 2026 TonyXTYan.

The submodules keep their own licences: SR Kit and the Navigator are MIT (the Navigator's star table is ODbL),
TeXCast is LPPL 1.3c.

## Credits

- Spacetime diagrams: [SR Kit](https://github.com/TonyXTYan/SRKit), `srkit-edu`.
- Slides, handouts and HTML: [TeXCast](https://github.com/TonyXTYan/TeXCast).
- Navigator panels (lessons 5 to 8): SR Kit's Relativistic Navigator and its views (MIT). Its star table contains
  information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made
  available under the ODbL; star names are from the IAU Catalog of Star Names (CC BY). Each
  slide that shows the Navigator credits this.
- The PDF sky in lesson 6 uses 400 made-up, evenly spread stars, not star data.
- The showcase's sky (slides 1, 9, 10, 11 and 17) draws SR Kit's star table, with the same SIMBAD
  (ODbL) and IAU credits, given on slides 8 to 11 and 14 and on the last one.
