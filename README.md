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

## Lessons

| # | Lesson | Figures |
|---|--------|---------|
| 1 | [Light and the postulates, c = 1](lessons/01-light/lesson.tex) | srkit-edu: a ship at 0.6 c, built up in four steps; the boost into the ship's frame in seven |
| 2 | [Events, light cones and simultaneity](lessons/02-simultaneity/lesson.tex) | srkit-edu: timelike, lightlike and spacelike events; two flashes, simultaneous only for the station |
| 3 | [The twins](lessons/03-twins/lesson.tex) | srkit-edu: to a star and back at 0.6 c, with the ship's "now" swinging at the turn; srkit-edu's `twin_paradox` to Proxima Centauri at one gravity |
| 4 | [Acceleration and horizons](lessons/04-horizons/lesson.tex) | srkit-edu's `rindler_chase`: the horizon behind a ship holding one gravity |

Lesson 1 has five slides. On "A ship at 0.6 c" the diagram grows one layer per step: the
light cone of the launch, the ship's worldline, the ship's clock (it reads 8 years when 10
have passed at home), then the ship's own axes, tilted towards the light cone. On "Turning
into the ship's frame" the same events are redrawn by an observer who speeds up from the
station to the ship in equal steps of rapidity, the way SR Kit's Navigator turns its spacetime
chart between frames: the ship's worldline stands up, the station's tips over, and light stays
at 45°. The handout shows the final state of each slide.

## Build

You need Rust (`cargo`), `rsvg-convert` (librsvg), a TeX distribution with LuaLaTeX and
`latexmk`, Python 3 and `pdftocairo` (Poppler).

```sh
git clone --recurse-submodules https://github.com/TonyXTYan/demo_TeXCast_SRKit.git
cd demo_TeXCast_SRKit
./build.sh             # every lesson
./build.sh 01-light    # one lesson
```

`build.sh` does three things:

1. Runs [`figures/`](figures/src/main.rs), a small Rust program on top of `srkit-edu` with one
   module per lesson, which writes one SVG per animation step into `build/figures/`.
2. Converts each SVG to PDF with `rsvg-convert`.
3. Builds each lesson with TeXCast's `tools/texcast -m all -H`, which writes into
   `lessons/<name>/build/`:
   - `lesson.pdf`: slides, one page per step
   - `lesson-handout.pdf`: one page per slide, in its final state
   - `lesson.html`: an HTML player that steps through the slides

CI runs the same build on every push, checks that the figures are deterministic, and keeps
the PDFs and HTML as a build artifact. What TeXCast lacked while building these lessons is
listed in [`docs/TEXCAST_GAPS.md`](docs/TEXCAST_GAPS.md). A second workflow publishes them to GitHub Pages, with
[`docs/index.html`](docs/index.html) as the front page.

## How the pieces fit

- **Figures:** each lesson's diagrams are drawn in Rust with `srkit-edu`. A stepped figure is
  drawn as several SVGs with the same window, so the layers line up exactly.
- **Animation:** the slide shows one SVG per step with TeXCast's `only` preset; the last one is
  the final state used in the handout.
- **Text:** the slide's own words name each line, in the same colour roles as the diagram, so
  the diagrams need no legend.

## Versions

SR Kit and TeXCast are pinned as git submodules in `vendor/`. To move to newer versions:

```sh
git -C vendor/SRKit pull origin main
git -C vendor/TeXCast pull origin main
./build.sh && git add vendor && git commit -m "Update SR Kit and TeXCast"
```

## Licence

- **Lesson text, slides, handouts and figures** (everything under `lessons/` and the diagrams
  the build produces): [Creative Commons Attribution 4.0 International](LICENSE-CC-BY-4.0)
  (CC BY 4.0).
- **Code** (`figures/`, `build.sh`, the workflows, the site's front page): [MIT](LICENSE).

Copyright (c) 2026 TonyXTYan.

The submodules keep their own licences: SR Kit is MIT, TeXCast is LPPL 1.3c.

## Credits

- Spacetime diagrams: [SR Kit](https://github.com/TonyXTYan/SRKit), `srkit-edu`.
- Slides, handouts and HTML: [TeXCast](https://github.com/TonyXTYan/TeXCast).
- If a later lesson shows the sky from SR Kit's Relativistic Navigator, its star data comes from
  SIMBAD (CDS, Strasbourg) under the ODbL and must be credited on that slide. Lesson 1 uses no
  star data.
