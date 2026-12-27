# The clock that went to Proxima

A silent 34-second continuous shot with a perspective flight through a synthetic sky. The original scene follows one pair of mirrors from a train into a spacecraft. A single TeXCast component draws the entire view from one linear time parameter. The two PDF pages are its opening and ending states. No audio, external images or video edits.

Based on demo_TeXCast_SRKit f3ebed2b0eb49c375c991cc4294e62c7202fb9e1, with the existing TeXCast pin b253f0e6ea4f94a457e3460a4bcb55aa1086287d. The pacing reference was GRKit site/intro/apple.js and its rendered apple and ants film. All vehicle and clock drawings are original.

## Reproduce from the repository root

Use Node, pdfLaTeX, latexmk, Latin Modern, rsvg-convert, Chrome and FFmpeg.

```sh
git submodule update --init vendor/TeXCast
node intro/check.mjs path/to/built/srkit.js
node intro/render.mjs
sh vendor/TeXCast/tools/texcast -e pdflatex -S -H intro/intro.tex
node vendor/TeXCast/tools/html/film.js intro/build/intro.html intro/build/SRKit-Flight.mp4 steps=proxima.1-2 hold=0 fps=30 width=1280
ffmpeg -ss 33.8 -i intro/build/SRKit-Flight.mp4 -frames:v 1 -q:v 2 intro/build/proxima.jpg
```

The optional render.mjs validates 1,020 SVG frames and writes a vector poster. The movie comes directly from native film.js, including its two setup frames. The review build used Chrome for Testing headless shell 159.0.8154.112 and a local Inkscape adapter to convert the two PDF stills where rsvg-convert was unavailable.

## Physics

The checked physics.js fixture comes from the V46 SRKit review JS/Wasm bundle, SHA-256 da1c475fa243b4f551642f90c6b980ab126d48793484d28e2f3b40aad55224a9. Regenerate with the same check command plus --write. The verifier compares the scene's actual flight function with 501 samples of SRKit.Worldline built from plan.line, analytic motion and trip.flipBurn. It checks both endpoints, midpoint speed, reflection geometry and shoot.lightDirection.

A platform tick spans 120 drawing units in 1.2 seconds. At 0.6 c a train tick spans 90 across and 120 vertically in 1.5 seconds. Both rays cover 100 units per second. The six-second interval begins at film time 4. A tick is one mirror crossing. The camera follows part of the train motion.

From 17 to 30 seconds, screen time advances uniformly in ship proper time. The lower readout gives distance remaining in the endpoint frame and speed. The vehicle and celestial bodies are enlarged for legibility. The ideal 1 g proper acceleration changes sign at half distance. The orientation and plume illustrate the turn, with no finite burn dynamics in the model. See transcript.md for the viewing description and scope.

Code MIT. Text CC BY 4.0.

## Camera and sky

The orbit moves from elevation to a three-quarter view and then directly behind the ship. Mesh rings, wings, fins and engine bells use projected 3D vertices. The camera pushes through the wireframe into an instrument view. The mirrors stay legible on a facing mount. Two engines swivel as the field rolls gently through the midpoint. A pullback reveals the reversed nozzles and the star.

Navigator reference at 38ed45894b5bae9ac892215fe1f9cecbafc0c7e4, src/navigator-core.js. This scene uses an original deterministic field of 1,470 stationary points, with parallax from the computed worldline. Its special-relativistic aberration maps a direction cosine μ to (μ + β)/(1 + βμ), scaling the transverse components by 1/D where D = γ(1 + βμ). The verifier intercepts the actual scene vectors and checks them and D against SRKit.optics.aberrate across the exported frame grid, including short trail samples. It also checks the mounted clock and the camera angles frame by frame. Colour and brightness are illustrative. The star symbols, Proxima size, field guides and hull dimensions are artistic conventions. No star catalogue or Navigator artwork is embedded.
