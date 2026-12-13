# What TeXCast lacked

A running list, kept while building the lessons, of what [TeXCast](https://github.com/TonyXTYan/TeXCast)
didn't do, how this demo worked around it, and what TeXCast could add. Versions: TeXCast v0.1.0.

| # | Gap | Workaround here | Suggested TeXCast feature | Size |
|---|-----|-----------------|---------------------------|------|
| 1 | A stepped figure made of one image per step takes one `\Put[preset=only,from=k,until=k]` line per step, with the last one kept for the final state. Lesson 1's boost takes seven lines. | Written out by hand. | A command that places a numbered series of images, one per step, with the last as the final state. | Small |
| 2 | LuaLaTeX can't include SVG, and srkit-edu writes SVG. | `build.sh` converts every SVG to PDF with `rsvg-convert` before LaTeX runs. | `tools/texcast` could convert SVG figures it finds (rsvg-convert), or document the step. | Small |
| 3 | Figures come from a program that has to run before LaTeX (here, Rust). | `build.sh` runs it first. | A pre-build hook in `tools/texcast` (for example a `texcast.toml` or `-p COMMAND`). | Small |
| 4 | Fit warnings (`fit: column needs 68 mm, limit 65`) are printed but don't fail the build, so CI passes with text running off the slide. | Read the build log and shortened the text. | A strict mode in `tools/texcast` that exits with an error on any fit warning, for CI. | Small |
| 5 | The HTML player cross-fades whole steps, so a seven-step boost plays as seven jumps, not a smooth turn. | Equal steps in rapidity so each jump looks the same size. | Many steps with a short automatic play, or real per-object motion (roadmap). | Needs design |
