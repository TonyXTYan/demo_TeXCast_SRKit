#!/usr/bin/env node
// Verify every trip/clock value quoted in the TeXCast component against the real SRKit JS/Wasm API.
import {runInThisContext} from 'node:vm';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const engine=resolve(process.argv[2]||new URL('srkit.js',import.meta.url).pathname);
await import(pathToFileURL(engine).href);
const SR=globalThis.SRKit, a=SR.units.G_PER_YEAR, d=8700*SR.units.PC_LY-SR.units.AU_LY, O=[0,0,0];
const fb=SR.trip.flipBurn(d,a), leg=SR.plan.line({t:0,tau:0,X:O},[d,0,0],a,12);
const ship=SR.Worldline.from(leg.pieces.map(({g})=>g));
const close=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<e,`${x} != ${y}`);
const mid=fb.tau/2, peak=Math.acosh(1+a*d/2);
close(fb.t,leg.end.t);close(fb.tau,leg.end.tau);close(peak,fb.phiPeak);close(Math.tanh(peak),ship.atTau(mid).V[0]);
function analytic(tau) {
  const s=Math.min(tau,fb.tau-tau),phi=a*s,x=(Math.cosh(phi)-1)/a,t=Math.sinh(phi)/a;
  return tau<=mid?{x,t,phi}:{x:d-x,t:fb.t-t,phi};
}
// Run the same classic scripts as TeXCast. Probe the actual batch input and
// results, camera projections, apparent phases and light-clock reflections.
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const files=read('intro.tex').match(/script=\{([^}]+)\}/)[1].split(',');
assert.ok(readFileSync(engine).equals(readFileSync(new URL('srkit.js',import.meta.url))));
const env=globalThis;
let rayCount=0,err=0,maxD=0;
env.TeXCast={component(name,comp){env.draw=comp.svg}};
env.testBatch=(phi,dirs,seen)=>{
 const C=Math.cosh(phi),S=Math.sinh(phi);
 for(let i=0,j=0;i<dirs.length;i+=3,j+=4){
   const a=dirs[i],b=dirs[i+1],c=dirs[i+2],D=seen[j+3];
   const expected=C+S*a;
   maxD=Math.max(maxD,Math.abs(expected-D));
   err=Math.max(err,Math.abs((S+C*a)/expected-seen[j]),Math.abs(b/expected-seen[j+1]),Math.abs(c/expected-seen[j+2]),
     Math.abs(Math.hypot(seen[j],seen[j+1],seen[j+2])-1));
   rayCount++;
 }
};
for(const f of files){
 if(f==='srkit.js')continue;
 let code=read(f);
 if(f==='scene.js')code=code
  .replace('  shapes=[];', '  shapes=[]; globalThis.pose={};')
  .replace('const pos=map([0,y,0]);','const pos=map([0,y,0]); globalThis.pose[color]={top:map([0,-60,0]),bottom:map([0,60,0]),pulse:pos,axis};')
  .replace('const colour=passing?violet:B;',`const colour=passing?violet:B;
    globalThis.pose[passing?'away':'toward']={
      top:[x,y-60*k],bottom:[x,y+60*k],pulse:[x,y+k*tri(phase)]};`)
  .replace('poly([...pts,point(h)],A,2.6);',
      'globalThis.pose[direction===1?"upperEnd":"lowerEnd"]=point(h);poly([...pts,point(h)],A,2.6);')
  .replace("  instrument(p,A,mount,gauge,span('blue'));",`  instrument(p,A,mount,gauge,span('blue'));
   Object.assign(globalThis.pose,{X:clockX,Y:clockY,z:gauge,yaw,pitch,roll,forward,signedG,earthX,
    u,p,Ck,travel,gap,lead,passWorld,bank,ray,unit,centre,rel,gapBlue,violetRay,optical,ratio,lowerBluePhase,lowerVioletPhase,lowerState,passingPhase,violetTime,passingX,passingY,divider,lower,upper,vio,blue,earth,luna,phase,F});`);
 runInThisContext(code,{filename:f});
}
env.sample=View.flight;
function pose(t){
 const s=env.draw({time:t},undefined,false);
 assert.ok(!/NaN|undefined|Infinity/.test(s.replace(/base64,[^"]+/g,'')));
 if(t>16.5&&t<30) {
   assert.ok(s.includes(t<23.5?'>+1 g<':'>−1 g<'));
   assert.ok(s.includes('>Distance remaining<')&&s.includes('>Speed<'));
 }
 if(t<10.74){
   assert.equal((s.match(/>0.436 L</g)||[]).length,2);
   assert.equal((s.match(/>L</g)||[]).length,2);
   const hulls=[...s.matchAll(/scale\(0\.7\) rotate\(0\) scale\(([0-9.]+) 1\)"><path d="M-100 -52/g)].map(m=>Number(m[1]));
   assert.equal(hulls.length,3);close(hulls[0],1);
   for(const f of hulls.slice(1))close(f,1/gamma);
 }
 if(t>=104/30&&t<10.74){
   const phase=(t*30-104)/28;
   const own=Math.floor(phase+1e-7),other=Math.floor(phase/gamma+1e-7);
   const counters=[...s.matchAll(/>(\d+) (ticks?)</g)];
   assert.deepEqual(counters.map(m=>Number(m[1])),[own,other,other,own]);
   for(const [,n,unit] of counters)assert.equal(unit,n==='1'?'tick':'ticks');
 }
 return env.pose;
}
const beta=.9,gamma=1/Math.sqrt(1-beta*beta);
close(Target[0],8700*SR.units.PC_LY); assert.equal(Galaxy.length,9715);
const start=pose(104/30),finish=pose(10);
close(finish.travel-start.travel,756);close(finish.p-start.p,7);
const cross=start;
close(cross.upper(cross.vio)[0],cross.upper(cross.blue)[0]);
close(cross.lower(cross.blue)[0],cross.passingX);
for(const key of ['earth','luna']){
 const dt=cross[key][0]/(120*beta/(28/30));
 const q=pose(104/30+dt/gamma);
 if(104/30+dt>=0)close(pose(104/30+dt).vio[0],cross[key][0]);
 close(q.lower(q[key])[0],q.passingX);
}
const rates=['earth','blue','luna'].map(k=>start.lower(start[k])[0]-finish.lower(finish[k])[0]);
assert.ok(rates[0]<rates[2]&&rates[2]<rates[1]&&Math.abs(rates[1]-.70*756)<1e-8);
console.log('Parallax, pixel displacements for Earth, parked ship, Moon:',rates);
// The positive root after departure on the accelerating leg.
const lead=beta*View.epoch/SR.units.YEAR;
let left=17,right=21.07;
for(let i=0;i<52;i++){
 const t=(left+right)/2,w=ship.atTau(fb.tau*View.timeAt(t));
 if(w.X[0]<lead+beta*w.t)left=t;else right=t;
}
const catchUp=pose(right);
const phi0=Math.atanh(beta)+Math.acosh(gamma*(1+a*lead));
close(catchUp.F.phi,phi0);
close(catchUp.gapBlue,0);close(right,20.57,1e-6);
close(catchUp.F.x,lead+beta*catchUp.F.t);
console.log('Second pass at',right,'s',catchUp.F,'observed centre ray',catchUp.centre);
// Solve independently in Earth coordinates. Bisect the positive light distance
// then use SRKit to transform the arriving ray to the Blue frame.
let rayError=0,hullChecks=0;
function testHull(q){
 const bb=q.F.v;
 for(const local of [[-212,-29,230],[-212,-29,-230],[-217,0,0],[0,0,0],[0,60,0],[0,-60,0],[241,0,0]]){
   const [xi,y,z]=local,Y=y+230,Z=z,x=q.gap*q.unit+xi/gamma;
   const [a,b,c,R]=q.violetRay(local);
   close(R/Math.hypot(a,b,c),1,1e-10);
   close((a+q.rel*R-q.gapBlue*q.unit-xi*q.ratio)/R,0,1e-9);
   let low=0,high=Math.hypot(x,Y,Z)/(1-beta);
   for(let j=0;j<75;j++){
     const h=(low+high)/2;
     if(Math.hypot(x-beta*h,Y,Z)>h)low=h;else high=h;
   }
   const d=SR.optics.aberrateMany([q.F.phi,0,0],new Float64Array([(x-beta*high)/high,Y/high,Z/high]));
   rayError=Math.max(rayError,Math.abs(d[0]-a/R),Math.abs(d[1]-b/R),Math.abs(d[2]-c/R));
   hullChecks++;
 }
}
const n=catchUp.centre[0]/catchUp.centre[3];
close(n,-catchUp.rel,2e-6);
const factor=catchUp.ratio/(1+catchUp.rel*n);
console.log('Apparent longitudinal derivative at alignment',factor);
assert.ok(factor>2.29&&factor<2.30);
// Maximum Earth-frame separation occurs at equal speeds.
let lo=17,hi=right;
for(let i=0;i<50;i++){
 const t=(lo+hi)/2;
 if(ship.atTau(fb.tau*View.timeAt(t)).V[0]<beta)lo=t;else hi=t;
}
const widest=pose(hi);
close(widest.F.v,beta);
close(widest.gap,lead+(1-1/gamma)/a);
console.log('Velocity match at',hi,'s');
let prior=pose(0),maxStep=0,maxDeviation=0;
for(let frame=1;frame<=1020;frame++){
 const next=pose(frame/30);
 if(frame<=370){
   close(next.passingX,prior.passingX);close(next.passingY-next.divider,265);
   close(next.passWorld-prior.passWorld,27/7);
   close(next.lower(next.vio)[0],next.passingX);
   close(next.lower(next.vio)[1],next.passingY);
 }
 if(frame<=327){
   for(const key of ['yaw','pitch','roll'])close(next[key],0);
   close(next.earthX,start.earthX);
   close(next.ratio,1/gamma);
   const seconds=(frame-104)/30;
   close(next.lowerVioletPhase,(frame-104)/28);
   close(next.lowerBluePhase,(frame-104)/(28*gamma));
   close(next.lowerState.x*SR.units.YEAR,gamma*seconds*beta);
   close(next.lower(next.blue)[0]-next.passingX,-(next.upper(next.vio)[0]-next.X));
   close(next.passingPhase,(frame-104)/(28*gamma));
   for(const camera of [next.upper,next.lower]){
     close(camera(next.blue)[2],.70);close(camera(next.vio)[2],.70);
     close(camera(next.vio)[1]-camera(next.blue)[1],.70*230);
   }
   for(const obj of [next.earth,next.luna])for(const lower of [true,false]){
      const {cosPhase,angle}=next.phase(obj,lower);
      assert.ok(Math.cos(angle)<0&&Math.sin(angle)<0&&Math.abs(cosPhase)<=1);
   }
 }
 if(frame===396)assert.ok(next.yaw>.65 && next.pitch<-.13);
 if(frame>=510&&frame<=639){
   close(next.gap,lead+beta*next.F.t-next.F.x);
   close(next.violetTime,next.Ck.home/gamma,1e-4);
   const rel=(beta-next.F.v)/(1-beta*next.F.v);
   close(next.ratio,Math.sqrt(1-rel*rel));
   testHull(next);
   if(prior.F.v<beta&&next.F.v>=beta)assert.ok(widest.gap>Math.max(next.gap,prior.gap));
   close(next.optical,1);
 }
 if(frame>=510&&frame<=808){
   close(next.yaw,Math.PI/2);close(next.bank,1.39);close(next.roll,0);
   close(next.pitch,0);close(next.ray([1,0,0])[0],640);
 }
 if(frame===639){
   // Every outer extremum has left the viewport before culling.
   for(const x of [-217,0,241])for(const y of [-131,0,91])for(const z of [-230,0,230]){
     const [a,b,c,r]=next.violetRay([x,y,z]),q=next.ray([a/r,b/r,c/r]);
     assert.ok(!q||q[0]<0||q[0]>1280||q[1]<0||q[1]>720);
   }
 }
 assert.ok(next.u>=prior.u);
 for(const k of ['home','blue','violet','source','pulse'])assert.ok(next.Ck[k]>prior.Ck[k],k+' stopped at frame '+frame);
 close(next.p,next.Ck.blue/View.comparison.tick);
 close(next.passingPhase,next.Ck.pulse/View.comparison.tick);
 assert.ok(next.Ck.rate>=1 && next.F.remaining>=0 && next.F.remaining<=prior.F.remaining);
 if(frame>=495){
   // The centre and transverse pulse have separate null paths.
   for(const k of ['source','pulse']){
     const emission=next.Ck[k],x=beta*gamma*emission-next.F.x*SR.units.YEAR;
     const y=View.lane+(k==='pulse'?View.comparison.tick*(Math.abs((emission/View.comparison.tick+100)%2-1)-.5):0);
     close(next.Ck.home-gamma*emission,Math.hypot(x,y),.002);
   }
 }
 if(frame%6===0){ // every star that this frame draws, through SRKit and through the closed form
   const q=Milky.field(next.F.x,next.F.phi);testBatch(q.phi,q.dirs,q.rays);
 }
 const skyState=ship.atTau(fb.tau*next.u);
 const forward=SR.optics.aberrate([skyState.phi,0,0],[1,0,0]).D;
 close(next.forward,forward);
 assert.equal(next.signedG,frame<=495||frame>=900?0:frame<705?1:-1);
 if(frame===705){close(next.forward,Math.exp(peak));close(next.F.x,d/2)}
 if(frame>=681&&frame<=808)close(next.roll,0);
 const parked=next['#ffb547'];
 const {top,bottom,pulse}=parked;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Stereographic projection maps a straight axis to an arc. Measure
 // distance to the actual projected light path, segment by segment.
 const deviation=Math.min(...parked.axis.slice(1).map(([x,y],i)=>{
   const [a,b]=parked.axis[i],dx=x-a,dy=y-b;
   const q=Math.min(1,Math.max(0,((pulse[0]-a)*dx+(pulse[1]-b)*dy)/(dx*dx+dy*dy)));
   return dist(pulse,[a+q*dx,b+q*dy]);
 }));
 maxDeviation=Math.max(maxDeviation,deviation);
 assert.ok(deviation<.05);
 for(const [x,y] of [top,bottom,pulse])assert.ok(x>0&&x<1280&&y>0&&y<720);
 if(frame>=104&&frame<=322){
   const elapsed=frame-104;
   const clocks=[parked,next.away,next.toward,next['#ffb548']];
   const expected=[28,28*gamma,28*gamma,28];
   for(const [i,clock] of clocks.entries()){
     const cycle=elapsed/expected[i];
     const frac=cycle-Math.floor(cycle);
     const y=clock.bottom[1]-84*(Math.floor(cycle)%2?1-frac:frac);
     close(clock.pulse[1],y);
     close(dist(clock.top,clock.bottom),84);
     close(clock.top[0],clock.bottom[0]);
   }
   if(frame>104){
     close(dist(next.upperEnd,next.away.pulse),0);
     close(dist(next.lowerEnd,next.toward.pulse),0);
   }
 }
 const step=Math.hypot(next.X-prior.X,next.Y-prior.Y);
 maxStep=Math.max(step,maxStep);
 assert.ok(step<18 && Math.abs(next.z-prior.z)<.04);
 assert.ok(next.X-33*next.z>0 && next.X+33*next.z<1280);
 assert.ok(next.Y-86*next.z>0 && next.Y+86*next.z<720);
 for(const key of ['yaw','pitch','roll'])assert.ok(Math.abs(next[key]-prior[key])<.04);
 prior=next;
}
console.log('Maximum on-screen pulse offset in pixels',maxDeviation);
assert.ok(maxDeviation<1);
console.log('Independent past-cone rays',hullChecks,'maximum directional error',rayError);
assert.ok(hullChecks>900&&rayError<1e-9);
const rayTotal=rayCount;
console.log('Checked',rayTotal,'SRKit rays, max Cartesian error',err,'max D error',maxD);
assert.ok(rayTotal>4000000&&err<3e-7&&maxD<1e-8);
// Check the exact non-integer-frame reflection times and counter changes.
for(const [keys,interval,total] of [[['away','toward'],28*gamma,3],[['#ffb547','#ffb548'],28,7]]){
 for(let j=0;j<=total;j++){
   const at=(104+j*interval)/30,row=pose(at);
   if(j>0)pose(at-1e-5);
   pose(at+1e-5);
   for(const key of keys){
     const clock=row[key],mirror=j%2?clock.top:clock.bottom;
     close(clock.pulse[1],mirror[1]);
   }
 }
}
console.log('All four counters follow their own mirrors. Final intervals',finish.p,finish.passingPhase,finish.lowerBluePhase,finish.lowerVioletPhase);
close(widest.ratio,1);
close(finish.passingPhase,7/gamma);
close(catchUp.violetTime,(View.epoch+catchUp.F.t*SR.units.YEAR)/gamma,1e-5);
console.log('All 1020 camera intervals checked. Largest clock-centre step (pixels)',maxStep);
close(fb.t,28377.542209565876); close(fb.tau,19.92673672862867); close(Math.tanh(peak),Math.sqrt(1-fb.gammaPeak**-2));
let previous=-1;
for(let i=0;i<=500;i++){
 const tau=fb.tau*i/500, f=analytic(tau), w=ship.atTau(tau);
 const drawn=env.sample(i/500);
 close(drawn.x,w.X[0]); close(drawn.t,w.t); close(drawn.tau,tau); close(drawn.v,w.V[0]);
 assert.ok(drawn.x>previous); previous=drawn.x;
 close(drawn.x+env.sample(1-i/500).x,d);
 if(i===0||i===500)close(drawn.v,0);
 if(i===250)close(drawn.x,d/2);
 close(f.x,w.X[0]);close(f.t,w.t);close(Math.tanh(f.phi),w.V[0]);
}
ship.free();

const pulseRay=SR.shoot.lightDirection([beta*gamma,0,0],[0,1,0]);
// One mirror crossing is a tick. Both rays have the same speed.
const advance=120*beta*gamma;
close(120/(28/30),Math.hypot(120,advance)/(28*gamma/30));
close(pulseRay[0],beta);close(pulseRay[1],1/gamma);close(Math.hypot(...pulseRay),1);
close(1/pulseRay[1],gamma);close(7/gamma,3.05122926048);
assert.equal(fb.t.toFixed(2),'28377.54');assert.equal(fb.tau.toFixed(2),'19.93');
const fixture={distance:d,a,beta,gamma,homeYears:fb.t,shipYears:fb.tau,peakBeta:Math.tanh(peak),engineSHA256:createHash('sha256').update(readFileSync(engine)).digest('hex')};
const data='// Generated from SRKit JS/Wasm by check.mjs.\n'+'globalThis.SRKitIntroPhysics = '+JSON.stringify(fixture,null,2)+';\n';
if(process.argv.includes('--write'))writeFileSync(new URL('physics.js',import.meta.url),data);
else assert.equal(readFileSync(new URL('physics.js',import.meta.url),'utf8'),data);
console.log('Verified 501 worldline samples + reciprocal lengths, light directions and tick rates',fixture);
