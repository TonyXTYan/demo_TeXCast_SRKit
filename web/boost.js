/* Lesson 1's boost as a TeXCast component: the station, the ship at 0.6 c and their axes, drawn by
   an observer moving at speed v (a fraction of c). TeXCast tweens v as a speed (evenly in
   rapidity), so the diagram turns steadily from the station's frame into the ship's.
   It draws the same scene, at the same size and in the same style, as lesson 1's SR Kit
   (srkit-edu) figures l01-boost-step*.svg: 40 px per year and light-year, x from -5 to 5 ly,
   t from -1 to 8 yr. Part of demo_TeXCast_SRKit, MIT licence (see LICENSE). */
(function () {
  'use strict';
  const W = 464, H = 426, L = 50, R = 450, T = 14, B = 374, X0 = 250, Y0 = 334, K = 40;   // plot box, origin, px per unit
  const C = { surface: '#fcfcfb', grid: '#e1e0d9', frame: '#898781', label: '#52514e', light: '#c78300',
    station: '#006d00', ship: '#2a78d6', shipAxes: '#d55181' };
  const V_SHIP = 0.6;
  const f2 = (n) => n.toFixed(2);
  const px = (x) => X0 + K * x, py = (t) => Y0 - K * t;

  // relative velocity of something moving at w (station's frame), seen by an observer at u
  const rel = (w, u) => (w - u) / (1 - w * u);

  function svg(params) {
    const u = Math.max(-0.999, Math.min(0.999, +params.v || 0));
    const out = [];
    const line = (x1, t1, x2, t2) => `<line x1="${f2(px(x1))}" y1="${f2(py(t1))}" x2="${f2(px(x2))}" y2="${f2(py(t2))}"/>`;
    // a worldline through the origin at velocity w, and the matching space axis (t = w x), both long enough to cross the box
    const timeAxis = (w) => line(-20 * w, -20, 20 * w, 20);
    const spaceAxis = (w) => line(-20, -20 * w, 20, 20 * w);
    const dash = 'stroke-dasharray="9 3 2 3"';

    out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif">`);
    out.push(`<defs><clipPath id="plot"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/></clipPath></defs>`);
    out.push(`<rect width="${W}" height="${H}" fill="${C.surface}"/>`);
    out.push(`<g stroke="${C.grid}" stroke-width="1">`);
    for (let x = -4; x <= 4; x += 2) out.push(line(x, -1, x, 8));
    for (let t = 0; t <= 8; t += 2) out.push(line(-5, t, 5, t));
    out.push('</g>');
    out.push(`<g clip-path="url(#plot)" fill="none" stroke-linejoin="round">`);
    out.push(`<g stroke="${C.light}" stroke-width="1.25" stroke-dasharray="6 4">${line(-20, -20, 20, 20)}${line(20, -20, -20, 20)}</g>`);
    const ws = rel(0, u), wp = rel(V_SHIP, u);   // the station's and the ship's velocities for the observer
    out.push(`<g stroke="${C.station}" stroke-width="1.25" ${dash}>${spaceAxis(ws)}${timeAxis(ws)}</g>`);
    out.push(`<g stroke="${C.shipAxes}" stroke-width="1.25" ${dash}>${spaceAxis(wp)}${timeAxis(wp)}</g>`);
    out.push(`<g stroke="${C.station}" stroke-width="2" ${dash}>${timeAxis(ws)}</g>`);
    out.push(`<g stroke="${C.ship}" stroke-width="2">${timeAxis(wp)}</g>`);
    // clock ticks, every year of each one's own time: at proper time k, t = gamma k and x = w gamma k
    for (const [w, colour] of [[ws, C.station], [wp, C.ship]]) {
      const g = 1 / Math.sqrt(1 - w * w);
      out.push(`<g fill="${colour}" stroke="${C.surface}" stroke-width="1.5">`);
      for (let k = -20; k <= 20; k++) {
        const x = px(w * g * k), y = py(g * k);
        if (x >= L - 3 && x <= R + 3 && y >= T - 3 && y <= B + 3) out.push(`<circle cx="${f2(x)}" cy="${f2(y)}" r="3"/>`);
      }
      out.push('</g>');
    }
    out.push('</g>');
    out.push(`<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="none" stroke="${C.frame}" stroke-width="1"/>`);
    out.push(`<g stroke="${C.frame}" stroke-width="1" fill="${C.label}" font-size="11" text-anchor="middle">`);
    for (let x = -4; x <= 4; x += 2) out.push(`<line x1="${px(x)}" y1="${B}" x2="${px(x)}" y2="${B + 5}"/><text x="${px(x)}" y="${B + 19}" stroke="none">${x < 0 ? '−' + -x : x}</text>`);
    out.push(`<text x="${X0}" y="${B + 38}" font-size="12" stroke="none">x (ly)</text></g>`);
    out.push(`<g stroke="${C.frame}" stroke-width="1" fill="${C.label}" font-size="11" text-anchor="end">`);
    for (let t = 0; t <= 8; t += 2) out.push(`<line x1="${L - 5}" y1="${py(t)}" x2="${L}" y2="${py(t)}"/><text x="${L - 8}" y="${py(t) + 4}" stroke="none">${t}</text>`);
    out.push(`<text x="24" y="194" transform="rotate(-90 24 194)" font-size="12" text-anchor="middle" stroke="none">t (yr)</text></g>`);
    out.push('</svg>');
    return out.join('');
  }

  window.TeXCast.component('lesson1-boost', {
    svg,
    mount(el, params) {
      const draw = (p) => { el.innerHTML = svg(p); const s = el.firstChild; s.setAttribute('width', '100%'); s.setAttribute('height', '100%'); };
      draw(params);
      return { update: draw, destroy() { el.innerHTML = ''; } };
    },
  });
})();
