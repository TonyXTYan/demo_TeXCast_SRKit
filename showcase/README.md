# The showcase: special relativity in twelve live scenes

One talk, "Everything moves at the speed of light", built to show what TeXCast and SR Kit do
together. The plan behind it is in [`PLAN.md`](PLAN.md).

| # | Slide | Scene |
|---|-------|-------|
| 1 | Everything moves at the speed of light | the real sky around Orion, slowly turning (9,715 SIMBAD stars) |
| 2 | A clock made of light | a light clock at rest and one passing at 0.6 c, ticking 5 to 4; the triangle behind time dilation |
| 3 | Spacetime has a shape | light cone, hyperbolae of equal interval, a moving frame's grid squeezed by a boost |
| 4 | "Now" depends on how you move | two flashes simultaneous at home but not for a ship; a third inside the light cone keeps its order |
| 5 | Speeds don't add. Angles do | seven boosts of 0.5 c as equal hyperbolic sectors, creeping up on the light line |
| 6 | The straight path is the longest | the twins' 1 g round trip to Proxima Centauri, with yearly light signals and two clocks |
| 7 | Fly into the stars | the real sky at 0, 0.5, 0.9, 0.99 and 0.999 c: aberration, Doppler colour and brightness |
| 8 | Across the Galaxy in one lifetime | SR Kit's Navigator map, crossing 100,000 light-years in 22.4 years on board |
| 9 | Light that never catches you | the horizon behind a ship holding 1 g for ever |
| 10 | Mass is energy at rest | the mass hyperbola E² − (pc)² = (mc²)² |
| 11 | Everything moves at the speed of light | a fan of four-velocities, all of length c |
| 12 | Credits | |

## Files

- `showcase.tex`: the talk. Each scene is a TeXCast component placed behind the slide (`behind`,
  in the `page` region), so text sits on the live picture in the HTML player as in the PDF.
- `texcast-style-showcase.tex`: the dark style (colours, TeX Gyre Heros, quiet furniture). The
  five colours that carry meaning are the same in the text and the scenes: light amber, matter
  and moving frames cyan, home green, "now" magenta, invariants violet.
- `scenes.js`: the scenes `sc-sky`, `sc-clock` and `sc-spacetime`, drawn on a canvas in the
  slide's millimetres. They run their own animation in the HTML player; the PDF stills are
  single frames drawn by the same code in a headless Chrome.
- `numbers.js`: prints every number the text quotes, computed by SR Kit, and checks the scenes'
  formulas against SR Kit (`node showcase/numbers.js`; CI runs it).
- `screens.sh`: screenshots of every step of the HTML player, with Chrome.

## Physics notes

- **The sky** uses SR Kit's `optics.observe` for aberration and the Doppler factor D of each
  star. A star's colour is that of a blackbody at D times its temperature (from B − V). Its
  brightness in the visible (V band) changes by D⁻² (eˣ − 1)/(e^(x/D) − 1), with x = hν/kT at
  550 nm: the photon flux from a point source rises as D² and each photon's energy as D, and
  the spectrum keeps the blackbody shape at temperature DT. So stars ahead brighten at first and,
  at 0.999 c, dim again as their light moves into the ultraviolet; stars behind fade into the
  infrared. The dashed ring is where the stars that were at right angles to the motion are
  seen: tan(θ′/2) = e^(−φ).
- **The twins** fly SR Kit's flip-and-burn at 1 g to Proxima Centauri (4.246 ly) and back:
  11.744 years at home, 7.084 on board.
- **The horizon** of a ship holding 1 g from rest at home: light sent from home after c/g =
  0.969 years never reaches it.
- The light clock's light is slowed on screen; the ratio of the ticks (γ = 1.25) is exact.

## Licence and credits

Text CC BY 4.0, code MIT, © 2026 TonyXTYan. The sky contains information from the SIMBAD
database, operated at CDS, Strasbourg, France, made available under the ODbL; star names from
the IAU Catalog of Star Names (CC BY). Slide 8 shows SR Kit's Relativistic Navigator (MIT).
