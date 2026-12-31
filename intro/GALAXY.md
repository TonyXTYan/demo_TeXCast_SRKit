# One map of the Milky Way

Contains information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made available under the ODbL.

Every scene draws the same map: both panes of the opening, the turn around the ship, the flight and the arrival, in the film and in the live version. [`map.js`](map.js) holds it and [`sky.js`](sky.js) draws it. At each point of the flight the map gives

- **the brightest stars**, about 28,000 of them, each at a fixed place in space, and
- **the glow**, the light of all the fainter stars, added up along each line of sight.

## Why the earlier film showed two

It drew two lists of real stars in two ways. One was the 9,715 stars that are bright or near as seen from Earth. They surround the Sun on all sides, so at speed they gathered ahead into a round cloud. The other was 62,680 Mira variables from the OGLE survey. They lie along the disc, but only where the survey looked, which leaves out the northern part of the disc and most of the dusty middle plane. At speed they became a thin streak on one side. Each list had its own exposure and colours, and 1 in 13 of the brightest stars of the first list also had a cross. The dark lane at the destination was the gap in the survey as seen from Earth.

Both lists are real, and neither is a map of the Galaxy. Each shows what can be seen from Earth. A film that leaves Earth needs the stars that Earth can't see.

## How the map is built

**Measured.** 9,715 stars from the [Relativistic Navigator](https://github.com/TonyXTYan/demo_SRKit_Navigator/tree/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4): the 8,607 with V ≤ 6.5, which is what the eye sees from Earth, and 1,108 fainter ones within 50 light-years.

**Modelled.** Every star that this leaves out. A model star is dropped if Earth would see it at V ≤ 6.5 or if it is within 50 light-years, because the measured list answers for those. So no star is there twice, and from Earth the naked-eye sky is the real one. The model has

| Part | Source |
| --- | --- |
| Thin disc, 2.6 kpc long and 0.3 kpc high, with four faint arms. Young stars at 0.1 kpc | the Navigator's galaxy |
| Thick disc, 2.0 and 0.9 kpc, with 3.7% of the local light | the Navigator's galaxy, [Flynn et al. (2006)](https://arxiv.org/abs/astro-ph/0608193), Table 5 |
| Bar, 1.5 × 0.6 × 0.4 kpc, 27° from the line to the Sun, 1.5 × 10¹⁰ solar masses at 3 solar masses per solar luminosity | the Navigator's galaxy |
| How many stars of each brightness | [Bahcall and Soneira (1980)](https://adsabs.harvard.edu/pdf/1980ApJS...44...73B), equation 1, and their share of giants |
| Dust, 0.7 mag/kpc in V near the Sun, 125 pc high | the usual local value, and [Marshall et al. (2006)](https://arxiv.org/abs/astro-ph/0604427) |
| Dust, 2.80 kpc long | set by the extinction measured to the destination, A_K = 3.0 ± 0.3 ([Bibby et al. 2008](https://arxiv.org/abs/0802.0815)) |
| Temperatures and V − H colours | rounded from standard tables of spectral types |

The Galactic halo, about 1% of the starlight, is left out. So are single clouds, clusters and nebulae: the glow is smooth where the real one is patchy.

A model star is drawn from a random number that depends only on the cell of space that holds it. The same star therefore comes back at the same place, brightness and colour from every viewpoint, whichever way the film is played.

**The limit.** Near the Sun the map draws every star brighter than H = 4.5. Towards the centre stars crowd, so the limit rises to keep their number the same, as an exposure would. [`make-limits.cjs`](make-limits.cjs) computes it. What falls below the limit goes into the glow, so no light is lost or counted twice.

**Infrared.** The map is an illustrative brightness model based on the H band, 1.65 µm. It shows what a camera in that band would roughly record, and at speed it is not exact photometry. In visible light the dust hides most of the way: there are about 26 magnitudes of it to the destination, and from there the whole sky would be an even brown. At 1.65 µm it is 4.5 magnitudes. A moving camera records light that left its star at D times that wavelength, with D the Doppler factor, so ahead of a fast ship the dust fades away.

## Why it looks as it does

- **From Earth** it is the band that infrared surveys show, brightest at the bar, with a thin dusty lane. The opening looks sideways at l ≈ 100°, along the band's faint part. One sky lies behind both of its panes, the one that the camera sees. The camera stays with Blue. The panes are measurement diagrams, not views: Violet, at 0.9 c, would see these stars aberrated.
- **At speed** aberration gathers the whole sky into the forward cone. Stars all round the Sun make its round outer part and the disc makes the bright line across it. The faint stars fill the space between, so it is one sky.
- **At arrival** the ship is 1.6 kpc from the centre, inside the disc and beside the bar. The band goes all the way round, bright on the bar's side.

## Measured, modelled and drawn

| Ship at | Stars drawn | Of them measured |
| --- | ---: | ---: |
| Earth | 28,334 | 4,863 |
| 300 ly | 28,174 | 4,019 |
| 5,000 ly | 28,396 | 167 |
| 14,000 ly, about halfway | 27,963 | 10 |
| SGR 1806−20 | 28,272 | 0 |

At the destination every star is a model star. The view there is a likely one, not a record of single stars.

For 15 measured stars the parallax is so small that its inverse would make them brighter than any known star. The map brings them in along their measured directions to M_V = −8.5. Their directions and magnitudes from Earth don't change. The table of measured stars keeps the original distances.

## Checks

[`check-map.py`](check-map.py) works the model out again in SciPy, from this page and not from the code, and compares it with measurements that it wasn't fitted to.

| Quantity | Model | Measured |
| --- | ---: | ---: |
| Stars with V ≤ 6.5 from Earth | 11,740 | 8,607 |
| Starlight near the Sun, solar V units per cubic parsec | 0.062 | 0.056 |
| The same through the disc, per square parsec | 30 | 24.4 |
| Median distance of old stars at l = −10° and +10° | 9.2 and 8.4 kpc | 9.3 and 7.2 kpc, the Miras |

So the model has about a third too many stars that Earth could see. The map doesn't draw those: there it uses the measured ones. The number of model stars drawn agrees with the integral to 2%, and the glow to 10%, at six points of the flight. The Miras are nearer at positive longitudes, on the same side as the bar's near end in the model.

[`check-3d.cjs`](check-3d.cjs) compares SRKit's aberration and Doppler factor with a second closed form for each star drawn at seven points of the trip. It also checks that a star seen from two places is the same star, that none goes missing, that none is both measured and modelled, and that every measured star has its catalogue magnitude and direction from Earth. [`check-camera.cjs`](check-camera.cjs) and [`check-projection.cjs`](check-projection.cjs) check the camera and the bent light.

## A moving viewpoint

The Sun is the coordinate origin. The X axis points at SGR 1806−20. Its J2000 position in the [McGill magnetar catalogue](https://arxiv.org/html/1309.4167v3) is 18h08m39.337s, −20°24′39.85″. This gives Galactic longitude ℓ₀ = 9.995920219° and latitude b₀ = −0.241943574°. Y points along increasing longitude at the target. Z points along increasing latitude. The nominal distance to the centre is 8,700 pc from [Bibby et al. (2008)](https://arxiv.org/abs/0802.0815). For Galactic longitude ℓ, latitude b and heliocentric distance d in light-years, the rotation is

    u = cos b cos(ℓ − ℓ₀)
    X = d (cos b₀ u + sin b₀ sin b)
    Y = d cos b sin(ℓ − ℓ₀)
    Z = d (−sin b₀ u + cos b₀ sin b).

For a travelling observer at (x,0,0), normalize (X−x, −Z, Y) to obtain the direction in forward, down and left axes. The changing offset X−x gives parallax during the flight. SRKit aberrates the directions using the instantaneous rapidity. A star's light changes by D², and the glow's surface brightness by D⁴. The camera then projects both.

**One exposure and one curve** serve stars and glow. The exposure follows the brightness of the glow in the frame, so it doesn't depend on what was shown before. The curve is logarithmic. Hue stands for the temperature of a star times D, on a restrained palette. Dust reddens it slightly. The faintest light turns bluish and the strongest white. In the close-up, second images made by gravity are gold, or cyan when their star is behind the camera. The sky is darker behind the lettering.

**The glow is turned down** to 3% of its strength against the stars, as a choice of style, so that single stars carry the picture. `GLOW` in `sky.js` sets it, and 1 would show all the light. The checks of the map test the glow before this factor.

Around the middle of the flight the ship passes up to about 1,600 light-years between two frames of the film, so for half a second each frame shows other near stars. The band and the glow change smoothly.

The calculation holds the stars fixed. Their motions, variability and evolution over the thousands of years in Earth's frame are outside its scope. The view at the destination depends on the adopted distance and on the model.

## Data and terms

The 9,715 rows of `Galaxy` in [`galaxy.js`](galaxy.js) store X, Y, Z in light-years, a magnitude and B−V. [Navigator’s selection code](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/src/build_stars.py) takes entries with V ≤ 6.5 and positive parallax, plus a second query for parallaxes ≥ 65.2 mas, leaves out what isn't a star and filters duplicate records. Magnitude uses V where available and otherwise G or R. B−V is estimated from spectral type when missing. Longitude and latitude are rounded to 0.01° and distance to four significant figures. The extract has no single parallax uncertainties.

They are derived from [SIMBAD](https://simbad.cds.unistra.fr/simbad/) at CDS, Strasbourg, France (Wenger et al. 2000, A&AS 143, 9). [Navigator’s terms](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/STAR-DATA.md) place the data under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep the SIMBAD notice above with public displays and offer the derived database and its transformation under ODbL without technical restrictions. The movie is a produced work. Navigator also credits the [IAU Working Group on Star Names](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt) under Creative Commons Attribution. This extract omits names. Navigator’s [MIT code licence](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/LICENSE) is separate from the catalogue licence.

The Miras are no longer drawn. They check the model, and one of them, OGLE-BLG-LPV-221456, is the example star of the sandbox. They come from Patryk Iwanek et al., [*A Three-dimensional Map of the Milky Way Using 66,000 Mira Variable Stars*](https://doi.org/10.3847/1538-4365/acad7a), ApJS 264, 20 (2023), Table 1. Credit the OGLE project, University of Warsaw. The [authors’ data release](https://doi.org/10.5281/zenodo.7472598) lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The check selects rows with 0 < σ_d < 0.15 d and rotates their positions.

## Reproduction

Use Python 3 with NumPy and SciPy, and Node.js, in this directory. The table of stars is pinned by SHA-256, `380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e`.

```sh
curl -fL https://raw.githubusercontent.com/TonyXTYan/demo_SRKit_Navigator/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/src/stars.json -o stars.json
python3 galaxy.py stars.json
python3 check-galaxy.py stars.json
node make-limits.cjs --check
node check-3d.cjs
git show 55ca5ae:intro/miras.js > miras.js   # the Miras, from the earlier film
python3 check-map.py miras.js
```

In the interactive edition, **How it works → Save the stars of this moment** exports the measured table and the stars drawn at that point of the flight in `SRKit-sky.json`.
