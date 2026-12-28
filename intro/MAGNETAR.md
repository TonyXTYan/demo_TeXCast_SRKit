# Neutron star surface model

The drawing identifies the magnetar SGR 1806−20 using the [cluster distance from Bibby et al. (2008)](https://arxiv.org/abs/0802.0815). The [7.7703 s spin period measured in April 2023](https://arxiv.org/pdf/2308.01238#page=4) sets the rotation rate of the drawing. The choice of phase at arrival, orientation of the spin axis, 65° magnetic obliquity, glowing antipodal caps, grid, colours and glow are illustrative. The rotating grid uses a schematic spin axis relative to the viewing direction. The orbit changes the sky geometry independently of the illustrated rotation. The view cannot predict an observation of this heavily obscured object.

The calculation assumes a spherical star of mass 1.4 solar masses and areal radius 12 km with a static Schwarzschild exterior. It omits oblateness, rotational aberration, frame dragging, propagation time differences across the surface, magnetic beaming and detailed spectra. The original SRKit voyage ends at 1 AU and hands over to the bound Schwarzschild trajectory (ORBIT.md). Sky optics follow that trajectory; the ship drawing is illustrative and not to scale.

## Emission and visibility

With `srkit.js` loaded, `magnetar.js` computes the mass in kilograms from 1.4 GM☉/G and calls `SRKit.gr.schwarzschildRadius(massKg)`. The standalone fallback evaluates 2GM/c² from the same constants. The surface calculation integrates the null-ray angle directly. The surrounding [sky map](LENS.md) uses [GRKit’s Schwarzschild geodesics](https://github.com/TonyXTYan/GRKit/blob/72eb4771d8b1689bc2a89bcca076a0595140350f/crates/grkit-web/src/lens.rs). The stellar limb is shared by both calculations.

With compactness U = rₛ/R, a ray emitted at angle α from the local outward normal has impact parameter b = R sin α / √(1−U). For a grazing ray α = π/2, giving b = 14.8221 km. For an observer at infinity, setting u = R/r gives the angular separation ψ between the observer’s direction and the surface normal as measured at the stellar centre.

    ψ(α) = ∫₀¹ sin α du / √(1−U − sin² α · u²(1−Uu))

The solver regularizes the tangential endpoint using u = 1−t² followed by q² = (1−U) cos² α + (2−3U) sin² α · t². It evaluates a 40-node Gauss–Legendre quadrature and inverts a monotone table of 1,025 rays. In the limit of a distant observer the maximum visible angle is 120.63476°, corresponding to 75.478% of the surface. The [finite-distance integral](FINITE.md) gives a different limit at the orbital reference radius. At a static reference radius of 100 km this is 112.11190°, or 68.821% of the surface. Light from part of the far side reaches the observer.

Each latitude, meridian and cap boundary is a spherical circle clipped to the visible region. `Magnetar.surface(phaseRad, rKm, 'stereographic', h)` returns an SVG drawing with a 100-unit projected radius before scaling and positioning. The off-axis parameter h supports static reference views. The actual moving orbit then aberrates projected surface vertices and sky rays consistently; the spherical limb is transformed analytically.

## Independent checks

Run `python3 check-magnetar.py` and `python3 check-finite.py` with Node.js, Python 3, NumPy and SciPy. The first script compares the infinite-distance integral with direct integration of the null orbit for 140 emission angles and checks 126 rotational phases for finite drawing coordinates. The second checks the finite-distance projection, including the horizontal camera offset. [LENS.md](LENS.md) gives the pinned GRKit revision and commands for rebuilding the background ray map.

Code MIT. Text CC BY 4.0.
