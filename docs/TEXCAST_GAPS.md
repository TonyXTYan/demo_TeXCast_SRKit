# What TeXCast lacked

A running list, kept while building the lessons, of what [TeXCast](https://github.com/TonyXTYan/TeXCast)
didn't do, how this demo worked around it, and what TeXCast could add. Started against TeXCast v0.1.0; rows marked *built* are now on TeXCast's main (unreleased).

| # | Gap | Workaround here | Suggested TeXCast feature | Size |
|---|-----|-----------------|---------------------------|------|
| 1 | A stepped figure made of one image per step takes one `\Put[preset=only,from=k,until=k]` line per step, with the last one kept for the final state. Lesson 1's boost takes seven lines. | Written out by hand. | *Built:* `\Frames{prefix}{list}` (TeXCast `\tcFrames`). Lesson 6 uses it. | Small |
| 2 | LuaLaTeX can't include SVG, and srkit-edu writes SVG. | `build.sh` converts every SVG to PDF with `rsvg-convert` before LaTeX runs. | `tools/texcast` could convert SVG figures it finds (rsvg-convert), or document the step. | Small |
| 3 | Figures come from a program that has to run before LaTeX (here, Rust). | `build.sh` runs it first. | A pre-build hook in `tools/texcast` (for example a `texcast.toml` or `-p COMMAND`). | Small |
| 4 | Fit warnings (`fit: column needs 68 mm, limit 65`) are printed but don't fail the build, so CI passes with text running off the slide. | Read the build log and shortened the text. | *Built:* `tools/texcast -S`, and `\Put` now checks fit too. `build.sh` uses `-S`. | Small |
| 5 | The HTML player cross-fades whole steps, so a seven-step boost plays as seven jumps, not a smooth turn. | Equal steps in rapidity so each jump looks the same size. | Many steps with a short automatic play, or real per-object motion (roadmap). | Needs design |
| 6 | No way to show a live web page (SR Kit's Navigator) on a slide. | None possible. | *Built:* `\Embed[url=...]{still}`: the page runs in the HTML player while the slide shows; PDFs show the still, linked to the page. Lessons 5 to 8 use it. | Small |
| 7 | The still for a live embed has to be made by hand. There's no browser in this build to screenshot the Navigator, and srkit-edu only draws 1+1D. | A text card that says the view is live in the HTML version, with a link. | A screenshot step (headless browser) in `tools/texcast`, or an SR Kit command that renders a preset to an image. | Needs design |
| 8 | (SR Kit, not TeXCast.) The Navigator has no URL for its "Try it" presets. | `web/play.html` loads the Navigator and presses the preset's button. | An `?preset=` or `#preset` parameter in the Navigator. | Small |

## Where it stopped

Row 5 is the first gap that needs a real design call: smooth motion of one object across steps
(how a value is interpolated, how a PDF shows it, how a handout freezes it). Lessons 5 to 8 get
smooth motion only by embedding the live Navigator, which works in HTML and not in PDF.
