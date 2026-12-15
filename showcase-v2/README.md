# The showcase, version 2: how far could you go in one lifetime?

A second telling of the showcase talk ([version 1](../showcase/) stays as it is), reworked to flow
the way a 3Blue1Brown or Veritasium video does: one question you guess wrong, then one live picture at
a time, each answering the question the last one ended on. [STORYBOARD.md](STORYBOARD.md) explains the
flow and what changed.

12 slides: the question (Andromeda in a lifetime?), the answer that looks impossible (28.6 years on board,
2.5 million for light), then why: slow clocks, the shrinking road, rapidity, the sky at speed, the trip
itself the long way round, the twins with the ship's "now", the horizon, the Penrose diamond, and the
answer again.

## Build

From the repository root (needs what [../build.sh](../build.sh) lists):

```sh
./build.sh showcase-v2          # showcase-v2/build/: slides and handout PDFs, HTML player
node showcase-v2/numbers.js     # every number the text quotes, checked against SR Kit
sh showcase-v2/screens.sh       # a screenshot of every step (Chrome)
node showcase-v2/check.mjs      # the player in Chrome: carried scenes, labels, presenter window, phone
```

A push to a `showcase/v2*` branch runs all four on GitHub Actions and puts the PDFs, screenshots and
logs on the branch `preview/<branch>`.

## Files

- `showcase-v2.tex`: the talk. Speaker notes on every step (`\Note`), public on the site as a reading guide.
- `texcast-style-video.tex`: version 1's dark style plus a caption band along the bottom, like a subtitle.
- `scenes.js`: the live scenes, a copy of version 1's with the road (length contraction), the ladder's
  goal and light arrow, the twins' "now" lines, a movable light clock and a plain background.
- `numbers.js`, `screens.sh`, `check.mjs`: the checks above.

Text CC BY 4.0, code MIT (see [LICENSE](../LICENSE)). Star data: SIMBAD (CDS, Strasbourg), ODbL.
