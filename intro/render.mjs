// Deterministic vector rendering of the actual registered TeXCast component.
// Used if TeXCast's normal Chrome exporter is unavailable; same SVG/timing, not a TeXCast film.js export.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=new URL('.',import.meta.url), out=new URL('build/',here), frames=new URL('frames/',out);
mkdirSync(frames,{recursive:true});
const registry={}, env={Math,TeXCast:{component:(n,c)=>registry[n]=c}};
env.globalThis=env;
for(const f of ['physics.js','scene.js'])runInNewContext(readFileSync(new URL(f,here),'utf8'),env,{filename:f});
const comp=registry['srkit-intro'];assert.equal(typeof comp.svg,'function');assert.equal(typeof comp.mount,'function');
const frame=t=>comp.svg({time:t},{width:160,height:90}).replace('width="160mm" height="90mm"','width="1280" height="720"');
const fps=30,N=25*fps;
for(let i=0;i<N;i++){const s=frame(i/fps);assert.ok(!/NaN|Infinity/.test(s));writeFileSync(new URL(String(i).padStart(4,'0')+'.svg',frames),s);}
writeFileSync(new URL('intro-poster.svg',out),frame(24.7));
const ff=(args)=>{const p=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'});if(p.status!==0)throw Error('ffmpeg failed: '+p.status);};
ff(['-framerate',String(fps),'-i',new URL('%04d.svg',frames).pathname,'-frames:v',String(N),'-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',new URL('intro.mp4',out).pathname]);
ff(['-i',new URL('intro-poster.svg',out).pathname,'-frames:v','1','-q:v','2',new URL('intro.jpg',out).pathname]);
console.log('Rendered',N,'frames, silent 25 s at 1280×720, 30 fps.');
