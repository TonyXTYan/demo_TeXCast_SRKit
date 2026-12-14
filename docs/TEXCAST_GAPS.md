# What TeXCast lacked

A running list, kept while building the lessons and the showcase, of what [TeXCast](https://github.com/TonyXTYan/TeXCast)
didn't do, how this demo worked around it, and what TeXCast could add. Started against TeXCast v0.1.0; rows marked *built* are now on TeXCast's main (unreleased).

| # | Gap | Workaround here | Suggested TeXCast feature | Size |
|---|-----|-----------------|---------------------------|------|
| 1 | A stepped figure made of one image per step takes one `\Put[preset=only,from=k,until=k]` line per step, with the last one kept for the final state. Lesson 1's boost takes seven lines. | Written out by hand. | *Built:* `\Frames{prefix}{list}` (TeXCast `\tcFrames`). Lesson 6 uses it. | Small |
| 2 | LuaLaTeX can't include SVG, and srkit-edu writes SVG. | `build.sh` converts every SVG to PDF with `rsvg-convert` before LaTeX runs. | `tools/texcast` could convert SVG figures it finds (rsvg-convert), or document the step. | Small |
| 3 | Figures come from a program that has to run before LaTeX (here, Rust). | `build.sh` runs it first. | A pre-build hook in `tools/texcast` (for example a `texcast.toml` or `-p COMMAND`). | Small |
| 4 | Fit warnings (`fit: column needs 68 mm, limit 65`) are printed but don't fail the build, so CI passes with text running off the slide. | Read the build log and shortened the text. | *Built:* `tools/texcast -S`, and `\Put` now checks fit too. `build.sh` uses `-S`. | Small |
| 5 | The HTML player cross-fades whole steps, so a seven-step boost plays as seven jumps, not a smooth turn. | Equal steps in rapidity so each jump looks the same size. | *Built:* tweening (TeXCast decisions 12 to 18): key steps in the source, smooth motion in HTML, key steps (or `-T N` in-between pages) in PDF. Lesson 1's boost is now one component, `web/boost.js`, with a `speed` parameter. | Needed design |
| 6 | No way to show a live web page (SR Kit's Navigator) on a slide. | None possible. | *Built:* `\Embed[url=...]{still}`: the page runs in the HTML player while the slide shows; PDFs show the still, linked to the page. Lessons 5 to 8 use it. | Small |
| 7 | The still for a live embed has to be made by hand. There's no browser in this build to screenshot the Navigator, and srkit-edu only draws 1+1D. | A text card that says the view is live in the HTML version, with a link. | *Built:* SR Kit ships the Navigator's panels as components (`srkit-views.js`), and TeXCast draws component stills in headless Chrome. Lessons 5 to 8 now use them in place of the embeds, with real stills in the PDFs. | Needed design |
| 8 | (SR Kit, not TeXCast.) The Navigator has no URL for its "Try it" presets. | `web/play.html` loads the Navigator and presses the preset's button. | An `?preset=` or `#preset` parameter in the Navigator. | Small |
| 9 | A lesson can't link to the next lesson: the HTML player kept only web links, and only with `-P`. | None. | *Built:* `\DeckLink{../02-x/lesson}{text}` (TeXCast decision 26) opens the other deck's PDF from the PDF and its HTML from the HTML; links now work in every HTML build. Every lesson ends with one. | Small |
| 10 | The diagram builds (lessons 2 and 3) add parts to a fixed drawing step by step. TeXCast's morph glides whole objects between places, so it adds nothing there; a line that should tilt or a worldline that should grow needs the drawing itself to move. | Step images with cross-fades; lesson 1's boost is a component. | None needed in TeXCast: port the srkit-edu scenes to live components (as `web/boost.js`), so tweening moves them. | Medium |
| 11 | (Showcase.) A component that animates its own changes, like SR Kit's chart morph, needs the new value at the start of a step. TeXCast's `discrete` type switches at the end of the change, so the component's own animation starts late. | `duration=0.05` on each such key. | *Built:* type `switch` (TeXCast decision 36): the value changes as its step starts, and the component animates the change itself. | Small |
| 12 | (Showcase.) All keys in one `at={k}{...}` share one `duration`, so a slow glide and a quick switch on the same step need two components or a compromise. | Kept such keys on different steps. | A per-key duration, for example `at={2}{scale=penrose, tau={1,duration=6}}`. | Small |
| 13 | (Showcase.) Labels inside a live scene (i⁺, ℐ⁺ on the Penrose diamond) can't be typeset by LaTeX, because the scene moves them every frame. | The scene drew Unicode labels on the canvas. | **Built** (TeXCast decision 39): `\Label` sets a label with LaTeX on a point the component reports with `anchors()`; the player follows the point every frame, and PDFs place it from points written beside the stills. Slides 11 and 12 name the diamond's corners this way. | Built |
| 14 | (Showcase.) A component that animates its own change between two key values (the chart morph) has no in-between pages in the PDF: `-T N` pages only see the tweened keys, and a `switch` key has none. | None needed: the PDF shows the key steps. | A component could expose a `progress` parameter so `-T N` can draw its own in-betweens. Only if a handout ever needs it. | Medium |
| 15 | (Showcase.) The presenter window showed still pictures of each step, so a slide built on a live figure showed an empty box there, and glides, morphs and slider moves didn't show. | None. | **Built** (TeXCast decision 40): the current and next views are the deck itself in frames, following the slides window live. | Built |

## Where it stopped, and what came next

Row 5 was the first gap that needed a real design call: smooth motion of one object across
steps (how a value is interpolated, how a PDF shows it, how a handout freezes it). It is now
built in TeXCast as tweening, with components for figures drawn by a script. SR Kit then
split its Navigator into components (row 7), so lessons 5 to 8 show its panels natively,
moving between steps, rather than embedding the whole page.
