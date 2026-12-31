// A bound orbit in the Schwarzschild field, for the live version after the film's end.
// Standalone, browser classic script and Node; no dependencies. MIT.
// Exact in the *assumed spherical, nonrotating exterior*, not a model of
// a magnetar's spin/magnetic field, spacecraft size/tides, or galactic gravity.
(function (global) {
  'use strict';
  const C = 299792.458;  // km/s
  const AU = 149597870.7;
  const M = 1.4 * 1.3271244e20 / (299792458 ** 2) / 1000;
  const PI = Math.PI;
  const TWO_PI = 2 * PI;
  const STANDARD_G = 9.80665;
  const gx = [
    0.09501250983763744, 0.2816035507792589, 0.4580167776572274,
    0.6178762444026438, 0.755404408355003, 0.8656312023878318,
    0.9445750230732326, 0.9894009349916499
  ];
  const gw = [
    0.1894506104550685, 0.1826034150449236, 0.16915651939500254,
    0.14959598881657673, 0.12462897125553387, 0.09515851168249278,
    0.06225352393864789, 0.027152459411754095
  ];
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const zero = () => [0, 0, 0];
  const requireFinite = (x, name) => {
    if (!Number.isFinite(x)) throw new RangeError(name + ' must be finite');
    return x;
  };

  function create({
    apoapsisKm: ra = AU,
    periapsisKm: rp = 100,
    massKm: m = M,
    surfaceKm: surface = 12,
    tangentialAccelerationMs2: g = STANDARD_G,
  } = {}) {
    if (![ra, rp, m, surface, g].every(Number.isFinite)
      || !(m > 0 && surface > 2 * m && ra > rp && rp > surface && g > 0))
      throw new RangeError('Need descending finite turning points exterior to stellar surface and 2M, with positive g');
    const sum = ra + rp, D = ra - rp;
    const p = 2 * (ra / sum) * rp / m;
    const e = D / sum;
    // Avoid forming 1-e² by subtracting two almost equal floating-point values.
    const oneMinusE2 = 4 * (ra / sum) * (rp / sum);
    const rootProduct = Math.sqrt(ra * rp);
    if (!Number.isFinite(rootProduct) || p - 6 - 2 * e < 1)
      throw new RangeError('Orbit must be stable and at least one M in p beyond the separatrix');
    const k = p - 3 - e * e, L = m * p / Math.sqrt(k);
    const E2minus1 = -(p - 4) * oneMinusE2 / (p * k);
    const E = Math.sqrt(1 + E2minus1);
    const Eminus1 = E2minus1 / (E + 1);

    // Eccentric anomaly eta (not Darwin anomaly chi). At peri eta=0 and at
    // apo eta=pi. Stable half-angle expressions resolve r even at e~1.
    function radial(eta) {
      if (eta === 0) return { r: rp, cosChi: 1, sinChi: 0 };
      if (eta === PI) return { r: ra, cosChi: -1, sinChi: 0 };
      const a = Math.sin(eta / 2) ** 2, b = Math.cos(eta / 2) ** 2;
      const r = rp + D * a;
      return { r, cosChi: (rp * b - ra * a) / r, sinChi: rootProduct * Math.sin(eta) / r };
    }
    // Integral components: proper seconds, coordinate excess seconds
    // (t-tau), and azimuth radians, all from the nearest periapsis.
    function density(eta) {
      const { r, cosChi } = radial(eta);
      const A = Math.sqrt(p / (p - 6 - 2 * e * cosChi));
      const dtau = r * rootProduct * A / (L * C);
      const f = 1 - 2 * m / r;
      return [dtau, dtau * ((Eminus1 + 2 * m / r) / f), rootProduct * A / r];
    }
    function integrate(a, b) {
      if (a === b) return zero();
      const h = (b - a) / 2, c = (b + a) / 2, out = zero();
      for (let i = 0; i < gx.length; i++) {
        const u = density(c - h * gx[i]), v = density(c + h * gx[i]);
        for (let j = 0; j < 3; j++) out[j] += gw[i] * (u[j] + v[j]);
      }
      return out.map(q => q * h);
    }
    // Near periapsis eta changes on sqrt(rp/ra). Refine geometrically there;
    // otherwise use a uniform grid. A 16-point Gauss rule sees only smooth,
    // well-scaled integrands in any subinterval. Prefix *and* suffix sums
    // avoid subtracting the large period to obtain small endpoint times.
    const nodes = [0, PI];
    for (let i = 1; i < 128; i++) nodes.push(PI * i / 128);
    for (let x = 0.5 * Math.atan(Math.sqrt(rp / ra)); x < PI; x *= 2) nodes.push(x);
    nodes.sort((a, b) => a - b);
    const grid = nodes.filter((x, i) => i === 0 || x > nodes[i - 1]);
    const prefix = [zero()], suffix = Array(grid.length);
    const bins = [];
    for (let i = 1; i < grid.length; i++) {
      const q = integrate(grid[i - 1], grid[i]);
      bins.push(q);
      prefix.push(add(prefix[i - 1], q));
    }
    suffix[grid.length - 1] = zero();
    for (let i = grid.length - 2; i >= 0; --i) suffix[i] = add(bins[i], suffix[i + 1]);
    const half = prefix[prefix.length - 1], period = 2 * half[0];
    const coordinatePeriod = period + 2 * half[1], phiPeriod = 2 * half[2];

    function lowerBin(eta) {
      let lo = 0, hi = grid.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (grid[mid] > eta) hi = mid; else lo = mid;
      }
      return lo;
    }
    function fromPeri(eta, i = lowerBin(eta)) {
      if (eta === PI) return half.slice();
      return add(prefix[i], integrate(grid[i], eta));
    }
    function fromApo(eta, i = lowerBin(eta)) {
      if (eta === 0) return half.slice();
      return add(suffix[i + 1], integrate(eta, grid[i + 1]));
    }
    function inverseTime(s, fromWhich) {
      const fromEnd = fromWhich === 'apo';
      if (s <= 0) return fromEnd ? PI : 0;
      if (s >= half[0]) return fromEnd ? 0 : PI;
      const table = fromEnd ? suffix : prefix;
      let lo = 0, hi = grid.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (fromEnd ? table[mid][0] < s : table[mid][0] > s) hi = mid; else lo = mid;
      }
      const i = lo;
      let a = grid[i], b = grid[i + 1];
      const offset = fromEnd ? suffix[i + 1][0] : prefix[i][0];
      const target = s - offset;
      for (let j = 0; j < 48; j++) {
        const mid = (a + b) / 2;
        if (mid === a || mid === b) break;
        const span = fromEnd ? integrate(mid, grid[i + 1])[0] : integrate(grid[i], mid)[0];
        if (fromEnd ? span > target : span < target) a = mid; else b = mid;
      }
      return (a + b) / 2;
    }

    function state(eta, outward, revolution, elapsedOverride) {
      // Inbound half traverses eta from pi to 0. Outbound from 0 to pi.
      if (!Number.isSafeInteger(revolution) || revolution < 0)
        throw new RangeError('Nonnegative safe-integer revolution count required');
      eta = requireFinite(eta, 'eta');
      if (eta < 0 || eta > PI) throw new RangeError('eta outside [0,pi]');
      const { r, cosChi, sinChi } = radial(eta);
      const peri = fromPeri(eta);
      const parts = outward ? peri : fromApo(eta);
      const tau = elapsedOverride ?? (revolution * period + (outward ? half[0] : 0) + parts[0]);
      const excess = revolution * (2 * half[1]) + (outward ? half[1] : 0) + parts[1];
      const phi = revolution * phiPeriod + (outward ? half[2] : 0) + parts[2];
      // u^r = dr/d(c tau); u^t = dt/dtau; u^phi = dphi/d(c tau).
      // Factored first integral avoids E²-V cancellation at apsides.
      const ur = (outward ? 1 : -1) * e * sinChi * (L / (p * m))
        * Math.sqrt((p - 6 - 2 * e * cosChi) / p);
      const f = 1 - 2 * m / r;
      const gammaStatic = E / Math.sqrt(f), betaRadial = ur / E;
      const betaTangential = L * Math.sqrt(f) / (E * r);
      return {
        phase: 'orbit', eta, outward, revolution, radiusKm: r, azimuthRad: phi,
        properSeconds: tau, coordinateSeconds: tau + excess, coordinateExcessSeconds: excess,
        periOffsetSeconds: (outward ? 1 : -1) * peri[0],
        periOffsetCoordinateExcessSeconds: (outward ? 1 : -1) * peri[1],
        periOffsetAzimuthRad: (outward ? 1 : -1) * peri[2],
        dCoordinateDProper: 1 + (Eminus1 + 2 * m / r) / f,
        radialProperRate: ur, azimuthPerProperSecond: C * L / (r * r),
        betaRadial, betaTangential, gammaStatic,
        beta: Math.hypot(betaRadial, betaTangential), properAccelerationMs2: 0,
        positionKm: [r * Math.cos(phi), r * Math.sin(phi), 0],
      };
    }

    // Stable direct access near either turning point; no inversion needed.
    function atAnomaly(eta, outward = false, revolution = 0) {
      return state(eta, outward, revolution);
    }
    function atRadius(r, outward = false, revolution = 0) {
      r = requireFinite(r, 'radius');
      if (r < rp || r > ra) throw new RangeError('radius outside apsides');
      return state(r === ra ? PI : r === rp ? 0 : 2 * Math.asin(Math.sqrt((r - rp) / D)), outward, revolution);
    }
    function atPeriOffset(s, revolution = 0) {
      s = requireFinite(s, 'offset');
      if (Math.abs(s) > half[0]) {
        if (Math.abs(s) > half[0] * (1 + 8 * Number.EPSILON)) throw new RangeError('Offset outside this orbit');
        s = Math.sign(s) * half[0];
      }
      return state(inverseTime(Math.abs(s), 'peri'), s >= 0, revolution,
        revolution * period + half[0] + s);
    }
    function atProperSeconds(tau) {
      tau = requireFinite(tau, 'proper seconds');
      if (tau < 0) throw new RangeError('negative proper seconds');
      const revolution = Math.floor(tau / period), phase = tau - revolution * period;
      if (!Number.isSafeInteger(revolution)) throw new RangeError('too many revolutions');
      // Invert using nearest apsis. This preserves small near-peri and
      // near-apo offsets when the period is millions of seconds.
      if (phase < half[0] / 2)
        return state(inverseTime(phase, 'apo'), false, revolution, tau);
      if (phase < half[0])
        return state(inverseTime(half[0] - phase, 'peri'), false, revolution, tau);
      if (phase < 1.5 * half[0])
        return state(inverseTime(phase - half[0], 'peri'), true, revolution, tau);
      return state(inverseTime(period - phase, 'apo'), true, revolution, tau);
    }

    // Exact forced constant-r tangential insertion, with the local rapidity
    // increasing linearly in ship proper seconds. A small radial support
    // keeps r=ra during this ~4s burn. No impulsive position jump.
    const fApo = 1 - 2 * m / ra, betaApo = L / Math.hypot(ra, L);
    const rapidityApo = Math.asinh(L / ra), rapidityRate = g / (1000 * C);
    const burnProperSeconds = rapidityApo / rapidityRate;
    function insertionAt(s) {
      requireFinite(s, 'insertion proper seconds');
      if (s < 0 || s > burnProperSeconds) throw new RangeError('outside insertion');
      const rapidity = s * rapidityRate;
      const sh = Math.sinh(rapidity), ch = Math.cosh(rapidity);
      const excess = s === 0 ? 0 : // stable sinh(eta)/eta-1 near eta=0
        s * ((2 * m / ra) / (Math.sqrt(fApo) * (1 + Math.sqrt(fApo)))
          + (Math.abs(rapidity) < 1e-3
            ? rapidity ** 2 * (1 / 6 + rapidity ** 2 / 120)
            : sh / rapidity - 1) / Math.sqrt(fApo));
      const phi = (C / (ra * rapidityRate)) * 2 * Math.sinh(rapidity / 2) ** 2;
      // Proper 4-acceleration radial tetrad component: outward +.
      const radialSupport = 1000 * C * C * (
        m * ch * ch / (ra * ra * Math.sqrt(fApo)) - Math.sqrt(fApo) * sh * sh / ra);
      return {
        phase: 'insertion', radiusKm: ra, azimuthRad: phi,
        properSeconds: s, coordinateSeconds: s + excess, coordinateExcessSeconds: excess,
        dCoordinateDProper: ch / Math.sqrt(fApo),
        radialProperRate: 0, azimuthPerProperSecond: C * sh / ra,
        betaRadial: 0, betaTangential: Math.tanh(rapidity), beta: Math.tanh(rapidity),
        gammaStatic: ch,
        properAccelerationMs2: Math.hypot(g, radialSupport),
        tangentialProperAccelerationMs2: g, radialSupportMs2: radialSupport,
        positionKm: [ra * Math.cos(phi), ra * Math.sin(phi), 0],
      };
    }
    const burnEnd = insertionAt(burnProperSeconds);
    function continued(q) {
      const s = addContinuationOffset(q);
      return {...q, ...s};
    }
    function addContinuationOffset(q) {
      const phi = q.azimuthRad + burnEnd.azimuthRad;
      return {
        properSeconds: burnProperSeconds + q.properSeconds,
        coordinateSeconds: burnEnd.coordinateSeconds + q.coordinateSeconds,
        coordinateExcessSeconds: burnEnd.coordinateExcessSeconds + q.coordinateExcessSeconds,
        azimuthRad: phi,
        positionKm: [q.radiusKm * Math.cos(phi), q.radiusKm * Math.sin(phi), 0],
      };
    }
    function continuationAt(tau) {
      requireFinite(tau, 'continuation proper seconds');
      if (tau < 0) throw new RangeError('negative continuation');
      if (tau <= burnProperSeconds) return insertionAt(tau);
      return continued(atProperSeconds(tau - burnProperSeconds));
    }

    // All optical directions are *toward* the emitter in the static
    // orthonormal tetrad [outward, prograde-tangential, normal].
    // Use SRKit.optics.aberrateMany(rapidityVector(state), staticDirections)
    // after the Schwarzschild ray map, not on asymptotic directions.
    function rapidityVector(q) {
      const beta = Math.hypot(q.betaRadial, q.betaTangential);
      const scale = beta ? Math.atanh(beta) / beta : 1;
      return [scale * q.betaRadial, scale * q.betaTangential, 0];
    }
    function localGravityFrequencyFactor(q) {
      return 1 / Math.sqrt(1 - 2 * m / q.radiusKm);
    }

    return Object.freeze({
      units: { cKmPerSecond: C, massKm: m, surfaceKm: surface },
      elements: Object.freeze({ apoapsisKm: ra, periapsisKm: rp, p, eccentricity: e, energy: E,
        energyMinusOne: Eminus1, angularMomentumKm: L,
        betaApo, betaPeri: L / Math.hypot(rp, L),
        stableMargin: p - (6 + 2 * e) }),
      periods: Object.freeze({ properSeconds: period, coordinateSeconds: coordinatePeriod,
        coordinateExcessSeconds: 2 * half[1], halfProperSeconds: half[0],
        azimuthRad: phiPeriod, apsidalAdvanceRad: phiPeriod - TWO_PI }),
      insertion: Object.freeze({ properSeconds: burnProperSeconds, coordinateSeconds: burnEnd.coordinateSeconds,
        azimuthRad: burnEnd.azimuthRad, betaApo, tangentialAccelerationMs2: g,
        startRadialSupportMs2: insertionAt(0).radialSupportMs2,
        endRadialSupportMs2: burnEnd.radialSupportMs2 }),
      atAnomaly, atRadius, atPeriOffset, atProperSeconds,
      insertionAt, continuationAt, continued, rapidityVector, localGravityFrequencyFactor,
    });
  }

  // The live version after the film, by screen seconds s since its last frame. The ship is
  // parked at the apoapsis. While it turns, playback slows from 1 s to about a millisecond per
  // screen second. The burn then takes it from rest to the speed of the ellipse at a fixed
  // radius. No 1 g engine does that: `burnG` says how hard it is. Then it coasts for ever.
  function live({ apoapsisKm = 180, periapsisKm = 80, turnSeconds = 2.8, burnSeconds = 2.6, revolutionSeconds = 16 } = {}) {
    const period = create({ apoapsisKm, periapsisKm }).periods.properSeconds;
    const slow = period / revolutionSeconds, burn = burnSeconds * slow;
    const rapidity = Math.atanh(create({ apoapsisKm, periapsisKm }).elements.betaApo);
    const orbit = create({ apoapsisKm, periapsisKm, tangentialAccelerationMs2: 1000 * C * rapidity / burn });
    const parked = orbit.insertionAt(0), still = 1 / Math.sqrt(1 - 2 * M / apoapsisKm);
    const smooth = x => x * x * (3 - 2 * x), rate = s => slow ** smooth(Math.min(1, s / turnSeconds));
    // Simpson's rule for the proper time of the slow-down. Its rate is smooth.
    const waited = s => {
      const n = 64, h = s / n; let sum = 0;
      for (let i = 0; i <= n; i++) sum += rate(i * h) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2);
      return sum * h / 3;
    };
    const wait = waited(turnSeconds), end = turnSeconds + burnSeconds;
    function at(s) {
      requireFinite(s, 'screen seconds');
      if (s < 0) throw new RangeError('before the last frame of the film');
      const turning = s < turnSeconds, tau = turning ? waited(s) : wait + (s - turnSeconds) * slow;
      const q = turning ? { ...parked, phase: 'turn', properSeconds: 0, coordinateSeconds: 0 }
        : orbit.continuationAt(Math.min(s < end ? burn : Infinity, (s - turnSeconds) * slow));
      return { ...q, turn: smooth(Math.min(1, s / turnSeconds)), rate: turning ? rate(s) : slow,
        properSeconds: tau, coordinateSeconds: (turning ? tau : wait) * still + q.coordinateSeconds };
    }
    return Object.freeze({ at, orbit, slow, turnSeconds, burnSeconds, end, revolutionSeconds,
      burnG: orbit.insertion.tangentialAccelerationMs2 / STANDARD_G,
      holdG: orbit.insertion.startRadialSupportMs2 / STANDARD_G });
  }

  const api = Object.freeze({ create, live, C, AU, M, STANDARD_G });
  if (typeof module === 'object' && module.exports) module.exports = api;
  global.Orbit = api;
})(globalThis);
