# Gravity corrections around SGR 1806−20

The SRKit trajectory ends at rest one astronomical unit from the neutron star’s centre. The arrival shot continues smoothly into a **local optical illustration**. A foreground model ship carries the running Blue clock. The virtual camera samples the sky in the local frame of a different static observer at each position. These observers have zero orbital velocity. Their sequence is a camera move, with no corresponding spacecraft worldline, hover manoeuvre or acceleration budget.

At 30.6 s the viewpoint starts at 1 au. The camera turns and the radius falls to 100 km. In the final view the star is 55° to the right of the optical axis. The camera azimuth is 112° and the sky is tilted by 22°. The azimuth q puts the line to the stellar centre along (cos q, −sin q, 0) in the [rotated Galactic coordinates](GALAXY.md). The virtual observer radius is measured from the stellar centre. The sandbox allows 82 km to 1 au.

One stereographic camera projects the local model ship, the stellar disk and the bent sky. A ray at angle χ from the optical axis appears at screen radius 2f tan(χ/2), where f is the focal scale in pixels. The focal scale stays fixed at 702 px after the opening 3D reveal. The final composition translates the off-axis projection centre rather than changing the focal scale. The foreground ship uses local tangent-space geometry. Its illustrative size keeps the light clock legible. The camera position, orientation and image-centre translation do not change any calculated deflection angle.

The star is an opaque sphere of mass 1.4 solar masses and areal radius 12 km in a static Schwarzschild exterior. These assumptions illustrate a neutron star. The actual mass and radius of SGR 1806−20 are not inferred here. The illustration omits frame dragging, magnetic plasma, time delays between images, a photometric instrument response and gravitational changes to the travel clocks. See the [surface calculation](MAGNETAR.md) and [finite observer geometry](FINITE.md).

## Geometry

Let C be the unit vector from the static observer toward the centre and N the unit vector to a distant catalogue star, expressed in the same spatial axes. With β = acos(C · N), GRKit measures an image's local direction θ from C. Its backward-traced ray sweeps azimuth Δφ about the centre. The signed source angle is π − Δφ. The direct branch solves for +β and the opposite-side branch for −β. For a unit tangent T = (N − C cos β)/sin β the sky directions are

    direct     C cos θ₀ + T sin θ₀
    secondary  C cos θ₁ − T sin θ₁.

At β = 0 the two angles coincide on an Einstein ring. At β = π there is a single outward radial ray. The sources lie light-years or more from the lens, so GRKit uses the corresponding asymptotic directions. Both source hemispheres enter the calculation. Screen projection and field of view are applied after the lens map. They can enlarge, crop or move an image without altering its calculated deflection. Exposure, point size, colour and density reduction are illustrative. The angular map applies to the whole sky. Individual point sources use the forward image branches. The Milky Way density layer samples the sky in the reverse direction, recovering the signed source angle of each image ray. This lets the band wrap around the star continuously. Its brightness illustrates the angular density of catalogue tracers. Broad smoothing fades out during arrival, retaining a subdued narrow-angular count contribution alongside the discrete forward-projected images.

In geometrized units M = GM★/c² = 2.067275 km. At areal distance r the static observer relates the impact parameter to the local angle by b = r sin θ / √(1−2M/r). An incoming ray tangent to the surface has b★ = R/√(1−2M/R) ≈ 14.8221 km, so the angular radius θ★ = asin(b★ √(1−2M/r)/r). The exterior metric agrees with the spherical Schwarzschild solution down to R. The star is opaque. Inward directions inside the disk meet the star, and outward rays with θ > π/2 escape directly even for small b. A formula that rejects all rays with b < b★ would incorrectly erase part of the rear sky.

Since R > 3M, the photon sphere lies inside the star. At the limb, the limiting signed source angle determines whether the secondary survives. Its absolute value stays below 62° throughout the supported range, excluding higher-order windings. Representative GRKit solutions follow.

| Static radius from centre | Apparent disk radius | Aligned Einstein radius | Largest source separation for a secondary |
| --- | ---: | ---: | ---: |
| 60 km | 13.79046° | 24.15145° | 46.97529° |
| 100 km | 8.34450° | 18.19922° | 52.74666° |
| 600 km | 1.41066° | 7.01440° | 59.85397° |
| 1 au | 0.00000568° | 0.01347° | 61.26952° |

## How a star behind the camera appears in front

The camera's forward vector F and the direction C of the neutron star differ. A source behind the camera satisfies N · F < 0. It can still lie within the visible secondary cone around C. With the star centred on the boresight, this particular opaque model cannot form a forward secondary from a rear-hemisphere source.

In the sandbox, choose **Trace a rear ray at 100 km**. The example is [OGLE-BLG-LPV-221456](https://www.astrouw.edu.pl/ogle/ogle4/MILKY_WAY_3D_MAP/Iwanek2023_Table1_GalMirasDist.txt), index 5,962 counting from zero in the filtered Mira array. Its catalogue distance estimate is 7,416 ± 387 pc from the Sun. At the nominal target and final camera orientation its source direction lies 100.16° from the optical axis, or 45.16° from C. Its secondary image appears only 46.14° from the optical axis and 8.86° from C. The model ray approaches to about 12.98 km from the centre. That leaves 0.98 km of coordinate clearance above the opaque surface.

For that pose, 6,796 OGLE secondary solutions in the frame originate behind the camera and reach the forward hemisphere. The Navigator sample adds 16 such solutions. These are geometric counts before any exposure threshold, pixel filtering, masking by lettering or occlusion by the foreground ship. The numbers depend on the nominal source distances and camera orientation.

## Reproduction

The browser map uses [GRKit's static camera solver](https://github.com/TonyXTYan/GRKit/blob/72eb4771d8b1689bc2a89bcca076a0595140350f/crates/grkit-web/src/lens.rs). The published commit `72eb4771d8b1689bc2a89bcca076a0595140350f` has Git tree `0027609bfc040f174fd6531cc7f576a4ab33edd9`, identical to local build `93f09297d8e0ee4337bd5c53f375ff194f3a1e32`. Both use `lens.rs` blob `1fff65ad7be9e26d5052d6e633b9b60aec496504`. The Wasm used for generation has SHA-256 `2e055eb0678726e363aba8f5b067ff00da11f614159544b7aee6cd7753b9e46f`.

Set GRKIT to that checkout. From this directory, with Rust and the wasm32-unknown-unknown target, Node.js, Python and SciPy available, run

```sh
test "$(git -C "$GRKIT" rev-parse 'HEAD^{tree}')" = 0027609bfc040f174fd6531cc7f576a4ab33edd9 || exit 1
bash "$GRKIT/labs/tools/build_wasm.sh"
node lens.cjs "$GRKIT/labs/grkit.wasm" --check
python3 check-lens.py
node check-projection.cjs . "$GRKIT/labs/grkit.wasm"
```

Omit `--check` to regenerate lens.js. `Lens.trace(mu,rKm)` returns the two angles in radians, with null for an occulted secondary. The cosine mu is C · N. `Lens.limb(rKm)` gives the disk radius and `Lens.limit(rKm)` the secondary cutoff. Supported radii extend continuously from 60 km to 149,597,870.7 km.

For efficiency the generator samples gr_image on a 28 × 28 grid for each branch. It interpolates in log radius and a normalized asinh of source angle. A thin-lens scale removes the shrinking amplitude before fitting the exact geodesic outputs. This scale is undone in the browser. The solver obtains the occultation boundary separately from gr_beta at the physical limb. No artificial curvature multiplier is applied.

The generator check compares 112,640 rays against gr_image and traces them back through gr_beta. The review build's largest direction difference was below 7 × 10⁻⁹ rad and its largest inverse residual below 1.6 × 10⁻⁸ rad. A separate SciPy DOP853 integration starts with each local ray and follows w = r_observer/r(φ) via w″ = 3(M/r_observer)w² − w to w = 0. It checks 360 directions, the grazing ray at 13 radii and a separate rear-source example at zero azimuth and tilt, independently verifying escape, closest approach and signed source angle. The largest angular residual of the 360 rays was below 9 × 10⁻¹⁰ rad.

`check-projection.cjs` checks the actual camera throughout the sweep and at sample sandbox settings. It recovers each projected ray in Galactic coordinates, checks the stellar limb and foreground hull directions, and tests the transition at 30.6 s. Giving the path to GRKit also checks image rays against `gr_beta`. At the final pose, the camera gives 16,638 primary and 36,385 secondary solutions within the frame before display filtering. These numerical checks apply to the ray geometry. The smooth density layer has its own finite sampling and display resolution.

Code MIT. Text CC BY 4.0.
