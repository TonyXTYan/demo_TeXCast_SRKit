#!/usr/bin/env node
/* numbers.js: prints every number the showcase's version 2 quotes (showcase-v2.tex), computed by SR Kit, checks
   that the text quotes them, and checks that the scenes' own formulas (showcase-v2/scenes.js) agree with SR Kit.
     node showcase-v2/numbers.js
   Started as a copy of showcase/numbers.js (version 1).
   Part of demo_TeXCast_SRKit. MIT licence (see LICENSE). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const sb = {console, Math, performance: {now: () => 0}};
sb.window = sb; sb.self = sb; sb.globalThis = sb;
const comps = {};
sb.TeXCast = {component: (n, c) => { comps[n] = c; }};
vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(root, 'vendor/Navigator/srkit-views.js'), 'utf8'), sb);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'scenes.js'), 'utf8'), sb);
const K = sb.SRKit, g = K.units.G_PER_YEAR;
let bad = 0;
const near = (a, b, tol, what) => { if (!(Math.abs(a - b) <= tol)) { console.log('MISMATCH', what, a, b); bad++; } };

console.log('Light clock: beta 0.6, gamma', (1 / Math.sqrt(1 - 0.36)).toFixed(4), '(4 ticks to 5)');
console.log('Rapidity, adding 0.5 c each time:');
const p0 = Math.atanh(0.5);
for (let k = 1; k <= 7; k++) console.log('  ', k, Math.tanh(k * p0).toFixed(5));
const stars = JSON.parse(sb.SRKitViewsPage.stars).stars;
const px = stars.find(s => /Proxima/.test(s[6]));
const fb = K.trip.flipBurn(px[2], g);
console.log('Proxima Centauri', px[2], 'ly at 1 g, flip and burn, each way: home', fb.t.toFixed(3), 'yr, ship', fb.tau.toFixed(3),
  'yr, peak gamma', fb.gammaPeak.toFixed(2), 'beta', Math.tanh(fb.phiPeak).toFixed(3));
const rt = sb.TeXCast.sceneMath.roundTrip(px[2], g);
near(rt.T, 2 * fb.t, 1e-9, 'round trip, home'); near(rt.tau, 2 * fb.tau, 1e-9, 'round trip, ship');
near(rt.at(fb.t)[0], px[2], 1e-9, 'turn-round distance');
console.log('  round trip: home', (2 * fb.t).toFixed(3), 'yr, ship', (2 * fb.tau).toFixed(3), 'yr');
console.log('Fly into the stars (optics.observe):');
for (const b of [0.5, 0.9, 0.99, 0.999]) {
  const phi = Math.atanh(b), f = K.optics.observe(phi, 1, 0, 0), s = K.optics.observe(phi, 0, 1, 0);
  console.log('  ', b, 'gamma', Math.cosh(phi).toFixed(3), 'side stars seen at', (s.thp * 180 / Math.PI).toFixed(2), 'deg, Doppler ahead', f.D.toFixed(3));
  near(2 * Math.atan(Math.exp(-phi)), s.thp, 1e-12, 'side angle');   // the ring in sc-sky
}
// the sky in showcase.tex: the fly slide's keys are speeds that move evenly in rapidity (TeXCast's
// speed type), and the route's sky starts from the last of them: 0.999 c is ship time atanh(0.999) / g at 1 g
const tex = fs.readFileSync(path.join(__dirname, 'showcase-v2.tex'), 'utf8');
const has = (want, what) => { if (!tex.includes(want)) { console.log('MISSING in showcase-v2.tex:', want, '(' + what + ')'); bad++; } };
has('types={beta=speed}', 'the fly slide moves evenly in rapidity');
for (const b of [0.5, 0.9, 0.99, 0.999]) has('beta=' + b + ',', 'rapidity ' + Math.atanh(b).toFixed(4));
has('tau=' + (Math.atanh(0.999) / g).toFixed(4), 'the route starts at 0.999 c');
// the route past the Galactic centre to Andromeda (scenes.js ROUTE), checked against SR Kit's flip and burn
const RT = sb.TeXCast.sceneMath.ROUTE, T = RT.T, at = k => RT.at(T[k]);
const gcFb = K.trip.flipBurn(26000, g), m31Fb = K.trip.flipBurn(2.5e6, g);
const dMG = Math.hypot(RT.M[0] - RT.GC[0], RT.M[1] - RT.GC[1]);
console.log('Route: Andromeda is', (RT.theta * 180 / Math.PI).toFixed(2), 'deg from the centre on the sky,', Math.round(dMG), 'ly from it');
near(at('arrive').x, RT.M[0], 1e-3, 'route ends at Andromeda (x)'); near(at('arrive').y, RT.M[1], 1e-3, 'route ends at Andromeda (y)');
near(at('centre').x, 26000, 1e-3, 'route passes through the centre (x)'); near(at('centre').y, 0, 1e-3, 'route passes through the centre (y)');
near(at('arrive').eta, 0, 1e-9, 'at rest on arrival');
near(Math.cosh(at('peak1').eta), gcFb.gammaPeak, 0.2, 'first peak = the direct ride to the centre');   // same tau to the same speed
// leg 3 by SR Kit: from rest, the same ride would be flipBurn(D); ours starts at eta2, so compare the closed form
{ const r = RT.r, c2 = Math.cosh(r.eta2), D = r.D, ep = Math.acosh((g * D + 1 + c2) / 2);
  near((Math.cosh(ep) - c2) / g + (Math.cosh(ep) - 1) / g, D, 1e-3, 'leg 3 covers its distance'); }
// each phase is checked by integrating the four-velocity numerically (ship time steps)
{ let x = 0, y = 0, t = 0; const N = 400000, dt = T.arrive / N; let prev = RT.at(0);
  for (let i = 1; i <= N; i++) { const s = RT.at(i * dt), m = RT.at((i - 0.5) * dt), sh = Math.sinh(m.eta);
    x += sh * Math.cos(m.h) * dt; y += sh * Math.sin(m.h) * dt; t += Math.cosh(m.eta) * dt; prev = s; }
  near(x / RT.M[0], 1, 1e-4, 'integrated route reaches Andromeda (x)'); near(y / RT.M[1], 1, 1e-4, 'integrated route reaches Andromeda (y)');
  near(t / at('arrive').t, 1, 1e-4, 'integrated Galaxy time'); }
// the proper acceleration is 1 g throughout. Straight legs: eta grows or falls by g per year. The turn: u = u1 cosh(g s) + w sinh(g s)
// is a curve of constant proper acceleration g on the hyperboloid when u1.u1 = 1, w.w = -1 and u1.w = 0 (signature +--)
{ const md = (a, c) => a[0] * c[0] - a[1] * c[1] - a[2] * c[2], u1 = RT.r.u1, w = RT.r.w;
  near(md(u1, u1), 1, 1e-6, 'turn: u1 is a unit four-velocity'); near(md(w, w), -1, 1e-6, 'turn: w is a unit space-like vector');
  near(md(u1, w), 0, 1e-6, 'turn: w is orthogonal to u1');
  let worst = 0; for (let i = 1; i < 2000; i++) { const tau = T.arrive * i / 2000, h = 1e-4;
    if (tau > T.peak1 - 2e-4 && tau < T.turned + 2e-4 || Math.abs(tau - T.peak3) < 2e-4) continue;
    worst = Math.max(worst, Math.abs(Math.abs(RT.at(tau + h).eta - RT.at(tau - h).eta) / (2 * h) - g)); }
  near(worst, 0, 1e-6, 'straight legs: rapidity changes by g per year'); }
const fmt = v => Math.round(v).toLocaleString('en-US').replace(/,/g, '\\,');
const shortOfC = eta => 299792458 * 2 / (Math.exp(2 * eta) + 1);
for (const k of ['peak1', 'centre', 'turned', 'peak3', 'arrive']) { const s = at(k);
  console.log('  ', k.padEnd(7), 'ship', s.tau.toFixed(4), 'yr, Galaxy', s.t.toFixed(2), 'yr, gamma', Math.cosh(s.eta).toFixed(1), 'beta', Math.tanh(s.eta).toFixed(4),
    'c - v', shortOfC(s.eta).toPrecision(3), 'm/s, CMB ahead', (2.7255 * Math.exp(s.eta)).toPrecision(3), 'K, heading l', s.lon.toFixed(2), 'b', s.lat.toFixed(2)); }
for (const k of ['peak1', 'centre', 'turned', 'peak3', 'arrive']) has('tau=' + T[k].toFixed(4), k + ' key');
has('\\cM{9.9 years}', 'first peak'); has('13\\,000 light-years out', 'first peak distance'); near(Math.hypot(at('peak1').x, at('peak1').y), 13000, 1, 'first peak distance');
has('0.83\\,m/s', 'c - v at the first peak'); near(shortOfC(at('peak1').eta), 0.832, 5e-4, 'c - v at the first peak');
has('$0.51\\,c$', 'slowest'); near(Math.tanh(at('centre').eta), 0.5053, 5e-4, 'slowest');
has('\\cM{19.6 years}', 'at the centre'); has(fmt(at('centre').t) + ' years', 'Galaxy years at the centre');
has('\\cM{29.4 years}', 'turned'); has('$119^\\circ$', 'heading change'); near((at('turned').h - at(0).h) * 180 / Math.PI, 119.29, 0.01, 'heading change');
const bend = (at('turned').h - at(0).h) * Math.sinh(at('peak1').eta) / g;   // d(theta)/d(tau) = g / (gamma beta) at constant speed
console.log('  a sideways turn at the first peak would take', bend.toFixed(0), 'years'); has('27\\,000 years', 'sideways turn'); near(bend, 27000, 500, 'sideways turn');
has('\\cM{33.8 years}', 'second peak'); has('0.09\\,mm/s', 'c - v at the second peak'); near(shortOfC(at('peak3').eta) * 1000, 0.0891, 5e-4, 'c - v at the second peak');
has('7 million kelvin', 'CMB at the second peak'); near(2.7255 * Math.exp(at('peak3').eta) / 1e6, 7.07, 0.01, 'CMB at the second peak');
has('\\cM{48.1 years}', 'arrival'); has(fmt(at('arrive').t) + ' years', 'Galaxy years on arrival');
near(dMG / 1e6, 2.51, 0.005, 'centre to Andromeda');
const stop = gcFb.tau + K.trip.flipBurn(dMG, g).tau;
console.log('  stopping at the centre instead:', stop.toFixed(3), 'yr on board, ', (stop - T.arrive).toFixed(3), 'more');
near(stop - T.arrive, 0.29, 0.01, 'stopping costs 0.3 years');
const rap = RT.r.e1 + RT.r.d + (RT.r.ep - RT.r.eta2) + RT.r.ep;
console.log('  total rapidity change', rap.toFixed(3), '; a photon rocket starts e^that =', Math.exp(rap).toPrecision(3), 'times its arrival mass');
// the answer slide: ship time at 1 g, flip and burn, against distance
const px0 = K.trip.flipBurn(4.2465, g);
console.log('Answer: 1 g ship time to Proxima', px0.tau.toFixed(3), ', the centre', gcFb.tau.toFixed(3), ', Andromeda', m31Fb.tau.toFixed(3), '; x10 per', (2 / g * Math.log(10)).toFixed(3), 'yr');
has('\\cM{3.5 years} to Proxima, \\cM{19.8} to the centre, \\cM{28.6} to Andromeda', 'answer: Proxima, the centre, Andromeda'); has('4.46 years', 'ten times further');
near(2 / g * Math.log(10), 4.461, 5e-4, 'ten times further per 4.46 years');
console.log('  straight there and back:', (2 * m31Fb.tau).toFixed(3), 'yr on board,', (2 * m31Fb.t).toFixed(0), 'yr at home');
const sc = sb.TeXCast.sceneMath;
near(2 / g * Math.acosh(1 + g * 2.5e6 / 2), m31Fb.tau, 1e-9, 'the ladder curve is SR Kit\'s flip and burn');
near(px0.tau, 3.5, 0.05, 'Proxima 3.5'); near(gcFb.tau, 19.8, 0.05, 'centre 19.8'); near(m31Fb.tau, 28.6, 0.05, 'Andromeda 28.6');
has('57 years for you, \\cH{5 million} for home', 'there and back'); near(2 * m31Fb.tau, 57.2, 0.05, 'there and back, ship');
near(2 * m31Fb.t / 1e6, 5.0, 0.01, 'there and back, home');
// the opening: the dot on the ladder and light's 2.5 million years
has('\\cM{28.6 years} by your own clock', 'the dot'); has('\\cL{2.5 million years}', 'light to Andromeda');
// the light clock
has('ticks \\cM{4} times to our \\cH{5}', 'light clock'); near(1 / Math.sqrt(1 - 0.36), 1.25, 1e-12, 'gamma at 0.6 c');
// the road: lengths along the road shrink by gamma; at the flip the rest of it is c^2/g whatever the destination
for (const [b, gtxt, dtxt] of [[0.9, '2.29', '1.09 million light-years'], [0.99, '7.09', '353\\,000 light-years']]) {
  const gm = 1 / Math.sqrt(1 - b * b), d = 2.5e6 / gm;
  console.log('Road at', b, 'c: gamma', gm.toFixed(3), ', road', Math.round(d), 'ly');
  near(+gm.toFixed(2), +gtxt, 1e-9, 'road gamma at ' + b); has('$\\gamma=' + gtxt + '$', 'road gamma at ' + b); has(dtxt, 'road at ' + b);
  near(Math.round(d / (b === 0.9 ? 1e4 : 1e3)), b === 0.9 ? 109 : 353, 0, 'road length at ' + b);
  has('eta=' + Math.atanh(b).toFixed(4), 'road key at ' + b);
}
{ const rest = 1.25e6 / m31Fb.gammaPeak;
  console.log('Road at the flip: gamma', Math.round(m31Fb.gammaPeak), ', the 1.25 million ly left are', rest.toFixed(4), 'ly; c^2/g =', (1 / g).toFixed(4));
  has('eta=' + m31Fb.phiPeak.toFixed(4), 'road key at the flip'); near(rest, 0.97, 0.005, 'the rest of the road at the flip');
  near(rest, 1 / g, 0.001, 'the rest of the road is c^2/g'); has('\\cM{0.97 light-years}', 'the rest of the road');
  near(m31Fb.gammaPeak / 1e6, 1.3, 0.05, 'gamma at the flip'); has('$\\gamma\\approx1.3$ million', 'gamma at the flip');
  near(shortOfC(m31Fb.phiPeak) * 1000, 0.09, 0.005, 'c - v at the flip'); }
// rapidity: boosts of 0.5 c, and 1 g
has('$0.8\\,c$, $0.929\\,c$', 'adding 0.5 c'); near(Math.tanh(3 * p0), 0.929, 5e-4, 'three boosts');
near(Math.tanh(7 * p0), 0.99909, 5e-6, 'seven boosts');
has('\\cM{1.03} a year', 'rapidity per year'); near(g, 1.03, 0.005, 'rapidity per year');
console.log('At high rapidity gamma doubles asymptotically every', (Math.log(2) / g).toFixed(4),
  'years at 1 g (', (12 * Math.log(2) / g).toFixed(2), 'months)');
has('at high rapidity', 'qualify gamma-doubling approximation');
has('doubles every 8 months', 'asymptotic gamma doubling'); near(12 * Math.log(2) / g, 8, 0.1, 'gamma doubling, months');
const firstDouble = Math.acosh(2) / g, million = Math.acosh(1e6) / g;
console.log('From rest at 1 g: first doubling', firstDouble.toFixed(4), 'yr; gamma one million', million.toFixed(4), 'yr');
near(firstDouble, 1.28, 0.01, 'first gamma doubling from rest, years');
near(million, 14.1, 0.05, 'gamma one million from rest, years');
has('1.28 years', 'first gamma doubling note'); has('14.1 years of uninterrupted acceleration', 'million gamma note');
// the fly slide's words
for (const [b, ang, dop] of [[0.5, '60', null], [0.9, '25.8', '4.36'], [0.99, '8.1', null], [0.999, '2.6', '44.7']]) {
  const phi = Math.atanh(b), s = K.optics.observe(phi, 0, 1, 0), f = K.optics.observe(phi, 1, 0, 0);
  near(+(s.thp * 180 / Math.PI).toFixed(ang.includes('.') ? 1 : 0), +ang, 1e-9, 'ring at ' + b); has('$' + ang + '^\\circ$', 'ring at ' + b);
  if (dop) { near(+f.D.toFixed(dop.split('.')[1].length), +dop, 1e-9, 'Doppler at ' + b); has('\\cL{' + dop + '}', 'Doppler at ' + b); }
}
// the twins: the round trip to Proxima, and the ship's "now" (the scene draws t_home = t - v x along its rest frame)
{ const rt2 = sb.TeXCast.sceneMath.roundTrip(px[2], g), T2 = rt2.T, tau2 = rt2.tau;
  const tOf = q => { let lo = 0, hi = T2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (rt2.at(m)[1] < q) lo = m; else hi = m; } return (lo + hi) / 2; };
  const homeNow = q => { const t = tOf(q), h = 1e-6, v = (rt2.at(Math.min(T2, t + h))[0] - rt2.at(Math.max(0, t - h))[0]) / (Math.min(T2, t + h) - Math.max(0, t - h)); return t - v * rt2.at(t)[0]; };
  const q1 = tau2 / 4, q3 = 3 * tau2 / 4;
  console.log('Twins: home', T2.toFixed(3), 'yr, ship', tau2.toFixed(3), 'yr; in the ship\'s now, home reads', homeNow(q1).toFixed(3), 'at ship', q1.toFixed(3),
    ', then', homeNow(q3).toFixed(3), 'at ship', q3.toFixed(3));
  near(homeNow(q1), Math.tanh(fb.phiPeak) / g, 1e-6, 'home in the ship\'s now at the end of leg 1: tanh(phi) c/g');
  near(homeNow(tau2 / 2), T2 / 2, 1e-6, 'home in the ship\'s now at the turn: half the trip');
  has('\\cH{11.7 years}, you \\cM{7.1}', 'twins totals'); near(T2, 11.744, 5e-4, 'twins home'); near(tau2, 7.084, 5e-4, 'twins ship');
  has('for 1.8 years', 'end of leg 1'); near(q1, 1.77, 0.01, 'end of leg 1');
  has('\\cN{0.9}', 'home at the end of leg 1'); near(homeNow(q1), 0.92, 0.005, 'home at the end of leg 1');
  has('\\cN{10.8 years}', 'home at the end of leg 3'); near(homeNow(q3), 10.82, 0.01, 'home at the end of leg 3');
  has('nowTo=0.25', 'key: end of leg 1'); has('nowTo=0.75', 'key: end of leg 3'); }
// the horizon: a flash sent at te < c/g catches the ship at t* = te(2 - a te)/(2(1 - a te))
for (const te of [0.25, 0.5, 0.75]) {
  const ts = te * (2 - g * te) / (2 * (1 - g * te)), x = (Math.sqrt(1 + (g * ts) ** 2) - 1) / g;
  near(ts - x, te, 1e-9, 'flash at ' + te + ' catches the ship');
}
console.log('Horizon at 1 g: c/g =', (1 / g).toFixed(4), 'yr, c^2/g =', (1 / g).toFixed(4), 'ly');
has('\\cN{0.97 years}', 'horizon'); near(1 / g, 0.969, 5e-4, 'c/g');
if (bad) { console.log(bad, 'mismatches'); process.exit(1); }
console.log('Scenes and text agree with SR Kit.');
