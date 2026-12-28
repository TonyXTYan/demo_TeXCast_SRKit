# The Milky Way along the flight path

Contains information from the SIMBAD database, operated at CDS, Strasbourg, France, which is made available under the ODbL.

The star field uses **72,395 catalogue rows**. It combines 9,715 bright or nearby stars from [Relativistic Navigator](https://github.com/TonyXTYan/demo_SRKit_Navigator/tree/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4) and 62,680 OGLE Mira variables. This counts source records. The two catalogues have no comprehensive cross-match here, and some components of double stars share rounded coordinates. The film makes no claim to a census of the Galaxy.

## A moving viewpoint

The Sun is the coordinate origin. The X axis points at SGR 1806−20. Its J2000 position in the [McGill magnetar catalogue](https://arxiv.org/html/1309.4167v3) is 18h08m39.337s, −20°24′39.85″. This gives Galactic longitude ℓ₀ = 9.995920219° and latitude b₀ = −0.241943574°. Y points along increasing longitude at the target. Z points along increasing latitude. The nominal distance to the centre is 8,700 pc from [Bibby et al. (2008)](https://arxiv.org/abs/0802.0815). For Galactic longitude ℓ, latitude b and heliocentric distance d in light-years, the rotation is

    u = cos b cos(ℓ − ℓ₀)
    X = d (cos b₀ u + sin b₀ sin b)
    Y = d cos b sin(ℓ − ℓ₀)
    Z = d (−sin b₀ u + cos b₀ sin b).

For a travelling observer at (x,0,0), normalize (X−x, −Z, Y) to obtain the direction in forward, down and left axes. The changing offset X−x gives parallax during the flight. SRKit aberrates the directions using the instantaneous rapidity. The camera then projects the sky. This follows the observer subtraction in [Navigator’s CPU and GPU renderers](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/src/navigator-core.js). Navigator also has a procedural galaxy model. This film uses catalogue coordinates for the stars and the distribution of the selected Miras for the band.

The **Milky Way band** visualizes smoothed angular counts. A bright patch identifies a concentration of selected stars in that direction. Exposure and the colour scale are illustrative. The dark lane can arise from survey coverage, extinction or selection effects. There is no separate model of dust, gas, background emission or calibrated optical surface brightness. At arrival the [gravity map](LENS.md) bends the band and individual star directions together; the [actual orbit](ORBIT.md) supplies radius, azimuth and local observer velocity.

For each new position along the flight, `sky.js` places the selected Mira directions on a spherical grid in the Galactic rest frame and corrects for cell area. It smooths across three nominal angular scales, compresses the range of counts and samples by tracing image directions back through the camera projection and inverse aberration. The exposure adapts to the count distribution. In the orbital continuation the lookup uses the signed gravitational ray map and the inverse local moving-observer boost, easing from the three-scale estimate to a subdued narrow-angular count layer (0.62-degree nominal smoothing only). Individual catalogue points remain forward-projected, without a density blur or motion trail. Distant directions there use the nominal stellar centre as the local origin. The nearest selected Mira lies about 149 pc from that point at the tabulated distances, making the displacement of a camera within 1 au negligible on the display.

Individual points use the forward ray calculation. Mira magnitude at observer distance r is represented by I + 5 log₁₀(r/d), using the same units for r and d. Marker colour, diameter and weighting help distinguish individual stars and image branches. Angular smoothing applies to the count distribution within each view. It does not average a star’s path over time.

The calculation holds the stellar positions and nominal magnitudes fixed. Motions, variable-star phases, stellar evolution over the thousands of years in Earth’s frame, changes in extinction and the observer’s instrument response are outside its scope. The apparent sky at the destination depends strongly on both the target distance and the inferred distances to individual stars.

## Navigator and SIMBAD

[Navigator’s selection code](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/src/build_stars.py) selects entries with V ≤ 6.5 and positive parallax, plus a second query for parallaxes ≥ 65.2 mas. It excludes nonstellar entries and filters duplicate system records. Magnitude uses V where available and otherwise G or R. B−V is estimated from spectral type when missing and clipped by the source builder.

All 9,715 entries from the pinned table are included. Of these, 8,607 have magnitude ≤ 6.5 and 1,108 fainter entries are within 50 ly. Values span −1.46 to 24.12. The source builder rounds longitude and latitude to 0.01° and inverse-parallax distance to four significant figures. Five pairs share the same rounded longitude, latitude and distance. The extract has no individual parallax uncertainties. Inverse parallaxes can be particularly uncertain for distant stars.

The first 9,715 `Galaxy` rows store X, Y, Z in light-years, a magnitude and B−V. These are derived from [SIMBAD](https://simbad.cds.unistra.fr/simbad/) at CDS, Strasbourg, France (Wenger et al. 2000, A&AS 143, 9). [Navigator’s terms](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/STAR-DATA.md) place the data under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep the SIMBAD notice above with public displays and offer the derived database and its transformation under ODbL without technical restrictions. The movie is a produced work. Navigator also credits the [IAU Working Group on Star Names](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt) under Creative Commons Attribution. This extract omits names. Navigator’s [MIT code licence](https://github.com/TonyXTYan/demo_SRKit_Navigator/blob/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/LICENSE) is separate from the catalogue licence.

## OGLE and distance selection

The variable stars come from Patryk Iwanek et al., [*A Three-dimensional Map of the Milky Way Using 66,000 Mira Variable Stars*](https://doi.org/10.3847/1538-4365/acad7a), ApJS 264, 20 (2023), Table 1. Credit the OGLE project, University of Warsaw. The [authors’ data release](https://doi.org/10.5281/zenodo.7472598) lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [dataset rights metadata](https://api.datacite.org/dois/10.5281/zenodo.7472598). This derivative filters the table, rotates its positions, changes distance units, selects magnitude fields and renders projected points and density. Keep the credit, source, licence and description of changes with the work.

Select rows with d > 0 and 0 < σ_d < 0.15 d, using the authors’ distance estimate and formal uncertainty. Of 65,981 original rows, 62,680 pass. There is no further magnitude cut for the density map. Mean I ranges from 9.921 to 20.890. The median reported fractional uncertainty is about 6.48%. Formal precision does not establish Galactic membership. Thirty selected distances exceed 30 kpc, including four beyond 50 kpc. The longest is 309.77 kpc. The sample retains these outliers under the stated uniform cut.

The `Milky.xyz` array uses consecutive groups of X, Y, Z in light-years and mean I. The source order is preserved after filtering. The first three entries of a group give the full position, so the observer can travel through the sample. OGLE covers selected disk and bulge fields as seen from Earth. Coverage changes dramatically as the observer approaches the nominal magnetar position.

### Auxiliary selection

`galaxy.py` also preserves a smaller OGLE selection in `Galaxy` for compatibility and independent checks. These are subsets of the same Miras. They contribute no additional rows to the total above. Counting from zero, rows 9,715–10,964 contain 1,250 positive-V sources at least 1 ly beyond the nominal target along X. Rows 10,965–15,060 contain 4,096 entries lacking V, with 10 ≤ I ≤ 19 and distances of 1–30 kpc. The converter selects successive brightness ranks within equal-solid-angle cells. In the I subset its display proxy I + 5.711 uses the median V−I of entries with both magnitudes. Keep this proxy distinct from measured V. `check-galaxy.py` reports coverage of this smaller table.

## Angular coverage of the full sample

These counts use the input coordinates before aberration, lensing, brightness filtering or framing. “Forward” means positive displacement along X. To reproduce the cells, divide the direction cosine along X and the azimuth atan2(Z,Y) into 16 × 32 equal intervals, or 8 × 16 for the coarser grid. Each cell has equal solid angle. One occupied cell may contain many catalogue entries.

| Observer location | Rear | Forward | Cells out of 128 | Cells out of 512 |
| --- | ---: | ---: | ---: | ---: |
| Sun | 5,526 | 66,869 | 128 | 512 |
| Halfway along X | 19,971 | 52,424 | 127 | 464 |
| Nominal target | 52,245 | 20,150 | 128 | 502 |

## Reproduction

Use Python 3, NumPy and Node.js in the `intro` directory. The two inputs are pinned by SHA-256.

```text
380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e  stars.json
293eab845998412e67cecdd5a4f6da4bf95683615c9a15650abc2bda79b57a29  miras.txt
```

```sh
curl -fL https://raw.githubusercontent.com/TonyXTYan/demo_SRKit_Navigator/38ed45894b5bae9ac892215fe1f9cecbafc0c7e4/src/stars.json -o stars.json
curl -fL https://www.astrouw.edu.pl/ogle/ogle4/MILKY_WAY_3D_MAP/Iwanek2023_Table1_GalMirasDist.txt -o miras.txt
python3 galaxy.py stars.json miras.txt
python3 make-miras.py miras.txt
python3 check-galaxy.py stars.json miras.txt
node check-3d.cjs stars.json miras.txt
```

For offline checks against the bundled arrays, run `python3 check-galaxy.py` and `node check-3d.cjs` without input paths. The latter checks all 72,395 rows at seven fractions of Blue’s elapsed time. It compares 506,765 directions and Doppler factors with an independent rapidity calculation. Across the Mira sample, the median change in direction between launch and arrival from displacement alone is about 86.36°.

In the interactive edition, **How it works → Save the sky catalogue** exports the two samples with separate licence information in `SRKit-sky.json`.
