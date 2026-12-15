// check.mjs: drives the HTML player of the showcase's version 2 in headless Chrome and saves pictures of what moves:
// slide changes (a fade, and scenes carried from one slide to the next), the route, the twins' "now" lines, the road,
// a drag on the sky, the overview and filmstrip, a slider, the names LaTeX sets on the scenes, the presenter window and
// the Motion button on a phone-sized touch screen. It also checks what a picture can't show: that a carried scene is the
// same element on both slides, that labels are shown, that a drag doesn't turn the page, and that nothing is logged as an error.
//   node showcase-v2/check.mjs [OUT-DIR]   (after ./build.sh showcase-v2; needs playwright-core and Chrome, CHROME=...)
// Started as a copy of showcase/check.mjs (version 1). Part of demo_TeXCast_SRKit. MIT licence (see LICENSE).
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.join(here, 'build', 'check');
const html = 'file://' + path.join(here, 'build', 'showcase-v2.html');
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
await open(desk, 'open.1');
await desk.screenshot({path: path.join(out, '01-open.png')});
await desk.keyboard.press('ArrowRight'); await wait(800);
ok(await pos(desk) === 'open.2', 'ArrowRight steps the first slide (' + await pos(desk) + ')');

// a plain fade: the opening sky -> the ladder
await desk.keyboard.press('ArrowRight');
await shots(desk, '02-fade-1-to-2', [120, 300, 520]);
ok(await pos(desk) === 'yes.1', 'the opening leads to the ladder (' + await pos(desk) + ')');

// the sky carried from the fly slide onto the route: out to the Galactic centre, through it, round to Andromeda
await open(desk, 'fly.5'); await wait(3500);
ok(await mark(desk), 'fly has a live sky');
await desk.keyboard.press('ArrowRight');
await shots(desk, '04-carry-fly-to-route', [300, 800, 1500]);
ok(await kept(desk), 'the sky is carried from fly to the route slide (same element)');
for (let k = 2; k <= 6; k++) { await desk.keyboard.press('ArrowRight'); await shots(desk, '06-route-' + k, [2500, 6500]); }
ok(await pos(desk) === 'route.6', 'the route slide has six steps (' + await pos(desk) + ')');

// the spacetime scene carried from the twins through the horizon into the diamond
await open(desk, 'twins.5'); await wait(2500);
ok(await mark(desk), 'twins has a live scene');
await desk.keyboard.press('ArrowRight');
await shots(desk, '03-carry-twins-to-horizon', [250, 600, 1000, 1600]);
ok(await kept(desk), 'the spacetime scene is carried from the twins to the horizon (same element)');
await desk.keyboard.press('ArrowRight'); await desk.keyboard.press('ArrowRight'); await wait(1500);
ok(await pos(desk) === 'penrose.1', 'the horizon leads to the diamond (' + await pos(desk) + ')');
ok(await kept(desk), 'and on into the diamond (same element)');

// the twins' "now" lines, step by step
await open(desk, 'twins.2'); await wait(9500);
await desk.screenshot({path: path.join(out, '07-twins-trip.png')});
for (const k of [3, 4, 5]) { await desk.keyboard.press('ArrowRight'); await wait(k === 4 ? 6500 : 3500);
  await desk.screenshot({path: path.join(out, '07-twins-' + k + '.png')}); }

// the road: the lower row shrinks, then the inset magnifies what is left
await open(desk, 'road.1');
for (const k of [2, 3, 4]) { await desk.keyboard.press('ArrowRight'); await wait(k === 4 ? 5500 : 2500);
  await desk.screenshot({path: path.join(out, '08-road-' + k + '.png')}); }

// a drag on the sky turns the view and does not turn the page
await open(desk, 'fly.3'); await wait(1500);
const before = await desk.screenshot({path: path.join(out, '09-drag-before.png')});
await desk.mouse.move(640, 300); await desk.mouse.down();
for (let i = 1; i <= 12; i++) { await desk.mouse.move(640 - 25 * i, 300 + 8 * i); await wait(16); }
await desk.mouse.up(); await wait(900);
const after = await desk.screenshot({path: path.join(out, '09-drag-after.png')});
ok(await pos(desk) === 'fly.3', 'a drag on the sky leaves the slide where it was (' + await pos(desk) + ')');
ok(!before.equals(after), 'a drag on the sky changes the picture');

// the overview and the filmstrip
await open(desk, 'twins.1');
await desk.keyboard.press('g'); await wait(700);
ok(await desk.evaluate(() => document.getElementById('tc-grid').classList.contains('show')), 'G opens the overview');
await desk.screenshot({path: path.join(out, '10-grid.png')});
await desk.keyboard.press('ArrowRight'); const tEnter = Date.now(); await desk.keyboard.press('Enter');
// the overview zooms back into the slide (360 ms); on a slow headless machine with live scenes running that can run late
const closed = await desk.waitForFunction(() => !document.getElementById('tc-grid').classList.contains('show'), null, {timeout: 4000}).then(() => true, () => false);
ok(closed, 'Enter closes the overview (' + (Date.now() - tEnter) + ' ms)');
ok(await pos(desk) !== 'twins.1', 'the overview went to the picked slide (' + await pos(desk) + ')');
await open(desk, 'rapidity.1');
const stripOn = () => desk.evaluate(() => document.body.classList.contains('tc-strip'));
if (!await stripOn()) await desk.keyboard.press('s');
await wait(1500);
const th = await desk.evaluate(() => { const im = [...document.querySelectorAll('#tc-strip img')];
  return {n: im.length, loaded: im.filter(i => i.complete && i.naturalWidth > 0).length}; });
ok(th.n > 0 && th.loaded === th.n, 'filmstrip thumbnails loaded: ' + th.loaded + ' of ' + th.n);
await desk.screenshot({path: path.join(out, '11-filmstrip.png')});
await desk.keyboard.press('s'); await wait(600);

// a slider on the slide: the light clock's speed
await open(desk, 'clock.2'); await wait(800);
const sl = desk.locator('.slide.on .tc-ctl input[type=range]');
ok(await sl.count() === 1, 'the clock slide has one slider (' + await sl.count() + ')');
if (await sl.count() === 1) {
  const box = await sl.boundingBox(), y = box.y + box.height / 2, v0 = await sl.inputValue();
  await desk.mouse.move(box.x + box.width * 0.75, y); await desk.mouse.down();
  for (let i = 1; i <= 10; i++) { await desk.mouse.move(box.x + box.width * (0.75 - 0.05 * i), y); await wait(16); }
  await desk.mouse.up(); await wait(400);
  await desk.screenshot({path: path.join(out, '12-clock-slider.png')});
  ok(await sl.inputValue() !== v0, 'dragging the clock\'s slider changes its speed (' + v0 + ' to ' + await sl.inputValue() + ')');
  ok(await pos(desk) === 'clock.2', 'a drag on the slider leaves the slide where it was (' + await pos(desk) + ')');
}

// names set by LaTeX on points the scenes report
const shownLabels = page => page.evaluate(() => [...document.querySelectorAll('.slide.on img.layer[data-layer^="tc-label"]')]
  .filter(i => getComputedStyle(i).display !== 'none' && +getComputedStyle(i).opacity > 0.5).length);
for (const [at, n, what, ms] of [['open.1', 1, 'the opening sky names Andromeda', 1500], ['yes.3', 7, 'the ladder names its places, light and you', 2500],
  ['road.1', 4, 'the road names its rows and ends', 1500], ['twins.3', 5, 'the twins name home, Proxima and the clocks', 4000],
  ['route.3', 2, 'the route map names its places', 7000], ['penrose.3', 6, 'the diamond names its corners and edges', 6000],
  ['answer.4', 9, 'the answer ladder names its curves', 3000]]) {
  if (at === 'penrose.3') { await open(desk, 'penrose.1'); await desk.evaluate(() => TeXCast.deck.resetControls());
    await desk.keyboard.press('ArrowRight'); await wait(4500); await desk.keyboard.press('ArrowRight'); await wait(2500); }
  else { await open(desk, at); await wait(ms); }
  const c = await shownLabels(desk);
  ok(c >= n, what + ' (' + c + ' of at least ' + n + ')');
  await desk.screenshot({path: path.join(out, '13-labels-' + at.replace('.', '-') + '.png')});
}

// the sky at 0.999 c: the crowding and the CMB stay on the direction of travel when the view turns
await open(desk, 'fly.5'); await wait(1500);
await desk.screenshot({path: path.join(out, '14-sky-ahead.png')});
for (const [k, name] of [[1, 'sideways'], [2, 'behind']]) {
  await desk.mouse.move(1100, 360); await desk.mouse.down();
  for (let i = 1; i <= 24; i++) { await desk.mouse.move(1100 - 37 * i, 360); await wait(16); }
  await desk.mouse.up(); await wait(1500);
  await desk.screenshot({path: path.join(out, '14-sky-' + k + '-' + name + '.png')});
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
  // the next slide's live scene runs in the next view, not an empty box
  await desk.keyboard.press('ArrowRight'); await wait(3000);
  F = frames();
  const nxtLive = F.nxt ? await F.nxt.evaluate(() => { const c = document.querySelector('.slide.on .component'); return !!(c && c.childElementCount); }).catch(() => false) : false;
  ok(await covered() === '|', 'nothing covers the live views on the last Penrose step (' + await covered() + ')');
  ok(await fpos(F.nxt) === 'answer.1' && nxtLive, 'the next view runs the next slide\'s live scene (' + await fpos(F.nxt) + ', ' + nxtLive + ')');
  await snap(pw, '33-presenter-next-slide.png');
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
