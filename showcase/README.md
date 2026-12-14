# The showcase: how far could you go in one lifetime?

One talk built to show what TeXCast and SR Kit do together. It opens on the real sky facing Andromeda,
asks how far a lifetime of travel could take you when light itself needs 2.5 million years, builds the
relativity needed, flies a 1 g ride past the centre of the Galaxy to Andromeda, and answers on the same
axes it started with. The plan behind it is in [`PLAN.md`](PLAN.md) and the overhaul in [`OVERHAUL.md`](OVERHAUL.md).

| # | Slide | Scene |
|---|-------|-------|
| 1 | How far could you go in one lifetime? | the real sky facing Andromeda, the smudge ringed and named by LaTeX |
| 2 | Light is slow | the distance ladder: Proxima, the Galactic centre and Andromeda on a log axis; light's travel time |
| 3 | A clock made of light | a light clock at rest and one passing at 0.6 c, ticking 5 to 4; the triangle behind time dilation |
| 4 | Spacetime has a shape | light cone, hyperbolae of equal interval, a moving frame's grid squeezed by a boost |
| 5 | "Now" depends on how you move | two flashes simultaneous at home but not for a ship; a third inside the light cone keeps its order |
| 6 | Speeds don't add. Angles do | seven boosts of 0.5 c as equal hyperbolic sectors; at 1 g rapidity grows 1.03 a year |
| 7 | The straight path is the longest | the twins' 1 g round trip to Proxima Centauri, with yearly light signals and two clocks |
| 8 | One ride, four charts | SR Kit's spacetime chart of the ride to Proxima in four coordinate charts, morphing between them |
| 9 | Fly into the stars | the real sky at 0, 0.5, 0.9, 0.99 and 0.999 c: aberration, Doppler colour and brightness |
| 10 | Through the centre of the Galaxy | the route's sky and map: out at 1 g, through the centre at 0.51 c while turning 119 degrees |
| 11 | On to Andromeda | the same sky and map, zooming out: 48.1 years on board, 2,538,622 in the Galaxy |
| 12 | Light that never catches you | the horizon behind a ship holding 1 g for ever |
| 13 | All of spacetime in a diamond | the same picture squeezed into a Penrose diamond, with a slider for the squeeze |
| 14 | The whole ride in one diamond | SR Kit's chart of the ride to the Galactic centre, morphing from flat to Penrose scale |
| 15 | Everything moves at the speed of light | a fan of four-velocities, all of length c |
| 16 | As far as you like | the distance ladder again, with the ship's own time at 1 g: ten times further every 4.46 years |
| 17 | Credits | |

## The route

`ROUTE` in `scenes.js`: 1 g the whole way, in the plane through the Sun, the Galactic centre (26,000 ly) and
Andromeda (2.5 million ly at l = 121.17, b = -21.57, so 118.8 degrees from the centre on the sky). The ship
accelerates at the centre, then takes the quickest turn there is at 1 g: a geodesic on the hyperboloid of
four-velocities, from full speed heading at the centre to full speed heading at Andromeda. Its slowest point,
0.51 c, is placed exactly at the centre (the time of the first leg and a tiny aim-off are solved for). Then it
speeds up along the line to Andromeda, flips and brakes to rest. `numbers.js` checks that the path ends at
Andromeda, passes through the centre, keeps 1 g, and prints every number the slides quote. Stopping at the
centre instead would take 0.3 years longer.

## Files

- `showcase.tex`: the talk. Each scene is a TeXCast component placed behind the slide (`behind`,
  in the `page` region), so text sits on the live picture in the HTML player as in the PDF.
- `texcast-style-showcase.tex`: the dark style (colours, TeX Gyre Heros, quiet furniture). The
  five colours that carry meaning are the same in the text and the scenes: light amber, matter
  and moving frames cyan, home green, "now" magenta, invariants violet.
- `scenes.js`: the scenes `sc-sky`, `sc-clock`, `sc-spacetime` (whose modes include `penrose`), `sc-route` and `sc-ladder`, drawn on a canvas in the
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
