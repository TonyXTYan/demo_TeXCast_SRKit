# The elliptical orbit of the live version

The film ends with the Blue ship at rest, 180 km from the centre of the neutron star. The recording stops there. The live version goes on: the ship turns, fires, and coasts around the star on an ellipse. [`orbit.js`](orbit.js) has the motion, [`view.js`](view.js) the clocks and [`optical.js`](optical.js) the view.

## What is worked out and what is drawn

The orbit is the free motion of a small body in the Schwarzschild field of a star of 1.4 solar masses, the one that [bends the light](LENS.md). The ride before it is worked out in flat spacetime, without the star's pull. Two steps between them are drawing:

- **Parking.** At 180 km the star pulls with about 590 million g. A ship that thrusts at g = 9.81 m/s² can hold no closer than √(GM/g) ≈ 4.4 million km. From rest at that distance no star of 12 km would be visible.
- **Insertion.** Free motion on this ellipse needs 0.086 c at its far point. The ship gets it in 3.6 ms, at about 730 million g sideways. The page shows that number while the engine fires. A 1 g engine can't do it, however long the approach. Far from the star its orbital energy per mass is at least −GM/r, and this ellipse needs −GM/(260 km). The difference has to go within 260 km of the star.

Tides, spin, magnetic fields and the ship's size are left out. The ship and its light clock are not to scale.

## The ellipse

With M = GM★/c² = 2.067275 km, the far point r₂ = 180 km and the near point r₁ = 80 km, put e = (r₂ − r₁)/(r₂ + r₁) and p = 2r₁r₂/[M(r₁ + r₂)]. Then

    r = pM/(1 + e cos χ)
    E² = [(p − 2)² − 4e²]/[p(p − 3 − e²)]
    L/M = p/√(p − 3 − e²)
    dφ/dχ = √[p/(p − 6 − 2e cos χ)]
    d(cτ)/dχ = (r²/L) dφ/dχ,   dt/dτ = E/(1 − 2M/r).

| Quantity | Value |
| --- | ---: |
| e | 0.3846 |
| p | 53.58 |
| Speed at the far point, for an observer at rest there | 0.0863 c |
| Speed at the near point | 0.1914 c |
| One turn, far point to far point, aboard | 22.18 ms |
| The same by a distant clock | 22.73 ms |
| Turn of the ellipse each time | 22.04° |

Kepler's law gives 21.61 ms, and the weak-field formula 6π/p gives 20.16° for the turn.

## Time

One turn takes 16 s on screen, so a screen second is 1.386 ms aboard, about 720 times slower than life. During the first 2.8 s the rate falls smoothly from 1 s to that. The ship turns by 90° meanwhile. Then it fires for 2.6 screen seconds at a fixed distance, and its rapidity grows evenly. After that the rate is constant. The label on screen gives it at every moment. Earth's clock adds the coordinate time of the orbit to the flat trip.

## The view

The camera moves with the ship and keeps the star at the same place on screen, 44.7° to the right of its axis. The sky at each instant is the bent sky of an observer at rest at the ship's place, aberrated by the ship's velocity there. The star's limb and markings go through the same two steps. The small diagram shows the orbit from above, to scale with the star.

## Checks

`check-orbit.cjs` compares

- radius, speed, time and angle with a 75-digit fixture from `make-oracle.py`, which integrates the radial equation a different way, on three ellipses, to 2 parts in 10¹⁵,
- three turns with a Runge-Kutta integration of the second-order geodesic equations, to 10⁻⁹ km and 10⁻¹⁰ rad,
- the live clock's rate with its reading, and the continuity of place, speed and time through turn and burn,
- the numbers of g and the nearest place where 1 g holds with their formulas.

Give it GRKit's Wasm to compare with GRKit's own geodesics as well. `check-projection.cjs` checks the view in orbit with SRKit's own boost.

The orbit module comes from an earlier revision of this film, `f491c27`, which had a longer orbit from one astronomical unit. Code MIT, text CC BY 4.0.
