# Surface rays at a finite camera distance

The finite-distance ray calculation uses a static tetrad in a Schwarzschild exterior. The illustrative neutron star has a mass of 1.4 solar masses and an opaque spherical surface of areal radius 12 km. Observer radius means Schwarzschild areal radius from the centre; the first actual periapsis at 100 km is 88 km above the surface in that coordinate. A supported static observer at that radius would require extreme proper acceleration: this is a reference fixture, not the ship's trajectory. In the current [bound orbit](ORBIT.md), the surface directions and analytic limb are transformed from this tetrad by an instantaneous Lorentz boost using the ship's actual local velocity. The sky is evaluated at that orbital reference point; the foreground ship is illustrative, not a physically offset camera. The image ignores rotational distortion, differential time delays, atmosphere, gravity-dependent brightness and magnetic beaming.

## Finite-distance geometry

Let R be the stellar radius, r the camera radius, U = rₛ/R the surface compactness and x = R/r. An outward photon emitted at local angle α from the surface normal reaches a static observer at angle θ from the disk axis. Its source point subtends a central angle ψ at the star.

    b = R sin α / √(1−U)
    sin θ = b √(1−rₛ/r) / r
    ψ = ∫ₓ¹ sin α du / √(1−U − sin² α · u²(1−Uu))

The grazing ray α = π/2 sets the angular limb θₗ and maximum visible surface angle ψₗ. The visible fraction of the sphere is (1−cos ψₗ)/2. For the static reference at 100 km the limb is at 8.3445°, the visible surface extends 112.1119° around the star and the camera sees 68.8208% of the sphere. At 200 km these values become 4.2059°, 116.3847° and 72.2198%. The smaller angular disk at greater distance can show more of the far side.

The code reuses the regularized infinity integral described in [MAGNETAR.md](MAGNETAR.md) and subtracts its smooth interval from 0 to x with an eight-node Gauss–Legendre rule. It caches eight 1,025-point tables by exact radius. The surface routine accepts radii from 50 km, keeping x ≤ 0.24. The background ray table starts at 60 km; the current orbit has a minimum radius of 100 km.

## Sharing the sky camera

`Magnetar.at(rKm)` returns the local angular radius, surface visibility limit, sweep function and inverse radial projection. The angular units are radians. The two-argument drawing defaults to an equidistant camera. For a stereographic sky, call `Magnetar.surface(phaseRad, rKm, 'stereographic', h)`. The intrinsic normalized radius is tan(θ/2) / tan(θₗ/2). With a horizontal offset δ towards screen right, let a = tan(δ/2), t = tan(θₗ/2), h = at. For |h| < 1 the projected limb spans tan((δ−θₗ)/2) to tan((δ+θₗ)/2) in stereographic units. Place the drawing at their midpoint and scale its 100-unit radius to their half-difference. The drawing maps each unit-disk point z to (z−h)/(1−hz), preserving the curved limb. Camera rotation, field of view and display scale only affect projection. The null-ray integral sets the gravitational deflection. This static projection is retained for independent fixtures; the current orbital renderer transforms the stellar surface vertices and analytic limb through the moving local observer as described in [LENS.md](LENS.md).

## Verification

Run `python3 check-finite.py` with Node.js, NumPy and SciPy installed. The independent DOP853 orbit integrations compare 1,400 observer crossings against the angular integral. The largest angular error was below 5.4 × 10⁻¹³ radians and the stereographic interpolation error below 7.4 × 10⁻⁸ disk radii. An independent 55° rotation and reprojection of the rounded SVG vertices agreed to 0.000134 disk radii. The test also checks the equidistant, perspective and orthographic radial projections.

Code MIT. Text CC BY 4.0.
