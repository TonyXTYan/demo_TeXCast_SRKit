// check.mjs: drives the showcase's HTML player in headless Chrome and saves pictures of what moves:
// frames part way through slide changes (a fade, and a scene carried from one slide to the next),
// the overview opening and closing, the filmstrip's thumbnails and its glide, a drag on the sky, a
// slider on a slide and the explore panel, and the Motion button on a phone-sized touch screen. It also checks what a picture can't show: that a carried
// scene is the same element on both slides, that the thumbnails have loaded, that a drag doesn't
// turn the page, and that nothing is logged as an error.
//   node showcase/check.mjs [OUT-DIR]   (after ./build.sh showcase; needs playwright-core and Chrome, CHROME=...)
// Part of demo_TeXCast_SRKit. MIT licence (see LICENSE).
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.join(here, 'build', 'check');
const html = 'file://' + path.join(here, 'build', 'showcase.html');
const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => fs.existsSync(f));
fs.mkdirSync(out, {recursive: true});
const fails = [], notes = [];
const ok = (c, what) => { (c ? notes : fails).push((c ? 'ok   ' : 'FAIL ') + what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
// a screenshot for the record only: a slow machine may time out on it, which is noted and not a failure
async function snap(page, name) {
  try { await page.screenshot({path: path.join(out, name), timeout: 45000}); }
  catch (e) { notes.push('info screenshot ' + name + ' skipped: ' + String(e.message).split('\n')[0]); }
}

const browser = await chromium.launch({executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars']});
const errors = [];
function watch(page, tag) {
  page.on('console', m => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
  page.on('pageerror', e => errors.push(tag + ': ' + e.message));
}
const pos = page => page.evaluate(() => { const p = TeXCast.deck.pos, el = TeXCast.deck.slides[p.slide];
  return ((el && (el.dataset.name || el.id)) || p.slide) + '.' + p.step; });
async function open(page, at) {
  await page.goto(html + '#' + at); await page.waitForFunction(() => window.TeXCast && TeXCast.deck && TeXCast.deck.pos);
  await wait(2500);
}
// the live scene behind the slide on show, marked so we can tell whether the next slide keeps it
const mark = page => page.evaluate(() => { const n = document.querySelector('.slide.on .component.behind'); if (n) n.dataset.probe = '1'; return !!n; });
const kept = page => page.evaluate(() => !!document.querySelector('.slide.on .component.behind[data-probe="1"]'));
async function shots(page, name, times) {
  let t0 = Date.now();
  for (const t of times) { await wait(Math.max(0, t - (Date.now() - t0))); await page.screenshot({path: path.join(out, name + '-' + t + 'ms.png')}); }
}

// ---------------------------------------------------------------- desktop
const desk = await browser.newPage({viewport: {width: 1280, height: 720}});
watch(desk, 'desktop');
await open(desk, 'cold-open.1');
await desk.screenshot({path: path.join(out, '01-cold-open.png')});

// a plain fade: cold open -> light clock
await desk.keyboard.press('ArrowRight');
await shots(desk, '02-fade-1-to-2', [120, 300, 520]);
ok(await pos(desk) !== 'cold-open.1', 'ArrowRight leaves the first slide');

// a carried scene: spacetime-shape (last step) -> now
await open(desk, 'spacetime-shape.3'); await wait(2000);
ok(await mark(desk), 'spacetime-shape has a live scene');
await desk.keyboard.press('ArrowRight');
await shots(desk, '03-carry-3-to-4', [250, 600, 1000, 1600]);
ok(await kept(desk), 'the spacetime scene is carried to the next slide (same element)');

// the sky carried from the fly slide onto the route: out to the Galactic centre, through it, round to Andromeda
await open(desk, 'fly.5'); await wait(3500);
ok(await mark(desk), 'fly has a live sky');
await desk.keyboard.press('ArrowRight');
await shots(desk, '04-carry-fly-to-centre', [300, 800, 1500]);
ok(await kept(desk), 'the sky is carried from fly to the centre slide (same element)');
await desk.keyboard.press('ArrowRight'); await wait(5800);
await desk.screenshot({path: path.join(out, '05-centre-full-speed.png')});
await desk.keyboard.press('ArrowRight'); await shots(desk, '06-centre-pass', [1500, 3000, 4500, 7000]);
await desk.keyboard.press('ArrowRight'); await shots(desk, '06-centre-turned', [2000, 7000]);
await desk.keyboard.press('ArrowRight'); await wait(2500);
ok(await pos(desk) === 'andromeda.1', 'the centre slide leads to the Andromeda slide (' + await pos(desk) + ')');
ok(await kept(desk), 'the sky is carried on to Andromeda (same element)');
await desk.keyboard.press('ArrowRight'); await shots(desk, '06-andromeda-out', [2500, 6500]);
await desk.keyboard.press('ArrowRight'); await shots(desk, '06-andromeda-arrive', [2500, 7000]);

// a drag on the sky turns the view and does not turn the page
await open(desk, 'fly.3'); await wait(1500);
const before = await desk.screenshot({path: path.join(out, '07-drag-before.png')});
await desk.mouse.move(640, 300); await desk.mouse.down();
for (let i = 1; i <= 12; i++) { await desk.mouse.move(640 - 25 * i, 300 + 8 * i); await wait(16); }
await desk.mouse.up(); await wait(900);
const after = await desk.screenshot({path: path.join(out, '07-drag-after.png')});
ok(await pos(desk) === 'fly.3', 'a drag on the sky leaves the slide where it was (' + await pos(desk) + ')');
ok(!before.equals(after), 'a drag on the sky changes the picture');

// the overview zooms out of the slide and back into it
await open(desk, 'twins.1');
await desk.keyboard.press('g');
await shots(desk, '08-grid-open', [100, 250, 700]);
ok(await desk.evaluate(() => document.getElementById('tc-grid').classList.contains('show')), 'G opens the overview');
await desk.keyboard.press('ArrowRight'); await desk.keyboard.press('Enter');
await shots(desk, '09-grid-close', [100, 250, 700]);
ok(await desk.evaluate(() => !document.getElementById('tc-grid').classList.contains('show')), 'Enter closes the overview');
ok(await pos(desk) !== 'twins.1', 'the overview went to the picked slide (' + await pos(desk) + ')');

// the filmstrip and its thumbnails
await open(desk, 'rapidity.1');
await desk.keyboard.press('s'); await wait(1500);
const th = await desk.evaluate(() => { const im = [...document.querySelectorAll('#tc-strip img')];
  return {n: im.length, loaded: im.filter(i => i.complete && i.naturalWidth > 0).length}; });
ok(th.n > 0 && th.loaded === th.n, 'filmstrip thumbnails loaded: ' + th.loaded + ' of ' + th.n);
await desk.screenshot({path: path.join(out, '10-filmstrip.png')});
await desk.evaluate(() => { const s = document.getElementById('tc-strip'); s.scrollLeft = s.scrollWidth; }); await wait(800);
const th2 = await desk.evaluate(() => [...document.querySelectorAll('#tc-strip img')].filter(i => i.complete && i.naturalWidth > 0).length);
ok(th2 === th.n, 'filmstrip thumbnails still loaded after scrolling: ' + th2);
await desk.screenshot({path: path.join(out, '10-filmstrip-scrolled.png')});

// the filmstrip glides in, and out again (the player remembers it between visits, so close it first)
await open(desk, 'horizon.1');
const stripOn = () => desk.evaluate(() => document.body.classList.contains('tc-strip'));
if (await stripOn()) { await desk.keyboard.press('s'); await wait(600); }
await desk.keyboard.press('s');
await shots(desk, '13-strip-in', [60, 150, 400]);
ok(await stripOn(), 'S opens the filmstrip');
await desk.keyboard.press('s');
await shots(desk, '13-strip-out', [60, 150, 400]);
ok(!await stripOn(), 'S again closes the filmstrip');

// a slider drawn on the slide: dragging it moves the scene at once, the next step glides it back
await open(desk, 'now.2'); await wait(800);
const sl = desk.locator('.slide.on .tc-ctl input[type=range]');
ok(await sl.count() === 1, 'the now slide has one slider (' + await sl.count() + ')');
const readout = () => desk.evaluate(() => { const o = document.querySelector('.slide.on .tc-ctl output'); return o ? o.textContent.trim() : ''; });
const r0 = await readout();
ok(/0\.42/.test(r0), 'the slider starts at the step\'s value (' + r0 + ')');
if (await sl.count() === 1) {
  const box = await desk.locator('.slide.on .tc-ctl').first().boundingBox();
  const y = box.y + box.height / 2;
  await desk.screenshot({path: path.join(out, '14-slider-before.png')});
  await desk.mouse.move(box.x + box.width * 0.45, y); await desk.mouse.down();
  for (let i = 1; i <= 10; i++) { await desk.mouse.move(box.x + box.width * (0.45 - 0.04 * i), y); await wait(16); }
  await desk.mouse.up(); await wait(400);
  await desk.screenshot({path: path.join(out, '14-slider-after.png')});
  const r1 = await readout();
  ok(r1 !== r0, 'dragging the slider changes its value (' + r0 + ' to ' + r1 + ')');
  ok(await pos(desk) === 'now.2', 'a drag on the slider leaves the slide where it was (' + await pos(desk) + ')');
  await desk.keyboard.press('ArrowRight'); await wait(1200);
  ok(await pos(desk) === 'now.3', 'after a drag, the arrow key steps the deck (' + await pos(desk) + ')');
  const r2 = await readout();
  ok(/0\.42/.test(r2), 'the next step glides the slider back (' + r2 + ')');
  await desk.screenshot({path: path.join(out, '15-slider-next-step.png')});
}
// the explore panel lists the controls of the slide, with the ones that live only there
await open(desk, 'fly.2'); await wait(600);
await desk.keyboard.press('e'); await wait(400);
const ex = await desk.evaluate(() => { const p = document.getElementById('tc-explore');
  return p ? {shown: !p.hidden, rows: p.querySelectorAll('input').length} : {shown: false, rows: 0}; });
ok(ex.shown && ex.rows >= 2, 'E opens the explore panel with the slide\'s controls (' + ex.rows + ' inputs)');
await desk.screenshot({path: path.join(out, '16-explore.png')});
await desk.keyboard.press('Escape'); await wait(300);
ok(await desk.evaluate(() => { const p = document.getElementById('tc-explore'); return !p || p.hidden; }), 'Escape closes the explore panel');
ok(await pos(desk) === 'fly.2', 'the explore panel leaves the slide where it was (' + await pos(desk) + ')');

// SR Kit's spacetime chart: a change of chart, and of scale, morphs point by point (a picture part
// way through differs from both ends), and the Penrose squeeze has a slider on the slide
// SR Kit's chart, read in the page (a screenshot can take longer than the morph's 0.9 s): after the key, wait for the
// chart's own animation to start, take its canvas part way, then again once it has settled
// (SR Kit's views draw inside a shadow root)
const chart = () => desk.evaluate(() => { const h = document.querySelector('.slide.on .component');
  const c = h && [h, ...h.querySelectorAll('*')].map(n => n.shadowRoot && n.shadowRoot.querySelector('#s1c')).find(Boolean);
  return c ? c.toDataURL() : ''; });
async function morph(at, name, settle) {
  await open(desk, at); await wait(settle);
  const a = await chart(); await desk.screenshot({path: path.join(out, name + '-0.png')});
  await desk.keyboard.press('ArrowRight');
  const m = await desk.evaluate(() => new Promise(r => { const t0 = performance.now();
    (function poll() { const h = document.querySelector('.slide.on .component'), v = h && h.srkitView, A = v && v.navigator.S1.anim;
      if (A) return setTimeout(() => { const c = [h, ...h.querySelectorAll('*')].map(n => n.shadowRoot && n.shadowRoot.querySelector('#s1c')).find(Boolean);
        r({seen: true, img: c ? c.toDataURL() : ''}); }, 200);
      if (performance.now() - t0 > 1500) return r({seen: false, img: ''});
      setTimeout(poll, 10); })(); }));
  await desk.screenshot({path: path.join(out, name + '-mid.png')});
  await wait(2200);
  const b = await chart(); await desk.screenshot({path: path.join(out, name + '-end.png')});
  ok(m.seen && a && m.img !== a && m.img !== b && a !== b, name + ': the chart morphs between steps (animation started ' + m.seen +
    ', part way differs from start ' + (m.img !== a) + ' and from end ' + (m.img !== b) + ')');
}
await morph('charts.1', '17-chart-gal-to-mcrf', 1500);
await morph('charts.3', '18-chart-radar-to-lc', 1500);
await morph('diamond.1', '19-scale-lin-to-penrose', 1500);
await desk.keyboard.press('ArrowRight'); await wait(6500);
await desk.screenshot({path: path.join(out, '20-diamond-arrival.png')});
await open(desk, 'penrose.1'); await wait(500);
await desk.screenshot({path: path.join(out, '21-penrose-flat.png')});
await desk.keyboard.press('ArrowRight');
await shots(desk, '22-penrose-squeeze', [1000, 2000, 4500]);
await desk.keyboard.press('ArrowRight'); await wait(1800);
await desk.screenshot({path: path.join(out, '23-penrose-labels.png')});
const sq = desk.locator('.slide.on .tc-ctl input[type=range]');
ok(await sq.count() === 1, 'the penrose slide has one slider (' + await sq.count() + ')');
if (await sq.count() === 1) {
  const box = await sq.boundingBox(), y = box.y + box.height / 2;
  const v0 = await sq.inputValue(), p0 = await desk.screenshot();
  await desk.mouse.move(box.x + box.width * 0.97, y); await desk.mouse.down();
  for (let i = 1; i <= 10; i++) { await desk.mouse.move(box.x + box.width * (0.97 - 0.05 * i), y); await wait(16); }
  await desk.mouse.up(); await wait(400);
  const p1 = await desk.screenshot({path: path.join(out, '24-penrose-half-squeezed.png')});
  const v1 = await sq.inputValue();
  ok(v1 !== v0 && !p0.equals(p1), 'dragging the squeeze slider changes the squeeze (' + v0 + ' to ' + v1 + ') and the diagram');
  ok(await pos(desk) === 'penrose.3', 'a drag on the squeeze slider leaves the slide where it was (' + await pos(desk) + ')');
}

// labels set by LaTeX on the diamond's corners (\Label): layer images that follow the scene's points
const shownLabels = page => page.evaluate(() => [...document.querySelectorAll('.slide.on img.layer[data-layer^="tc-label"]')]
  .filter(i => getComputedStyle(i).display !== 'none' && +getComputedStyle(i).opacity > 0.5).length);
await open(desk, 'penrose.1'); await desk.evaluate(() => TeXCast.deck.resetControls());
await desk.keyboard.press('ArrowRight'); await wait(4500); await desk.keyboard.press('ArrowRight'); await wait(2500);
// a slow machine may still be on its way to the step: wait for it (up to 20 s more)
for (let i = 0; i < 40 && await desk.evaluate(() => { const st = document.querySelector('.slide.on')._tc || {}; return Math.abs((st.p || 0) - (st.target || 0)) > 1e-6; }); i++) await wait(500);
await wait(300);
const why = await desk.evaluate(() => { const el = document.querySelector('.slide.on'), st = el._tc || {};
  const x = st.live && st.live['penrose-scene'];
  return JSON.stringify({p: st.p, target: st.target, user: st.user, back: Object.keys(st.back || {}), glide: Object.keys(st.glide || {}), v: x && x.v, live: Object.keys(st.live || {}), anchors: x && x.inst && x.inst.anchors ? x.inst.anchors() : null,
    labels: (st.list || []).filter(t => t.kind === 'label').length, imgs: el.querySelectorAll('img.layer[data-layer^="tc-label"]').length,
    op: [...el.querySelectorAll('img.layer[data-layer^="tc-label"]')].map(i => i.style.opacity + '/' + getComputedStyle(i).display).slice(0, 3)}); });
notes.push('info ' + why);
ok(await shownLabels(desk) >= 6, 'the Penrose diamond shows its corner and edge names (' + await shownLabels(desk) + ')');
await desk.screenshot({path: path.join(out, '25-penrose-latex-labels.png')});
await open(desk, 'diamond.2'); await wait(3500);
ok(await shownLabels(desk) >= 4, 'SR Kit\'s diamond shows the corner names set by LaTeX (' + await shownLabels(desk) + ')');
await desk.screenshot({path: path.join(out, '26-diamond-latex-labels.png')});
await desk.keyboard.press('ArrowRight'); await shots(desk, '27-diamond-fly', [1500, 6500]);

// the names set by LaTeX on points that scenes report: Andromeda on the opening sky, the places on the route map and the ladder
await open(desk, 'cold-open.1'); await wait(1500);
ok(await shownLabels(desk) >= 1, 'the opening sky names Andromeda (' + await shownLabels(desk) + ')');
await open(desk, 'centre.3'); await wait(7000);
ok(await shownLabels(desk) >= 2, 'the centre slide names the places on the map (' + await shownLabels(desk) + ')');
await desk.screenshot({path: path.join(out, '30-centre-names.png')});
await open(desk, 'ladder.2'); await wait(2500);
ok(await shownLabels(desk) >= 4, 'the distance ladder names its places (' + await shownLabels(desk) + ')');
await open(desk, 'answer.4'); await wait(3000);
ok(await shownLabels(desk) >= 5, 'the answer ladder names its curves (' + await shownLabels(desk) + ')');
await desk.screenshot({path: path.join(out, '31-answer-ladder.png')});

// the sky at 0.999 c: the crowding and the CMB stay on the direction of travel when the view turns
await open(desk, 'fly.5'); await wait(1500);
await desk.screenshot({path: path.join(out, '28-sky-ahead.png')});
for (const [k, name] of [[1, 'sideways'], [2, 'behind']]) {
  await desk.mouse.move(1100, 360); await desk.mouse.down();
  for (let i = 1; i <= 24; i++) { await desk.mouse.move(1100 - 37 * i, 360); await wait(16); }
  await desk.mouse.up(); await wait(1500);
  await desk.screenshot({path: path.join(out, '29-sky-' + k + '-' + name + '.png')});
}

// the presenter window: the current and next steps are the deck itself, live, following the slides window
await open(desk, 'penrose.1');
const [pw] = await Promise.all([desk.waitForEvent('popup', {timeout: 10000}).catch(() => null), desk.keyboard.press('p')]);
ok(!!pw, 'P opens the presenter window');
if (pw) {
  watch(pw, 'presenter');
  await pw.setViewportSize({width: 1200, height: 760});
  await wait(6000);
  const frames = () => { const f = pw.frames().filter(x => /[?&]mirror/.test(x.url()));
    return {cur: f.find(x => !/[?&]static/.test(x.url())), nxt: f.find(x => /[?&]static/.test(x.url()))}; };
  const fpos = f => f ? f.evaluate(() => { const p = TeXCast.deck.pos, el = TeXCast.deck.slides[p.slide]; return (el.dataset.name || el.id) + '.' + p.step; }).catch(e => 'error ' + e.message) : 'none';
  let F = frames();
  ok(!!F.cur && !!F.nxt, 'the presenter window has a live current and next view');
  const covered = () => pw.evaluate(() => [...document.querySelectorAll('#tc-pv .frame')].map(b => {
    const e = b.querySelector('.end'), f = b.querySelector('iframe');
    return (e && getComputedStyle(e).display !== 'none' ? 'end' : '') + (f && getComputedStyle(f).visibility === 'hidden' ? 'hid' : ''); }).join('|'));
  ok(await covered() === '|', 'nothing covers the live views (' + await covered() + ')');
  await snap(pw, '30-presenter-penrose-1.png');
  ok(await fpos(F.cur) === 'penrose.1' && await fpos(F.nxt) === 'penrose.2', 'they show the current and next steps (' + await fpos(F.cur) + ', ' + await fpos(F.nxt) + ')');
  await desk.keyboard.press('ArrowRight');
  for (const t of [800, 2000, 4500]) { await wait(t === 800 ? 800 : t === 2000 ? 1200 : 2500); await pw.screenshot({path: path.join(out, '31-presenter-squeeze-' + t + 'ms.png')}); }
  ok(await fpos(F.cur) === 'penrose.2' && await fpos(F.nxt) === 'penrose.3', 'a step moves both views (' + await fpos(F.cur) + ', ' + await fpos(F.nxt) + ')');
  // a slider moved in the room moves in the presenter window too
  const sq2 = desk.locator('.slide.on .tc-ctl input[type=range]');
  if (await sq2.count() === 1) {
    const box = await sq2.boundingBox(), y = box.y + box.height / 2;
    await desk.mouse.move(box.x + box.width * 0.97, y); await desk.mouse.down();
    for (let i = 1; i <= 10; i++) { await desk.mouse.move(box.x + box.width * (0.97 - 0.05 * i), y); await wait(16); }
    await desk.mouse.up(); await wait(800);
    const u = await F.cur.evaluate(() => JSON.stringify(TeXCast.deck.user(TeXCast.deck.pos.slide)));
    const d = await desk.evaluate(() => JSON.stringify(TeXCast.deck.user(TeXCast.deck.pos.slide)));
    ok(u === d && u !== '{}', 'a slider in the slides window moves the presenter\'s view too (' + u + ')');
    await snap(pw, '32-presenter-slider.png');
  }
  // a slide built on a live component: the next view shows it running, not an empty box
  await desk.keyboard.press('ArrowRight'); await wait(400); await desk.keyboard.press('ArrowRight'); await wait(6000);
  F = frames();
  const nxtLive = F.nxt ? await F.nxt.evaluate(() => { const c = document.querySelector('.slide.on .component'); return !!(c && c.childElementCount); }).catch(() => false) : false;
  ok(await covered() === '|', 'nothing covers the live views on the chart slide (' + await covered() + ')');
  ok(await fpos(F.nxt) === 'diamond.2' && nxtLive, 'the next view runs the live chart (' + await fpos(F.nxt) + ', ' + nxtLive + ')');
  await snap(pw, '33-presenter-diamond.png');
  await desk.keyboard.press('ArrowRight'); await wait(4000);
  await snap(pw, '34-presenter-diamond-2.png');
  await desk.goto(html + '#fly.3'); await wait(4000);
  await snap(pw, '35-presenter-sky.png');
  await pw.close();
}

// ---------------------------------------------------------------- phone
// portrait, so the screen's angle is 0 and the made-up readings below mean what they say: the phone
// turns 40 degrees to the left and tips 10 degrees down, so dead ahead should move right and up
const ctx = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
await ctx.addInitScript(() => {   // what iOS offers: a permission prompt behind a tap
  window.__asked = 0;
  if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => { window.__asked++; return 'granted'; };
});
const ph = await ctx.newPage();
watch(ph, 'phone');
await open(ph, 'fly.3');
const btn = ph.locator('.tc-tilt:not(.tc-exbtn)');
ok(await btn.isVisible(), 'the Motion button shows on a touch screen');
await ph.screenshot({path: path.join(out, '11-phone-motion-off.png')});
if (await btn.isVisible()) {
  await btn.tap(); await wait(300);
  ok(await ph.evaluate(() => window.__asked) === 1, 'a tap on Motion asks for permission');
  ok(await btn.evaluate(b => b.classList.contains('on')), 'Motion turns on');
  for (const [a, b, g] of [[0, 80, 0], [10, 80, 0], [25, 75, 0], [40, 70, 5]]) {
    await ph.evaluate(([a, b, g]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', {alpha: a, beta: b, gamma: g, absolute: false})), [a, b, g]);
    await wait(150);
  }
  await wait(400);
  await ph.screenshot({path: path.join(out, '12-phone-motion-on.png')});
  ok(await pos(ph) === 'fly.3', 'the tap on Motion leaves the slide where it was (' + await pos(ph) + ')');
}

await browser.close();
ok(errors.length === 0, 'no errors logged' + (errors.length ? ':\n     ' + errors.slice(0, 12).join('\n     ') : ''));
const report = notes.concat(fails).join('\n');
fs.writeFileSync(path.join(out, 'check.txt'), report + '\n');
console.log(report);
process.exit(fails.length ? 1 : 0);
