# The showcase: special relativity in fifteen live scenes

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
| 7 | One ride, four charts | SR Kit's spacetime chart of the ride to Proxima in four coordinate charts, morphing between them |
| 8 | Fly into the stars | the real sky at 0, 0.5, 0.9, 0.99 and 0.999 c: aberration, Doppler colour and brightness |
| 9 | Across the Galaxy in one lifetime | SR Kit's Navigator map, crossing 100,000 light-years in 22.4 years on board |
| 10 | Light that never catches you | the horizon behind a ship holding 1 g for ever |
| 11 | All of spacetime in a diamond | the same picture squeezed into a Penrose diamond, with a slider for the squeeze |
| 12 | The whole ride in one diamond | SR Kit's chart of the ride to the Galactic centre, morphing from flat to Penrose scale |
| 13 | Mass is energy at rest | the mass hyperbola E² − (pc)² = (mc²)² |
| 14 | Everything moves at the speed of light | a fan of four-velocities, all of length c |
| 15 | Credits | |

## Files

- `showcase.tex`: the talk. Each scene is a TeXCast component placed behind the slide (`behind`,
  in the `page` region), so text sits on the live picture in the HTML player as in the PDF.
- `texcast-style-showcase.tex`: the dark style (colours, TeX Gyre Heros, quiet furniture). The
  five colours that carry meaning are the same in the text and the scenes: light amber, matter
  and moving frames cyan, home green, "now" magenta, invariants violet.
- `scenes.js`: the scenes `sc-sky`, `sc-clock` and `sc-spacetime` (whose modes include `penrose`), drawn on a canvas in the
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
- **The diamond** (slide 11) maps the null coordinates u = t − x and v = t + x through
  f(q) = s₀ arctan(q/s₀) and draws (f(v) − f(u))/2 across, (f(u) + f(v))/2 up, so light stays at 45°.
  The slider moves s₀ from infinity (no squeeze) down to 2L/π, where L = 5 years; at full squeeze
  every line of constant t or x ends on the diamond's edge. The ship's worldline ends on future
  null infinity at u = c/g, which is the horizon line; a flash sent from home at time t_e < c/g
  meets it at t = t_e(2 − g t_e)/(2(1 − g t_e)).
- **The whole ride** (slide 12) is SR Kit's own preset, flip-and-burn at 1 g to the Galactic
  centre, 26,000 ly: 19.757 years on board, 26,001.94 in the Galaxy, peak γ 13,421.
- **The four charts** (slide 7) are SR Kit's: the Galaxy's frame, the momentarily comoving
  inertial frame, radar time and distance on the ship's own clock, and the past light cone.
- The light clock's light is slowed on screen; the ratio of the ticks (γ = 1.25) is exact.

## Licence and credits

Text CC BY 4.0, code MIT, © 2026 TonyXTYan. The sky contains information from the SIMBAD
database, operated at CDS, Strasbourg, France, made available under the ODbL; star names from
the IAU Catalog of Star Names (CC BY). Slides 7, 9 and 12 show SR Kit's Relativistic Navigator panels (MIT).
