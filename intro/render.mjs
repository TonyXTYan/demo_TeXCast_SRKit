// Validate every SVG frame and produce the editable poster. Use film.js for the movie.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const here=new URL('.',import.meta.url), out=new URL('build/',here), frames=new URL('frames/',out);
mkdirSync(frames,{recursive:true});
const registry={}, env={Math,TeXCast:{component:(n,c)=>registry[n]=c}};
env.globalThis=env;
for(const f of ['physics.js','scene.js'])runInNewContext(readFileSync(new URL(f,here),'utf8'),env,{filename:f});
const comp=registry['srkit-intro'];assert.equal(typeof comp.svg,'function');assert.equal(typeof comp.mount,'function');
const frame=t=>comp.svg({time:t},{width:160,height:90}).replace('width="160mm" height="90mm"','width="1280" height="720"');
const fps=30,N=34*fps;
for(let i=0;i<N;i++){const s=frame(i/fps);assert.ok(!/NaN|Infinity/.test(s));writeFileSync(new URL(String(i).padStart(4,'0')+'.svg',frames),s);}
writeFileSync(new URL('intro-poster.svg',out),frame(33.8));
