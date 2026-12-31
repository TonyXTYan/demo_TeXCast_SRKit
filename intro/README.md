# Two clocks to SGR 1806−20

Follow the Blue ship from a comparison of two light clocks past the Violet ship and across the Milky Way. The journey takes 19.93 years on Blue’s clock and 28,377.54 years in Earth’s frame. The 39-second film is silent. Its pacing draws on the GRKit apple and ants film. The ships, light clocks and neutron star are original drawings.

## Watch and explore

Open **SRKit-Watch.html** in a browser for the recorded take and a live sandbox on pause. **SRKit-Gravity.html** runs the whole animation in TeXCast and contains no video. Press **Play film** or tap the scene. Pause at any instant to keep the displayed camera, light pulses and clock readings. The controls follow the stage of the trip.

| Moment | What to try |
| --- | --- |
| Two clocks, 10 s | Set the relative speed between 0.40 c and 0.97 c. Isolate a reference frame and change the elapsed time from alignment. Compare each ship’s measured length and tick count. |
| Camera turn, 14.6 s | Move through the turn. Follow the Violet ship’s change from a simultaneous measurement to the light that reaches Blue. |
| Overtake, 20.57 s, or braking, 23.5 s | Select 0.5–1.65 g and move through the recomputed trip by Blue’s elapsed time. Distance remaining and speed are measured in Earth’s frame. |
| Gravity, 36 s | Look from rest at another distance (62 km to 1 au) or azimuth (±180°), compare direct and secondary images, or inspect a ray from behind the camera. |
| Orbit, 51.3 s | The same, starting from the ship's place in its [elliptical orbit](ORBIT.md). Only the live version goes there. |

Choose **Star angles** while paused in flight. Drag the trip slider to compare the changing direction of one Mira variable relative to the local stationary axes with its direction as seen by Blue. The former changes through parallax, the latter also through aberration.

After the film ends, the live version goes on into an [elliptical orbit](ORBIT.md), slowed down about 720 times. Pause freezes the current events. Choose **Replay film** to start over. Seeking to the end by hand leaves the view still until you choose **Go into orbit**. Hiding the page pauses it.

**Reset edits** restores the paused instant. **Resume** restores that instant and continues the original take. Moving the film slider or choosing a bookmark clears edits and pauses at the selected time. With the scene focused, Space toggles playback, the left and right arrows step by 1/30 s, and Home and End jump to the first and last instants.

Choose **Enlarge film** for a closer look. Select **Sandbox** or press Escape to return. The scene starts paused. For reduced motion, use the bookmarks, the two-page PDF, the [visual transcript](transcript.md) or the arrival poster. Under **How it works**, **Save the stars of this moment** downloads the measured stars and those drawn at that point of the flight as JSON with their terms.

The HTML runs the TeXCast component locally. The recorded MP4 has a fixed timeline and no sandbox controls. With `?bare` in its address the HTML shows the scene alone, for a page that runs it small: SRKit's front page does. In a window narrower than 700 px it then draws the sky at half the resolution, which takes about half the time. In a wider one it times a few frames first and takes the finest of three resolutions that the computer keeps up with. See the [review guide](REVIEW.md) for a short caption and viewing instructions.

## Build the film

Use the `intro` directory in [demo_TeXCast_SRKit](https://github.com/TonyXTYan/demo_TeXCast_SRKit). This revision draws one map of the Milky Way in place of two star lists, on the film at `55ca5ae2cd3696a5b4b135a8884d92235f905631`. That one builds on the Magnetar review at `91518f37af94b96a1b6f558c107d6fb99f03d8c1`, Two Clocks at `32b2d702106f6e31fb03922a074e23e030a7cc55` and the earlier Proxima study at `f3ebed2b0eb49c375c991cc4294e62c7202fb9e1`. Use [TeXCast at `b253f0e6ea4f94a457e3460a4bcb55aa1086287d`](https://github.com/TonyXTYan/TeXCast/tree/b253f0e6ea4f94a457e3460a4bcb55aa1086287d).

Install Node.js, pdfLaTeX, Latin Modern, latexmk, rsvg-convert, FFmpeg, Python 3, NumPy and SciPy. The film needs no browser: `film.mjs` writes its frames from the component's own SVG, the one that the poster and the PDF use. TeXCast's `film.js` can film the deck in Chrome instead. `check-lab.mjs` works the controls in jsdom. `check-live.py` and `check-watch.py` do it in Chromium with Python Playwright, and haven't been run since the change to one map. From the repository root, initialize the submodule or put a checkout of the pinned revision in `vendor/TeXCast` if using an archive. The bundled star data and precomputed ray coefficients are sufficient to render offline.

```sh
git submodule update --init vendor/TeXCast
node intro/check-time.mjs
node intro/check-reception.mjs
node intro/check.mjs
python3 intro/check-magnetar.py
python3 intro/check-finite.py
python3 intro/check-lens.py
node intro/check-projection.cjs
node intro/check-camera.cjs
node intro/check-orbit.cjs
node intro/check-3d.cjs
python3 intro/check-map.py
out="$PWD/intro/build/release"
sh vendor/TeXCast/tools/texcast -e pdflatex -S -H -o "$out" intro/intro.tex
python3 intro/make-live.py "$out/intro.html"
cp "$out/intro.pdf" "$out/SRKit-Gravity.pdf"
for part in 0 1 2 3; do node intro/film.mjs "$out/frames" $part 4 & done; wait
ffmpeg -framerate 30 -i "$out/frames/%04d.png" -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p \
  -c:v libx264 -preset slow -crf 20 -tune animation -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart -an "$out/SRKit-Gravity.mp4"
ffmpeg -ss 36 -i "$out/SRKit-Gravity.mp4" -frames:v 1 "$out/SRKit-Arrival.png"
node intro/check-film.mjs "$out/SRKit-Gravity.mp4"
python3 intro/check-live.py "$out/SRKit-Gravity.html"
python3 intro/make-watch.py
python3 intro/check-watch.py
```

Set `CHROME` to a Chromium executable if needed. The bare `intro.html` contains the TeXCast slide and a single `time` track running from 0 to 39.3 s. `make-live.py` adds the sandbox around the same component for the interactive edition. The film advances by 1/30 s per frame, including setup and endpoint frames. Live playback depends on device performance. For smoother playback, the optional Watch file embeds the original silent MP4. The video element plays only during the unedited take. Each presented frame’s media timestamp gives the matching TeXCast instant. The camera, clock readings and optical projection switch to native drawing on pause. Scrubbing, edits and the entire live continuation use TeXCast. Browsers without video frame callbacks use native playback. To share one copy of the video in a private site folder, use `python3 intro/make-watch.py "$out/SRKit-Gravity.html" "$out/SRKit-Gravity.mp4" --linked` and keep the two files together under their original names. The [sky notes](GALAXY.md) and [light bending notes](LENS.md) explain how to regenerate the data.

## Reciprocal lengths and clocks

Blue is stationary relative to Earth. Violet coasts at β = 0.90 toward SGR 1806−20. The parallel lanes share one depth and are separated by 230 drawing units. Each camera projects its local simultaneous positions, with a 3,000-unit focal length and 0.70 pixels per drawing unit at the hulls. These are measurements in two inertial frames. A photograph of an extended ship would include light travel time across its hull and apparent rotation. These effects are excluded from the measuring diagrams.

Each local ruler spans the full 458-unit rest profile. In the other frame the ship measures L/γ = 0.435889894 L along its path, where γ = 1/√(1−β²) = 2.29415734. The transverse mirror spacing stays 120 units, or 84 pixels, in both views. A gold pulse completes a one-way crossing every 28 frames at rest during the comparison. Each camera traces the passing pulse on a diagonal of 120γ units in 28γ frames. The ratio of those two distances to the corresponding times is the same for both rays.

### Reading the four counters

The ships draw level in parallel lanes at film time 104/30 s. The mirror flashes at that alignment share a longitudinal position. They are separated only across the direction of flight, so both frames agree that the flashes are simultaneous. All four counters start at zero. The same two physical clocks are shown twice.

Each camera then advances by the same amount of **its own coordinate time**. After an interval s, the local clock has advanced s and the moving clock s/γ. In the lower view an Earth-fixed point with coordinate x has position x/γ − βcs relative to Violet. The corresponding Earth-frame time at Violet’s centre is γs. The scene uses that position for the lower sky, from the same map and through the same focal length as the upper one. The upper and lower panes therefore select different events on each ship after the alignment. No clock is reset when the lower view leaves.

Each count advances on completion of a one-way crossing. At 10 s the local clocks have finished seven. The moving clocks have advanced 7/γ ≈ 3.051 intervals, so each moving count reads three. The displayed integers count complete crossings. The time dilation factor remains γ ≈ 2.294.

| Camera | Blue | Violet |
| --- | ---: | ---: |
| Blue frame | 7 ticks | 3 ticks |
| Violet frame | 3 ticks | 7 ticks |

The verifier reads the four labels from the generated SVG, checks their order and singular or plural text, locates every reflection including those between video frames and compares the live ends of both diagonal trails with the moving pulses. Over the seven local intervals, the lower camera shows about 450.38 pixels of motion for Earth, 490.30 for the Moon and 529.20 for Blue. This difference comes from their respective depths.

The symbolic Earth and Moon share sunlight parallel to (−0.77, −0.52, −0.38). Projecting the plane of surface normals perpendicular to that light gives each spherical terminator. Its orientation and lit fraction use the local viewing direction. The lower measurement diagram contracts the entire body symbol along the direction of flight. Size, orbital spacing, craters and the lack of eclipses are illustrative.

## One timeline

The phase is always the clock’s own elapsed seconds divided by the 28/30 s mirror interval. The pulses already move before the alignment. That event defines the counter origin for both crews. No clock changes oscillation frequency during the flight.

Let s be screen seconds relative to alignment, B be Blue proper seconds, H be Earth time and V be Violet proper time relative to that event. The coasting worldline is x = 0.9 H and V = H/γ in light-seconds and seconds. The opening Blue view uses B = H = s. The Violet view independently samples V = s. The simultaneous reading of Blue in that view is s/γ. After the lower view slides away, the upper one continues uninterrupted.

A transition to an optical view would send the observed Violet clock backwards if the camera simply switched to an earlier emission event. Instead, between screen times 12.6 and 16.5 s, the upper view advances Blue by the developing light travel delay. Set k to the smoothstep of the fraction through that interval and ℓ to the transverse separation 230 × (28/30)/120 light-seconds. Then

    B = H = s + k √[(0.9 s)² + ℓ²].

The Violet centre event advances steadily at V = s/γ. At k = 1 that event is exactly on Blue’s past light cone. The intermediate view interpolates from a measurement diagram to optical reception. The lower pane is already out of frame. At 16.5 s Blue begins accelerating from rest, 24.898957 s after alignment on Earth's clock. A little camera movement remains. The coasting ship retains its 22.409061 light-second lead.

From ignition through arrival at 31.5 s, `view.js` integrates a positive rate of change of B. Adjacent quintic intervals share both the elapsed time and the rate at each knot. Their rates have zero slope at each internal knot. The initial rate equals the derivative of the expression above. The final rate is one, and both worldlines continue after the stop. The live orbit after 39.3 s has [its own slower rate](ORBIT.md). The playback label gives the instantaneous amount of local time per screen second. It refers to each local frame during the comparison and to Blue thereafter. The playback rate is independent of the relativistic clock ratio. The time compression relaxes briefly at the flyby. In the film this rate stays at or above one Blue second per screen second.

The green and cyan readouts count H and B from the same alignment, including the short prelaunch wait. These are calculated times. The green readout uses simultaneity in the endpoint frame. The right column pairs the simultaneous Violet reading with its earlier emitted reading. For the optical view, the solver also finds a separate retarded event for the moving photon between mirrors, using its transverse position at emission. This small delay is needed because the mirrors are separated by almost one light-second. The readout and pulse use the same underlying oscillator and worldline. When a 1/30 s shutter spans too much of a crossing to resolve, the pulse dissolves into its luminous path. The gold readout gives Blue crossings per screen second. This equals the playback rate in Blue seconds per screen second divided by 28/30 s per crossing. The unrounded phase keeps advancing. At low compression the pulse resolves again at its true phase. Years are rounded to two decimal places, so a short encounter may leave the displayed years unchanged.

`check-time.mjs` checks both sides of timing boundaries, including the time map knots and camera moves. It tests the proper and coordinate time derivatives, null signal derivative, continuous pulse phase, retarded reflection times and monotonicity at 34,001 samples. `check.mjs` checks all 1,179 animation intervals, the actual SVG labels, projection and light trajectories. It verifies both null paths after ignition, while keeping the simultaneous Violet event distinct from the visible one.

### Earth frame and Seen by Blue

During the flight, Earth and the coasting Violet ship occupy the left and right columns. **Earth frame** compares events simultaneous in the inertial frame of the endpoints. **Seen by Blue** reports the readings on the clocks at the events from which photons now reaching Blue were emitted. Blue’s local proper time occupies the centre. The displayed months (mo) are twelfths of a Julian year, each 30.4375 days. The signed proper acceleration occupies the lower centre. Positive points toward the destination. The change of sign reverses thrust while velocity remains continuous.

The departure clock sits at X = 0. Blue receives its light from coordinate time H − X/c. For the first leg this retarded reading, relative to ignition, is (1 − exp(−φ))/a in years. For the second leg subtract that quantity from the final value Hₑ − Xₑ/c relative to ignition. Evaluating with expm1 preserves precision at small rapidities. Violet’s emission event solves the moving-source light cone with the transverse separation included.

| Years after initial alignment at Blue’s stop | Earth frame | Seen by Blue |
| --- | ---: | ---: |
| Earth | 28,377.54 | 1.94 |
| Violet ship | 12,369.48 | 8.44 |
| Blue ship | 19.93 | 19.93 |

At rest after the burn, Blue and Earth each gain one second per second. The coasting Violet clock gains 1/γ ≈ 0.43589 seconds per Earth second on simultaneous slices. Light from Violet is still approaching Blue from astern, so its received reading gains about 4.35890 seconds per second at arrival. The model solves the light cone throughout. In the live orbit all clocks add its few milliseconds per screen second. The table reports rounded years and the seconds within each clock’s current minute. The origin remains the opening alignment. The star's pull changes neither the signals nor the travel times.

`node intro/check-reception.mjs` independently verifies the light travel times and five-clock continuation at 87,505 events across five parameter choices.

## The forward view

Violet appears beside Earth, passes the Moon and draws level with Blue at 3.47 s. The lower viewport slides away as a unit. The upper camera turns part of the way around the blue ship and changes from simultaneous measurements to a view formed by arriving light. The optical view is in place at ignition, which is seen from outside. Between 16.8 and 19.2 s the camera swings into the cockpit. With the camera looking along +X, the other lane lies to the left and slightly below. The camera holds that orientation throughout the pass. The same clock sits at the foot of the window. Between 26 and 28.4 s the camera swings out again, so that the last of the braking is also seen from outside.

The exhaust shows the direction of thrust: astern at +1 g, ahead at −1 g and none while coasting. Its length, width and glow are exaggerated drawing. No propellant, exhaust speed or flux is modelled, and the exhaust plays no part in the ship's motion.

At launch Violet has a 22.409-light-second head start. Let h be this lead in light-years and t the Earth time in years after launch. The Earth-frame separation is g = h + 0.9t − x(t). In Blue’s momentary rest frame the simultaneous separation is g′ = g / [γBlue(1 − 0.9βBlue)]. Violet’s relative speed b is (0.9 − βBlue)/(1 − 0.9βBlue). Write Γ = 1/√(1−b²). The position of a fixed hull point (ξ,η,ζ) at Blue’s observation time in that frame is

    x = g′ + ξ/Γ,    y = lane offset + η,    z = ζ.

Here all lengths have been converted to the same units. To draw what the observer receives at that instant, the component traces each point of the coasting hull back along its own worldline. In units with c = 1, the past light cone gives

    R = (√[x² + (1−b²)(y²+z²)] − b x) / (1−b²)
    direction = (x − bR, y, z) / R.

The hull and the stars use the same forward projection. The component samples additional points along the wing spars to resolve curvature as Violet passes very close by. The instrumental colours are symbolic. This is a transparent scientific drawing. Hull occlusion, reflectance and a full radiometric or spectral rendering of the spacecraft are outside the model. The large ship dimensions, transverse separation and mirror transit interval share the opening illustration’s scale. Very small distant images fade below the display resolution.

As the ships draw level, b is about −0.90. Violet’s centre is still seen ahead and the apparent hull changes shape across the field of view. For direction cosine nₓ the local derivative of the emission position along the flight axis with respect to ξ is 1/[Γ(1 + b nₓ)]. Near the centre at alignment that derivative is about 2.29. The projected shape also depends on perspective. The simultaneous length at the same instant is still only about 0.436 L. The two effects answer different questions.

The verifier independently bisects the light-cone equation in Earth coordinates for seven points in 130 frames and then uses SRKit to boost each arriving ray into Blue’s frame. The check compares those directions against the direct calculation. The checker separately verifies the encounter against the accelerating worldline and rapidity atanh(0.9) + acosh(γ(1 + ah)). Speeds match at 18.5751 s. The second meeting occurs **20.57 s** into the shot, 9.177308 Earth years or 2.852323 Blue years after launch. Blue has covered 8.259578 ly and reached 0.994475 c.

## Flight model

`srkit.js` is the bundled SRKit 0.3.0 ABI 5 V46 review build. Its SHA-256 is `da1c475fa243b4f551642f90c6b980ab126d48793484d28e2f3b40aad55224a9`. The embedded Wasm SHA-256 is `c494cb14d3c77a2df7fa57343dbbfa19b08c0224c938f05ca02fcb576fed2dab`. The scene calls `plan.line` and `Worldline.atTau`. The verifier independently checks `trip.flipBurn`, closed-form hyperbolic motion, 501 samples, the light direction from `shoot.lightDirection`, the two cameras, sky transformations and all 1,179 animation intervals.

[Bibby et al. (2008)](https://arxiv.org/abs/0802.0815) estimate the distance to the host cluster of SGR 1806−20 as 8.7 kpc, with a range of 7.2 to 10.5 kpc. The nominal distance to the centre is 28,375.60486 ly. Set the stop 180 km short of that position. The ideal journey spans 28,375.604861357 ly. This calculation assumes stationary endpoints and flat spacetime. It leaves out the star's pull, the practicality of propulsion and a safe approach. Near a star of 1.4 solar masses a ship that thrusts at g can hold no closer than √(GM/g) ≈ 4.4 million km, and at 180 km the pull is about 590 million g. So parking beside the star is part of the drawing and not a claim about a 1 g engine. It gives distance remaining to the stopping point and speed in the Earth frame.

Blue starts at rest. At constant proper acceleration +1 g, γ reaches 1 + aD/2 in units with c = 1. At halfway, film time 23.5 s, thrust changes to −1 g. This ideal instantaneous reversal of the acceleration preserves continuous velocity and brings the ship to rest. The components use the short time-reversed SRKit arc late in the braking leg to preserve accuracy within metres of arrival. At the midpoint γ ≈ 14,647.0014, β ≈ 0.999999997669 and the forward frequency factor exp(φ) ≈ 29,294.00279.

| Assumed distance to centre | Earth years from ignition | Blue years from ignition |
| --- | ---: | ---: |
| 7.2 kpc | 23,485.20 | 19.5601 |
| 8.7 kpc | 28,377.54 | 19.9267 |
| 10.5 kpc | 34,248.36 | 20.2911 |

For the adopted distance the two times are 28,377.542225378 and 19.926736730 years. These digits permit numerical comparison of implementations. The distance uncertainty is much larger than the numerical error. The short prelaunch wait makes no difference at the displayed year precision.

## The outside view

Two effects move the stars. **Parallax** comes from subtracting the observer’s position from each star’s three-dimensional position before normalizing. Near and distant sources shift by different angles. **Aberration** changes each direction further according to the observer’s velocity. For a source at forward direction cosine μ in Earth’s frame, SRKit gives the frequency factor D = γ(1 + βμ), a new forward cosine (μ + β)/(1 + βμ) and transverse components divided by D. `optics.aberrateMany` transforms the rays of all the stars drawn. A star's light combines its absolute magnitude, inverse-square distance, dust and the point-source factor D² of `optics.searchlight`. The phase of Blue’s clock and the position and rapidity used for this view all come from the same worldline.

Every scene draws [one map of the Milky Way](GALAXY.md): real stars where Earth can see them, a model of the Galaxy for the rest, and the light of all the fainter stars as a faint glow, turned down to 3%. The opening looks along the faint part of the band, with one sky behind both ships, and the band's bright part comes into view during the camera turn. The camera has no zoom during the flight. From 13.3 s on its focal length stays at 702 px, so a star at an angle θ from the flight axis in the Galaxy's frame appears 2 × 702 × tan(θ/2) × e^(−φ) px from the centre, where φ is Blue's rapidity. At peak speed that puts nearly the whole sky inside a disc smaller than the drawn destination star. Every change in its size on screen is aberration, and `check-camera.cjs` checks this against SRKit's own aberration. At the end the star grows because the ship gets there. The restrained palette, marker sizes and exposure are illustrative. Each stellar point uses its instantaneous position without a motion trail. At peak speed much of the shifted light would lie outside the visible band. [What is measured and what is modelled](GALAXY.md) matters especially when viewing the sky thousands of parsecs from Earth, where every star drawn is a model star.

At 31.5 s Blue stops beside the neutron star, 180 km from its centre, and the title **SRKit with gravity** comes in. The film rests there at one second a second until the star has turned once, in its measured 7.7703 s, and ends at 39.3 s. From 28.75 s the light goes through the [Schwarzschild calculation](LENS.md) for an observer at the ship's distance from an illustrative 1.4-solar-mass, 12 km star, and then through the aberration of the ship's own speed. The star's radius on screen follows from the distance left alone. The camera only rolls by 16° and settles. Ship, star, background points and the Galactic band share one stereographic projection. The ship and its light clock are not to scale with the star.

The live version goes on from there into an [elliptical orbit](ORBIT.md) between 80 and 180 km from the centre.

## Credits

Contains information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made available under the ODbL. Keep this notice and access to the derived data with public displays. OGLE project, University of Warsaw, [Iwanek et al. (2023), Table 1](https://doi.org/10.5281/zenodo.7472598), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Miras check the map's shape, and one of them is the example star of the sandbox. See [GALAXY.md](GALAXY.md) for the full data terms and [Navigator](https://github.com/TonyXTYan/demo_SRKit_Navigator/tree/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4) for the reference renderer.

This work uses [SRKit](https://github.com/TonyXTYan/SRKit), [GRKit](https://github.com/TonyXTYan/GRKit/tree/72eb4771d8b1689bc2a89bcca076a0595140350f) and [TeXCast](https://github.com/TonyXTYan/TeXCast). Original code is MIT, text CC BY 4.0. The bundled SRKit engine retains its [licence](SRKit-LICENSE). TeXCast uses the [LaTeX Project Public License 1.3c](https://github.com/TonyXTYan/TeXCast/blob/b253f0e6ea4f94a457e3460a4bcb55aa1086287d/LICENSE).
