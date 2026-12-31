// Work every control of the built page without a browser. The pictures are compared, not looked at.
// npm install --prefix /tmp/dom jsdom; NODE_PATH does not apply to modules, so run a copy from there:
// cp check-lab.mjs /tmp/dom/ && node /tmp/dom/check-lab.mjs build/release/SRKit-Gravity.html
import {JSDOM,VirtualConsole} from 'jsdom';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const file=process.argv[2],errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.detail??e));
const options={runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.org/intro.html',virtualConsole:vc,beforeParse(w){
 w.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});w.WebAssembly=WebAssembly;w.TextDecoder=TextDecoder;w.TextEncoder=TextEncoder;
 w.ImageData=class{constructor(d,a,b){this.data=d}};w.painted=[];
 w.HTMLCanvasElement.prototype.getContext=function(){return {putImageData(i){let s=0;for(let k=0;k<i.data.length;k+=397)s=(s*31+i.data[k])|0;w.painted.push(s)},clearRect(){}}};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.HTMLMediaElement.prototype.play=()=>Promise.reject();w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.load=()=>{};
 w.URL.createObjectURL=b=>{w.blob=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};w.Blob=Blob;w.HTMLAnchorElement.prototype.click=function(){w.saved=this.download};
}};
const dom=new JSDOM(readFileSync(file,'utf8'),options);
const w=dom.window,$=s=>w.document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
await wait(600);assert.deepEqual(errors,[]);
const time=()=>w.TeXCast.deck.user(0).lightclock.time,sky=()=>w.painted.at(-1),scene=()=>$('[data-component="lightclock"] svg').innerHTML;
const input=async(id,v)=>{const e=$('#'+id);e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}));await wait(300)};
const click=async s=>{$(s).click();await wait(300)};
assert.equal($('#stamp').value,'0.00 s');
// bookmarks and the slider
const seen=new Set();
for(const b of w.document.querySelectorAll('#markers button')){b.click();await wait(250);assert(Math.abs(time()-b.dataset.time)<1e-9);seen.add(sky());assert(scene().length>5000)}
assert.equal(seen.size,w.document.querySelectorAll('#markers button').length);console.log('bookmarks',[...w.document.querySelectorAll('#markers button')].map(b=>b.dataset.time).join(' '));
await input('seek',19.22);assert.equal(time(),19.22);const at=sky(),svg=scene();
await input('seek',12);await input('seek',19.22);assert.equal(sky(),at,'the sky depends on the history');assert.equal(scene(),svg);
$('#forward').click();await wait(200);assert(Math.abs(time()-19.22-1/30)<1e-9);$('#back').click();await wait(200);
// sandbox: speed, acceleration, trip, angles, reset
await click('[data-time="10"]');const s10=sky(),v10=scene();await input('beta',.6);assert.equal(w.TeXCast.deck.user(0).lightclock.beta,.6);assert.notEqual(scene(),v10);assert.equal(sky(),s10);await click('#reset');assert.equal(scene(),v10);
// one ship alone: its pane moves to the middle, and the one sky behind both ships stays
for(const t of [2,5,10]){
 await input('seek',t);const was=sky();
 for(const [v,from] of [['blue',0],['violet',360]]){
  await click('[data-v="'+v+'"]');assert.equal(sky(),was);
  assert(scene().includes('<svg x="0" y="172" width="1280" height="360" viewBox="0 '+from+' 1280 360"'));
 }
 await click('#reset');assert.equal(sky(),was);
}
await click('[data-time="23.5"]');const s23=sky();await click('[data-v="angles"]');
assert(/13\.35°/.test($('#facts').textContent)&&/1\.65″/.test($('#facts').textContent),$('#facts').textContent);
await input('accel',1.4);await input('progress',65);assert.notEqual(sky(),s23);
await click('#reset');assert.equal(sky(),s23);
// gravity: images, orbit, radius, the example ray
await click('[data-time="36"]');const s33=sky();
for(const v of ['rear','primary']){await click('[data-v="'+v+'"]');assert.notEqual(sky(),s33)}
await input('orbit',-170);await input('distance',.65);await click('#sample');
const hint=$('#hint').textContent;for(const p of ['OGLE-BLG-LPV-221456','90.73°','38.04°','0.12 km'])assert(hint.includes(p),hint);
const c=$('#picked circle');assert(Math.abs(c.getAttribute('cx')-797.490)<.01&&Math.abs(c.getAttribute('cy')-276.323)<.01);
assert(w.Milky.last.rear>150);console.log($('#facts').textContent);
await click('#reset');assert.equal(sky(),s33);
$('#dataDownload').click();await wait(400);const data=JSON.parse(await w.blob.text());console.log(w.saved,data.measured.rows.length,data.map.rows.length,data.map.limit_H);
assert(data.measured.rows.length===9715&&data.map.rows.length>25000);
// play and pause: the clock moves on and the paused frame is the frame of that instant
await click('[data-time="20.57"]');$('#toggle').click();await wait(1500);const p0=time();assert(p0>20.8,p0);$('#toggle').click();await wait(200);const p1=time(),live=sky();
await wait(300);assert.equal(time(),p1);
await input('seek',5);await input('seek',p1);assert.equal(sky(),live);console.log('played to',p1.toFixed(2),'s');
// the orbit: its readings, and the two sliders from there
await click('[data-time="51.3"]');const s46=sky(),v46=scene();assert(/In orbit/.test($('#chapter').textContent)&&/Elliptical orbit/.test(v46)&&/0\.1\d+ c/.test($('#hint').textContent),$('#hint').textContent);
await input('distance',.3);assert(!/Elliptical orbit/.test(scene()));assert.notEqual(sky(),s46);await click('#reset');assert.equal(sky(),s46);assert.equal(scene(),v46);
// the live version goes on into the orbit after the end
await input('seek',39.3);assert.equal($('#toggle').textContent,'Go into orbit');assert(!/Elliptical orbit|Parked/.test(scene()));$('#toggle').click();await wait(900);assert(time()>39.6);$('#toggle').click();
// a link from a page that has run the orbit for minutes opens at the same instant
{const far=new JSDOM(readFileSync(file,'utf8'),{...options,url:'https://example.org/intro.html?t=500.25'});await wait(900);
 const v=far.window,q=v.TeXCast.deck.user(0).lightclock.time;assert.equal(q,500.25);assert.match(v.document.querySelector('[data-component="lightclock"] svg').innerHTML,/Elliptical orbit/);
 v.document.querySelector('#toggle').click();await wait(700);v.document.querySelector('#toggle').click();assert(v.TeXCast.deck.user(0).lightclock.time>500.5)}
assert.deepEqual(errors,[]);console.log('all controls passed');process.exit(0);
