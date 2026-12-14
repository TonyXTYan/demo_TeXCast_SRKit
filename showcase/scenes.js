/* scenes.js: the live scenes of the showcase talk, as TeXCast components.
   Part of demo_TeXCast_SRKit. MIT licence (see LICENSE).
   Load after vendor/SRKit/navigator/srkit-views.js, which brings SR Kit (window.SRKit) and the star table.

   Every scene draws on a canvas that covers its box, in millimetres of the slide (x right, y up from the
   bottom left), so drawings line up with text that showcase.tex places on the same 160 x 90 mm canvas.
   In the HTML player a scene runs its own animation loop while its slide is on screen, and TeXCast tweens
   its parameters between steps. Anywhere else (the PDF stills, drawn in Chrome) it draws one frame, at
   the time given by the parameter t (seconds), so the stills are the same on every build.

   Components:
     sc-sky        the real sky (SIMBAD stars) seen from a ship moving at beta towards (lon, lat)
     sc-clock      a light clock at rest and a moving one
     sc-spacetime  Minkowski diagrams; mode = lattice | now | compose | twins | rindler | shell | fourv
   Units in the diagrams: c = 1, years and light-years. */
(function () {
  'use strict';
  const TC = window.TeXCast;
  if (!TC || !TC.component) return;

  // ------------------------------------------------------------------ colours (as in texcast-style-showcase.tex)
  const COL = {
    light: '255,181,71',    // light: amber
    matter: '90,210,255',   // matter, ships, moving frames: cyan
    home: '110,230,140',    // home, the rest frame: green
    now: '255,90,200',      // "now", simultaneity: magenta
    inv: '180,140,255',     // invariants: violet
    ink: '243,237,226',     // text
    dim: '154,166,184',     // secondary
    grid: '70,84,112',      // rest-frame grid
    bg: '6,8,14',           // night, for outlines behind labels
  };
  const rgba = (c, a) => 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const num = (v, d) => (v == null || v === '' || isNaN(+v) ? d : +v);
  // a drawing context that draws nothing, for working out a scene's points without painting it
  const NOCTX = (() => { const f = function () {}; const p = new Proxy(f, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : typeof k === 'symbol' ? undefined : p), apply: () => p, set: () => true});
    return p; })();

  // ------------------------------------------------------------------ the scene runner
  // draw(ctx, P, time, env): ctx is in mm, y up. env: {W, H (mm), s (px per mm), live, dt, tl (s since mount,
  // or since the mode last changed), st (the scene's own state), user (drags and tilt, see below)}.
  // A scene carried to the next slide (TeXCast carries backdrops of the same kind) keeps running; when its
  // mode changes, the old mode's picture fades out over the new one's for MODE_FADE seconds.
  // opts.look: the scene can be looked around: drags turn user.yaw and user.pitch (degrees, with a little
  // glide after letting go), and the device's tilt, once turned on, sets user.q (a rotation, 3x3 rows).
  const MODE_FADE = 0.9;
  function scene(name, draw, opts) {
    opts = opts || {};
    TC.component(name, {
      mount(el, params, box) {
        const cv = document.createElement('canvas');
        cv.style.cssText = 'display:block;width:100%;height:100%';
        el.appendChild(cv);
        const ctx = cv.getContext('2d');
        const live = !!(el.closest && el.closest('.slide'));
        let P = Object.assign({}, params), raf = 0, dead = false, last = 0;
        const born = performance.now(), st = {};
        let modeBorn = born, old = null, oldCv = null;   // old: {P, t0} of the mode fading out
        let shown = {}, shownKey = '', dry = {}, dryKey = null;   // the points the last frame reported, and for which values
        const user = {yaw: 0, pitch: 0, vy: 0, vp: 0, held: false, q: null, q0: null};
        function frame(now) {
          if (dead) return;
          // the laid-out size, not the drawn one: a zoom or a filmstrip move scales the slide, and
          // the canvas should not be resized (and cleared) on every frame of it
          let rw = el.offsetWidth, rh = el.offsetHeight;
          if (!rw || !rh) { const r = el.getBoundingClientRect(); rw = r.width; rh = r.height; }
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const W = Math.max(2, Math.round(rw * dpr)), H = Math.max(2, Math.round(rh * dpr));
          if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
          const s = W / box.width;
          const dt = live ? clamp((now - (last || now)) / 1000, 0, 0.05) : 0;
          last = now;
          const time = live ? now / 1000 : num(P.t, 0);
          const tl = live ? (now - modeBorn) / 1000 : num(P.t, 0);
          if (!user.held && (user.vy || user.vp)) {   // the glide after a drag
            user.yaw += user.vy * dt; user.pitch = clamp(user.pitch + user.vp * dt, -89, 89);
            const f = Math.exp(-3.5 * dt); user.vy *= f; user.vp *= f;
            if (Math.abs(user.vy) + Math.abs(user.vp) < 0.05) user.vy = user.vp = 0;
          }
          const pins = {};   // points for LaTeX labels (\Label): env.pin(name, x, y, opacity), in mm, y up
          const env = {W: box.width, H: box.height, s, live, dt, tl, st, user, pin: (n, x, y, a) => { pins[n] = [x, y, a == null ? 1 : a]; }};
          paint(ctx, W, H, s, P, time, env);
          shown = pins; shownKey = JSON.stringify(P);
          if (old) {   // the mode before, fading out over this one
            const u = (now - old.t0) / 1000 / MODE_FADE;
            if (u >= 1 || !live) old = null;
            else {
              oldCv = oldCv || document.createElement('canvas');
              if (oldCv.width !== W || oldCv.height !== H) { oldCv.width = W; oldCv.height = H; }
              const o = oldCv.getContext('2d');
              paint(o, W, H, s, old.P, time, Object.assign({}, env, {tl: (now - old.born) / 1000, st: old.st, pin() {}}));
              ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - smooth(u); ctx.drawImage(oldCv, 0, 0); ctx.globalAlpha = 1;
            }
          }
          if (live) raf = requestAnimationFrame(frame);
        }
        function paint(c, W, H, s, Q, time, env) {
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.globalCompositeOperation = 'source-over';
          c.clearRect(0, 0, W, H);
          c.setTransform(s, 0, 0, -s, 0, H);
          try { draw(c, Q, time, env); } catch (e) { console.error(e); }
          c.globalAlpha = 1;
        }
        if (live) raf = requestAnimationFrame(frame); else frame(0);
        const inst = {
          update(p) {
            if (live && p.mode != null && P.mode != null && String(p.mode) !== String(P.mode)) {
              const now = performance.now();
              old = {P: Object.assign({}, P), t0: now, born: modeBorn, st: Object.assign({}, st)};
              modeBorn = now; for (const k in st) delete st[k];
              P = Object.assign({}, p);   // a new mode starts clean: nothing leaks in from the last one
            } else P = Object.assign({}, P, p);
            if (!live) frame(0);
          },
          destroy() { dead = true; cancelAnimationFrame(raf); cv.remove(); },
          // the points for the values set now: the last frame's when it drew them, or else worked out without painting,
          // so a label is where it belongs even while frames come slowly
          anchors() {
            const k = JSON.stringify(P);
            if (k === shownKey) return shown;
            if (k !== dryKey) {
              dryKey = k; const pins = {}; dry = pins;
              try { draw(NOCTX, P, num(P.t, 0), {W: box.width, H: box.height, s: 1, live: false, dt: 0, tl: num(P.t, 0), st: {}, user,
                pin: (n, x, y, a) => { pins[n] = [x, y, a == null ? 1 : a]; }}); } catch (e) {}
            }
            return dry;
          },
        };
        if (opts.look && live) {
          let lastT = 0;
          inst.drag = d => {
            const fov = clamp(num(P.fov, 100), 2, 300), now = performance.now();
            if (d.phase === 'start') { user.held = true; user.vy = user.vp = 0; lastT = now; return; }
            if (d.phase === 'end') { user.held = false; if (now - lastT > 120) user.vy = user.vp = 0; return; }
            // grab the sky: moving the pointer right brings what was on the left into view
            const dy = -d.dx * fov * 0.6, dp = d.dy * fov * 0.6 * box.height / box.width, dts = Math.max(0.008, (now - lastT) / 1000);
            user.yaw += dy; user.pitch = clamp(user.pitch + dp, -89, 89);
            user.vy = 0.7 * user.vy + 0.3 * dy / dts; user.vp = 0.7 * user.vp + 0.3 * dp / dts; lastT = now;
          };
          inst.tilt = o => {
            if (!o || o.alpha == null) { user.q = user.q0 = null; return; }
            const R = rotOf(o.alpha, o.beta, o.gamma, o.screen || 0);
            if (!user.q0) user.q0 = R;
            user.q = mulT(user.q0, R);   // the device's turn since the first reading, in its first frame
          };
        }
        return inst;
      },
    });
  }
  // the device's orientation (W3C: R = Rz(alpha) Rx(beta) Ry(gamma), then the screen's rotation) as rows
  function rotOf(a, b, g, scr) {
    const R = Math.PI / 180, ca = Math.cos(a * R), sa = Math.sin(a * R), cb = Math.cos(b * R), sb = Math.sin(b * R);
    const cg = Math.cos(g * R), sg = Math.sin(g * R), cs = Math.cos(-scr * R), ss = Math.sin(-scr * R);
    const M = [[ca * cg - sa * sb * sg, -sa * cb, ca * sg + sa * sb * cg],
               [sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * sb * cg],
               [-cb * sg, sb, cb * cg]];
    const S = [[cs, -ss, 0], [ss, cs, 0], [0, 0, 1]];
    return mul(M, S);
  }
  function mul(A, B) { return A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])); }
  function mulT(A, B) { const T = [0, 1, 2].map(i => [A[0][i], A[1][i], A[2][i]]); return mul(T, B); }

  // ------------------------------------------------------------------ drawing helpers (mm, y up)
  function background(ctx, env, glow) {
    const g = ctx.createRadialGradient(env.W * 0.42, env.H * 0.55, 2, env.W * 0.5, env.H * 0.5, env.W * 0.75);
    g.addColorStop(0, glow || '#0d1426');
    g.addColorStop(0.55, '#070b16');
    g.addColorStop(1, '#03050a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, env.W, env.H);
  }
  // a glowing stroke: path(ctx) adds the path; w is the core width in mm
  function glow(ctx, path, col, w, k) {
    k = k == null ? 1 : k;
    if (k <= 0.002) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [m, a] of [[9, 0.035], [4.5, 0.08], [2.2, 0.22], [1, 0.95]]) {
      ctx.lineWidth = w * m; ctx.strokeStyle = rgba(col, a * k);
      ctx.beginPath(); path(ctx); ctx.stroke();
    }
    ctx.restore();
  }
  function line(ctx, pts, col, w, k, dash) {
    if (!(k > 0.002)) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = w; ctx.strokeStyle = rgba(col, k);
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    trace(ctx, pts);
    ctx.stroke();
    ctx.restore();
  }
  // a polyline; a null in it starts a new piece (see clipPts)
  function trace(c, pts) { let up = true; for (const p of pts) { if (!p) { up = true; continue; } if (up) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); up = false; } }
  // the parts of a polyline inside a box [x0, y0, x1, y1], pieces split by null: a line that runs off to
  // infinity is cut at the box, so the canvas never gets coordinates far outside it (which it draws wrongly)
  function clipPts(pts, b) {
    const out = []; let open = false;
    const inside = p => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      if (!p || !q || !isFinite(p[0] + p[1] + q[0] + q[1])) { if (open) { out.push(null); open = false; } continue; }
      // Liang-Barsky
      let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
      const cut = (pp, qq) => { if (pp === 0) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
      if (!(cut(-dx, p[0] - b[0]) && cut(dx, b[2] - p[0]) && cut(-dy, p[1] - b[1]) && cut(dy, b[3] - p[1]))) { if (open) { out.push(null); open = false; } continue; }
      const a = [p[0] + t0 * dx, p[1] + t0 * dy], e = [p[0] + t1 * dx, p[1] + t1 * dy];
      if (!open || t0 > 0) { if (open) out.push(null); out.push(a); }
      out.push(e); open = t1 === 1;
      if (!open) out.push(null);
    }
    return out;
  }
  function spark(ctx, x, y, r, col, k) {
    k = k == null ? 1 : k;
    if (k <= 0.002) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, rgba('255,255,255', k));
    g.addColorStop(0.12, rgba(col, 0.95 * k));
    g.addColorStop(0.35, rgba(col, 0.28 * k));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.restore();
  }
  // text with a dark outline, for labels that sit over bright lines
  function halo(ctx, s, x, y, size, col, k, align, weight) {
    if (!(k > 0.002)) return;
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, -1);
    ctx.font = (weight || '400') + ' ' + size + 'px "TeX Gyre Heros", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.35;
    ctx.strokeStyle = rgba(COL.bg, 0.85 * k); ctx.strokeText(s, 0, 0);
    ctx.fillStyle = rgba(col, k); ctx.fillText(s, 0, 0);
    ctx.restore();
  }
  function text(ctx, s, x, y, size, col, k, align, weight) {
    if (!(k > 0.002)) return;
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, -1);
    ctx.font = (weight || '400') + ' ' + size + 'px "TeX Gyre Heros", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(col, k);
    ctx.fillText(s, 0, 0);
    ctx.restore();
  }
  function clipRect(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); }

  // ------------------------------------------------------------------ the sky
  // Star table: SR Kit's Navigator table from SIMBAD (ODbL; IAU names, CC BY). Fields l, b, d_ly, mag, ci, ...
  let STARS = null;
  function stars() {
    if (STARS) return STARS;
    const page = window.SRKitViewsPage;
    const raw = page && page.stars ? (typeof page.stars === 'string' ? JSON.parse(page.stars) : page.stars) : {stars: []};
    const R = Math.PI / 180;
    STARS = raw.stars.map(s => {
      const l = s[0] * R, b = s[1] * R, ci = clamp(+s[4] || 0.6, -0.4, 2.2);
      // B - V to effective temperature (Ballesteros 2012)
      const T = 4600 * (1 / (0.92 * ci + 1.7) + 1 / (0.92 * ci + 0.62));
      return {v: [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)], m: +s[3], T, name: s[6] || ''};
    });
    return STARS;
  }
  // blackbody colour of temperature T (K) as sRGB 0..255 (Helland's fit, continued to the hot limit)
  function bbRGB(T) {
    if (T > 40000) { const k = smooth((Math.log(T) - Math.log(40000)) / 3); return [155 - 10 * k, 180 - 6 * k, 255]; }
    const t = clamp(T, 900, 40000) / 100;
    let r, g, b;
    if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
    else { r = 329.70 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  // sprites: a soft star image per colour bucket
  const SPRITES = {};
  function sprite(rgb) {
    const key = rgb.map(x => Math.round(x / 12)).join(',');
    if (SPRITES[key]) return SPRITES[key];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    const col = rgb.map(Math.round).join(',');
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.08, 'rgba(' + col + ',1)');
    grd.addColorStop(0.22, 'rgba(' + col + ',.35)');
    grd.addColorStop(0.5, 'rgba(' + col + ',.08)');
    grd.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return (SPRITES[key] = c);
  }
  const XV = 26160;  // h c / (k lambda) for lambda = 550 nm (V band), in kelvin

  /* sc-sky parameters
       eta     rapidity of the ship (beta = tanh eta); used when given, else beta
       ax, ay  where on the slide dead ahead is drawn, as fractions of its width and height (0.5, 0.5)
       beta    speed as a fraction of c (tween it with type speed)
       lon, lat  direction of travel and of the view centre, galactic, degrees
       spin    degrees per second added to lon in the live player (a slow drift)
       fov     field of view across the box, degrees (stereographic projection)
       ring    0..1: draw where the stars that were at right angles to the motion are now seen
       labels  0..1: names of the brightest stars
       quiet   x0,y0,x1,y1 in mm (y up): no names inside this box, where the slide's text is
       gain    brightness: 0 is the naked eye (stars down to about V = 6.5 show)
     Optics: aberration and Doppler from SR Kit (optics.observe). A star's brightness in V is that of a
     blackbody at its temperature: seen from a moving ship a point source's spectrum at frequency nu is
     D^-2 B_nu(T D) (photon flux rises as D^2, frequencies as D), so the V-band flux changes by
     D^-2 (e^x - 1) / (e^(x/D) - 1) with x = h nu_V / k T, and its colour is that of a blackbody at D T.
     The cosmic microwave background: I_nu / nu^3 is invariant, so in direction theta' it looks like a
     blackbody at D T_CMB. Its V-band surface brightness, as a fraction of the Sun's, is
     (e^x_sun - 1) / (e^(x_V / (D T_CMB)) - 1); integrated over the sky it gives the brightness of the
     point ahead, drawn as one star (it shows only above gamma ~ 150, where D T_CMB passes 1000 K).
     Looking around (drag, or the device's tilt) turns the camera; the ship's motion stays where it was. */
  // the CMB seen ahead at rapidity phi: {m, T} (V magnitude of all of it, hottest temperature), or null
  const T_CMB = 2.7255, X_SUN = XV / 5772, OMEGA_SUN = 6.8e-5;
  const CMB_CACHE = {};
  function cmbAhead(phi) {
    if (phi < 4.5) return null;   // gamma < 45: D T_CMB < 250 K, nothing in V
    const key = phi.toFixed(3);
    if (key in CMB_CACHE) return CMB_CACHE[key];
    const g = Math.cosh(phi), b = Math.tanh(phi), n = 400, la = Math.log(1e-9), lb = Math.log(Math.PI);
    let F = 0;
    for (let i = 0; i < n; i++) {   // integral of S(theta') dOmega over ln theta'
      const th = Math.exp(la + (lb - la) * (i + 0.5) / n), D = 1 / (g * (1 - b * Math.cos(th)));
      const S = Math.expm1(X_SUN) / Math.expm1(XV / (D * T_CMB));
      F += S * 2 * Math.PI * Math.sin(th) * th * (lb - la) / n;
    }
    const out = F > 0 ? {m: -26.74 - 2.5 * Math.log10(F / OMEGA_SUN), T: T_CMB * (1 + b) * g} : null;
    return (CMB_CACHE[key] = out && out.m < 8 ? out : null);
  }
  scene('sc-sky', function (ctx, P, time, env) {
    const W = env.W, H = env.H;
    // the sky is evenly dark: any brightening comes from the physics (beaming and the CMB, both centred on the direction
    // of travel, which follows a drag or a tilt), never from the screen's centre
    ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
    const phi = P.eta != null && P.eta !== '' ? Math.max(0, num(P.eta, 0)) : Math.atanh(clamp(num(P.beta, 0), 0, 0.9999999));
    const R = Math.PI / 180;
    const lon = (num(P.lon, 0) + (env.live ? num(P.spin, 0) * time : num(P.spin, 0) * num(P.t, 0))) * R;
    const lat = num(P.lat, 0) * R, fov = clamp(num(P.fov, 100), 2, 300) * R;
    const gain = num(P.gain, 0);
    // ship axes: forward f, right r, up u (galactic)
    const f = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    let r = [f[1], -f[0], 0]; const rn = Math.hypot(r[0], r[1]) || 1; r = [r[0] / rn, r[1] / rn, 0];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    // the camera: the ship's axes turned by the user's drag (yaw about u, pitch about r), then by the tilt
    const U = env.user || {}, yw = num(U.yaw, 0) * R, pt = num(U.pitch, 0) * R;
    const lin = (a, x, b, y) => [a * x[0] + b * y[0], a * x[1] + b * y[1], a * x[2] + b * y[2]];
    const f1 = lin(Math.cos(yw), f, Math.sin(yw), r), r1 = lin(Math.cos(yw), r, -Math.sin(yw), f);
    let cf = lin(Math.cos(pt), f1, Math.sin(pt), u), cu = lin(Math.cos(pt), u, -Math.sin(pt), f1), cr = r1;
    if (U.q) {
      const q = U.q, w = (x, y, z) => [x * cr[0] + y * cu[0] - z * cf[0], x * cr[1] + y * cu[1] - z * cf[1], x * cr[2] + y * cu[2] - z * cf[2]];
      const nr = w(q[0][0], q[1][0], q[2][0]), nu = w(q[0][1], q[1][1], q[2][1]), nb = w(q[0][2], q[1][2], q[2][2]);
      cr = nr; cu = nu; cf = [-nb[0], -nb[1], -nb[2]];
    }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const k = (W / 2) / (2 * Math.tan(fov / 4));   // stereographic: rho = 2 tan(theta'/2)
    const cx = W * clamp(num(P.ax, 0.5), 0, 1), cy = H * clamp(num(P.ay, 0.5), 0, 1);   // where dead ahead is drawn
    // where a direction seen on board (o.f, o.r, o.u in the ship's axes) lands on the slide, or null
    const proj = (of, or, ou) => { const d = lin(of, f, or, r), e = [d[0] + ou * u[0], d[1] + ou * u[1], d[2] + ou * u[2]];
      const fw = dot(e, cf); if (fw < -0.9) return null; const q = 2 / (1 + fw); return [cx + k * dot(e, cr) * q, cy + k * dot(e, cu) * q]; };
    const SR = window.SRKit, obs = SR && SR.optics && SR.optics.observe;
    const list = stars(), labels = num(P.labels, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const named = [];
    for (const s of list) {
      const a = s.v[0] * f[0] + s.v[1] * f[1] + s.v[2] * f[2];
      const br = s.v[0] * r[0] + s.v[1] * r[1] + s.v[2] * r[2];
      const bu = s.v[0] * u[0] + s.v[1] * u[1] + s.v[2] * u[2];
      let fw = a, rt = br, up = bu, D = 1;
      if (phi > 1e-9 && obs) { const o = obs(phi, a, br, bu); fw = o.f; rt = o.r; up = o.u; D = o.D; }
      const xy = proj(fw, rt, up); if (!xy) continue;
      const X = xy[0], Y = xy[1];
      if (X < -3 || X > W + 3 || Y < -3 || Y > H + 3) continue;
      const x = XV / s.T;
      const ratio = D === 1 ? 1 : Math.expm1(x) / Math.expm1(x / D) / (D * D);
      if (!(ratio > 0)) continue;
      const m = s.m - 2.5 * Math.log10(ratio) - gain;
      if (m > 7.2) continue;
      const L = Math.pow(10, -0.4 * (m - 6.5));          // 1 at the naked-eye limit
      const a0 = clamp(0.22 * Math.sqrt(L), 0, 1);
      const rad = clamp(0.35 + 0.33 * Math.log10(1 + L), 0.35, 3.2);
      const rgb = bbRGB(s.T * D);
      ctx.globalAlpha = a0;
      ctx.drawImage(sprite(rgb), X - rad, Y - rad, 2 * rad, 2 * rad);
      if (labels > 0 && s.name && s.m < 1.0 && m < 2.5) named.push([s.name, X, Y, rad]);
    }
    // the cosmic microwave background ahead, as one point
    const cmb = cmbAhead(phi), ahead = proj(1, 0, 0);
    if (cmb && ahead) {
      const m = cmb.m - gain, L = Math.pow(10, -0.4 * (m - 6.5));
      const rad = clamp(0.35 + 0.33 * Math.log10(1 + L), 0.35, 3.6), img = sprite(bbRGB(cmb.T));
      ctx.globalAlpha = clamp(0.22 * Math.sqrt(L), 0, 1); ctx.drawImage(img, ahead[0] - rad, ahead[1] - rad, 2 * rad, 2 * rad);
      ctx.globalAlpha = clamp(0.05 * Math.log10(1 + L), 0, 0.6); ctx.drawImage(img, ahead[0] - 4 * rad, ahead[1] - 4 * rad, 8 * rad, 8 * rad);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // where the side stars went: rest-frame angle 90 degrees is seen at tan(theta'/2) = e^-phi
    const ring = num(P.ring, 0);
    if (ring > 0) {
      const th = 2 * Math.atan(Math.exp(-phi)), pts = [];
      for (let i = 0; i <= 180; i++) { const ps = i * 2 * Math.PI / 180, xy = proj(Math.cos(th), Math.sin(th) * Math.cos(ps), Math.sin(th) * Math.sin(ps)); if (xy) pts.push(xy); }
      if (pts.length > 1) line(ctx, pts, COL.inv, 0.28, 0.55 * ring, [1.2, 1.2]);
      if (ahead) spark(ctx, ahead[0], ahead[1], 0.5, COL.light, 0.6 * ring);
    }
    const q = String(P.quiet || '').split(/[ ;]/).map(Number);
    const quiet = q.length === 4 && q.every(Number.isFinite) ? q : null;
    // names, brightest first, each only where it clashes with no name already placed
    const taken = [];
    named.sort((a, b) => b[3] - a[3]);
    for (const [n, X, Y, rad] of named) {
      const x0 = X + rad * 0.6 + 1.2, bx = [x0 - 0.6, Y - 3.2, x0 + 1.3 * n.length + 0.6, Y + 0.4];
      if (quiet && !(X < quiet[0] - 2 || X > quiet[2] || Y < quiet[1] || Y > quiet[3] + 3)) continue;
      if (taken.some(t => bx[0] < t[2] && bx[2] > t[0] && bx[1] < t[3] && bx[3] > t[1])) continue;
      taken.push(bx); text(ctx, n, x0, Y - 1.2, 2.3, COL.dim, 0.75 * labels);
    }
  }, {look: true});

  // ------------------------------------------------------------------ the light clock
  /* sc-clock parameters
       beta   speed of the moving clock (fraction of c)
       moving 0..1: show the moving clock
       tri    0..1: freeze one tick of the moving clock and draw its triangle
       speed  the light's speed on the slide, mm per second (default 30)
     The clocks keep time exactly: the rest clock ticks every 2L/c, the moving one every 2L/(c sqrt(1 - beta^2)). */
  scene('sc-clock', function (ctx, P, time, env) {
    background(ctx, env);
    const st = env.st, beta = clamp(num(P.beta, 0.6), 0, 0.99), gam = 1 / Math.sqrt(1 - beta * beta);
    const c = num(P.speed, 30), L = 34, y0 = 24, y1 = y0 + L, T0 = 2 * L / c;
    const show = num(P.moving, 1), tri = num(P.tri, 0);
    // the rest clock
    const xr = 20;
    // integrate the moving clock (so a change of speed never makes it jump)
    if (st.ph == null || !env.live) {
      st.ph = env.live ? 0 : (num(P.t, 0) / (gam * T0)) % 1;
      st.x = env.live ? 0 : (beta * c * num(P.t, 0)) % 64;
      st.trail = [];
    }
    if (env.live) { st.ph += env.dt / (gam * T0); st.x += beta * c * env.dt; }
    const span = 64, xm0 = 36;
    if (env.live) st.ticks = (st.ticks || 0) + env.dt / (gam * T0);
    const tickR = env.tl / T0, tickM = env.live ? st.ticks : num(P.t, 0) / (gam * T0);
    // mirrors
    function mirrors(x, k) {
      for (const y of [y0, y1]) glow(ctx, c2 => { c2.moveTo(x - 5, y); c2.lineTo(x + 5, y); }, COL.ink, 0.35, 0.8 * k);
      line(ctx, [[x - 5, y0], [x - 5, y1]], COL.inv, 0.12, 0.22 * k);
      line(ctx, [[x + 5, y0], [x + 5, y1]], COL.inv, 0.12, 0.22 * k);
    }
    const zig = p => { const q = p % 1; return q < 0.5 ? y0 + L * 2 * q : y1 - L * 2 * (q - 0.5); };
    mirrors(xr, 1);
    const pr = env.live ? (env.tl / T0) % 1 : (num(P.t, 0) / T0) % 1;
    // the rest clock's photon, with a short trail
    for (let i = 14; i >= 0; i--) spark(ctx, xr, zig(pr - i * 0.006 + 1), 0.55 - i * 0.02, COL.light, i ? 0.25 * (1 - i / 15) : 1);
    // tick counters
    function ticks(x, n, col, k) {
      const shown = Math.floor(n) % 13;
      for (let i = 0; i < 12; i++) spark(ctx, x - 5.5 + i * 1, 18, 0.22, col, (i < shown ? 0.95 : 0.12) * k);
    }
    ticks(xr, tickR, COL.home, 1);
    text(ctx, 'at rest', xr, 13, 2.8, COL.dim, 0.9, 'center');
    if (show > 0) {
      const xm = xm0 + (st.x % span);
      const fade = smooth(Math.min(st.x % span, span - st.x % span) / 4);
      // the photon's path in the lab: a zigzag
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const back = i / 90 * 0.9;            // in periods
        const xx = xm - back * gam * T0 * beta * c;
        if (xx < xm0 - 2) break;
        pts.push([xx, zig(st.ph - back + 10)]);
      }
      if (pts.length > 1) for (let i = 1; i < pts.length; i++)
        line(ctx, [pts[i - 1], pts[i]], COL.light, 0.25, show * fade * 0.7 * (1 - i / pts.length));
      mirrors(xm, show * fade);
      spark(ctx, xm, zig(st.ph + 10), 0.6, COL.light, show * fade);
      ticks(xm0 + span / 2, tickM, COL.matter, show);
      text(ctx, 'moving at ' + String(+beta.toFixed(2)) + ' c,  \u03b3 = ' + gam.toFixed(2),
        xm0 + span / 2, 13, 2.8, COL.matter, 0.9 * show, 'center');
      // the triangle of one half tick, frozen
      if (tri > 0) {
        const half = gam * T0 / 2, b = beta * c * half;   // lab time for one crossing, and the distance moved
        const xa = 52, xb = xa + b;
        glow(ctx, c2 => { c2.moveTo(xa, y0); c2.lineTo(xb, y1); }, COL.light, 0.3, tri);
        glow(ctx, c2 => { c2.moveTo(xa, y0); c2.lineTo(xb, y0); }, COL.matter, 0.3, tri);
        glow(ctx, c2 => { c2.moveTo(xb, y0); c2.lineTo(xb, y1); }, COL.inv, 0.3, tri);
        spark(ctx, xa, y0, 0.5, COL.light, tri); spark(ctx, xb, y1, 0.5, COL.light, tri);
      }
    }
  });

  // ------------------------------------------------------------------ spacetime diagrams
  const G = 1.0322952755535963;   // 1 g in light-years per year squared (SR Kit units.G_PER_YEAR)

  // a 1 g flip-and-burn round trip to distance d and back, by coordinate time: [x(t), tau(t)].
  // Four legs of equal coordinate time, each a piece of hyperbola; tau from SR Kit's closed form.
  function roundTrip(d, a) {
    const tq = Math.sqrt(Math.pow(a * d / 2 + 1, 2) - 1) / a;   // coordinate time to reach d/2 from rest
    const tauq = Math.asinh(a * tq) / a;
    const xs = t => (Math.sqrt(1 + a * a * t * t) - 1) / a;    // distance from rest after time t
    function at(t) {
      t = clamp(t, 0, 4 * tq);
      const leg = Math.min(3, Math.floor(t / tq)), u = t - leg * tq;
      let x, tau;
      if (leg === 0) { x = xs(u); tau = Math.asinh(a * u) / a; }
      else if (leg === 1) { x = d - xs(tq - u); tau = 2 * tauq - Math.asinh(a * (tq - u)) / a; }
      else if (leg === 2) { x = d - xs(u); tau = 2 * tauq + Math.asinh(a * u) / a; }
      else { x = xs(tq - u); tau = 4 * tauq - Math.asinh(a * (tq - u)) / a; }
      return [x, tau];
    }
    return {T: 4 * tq, tau: 4 * tauq, at};
  }
  // where a light pulse x = x0 + s (t - t0) (s = +-1) meets the worldline xw(t), searched in [ta, tb]
  function meet(xw, x0, t0, s, ta, tb) {
    const f = t => xw(t) - (x0 + s * (t - t0));
    let a = ta, b = tb, fa = f(a), fb = f(b);
    if (fa * fb > 0) return null;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) { b = m; fb = fm; } else { a = m; fa = fm; } }
    return (a + b) / 2;
  }

  /* sc-spacetime parameters (all modes)
       mode   lattice | now | compose | twins | rindler | penrose | shell | fourv  (type discrete)
       ox, oy origin on the slide (mm); u  mm per year (and per light-year)
       x0, x1, y0, y1  the area drawn in (mm)
     lattice: phi (rapidity of the cyan frame), swing (live rocking of phi), hyp (0..1 hyperbolae), lat (0..1 frame)
     now:     v (the ship, a fraction of c) or phi (its rapidity), ship (0..1), cone (0..1), sweep (live: the "now" lines sweep up)
     compose: n (how many +0.5c boosts are drawn, may be fractional)
     twins:   prog (0..1 of the trip drawn), pulses (0..1), ticks (0..1)
     rindler: prog (0..1), horizon (0..1)
     penrose: warp (0 plain .. 1 the whole of spacetime in a diamond), L (years from the centre to the top at warp 0 and 1),
              n (grid lines each way), grid, light, horizon, flashes, fan (inertial travellers), labels (each 0..1)
     shell, fourv: phi, swing, fan (0..1) */
  scene('sc-spacetime', function (ctx, P, time, env) {
    background(ctx, env);
    const mode = String(P.mode || 'lattice');
    const ox = num(P.ox, 48), oy = num(P.oy, 44), U = num(P.u, 9);
    const X = (x, t) => [ox + x * U, oy + t * U];
    const x0 = num(P.x0, 0), x1 = num(P.x1, env.W), y0 = num(P.y0, 0), y1 = num(P.y1, env.H);
    const tl = env.tl;
    ctx.save();
    clipRect(ctx, x0, y0, x1, y1);
    // range of coordinates in view
    const xa = (x0 - ox) / U, xb = (x1 - ox) / U, ta = (y0 - oy) / U, tb = (y1 - oy) / U;
    const R = Math.max(Math.abs(xa), Math.abs(xb), Math.abs(ta), Math.abs(tb)) + 1;
    // the rest frame's grid, faint
    function restGrid(k) {
      for (let i = Math.ceil(xa); i <= xb; i++) line(ctx, [X(i, ta), X(i, tb)], COL.grid, i ? 0.1 : 0.18, (i ? 0.35 : 0.6) * k);
      for (let i = Math.ceil(ta); i <= tb; i++) line(ctx, [X(xa, i), X(xb, i)], COL.grid, i ? 0.1 : 0.18, (i ? 0.35 : 0.6) * k);
    }
    // a frame moving at rapidity phi: its lines x' = const and t' = const
    function frame(phi, col, k, step) {
      step = step || 1;
      const ch = Math.cosh(phi), sh = Math.sinh(phi), N = Math.ceil(R * ch + 2);
      for (let i = -N; i <= N; i += step) {
        line(ctx, [X(i * ch - R * 1.5 * sh, -R * 1.5 * ch + i * sh), X(i * ch + R * 1.5 * sh, R * 1.5 * ch + i * sh)], col, i ? 0.13 : 0.3, (i ? 0.5 : 0.95) * k);
        line(ctx, [X(-R * 1.5 * ch + i * sh, i * ch - R * 1.5 * sh), X(R * 1.5 * ch + i * sh, i * ch + R * 1.5 * sh)], col, i ? 0.13 : 0.3, (i ? 0.5 : 0.95) * k);
      }
    }
    function lightCone(k, ex, et) {
      ex = ex || 0; et = et || 0;
      for (const s of [1, -1]) glow(ctx, c => { const a = X(ex - R * 2, et - s * R * 2), b = X(ex + R * 2, et + s * R * 2); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }, COL.light, 0.18, k);
    }
    function lightSparks(k) {   // light leaving the origin, again and again
      for (let j = 0; j < 3; j++) {
        const q = ((tl * 0.35 + j / 3) % 1) * R;
        for (const s of [1, -1]) spark(ctx, ...X(s * q, q), 0.45, COL.light, k * (1 - q / R));
      }
    }
    function hyperbolae(k) {
      for (let s2 = 1; s2 <= 6; s2++) {
        const s = s2 * 1;
        for (const sg of [1, -1]) {
          const pts = [], sp = [];
          for (let i = -60; i <= 60; i++) { const w = i / 60 * 4; pts.push(X(s * Math.sinh(w), sg * s * Math.cosh(w))); sp.push(X(sg * s * Math.cosh(w), s * Math.sinh(w))); }
          line(ctx, pts, COL.inv, 0.18, 0.55 * k);
          line(ctx, sp, COL.inv, 0.12, 0.22 * k, [0.8, 0.8]);
        }
      }
    }
    const phiNow = num(P.phi, 0) + (env.live ? num(P.swing, 0) * Math.sin(time * 0.9) : 0);

    if (mode === 'lattice') {
      restGrid(1);
      hyperbolae(num(P.hyp, 0));
      frame(phiNow, COL.matter, num(P.lat, 1));
      lightCone(1); lightSparks(1);
      // a few events of the moving frame: they slide along their hyperbolae as the frame turns
      const ch = Math.cosh(phiNow), sh = Math.sinh(phiNow), ev = num(P.events, 0);
      for (const [xp, tp] of [[1, 2], [-1, 3], [2, 4], [0, 1], [-2, 2.5]]) {
        const e = X(xp * ch + tp * sh, tp * ch + xp * sh);
        spark(ctx, e[0], e[1], 0.5, COL.now, ev);
      }
      spark(ctx, ox, oy, 0.6, COL.ink, 1);
    } else if (mode === 'now') {
      restGrid(0.7);
      // the ship's speed: v (a fraction of c, which a slider can set) when given, else tanh(phi)
      const ship = num(P.ship, 0), cone = num(P.cone, 0),
        b = P.v != null && P.v !== '' ? clamp(num(P.v, 0), -0.95, 0.95) : Math.tanh(phiNow);
      // events: E1, E2 simultaneous at home; E3 in E1's future
      const E = [[-3, 2.2], [3, 2.2], [-2.2, 4.6]];
      // E1's light cone, shaded
      if (cone > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgba(COL.light, 0.07 * cone);
        const p = [X(E[0][0], E[0][1]), X(E[0][0] + 9, E[0][1] + 9), X(E[0][0] - 9, E[0][1] + 9)];
        ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.closePath(); ctx.fill();
        ctx.restore();
        for (const s of [1, -1]) glow(ctx, c => { c.moveTo(...X(E[0][0], E[0][1])); c.lineTo(...X(E[0][0] + 9 * s, E[0][1] + 9)); }, COL.light, 0.15, cone * 0.8);
      }
      // home and ship worldlines
      glow(ctx, c => { c.moveTo(...X(0, ta - 1)); c.lineTo(...X(0, tb + 1)); }, COL.home, 0.3, 1);
      glow(ctx, c => { c.moveTo(...X(b * (ta - 1), ta - 1)); c.lineTo(...X(b * (tb + 1), tb + 1)); }, COL.matter, 0.3, ship);
      // the "now" lines sweep up: home's is flat, the ship's is tilted (t - b x = const)
      const period = 7, T = env.live ? ((tl / period) % 1) * 7.5 - 1 : num(P.sweepAt, 2.2);
      glow(ctx, c => { c.moveTo(...X(xa - 1, T)); c.lineTo(...X(xb + 1, T)); }, COL.now, 0.16, 0.7);
      if (ship > 0) glow(ctx, c => { c.moveTo(...X(xa - 1, T + b * (xa - 1))); c.lineTo(...X(xb + 1, T + b * (xb + 1))); }, COL.now, 0.16, 0.7 * ship);
      // labels for the now lines
      // they fade in from the bottom edge and out at the top, and step aside from the event labels
      const room = (x, t) => {
        let k = clamp((t - ta - 0.5) / 0.8, 0, 1) * clamp((tb - t - 0.6) / 0.8, 0, 1);
        E.forEach((e, i) => { if (i < 2 || cone > 0) k *= clamp((Math.hypot((x - e[0]) * 0.6, t - e[1]) - 0.5) / 0.6, 0, 1); });
        return k;
      };
      const lh = xa + 0.3, ls = xb - 0.3, th = T + 0.35, ts = T + b * ls + 0.35;
      text(ctx, 'home: now', ...X(lh, th), 2.4, COL.home, 0.8 * room(lh + 1.2, th));
      if (ship > 0) text(ctx, 'ship: now', ...X(ls, ts), 2.4, COL.matter, 0.8 * ship * room(ls - 1.2, ts), 'right');
      // events flash when a now line passes them
      E.forEach((e, i) => {
        if (i === 2 && cone <= 0) return;
        const kk = i === 2 ? cone : 1;
        const dh = Math.abs(T - e[1]), ds = Math.abs(T + b * e[0] - e[1]);
        const fl = Math.max(Math.exp(-dh * dh * 8), ship * Math.exp(-ds * ds * 8));
        spark(ctx, ...X(e[0], e[1]), 0.55 + 0.6 * fl, COL.ink, kk * (0.75 + 0.25 * fl));
        text(ctx, ['A', 'B', 'C'][i], ...X(e[0] + 0.35, e[1] - 0.45), 3, COL.ink, kk * 0.9, 'left', '700');
      });
    } else if (mode === 'compose') {
      restGrid(0.45);
      const n = num(P.n, 0), p0 = Math.atanh(0.5);
      // the unit hyperbola and the light line it never reaches
      const hp = []; for (let i = 0; i <= 120; i++) { const w = i / 120 * 4; hp.push(X(Math.sinh(w), Math.cosh(w))); }
      glow(ctx, c => { hp.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }, COL.inv, 0.2, 0.8);
      glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(R * 2, R * 2)); }, COL.light, 0.25, 1);
      const cols = [COL.matter, COL.now];
      for (let kk = 1; kk <= Math.ceil(n); kk++) {
        const fr = smooth(n - kk + 1);
        const wa = (kk - 1) * p0, wb = (kk - 1 + fr) * p0;
        // the hyperbolic sector between the rays: area phi/2, the same for every boost
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgba(cols[(kk - 1) % 2], 0.16);
        ctx.beginPath(); ctx.moveTo(...X(0, 0));
        for (let i = 0; i <= 40; i++) { const w = wa + (wb - wa) * i / 40; ctx.lineTo(...X(Math.sinh(w), Math.cosh(w))); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        // the ray: a worldline at speed tanh(k phi0)
        const v = Math.tanh(wb);
        glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(v * R * 2, R * 2)); }, COL.matter, 0.2, 0.9 * fr);
        spark(ctx, ...X(Math.sinh(wb), Math.cosh(wb)), 0.5, COL.matter, fr);
        // the label sits just below the ray's end on the hyperbola, pushed off the ray along its normal
        // (the ray has slope 1/v, so its right-hand normal is (1, -v)/sqrt(1 + v^2))
        if (fr > 0.6) {
          const hx = Math.sinh(wb), ht = Math.cosh(wb), nn = Math.hypot(1, v);
          const lbl = kk + ':  ' + Math.tanh(kk * p0).toFixed(kk < 3 ? 1 : 4).replace(/0+$/, '') + ' c';
          halo(ctx, lbl, ...X(hx + 0.45 / nn, ht - 0.45 * v / nn), 2.6, COL.ink, (fr - 0.6) * 2.5);
        }
      }
      spark(ctx, ox, oy, 0.6, COL.ink, 1);
    } else if (mode === 'twins') {
      const trip = roundTrip(4.246, G);   // Proxima Centauri (SIMBAD: 4.246 ly) at 1 g
      const prog = num(P.prog, 1), Tn = prog * trip.T, pulses = num(P.pulses, 0), tk = num(P.ticks, 0);
      restGrid(0.5);
      // light lines from the start, faint
      lightCone(0.25);
      // home
      glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(0, Math.max(Tn, 0.001))); }, COL.home, 0.3, 1);
      line(ctx, [X(0, Tn), X(0, trip.T + 1)], COL.home, 0.15, 0.25, [0.6, 0.8]);
      // ship
      const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200 * trip.T; pts.push([t, X(trip.at(t)[0], t)]); }
      line(ctx, pts.map(p => p[1]), COL.matter, 0.15, 0.25, [0.6, 0.8]);
      glow(ctx, c => { pts.filter(p => p[0] <= Tn).forEach((p, i) => (i ? c.lineTo(...p[1]) : c.moveTo(...p[1]))); }, COL.matter, 0.3, 1);
      // yearly pulses: home -> ship (amber) and ship -> home (amber, the other way)
      const xw = t => trip.at(t)[0];
      if (pulses > 0) {
        for (let y = 1; y < trip.T; y++) {            // home sends on each of its birthdays
          const tm = meet(xw, 0, y, 1, y, trip.T); if (tm == null) continue;
          const tEnd = Math.min(tm, Tn); if (tEnd <= y) continue;
          glow(ctx, c => { c.moveTo(...X(0, y)); c.lineTo(...X(tEnd - y, tEnd)); }, COL.home, 0.1, 0.55 * pulses);
          if (tEnd < tm) spark(ctx, ...X(tEnd - y, tEnd), 0.4, COL.light, pulses);
        }
        // the ship sends on each of its birthdays: find the coordinate time when tau = k
        for (let kk = 1; kk < trip.tau; kk++) {
          let a = 0, b = trip.T; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (trip.at(m)[1] < kk) a = m; else b = m; }
          const ts = (a + b) / 2, xs0 = xw(ts), th = ts + xs0;   // reaches home at t = ts + x
          const tEnd = Math.min(th, Tn); if (tEnd <= ts) continue;
          glow(ctx, c => { c.moveTo(...X(xs0, ts)); c.lineTo(...X(xs0 - (tEnd - ts), tEnd)); }, COL.matter, 0.1, 0.55 * pulses);
          if (tEnd < th) spark(ctx, ...X(xs0 - (tEnd - ts), tEnd), 0.4, COL.light, pulses);
        }
      }
      // birthdays as ticks
      if (tk > 0) {
        for (let y = 1; y <= Math.min(Tn, trip.T); y++) spark(ctx, ...X(0, y), 0.35, COL.home, tk);
        for (let i = 1; i <= 400; i++) {
          const t0 = (i - 1) / 400 * trip.T, t1 = i / 400 * trip.T;
          if (t1 > Tn) break;
          if (Math.floor(trip.at(t1)[1]) > Math.floor(trip.at(t0)[1])) spark(ctx, ...X(trip.at(t1)[0], t1), 0.35, COL.matter, tk);
        }
      }
      const here = trip.at(Tn);
      spark(ctx, ...X(here[0], Tn), 0.7, COL.matter, 1);
      spark(ctx, ...X(0, Tn), 0.7, COL.home, 1);
      // two clocks: home and ship, filling as the trip runs (a full ring is 12 years)
      const clocks = num(P.clocks, 1);
      [[num(P.cx, 82), Tn, COL.home, 'home'], [num(P.cx, 82), here[1], COL.matter, 'ship']].forEach(([cx, yrs, col, who], i) => {
        const cy = num(P.cy, 52) - i * 26, rr = 9;
        line(ctx, Array.from({length: 121}, (_, j) => [cx + rr * Math.cos(j * Math.PI / 60), cy + rr * Math.sin(j * Math.PI / 60)]), col, 0.25, 0.18 * clocks);
        const a1 = Math.PI / 2 - (yrs / 12) * 2 * Math.PI;
        glow(ctx, c => { c.arc(cx, cy, rr, Math.PI / 2, a1, true); }, col, 0.4, clocks);
        text(ctx, yrs.toFixed(1), cx, cy + 1, 5.2, COL.ink, clocks, 'center', '700');
        text(ctx, who + ' (years)', cx, cy - 4.2, 2.2, COL.dim, clocks, 'center');
      });
    } else if (mode === 'rindler') {
      const prog = num(P.prog, 1), hz = num(P.horizon, 0), a = G;
      restGrid(0.5);
      const tMax = tb, Tn = prog * tMax;   // the whole ride is drawn; live, a spark rides along it
      // the horizon: the light line from x = -1/a at t = 0; everything above it can never reach the ship
      if (hz > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(COL.now, 0.06 * hz);
        ctx.beginPath(); ctx.moveTo(...X(-1 / a, 0)); ctx.lineTo(...X(xb + 2, xb + 2 + 1 / a)); ctx.lineTo(...X(xa - 2, xb + 2 + 1 / a)); ctx.lineTo(...X(xa - 2, 0)); ctx.closePath(); ctx.fill(); ctx.restore();
        glow(ctx, c => { c.moveTo(...X(-1 / a, 0)); c.lineTo(...X(xb + 2, xb + 2 + 1 / a)); }, COL.now, 0.22, hz);
      }
      glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(0, Tn)); }, COL.home, 0.3, 1);
      const sx = t => (Math.sqrt(1 + a * a * t * t) - 1) / a;
      glow(ctx, c => { for (let i = 0; i <= 160; i++) { const t = i / 160 * Tn; (i ? c.lineTo : c.moveTo).call(c, ...X(sx(t), t)); } }, COL.matter, 0.3, 1);
      // home sends a pulse every quarter year; those sent after 1/a = 0.97 years never arrive
      for (let te = 0.25; te < tMax; te += 0.25) {
        if (te > Tn) break;
        const catchT = te < 1 / a ? (() => { const tm = meet(sx, 0, te, 1, te, 1e4); return tm; })() : null;
        const tEnd = catchT == null ? Tn : Math.min(catchT, Tn);
        const late = te >= 1 / a;
        glow(ctx, c => { c.moveTo(...X(0, te)); c.lineTo(...X(tEnd - te, tEnd)); }, late ? COL.now : COL.light, 0.1, late ? 0.5 : 0.65);
        if (catchT == null || tEnd < catchT) spark(ctx, ...X(tEnd - te, tEnd), 0.4, late ? COL.now : COL.light, 1);
        else spark(ctx, ...X(catchT - te, catchT), 0.3, COL.matter, 0.6);
      }
      spark(ctx, ...X(sx(Tn), Tn), 0.7, COL.matter, 1);
      if (env.live && Tn > 0) { const tr = (tl * 0.5) % Tn; spark(ctx, ...X(sx(tr), tr), 0.9, COL.matter, 0.9); }
    } else if (mode === 'penrose') {
      // Conformal compactification, centred on the launch event. On the null coordinates u = t - x and v = t + x, each
      // squeezed by f(q) = s0 atan(q / s0), every light ray stays a 45-degree line while all of spacetime fits a diamond.
      // warp 0 is the plain diagram (L years from the centre to the top); as warp grows the linear core s0 = 2L / (pi warp)
      // shrinks, and at warp 1 the diamond's corners (f = +-L) reach the frame: i+ and i- top and bottom, i0 at the sides,
      // null infinity (scri) on the edges. The same scale as SR Kit's Navigator's "Penrose" (arctan on the null coordinates).
      const w = clamp(num(P.warp, 0), 0, 1), L = num(P.L, 5), a = G;
      const s0 = w > 1e-6 ? 2 * L / (Math.PI * w) : Infinity, B = s0 * Math.PI / 2;   // B: the diamond's half-diagonal
      const f = q => (!isFinite(s0) ? q : q === Infinity ? B : q === -Infinity ? -B : s0 * Math.atan(q / s0));
      const Wn = (u, v) => { const fu = f(u), fv = f(v); return (isFinite(fu) && isFinite(fv)) ? X((fv - fu) / 2, (fv + fu) / 2) : null; };
      const shipU = t => 2 * t / (1 + a * t + Math.sqrt(1 + a * a * t * t));   // t - x on the ship, without cancellation; -> 1/a
      const xs = t => (Math.sqrt(1 + a * a * t * t) - 1) / a;
      // a whole line, given as q -> [u, v]: even steps in atan(q / L) reach its ends, which are drawn once they are finite
      // even steps in atan(q / k), k the smaller of L and the core s0, so the samples crowd where the squeeze bends the line
      // (near i+-, i0 and scri) at any warp; the line is then cut at the scene's box, so a line that runs far off it in
      // the plain diagram never reaches the canvas as huge coordinates
      const kq = Math.min(L, isFinite(s0) ? s0 : L), BOX = [x0 - 3, y0 - 3, x1 + 3, y1 + 3];
      const path = (uv, n, from) => { const pts = []; n = n || 320; const th0 = from == null ? -Math.PI / 2 : Math.atan(from / kq);
        for (let i = 0; i <= n; i++) { const th = th0 + (Math.PI / 2 - th0) * i / n, q = th <= -Math.PI / 2 + 1e-12 ? -Infinity : th >= Math.PI / 2 - 1e-12 ? Infinity : kq * Math.tan(th);
          const e = Wn(...uv(q)); pts.push(e); } return clipPts(pts, BOX); };
      const toPath = pts => c => trace(c, pts);
      // everything that stands still while the values do: drawn once into a picture of its own, and copied each frame,
      // so only the moving sparks are drawn again (the whole diagram, redrawn every frame, is slow on a slow machine)
      const still = ctx => {
        // the grid: lines of constant t and constant x, every year; they crowd towards the edges and meet at i0 and i+-
        const gk = num(P.grid, 1), N = Math.round(num(P.n, 40));
        for (let i = -N; i <= N; i++) {
          const k = gk * (i ? 0.38 : 0.6) * (1 - 0.6 * Math.abs(i) / N), lw = i ? 0.1 : 0.16;
          line(ctx, path(q => [i - q, i + q]), COL.grid, lw, k);   // t = i
          line(ctx, path(q => [q - i, q + i]), COL.grid, lw, k);   // x = i
        }
        const bk = smooth(w * 1.4 - 0.2);   // the boundary, once there is one
        if (isFinite(B) && bk > 0) line(ctx, [X(0, -B), X(B, 0), X(0, B), X(-B, 0), X(0, -B)], COL.ink, 0.16, 0.45 * bk);
        // beyond the horizon: events with u = t - x > 1/a send light that never reaches the ship
        const hz = num(P.horizon, 1);
        if (hz > 0) {
          const fu = f(1 / a), fI = isFinite(B) ? B : 1e3, Q = (p, q) => X((q - p) / 2, (q + p) / 2);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(COL.now, 0.07 * hz);
          ctx.beginPath(); ctx.moveTo(...Q(fu, -fI)); ctx.lineTo(...Q(fu, fI)); ctx.lineTo(...Q(fI, fI)); ctx.lineTo(...Q(fI, -fI)); ctx.closePath(); ctx.fill(); ctx.restore();
          glow(ctx, toPath(path(q => [1 / a, q])), COL.now, 0.2, hz);
        }
        // light through the launch event
        const lk = num(P.light, 1);
        glow(ctx, toPath(path(q => [0, q])), COL.light, 0.18, 0.9 * lk);
        glow(ctx, toPath(path(q => [q, 0])), COL.light, 0.18, 0.9 * lk);
        // home flashes every three months: the first three catch the ship; every later one runs on to scri+
        const fk = num(P.flashes, 1);
        if (fk > 0) for (let te = 0.25; te <= 2.51; te += 0.25) {
          const late = a * te >= 1, tc = late ? Infinity : te * (2 - a * te) / (2 * (1 - a * te));   // where a flash catches the ship
          line(ctx, path(q => [te, q], 120, te), late ? COL.now : COL.light, 0.1, (late ? 0.4 : 0.55) * fk);
          if (!late) { const end = path(q => [te, Math.min(q, 2 * tc - te)], 120, te); line(ctx, end, COL.light, 0.12, 0.7 * fk); }
        }
        // inertial travellers: every one of them came from i- and ends at i+
        const fan = num(P.fan, 0);
        // (a fan through the launch event, symmetric, so the eye sees them all leave i- and gather at i+)
        if (fan > 0) for (const v of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9])
          glow(ctx, toPath(path(q => [q * (1 - v), q * (1 + v)])), COL.inv, 0.1, 0.6 * fan);
        // home, for ever; the ship from launch, holding 1 g for ever: it ends on scri+, at u = 1/a
        glow(ctx, toPath(path(q => [q, q])), COL.home, 0.28, 1);
        glow(ctx, toPath(path(q => (q === Infinity ? [1 / a, Infinity] : [shipU(q), 2 * q - shipU(q)]), 360, 0)), COL.matter, 0.28, 1);
      };
      const cv = env.live && ctx.canvas;
      if (cv && cv.width > 2 && typeof document !== 'undefined') {
        const lay = env.st.still || (env.st.still = {cv: document.createElement('canvas'), key: null});
        const key = cv.width + 'x' + cv.height + JSON.stringify(P);
        if (lay.key !== key) {
          lay.key = key; lay.cv.width = cv.width; lay.cv.height = cv.height;
          const c2 = lay.cv.getContext('2d');
          c2.setTransform(env.s, 0, 0, -env.s, 0, cv.height);
          background(c2, env);   // the picture includes the background, so copying it over changes nothing
          c2.save(); clipRect(c2, x0, y0, x1, y1); still(c2); c2.restore();
        }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(lay.cv, 0, 0); ctx.restore();
      } else still(ctx);
      if (env.live) {   // the ship flies on for ever, reaching the edge of the diagram every few seconds
        const ph = (tl * 0.1) % 1, t = L * Math.tan(ph * Math.PI / 2 * 0.995), e = Wn(shipU(t), 2 * t - shipU(t));
        if (e) spark(ctx, ...e, 0.7, COL.matter, 1 - smooth((ph - 0.85) / 0.15));
        for (let j = 0; j < 10; j++) {   // and the flashes run out from home
          const te = 0.25 * (j + 1), late = a * te >= 1, tc = late ? Infinity : te * (2 - a * te) / (2 * (1 - a * te));
          const pq = (tl * 0.18 + j * 0.13) % 1, v = te + 2 * L * Math.tan(pq * Math.PI / 2 * 0.995);
          if (!late && v > 2 * tc - te) continue;
          const e2 = Wn(te, v); if (e2) spark(ctx, ...e2, 0.32, late ? COL.now : COL.light, 0.9 * (1 - pq));
        }
      }
      // labels, once the edges are infinity
      // the diamond's corners and edges, for labels set by LaTeX (\Label in the slide): shown once they are infinity
      // and inside the scene's box
      const lb = num(P.labels, 1) * smooth((w - 0.75) / 0.25);
      if (isFinite(B)) {
        const inBox = p => p[0] >= x0 - 0.5 && p[0] <= x1 + 0.5 && p[1] >= y0 - 0.5 && p[1] <= y1 + 0.5 ? 1 : 0;
        for (const [n, x, t] of [['iplus', 0, B], ['iminus', 0, -B], ['izero', B, 0], ['izeroleft', -B, 0],
          ['scriplus', B / 2, B / 2], ['scripleft', -B / 2, B / 2], ['scriminus', B / 2, -B / 2], ['scrimleft', -B / 2, -B / 2]]) {
          const p = X(x, t); env.pin(n, p[0], p[1], lb * inBox(p));
        }
      }
    } else if (mode === 'shell' || mode === 'fourv') {
      restGrid(0.35);
      // axes
      line(ctx, [X(xa, 0), X(xb, 0)], COL.dim, 0.18, 0.7);
      line(ctx, [X(0, Math.min(0, ta)), X(0, tb)], COL.dim, 0.18, 0.7);
      // light: E = |p| c, or x = +-ct
      for (const s of [1, -1]) glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(s * R * 2, R * 2)); }, COL.light, 0.2, 0.9);
      // the hyperbola: E^2 - (pc)^2 = (mc^2)^2, or u.u = c^2
      const hp = []; for (let i = -120; i <= 120; i++) { const w = i / 120 * 4; hp.push(X(Math.sinh(w), Math.cosh(w))); }
      glow(ctx, c => { hp.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }, COL.inv, 0.25, 1);
      if (mode === 'shell') {
        for (const m of [0.5, 2]) {
          const q = []; for (let i = -100; i <= 100; i++) { const w = i / 100 * 4; q.push(X(m * Math.sinh(w), m * Math.cosh(w))); }
          line(ctx, q, COL.inv, 0.14, 0.3, [0.7, 0.7]);
        }
        const p = Math.sinh(phiNow), e = Math.cosh(phiNow);
        line(ctx, [X(p, 0), X(p, e)], COL.matter, 0.14, 0.6, [0.6, 0.6]);
        line(ctx, [X(0, e), X(p, e)], COL.matter, 0.14, 0.6, [0.6, 0.6]);
        glow(ctx, c => { c.moveTo(...X(0, 1)); c.lineTo(...X(0, e)); }, COL.light, 0.25, num(P.kin, 0));
        glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(p, e)); }, COL.matter, 0.25, 1);
        spark(ctx, ...X(p, e), 0.7, COL.matter, 1);
        spark(ctx, ...X(0, 1), 0.5, COL.inv, 1);
      } else {
        // a fan of four-velocities, all ending on the hyperbola
        const fan = num(P.fan, 1);
        for (let i = -8; i <= 8; i++) {
          const w = i * 0.25 + (env.live ? 0.25 * ((time * 0.15) % 1) : 0);
          const kk = fan * Math.exp(-w * w / 6);
          glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(Math.sinh(w), Math.cosh(w))); }, COL.matter, 0.14, 0.7 * kk);
          spark(ctx, ...X(Math.sinh(w), Math.cosh(w)), 0.45, COL.matter, kk);
        }
        const w = phiNow;
        glow(ctx, c => { c.moveTo(...X(0, 0)); c.lineTo(...X(Math.sinh(w), Math.cosh(w))); }, COL.now, 0.3, 1);
        spark(ctx, ...X(Math.sinh(w), Math.cosh(w)), 0.8, COL.now, 1);
      }
      spark(ctx, ox, oy, 0.5, COL.ink, 1);
    }
    ctx.restore();
  });
  TC.sceneMath = {roundTrip, G};   // for showcase/numbers.js, which checks them against SR Kit
})();
