// The recorded film against the scene: node check-film.mjs SRKit-Gravity.mp4
// 1. Fifteen instants, the last frame among them, are drawn afresh from the component and must match the film's frames.
// 2. No two neighbouring frames may differ by much more than their neighbours do: a cut or a stale frame does.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert';
const film=process.argv[2],require=createRequire(import.meta.url),W=320,H=180,N=W*H;
const grey=(...input)=>execFileSync('ffmpeg',['-v','error',...input,'-vf',`scale=${W}:${H}:flags=area,format=gray`,'-f','rawvideo','-'],{maxBuffer:1<<28});
const frames=grey('-i',film),count=frames.length/N;
let component;
globalThis.TeXCast={component:(name,c)=>component=c};
for(const f of readFileSync(new URL('intro.tex',import.meta.url),'utf8').match(/script=\{([^}]+)\}/)[1].split(','))require('./'+f);
assert.equal(count,Math.round(View.film*30)+2,'30 frames a second, and the first instant twice');
const frame=n=>frames.subarray(n*N,(n+1)*N);
const apart=(a,b)=>{let s=0;for(let i=0;i<N;i++)s+=(a[i]-b[i])**2;return Math.sqrt(s/N)};
const dir=mkdtempSync(join(tmpdir(),'film-'));
let worst=0;
try{
 for(const n of [1,150,390,520,620,700,780,850,900,950,980,1000,1010,1080,1180]){
  const svg=join(dir,n+'.svg'),png=join(dir,n+'.png');
  writeFileSync(svg,component.svg({time:(n-1)/30},{width:160,height:90}).replace('width="160mm" height="90mm"','width="1280" height="720"'));
  execFileSync('rsvg-convert',['--unlimited',svg,'-o',png]);
  const d=apart(frame(n),grey('-i',png));worst=Math.max(worst,d);
  assert(d<2.5,`frame ${n} is ${d.toFixed(2)} grey levels from the scene`);
 }
}finally{rmSync(dir,{recursive:true})}
const step=[];for(let n=1;n<count;n++)step.push(apart(frame(n-1),frame(n)));
let peak=[0,0];
for(let i=0;i<step.length;i++){
 const near=[...step.slice(Math.max(0,i-4),i),...step.slice(i+1,i+5)].sort((a,b)=>a-b),usual=near[near.length>>1],jump=step[i]-usual;
 if(jump>peak[0])peak=[jump,i+1];
}
console.log(`film: 15 instants within ${worst.toFixed(2)} grey levels of the scene; largest jump ${peak[0].toFixed(2)} at frame ${peak[1]} (${((peak[1]-1)/30).toFixed(2)} s)`);
if(process.env.SHOW)console.log(step.map((s,i)=>[s,i+1]).sort((a,b)=>b[0]-a[0]).slice(0,12).map(([s,n])=>n+':'+s.toFixed(2)).join(' '));
assert(peak[0]<6,'a cut or a stale frame');
