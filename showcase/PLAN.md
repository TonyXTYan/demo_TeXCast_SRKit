# Showcase: "Everything moves at the speed of light"

**The first plan, kept for the record.** The talk has since been [reworked](OVERHAUL.md): it is now "How far could you go in one
lifetime?", with 17 slides, listed in [`README.md`](README.md).

One standalone talk on special relativity, built to show what SR Kit and TeXCast can do
together. It sits beside the eight lessons and does not replace them.

## The arc

The talk opens on a claim that sounds wrong, and closes by proving it.

Fifteen slides in five parts: Light, Spacetime, Journey, Infinity, Energy.

| # | Part | Slide | What happens on screen | Physics |
|---|------|-------|------------------------|---------|
| 1 | | Cold open | The real night sky (9,715 SIMBAD stars), drifting; the title rises out of it | none yet |
| 2 | Light | A clock made of light | A photon bounces between two mirrors; the clock starts to move and the photon's path becomes a zigzag; Pythagoras on one tick | Δt = γΔτ, derived |
| 3 | Spacetime | Spacetime has a shape | A lattice of events; hyperbolae of equal interval glow; a boost squeezes the lattice along the light lines while light and the hyperbolae stay put | s² = c²t² − x², boosts |
| 4 | | Now is a matter of motion | Three events and a line of "now" that tilts with the observer; two events swap order, a cause and its effect never do | relativity of simultaneity, causality |
| 5 | | Speeds don't add, angles do | Boosts of ½c stacked as hyperbolic angles; the speed creeps towards 1 and never gets there | v = tanh φ, rapidities add |
| 6 | | The longest path is the straight one | The twins: home and a 1 g round trip to Proxima Centauri, both clocks ticking along their worldlines | proper time is length |
| 7 | | One ride, four charts | SR Kit's own spacetime chart of the ride to Proxima, half way: the Galaxy's frame, the rest frame now, radar and the light cone, each change morphing point by point | coordinates are a choice; events are not |
| 8 | Journey | Fly into the stars | The real sky, looking ahead, at 0, 0.5, 0.9, 0.99 and 0.999 c: aberration crowds it forward, Doppler turns it blue ahead and dark behind | aberration, Doppler, beaming |
| 9 | | Across the galaxy in a lifetime | SR Kit's Navigator map, flying the 1 g ride across the galaxy | hyperbolic motion |
| 10 | Infinity | Light that never catches you | A ship holding 1 g; light chasing it from behind; beyond c/g it chases for ever | Rindler horizon |
| 11 | | All of spacetime in a diamond | The same horizon picture, squeezed by arctan on the light coordinates until all of spacetime fits in a diamond; a slider sets the squeeze; i±, i⁰ and ℐ± appear | conformal compactification |
| 12 | | The whole ride in one diamond | SR Kit's chart of the 26,000 ly ride to the Galactic centre, flat, then morphing into Penrose scale; the ship flies to arrival | 19.8 years on board, 26,002 in the Galaxy |
| 13 | Energy | Mass is energy at rest | A particle sliding along its mass hyperbola in the energy–momentum plane; a photon on the light line | E² = (pc)² + (mc²)² |
| 14 | | Everything moves at the speed of light | Four-velocities of many particles, every tip on the same unit hyperbola | u·u = c² |
| 15 | | Credits | The sky again, at rest | |

The Infinity part grew from Tony's ask to show the Navigator's 2D spacetime diagram and its
Penrose scaling. The horizon slide moved there from the Journey, because the diamond explains it:
the horizon is the null line u = c/g, and the ship's worldline ends on future null infinity.

## Visual language

- **Dark, full-bleed, live.** Every scene is a canvas drawn live behind the slide's LaTeX
  (a TeXCast component placed *behind* the page). Motion never stops: photons bounce,
  stars drift, clocks tick, between steps as well as during them.
- **One colour per meaning, all talk long.** Light is amber, matter and ships cyan, home
  green, "now" magenta, invariants (hyperbolae, intervals) violet. Text is warm white;
  secondary text is a cool grey.
- **Light glows.** Light is drawn with additive blending and a soft glow; nothing else is,
  so the eye always finds the light first.
- **Light stays at 45°.** Every spacetime picture uses the same scale on both axes.
- **Text is LaTeX.** Titles, words and equations are typeset by TeXCast on translucent
  panels over the scene; derivations build one line per step.
- **Real numbers only.** Star positions, magnitudes and colours are SIMBAD's; every
  relativistic number on screen (Doppler, aberration, trip times, proper times) is
  computed by SR Kit's engine (`SRKit`, from `srkit-views.js`) in the browser.

## How it is built

- `showcase/showcase.tex`: the talk, one TeXCast deck. Style: `texcast-style-showcase.tex`
  (dark colours, type, title strip).
- `showcase/scenes.js`: the live scenes, as TeXCast components (`sc-sky`, `sc-clock`,
  `sc-spacetime`, ...). Each draws on a canvas, runs its own animation loop, and reads
  its parameters (speed, boost, which layers show) from TeXCast's tweens, so changes
  between steps are smooth. The PDF stills are drawn by the same code in headless Chrome.
- Needs from TeXCast: components drawn *behind* a slide's content (a generic, opt-in
  `behind` key), added to TeXCast for this deck.
