# demo_TeXCast_SRKit

A first course in special relativity, built from two tools:

- **[SR Kit](https://github.com/TonyXTYan/SRKit)** draws the spacetime (Minkowski) diagrams.
  Its `srkit-edu` crate turns worldlines, light cones and clocks into SVG that comes out the
  same, byte for byte, on every run.
- **[TeXCast](https://github.com/TonyXTYan/TeXCast)** turns one LaTeX source into stepped
  slides, a handout and an HTML player.

This is a demo: it shows how the two fit together, one lesson at a time.

## Lessons

| # | Lesson | Figures |
|---|--------|---------|
| 1 | [Light and the postulates, c = 1](lessons/01-light/lesson.tex) | srkit-edu: a ship at 0.6 c, built up in four steps |

Lesson 1 has five slides. On "A ship at 0.6 c" the diagram grows one layer per step: the
light cone of the launch, the ship's worldline, the ship's clock (it reads 8 years when 10
have passed at home), then the ship's own axes, tilted towards the light cone. The handout
shows the final state.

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

1. Runs [`figures/`](figures/src/main.rs), a small Rust program on top of `srkit-edu`, which
   writes one SVG per animation step into `build/figures/`.
2. Converts each SVG to PDF with `rsvg-convert`.
3. Builds each lesson with TeXCast's `tools/texcast -m all -H`, which writes into
   `lessons/<name>/build/`:
   - `lesson.pdf`: slides, one page per step
   - `lesson-handout.pdf`: one page per slide, in its final state
   - `lesson.html`: an HTML player that steps through the slides

CI runs the same build on every push, checks that the figures are deterministic, and keeps
the PDFs and HTML as a build artifact.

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
- **Code** (`figures/`, `build.sh`, the CI workflow): [MIT](LICENSE).

Copyright (c) 2026 TonyXTYan.

The submodules keep their own licences: SR Kit is MIT, TeXCast is LPPL 1.3c.

## Credits

- Spacetime diagrams: [SR Kit](https://github.com/TonyXTYan/SRKit), `srkit-edu`.
- Slides, handouts and HTML: [TeXCast](https://github.com/TonyXTYan/TeXCast).
- If a later lesson shows the sky from SR Kit's Relativistic Navigator, its star data comes from
  SIMBAD (CDS, Strasbourg) under the ODbL and must be credited on that slide. Lesson 1 uses no
  star data.
