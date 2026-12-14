#!/usr/bin/env node
/* numbers.js: prints every number the showcase's text quotes, computed by SR Kit, and checks that
   the scenes' own formulas (showcase/scenes.js) agree with SR Kit.
     node showcase/numbers.js
   Part of demo_TeXCast_SRKit. MIT licence (see LICENSE). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const sb = {console, Math, performance: {now: () => 0}};
sb.window = sb; sb.self = sb; sb.globalThis = sb;
const comps = {};
sb.TeXCast = {component: (n, c) => { comps[n] = c; }};
vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(root, 'vendor/SRKit/navigator/srkit-views.js'), 'utf8'), sb);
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
const far = K.trip.flipBurn(100000, g);
console.log('Across the Galaxy, 100000 ly at 1 g: ship', far.tau.toFixed(2), 'yr, galaxy', far.t.toFixed(0), 'yr, peak gamma', far.gammaPeak.toFixed(0));
// the sky in showcase.tex: the fly slide's keys are speeds that move evenly in rapidity (TeXCast's
// speed type), and the galaxy slide starts from the last of them and keeps pace with the map
const tex = fs.readFileSync(path.join(__dirname, 'showcase.tex'), 'utf8');
if (!tex.includes('types={beta=speed}')) { console.log('MISSING in showcase.tex: types={beta=speed} on the fly slide'); bad++; }
for (const b of [0.5, 0.9, 0.99, 0.999]) {
  if (!tex.includes('beta=' + b + ',')) { console.log('MISSING in showcase.tex: beta=' + b, '(rapidity', Math.atanh(b).toFixed(4) + ')'); bad++; }
}
if (!tex.includes('eta=' + Math.atanh(0.999).toFixed(4))) { console.log('MISSING in showcase.tex: the galaxy sky starts at eta=' + Math.atanh(0.999).toFixed(4)); bad++; }
const etaPeak = far.phiPeak, tau0 = Math.atanh(0.999) / (2 * etaPeak);
console.log('  sky: peak rapidity', etaPeak.toFixed(4), '(acosh of gamma', far.gammaPeak.toFixed(0) + '); map starts at tau', tau0.toFixed(4));
near(etaPeak, Math.acosh(far.gammaPeak), 1e-6, 'peak rapidity');
if (!tex.includes('eta=' + etaPeak.toFixed(4)) || !tex.includes('tau=' + tau0.toFixed(4))) { console.log('MISMATCH galaxy slide eta/tau'); bad++; }
console.log('  CMB ahead at the turn-round: hottest', (2.7255 * Math.exp(etaPeak)).toFixed(0), 'K');
// charts slide: preset 8 rides to Proxima, flip and burn, so its peak is the flip
near(Math.tanh(fb.phiPeak), 0.9496, 5e-4, 'Proxima peak beta'); near(fb.gammaPeak, 3.1918, 5e-4, 'Proxima peak gamma');
if (!tex.includes('0.95')) { console.log('MISSING in showcase.tex: 0.95 c on the charts slide'); bad++; }
if (!tex.includes(fb.gammaPeak.toFixed(2))) { console.log('MISSING in showcase.tex: gamma', fb.gammaPeak.toFixed(2), 'on the charts slide'); bad++; }
// diamond slide: preset 11 rides to the Galactic centre, 26,000 ly
const gc = K.trip.flipBurn(26000, g);
console.log('Galactic centre 26000 ly at 1 g: ship', gc.tau.toFixed(3), 'yr, galaxy', gc.t.toFixed(2), 'yr, peak gamma', gc.gammaPeak.toFixed(1));
for (const [want, what] of [[gc.tau.toFixed(1), 'ship years'], [Math.round(gc.t).toLocaleString('en-US').replace(',', '\\,'), 'galaxy years'], [(Math.round(gc.gammaPeak / 100) * 100).toLocaleString('en-US').replace(',', '\\,'), 'peak gamma']]) {
  if (!tex.includes(want)) { console.log('MISSING in showcase.tex:', want, '(' + what + ') on the diamond slide'); bad++; }
}
// penrose slide: a flash sent at te < c/g catches the ship at t* = te(2 - a te)/(2(1 - a te))
for (const te of [0.25, 0.5, 0.75]) {
  const ts = te * (2 - g * te) / (2 * (1 - g * te)), x = (Math.sqrt(1 + (g * ts) ** 2) - 1) / g;
  near(ts - x, te, 1e-9, 'flash at ' + te + ' catches the ship');
}
console.log('Horizon at 1 g: c/g =', (1 / g).toFixed(4), 'yr, c^2/g =', (1 / g).toFixed(4), 'ly');
if (bad) { console.log(bad, 'mismatches'); process.exit(1); }
console.log('Scenes agree with SR Kit.');
