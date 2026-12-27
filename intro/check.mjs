#!/usr/bin/env node
// Verify every trip/clock value quoted in the TeXCast component against the real SRKit JS/Wasm API.
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const engine=resolve(process.argv[2]||'vendor/SRKit/dist/srkit.js');
await import(pathToFileURL(engine).href);
const SR=globalThis.SRKit, a=SR.units.G_PER_YEAR, d=4.2465, O=[0,0,0];
const fb=SR.trip.flipBurn(d,a), leg=SR.plan.line({t:0,tau:0,X:O},[d,0,0],a,Math.atanh(.999));
const ship=SR.Worldline.from(leg.pieces.map(({g})=>g));
const close=(x,y,e=1e-9)=>assert.ok(Math.abs(x-y)<e,`${x} != ${y}`);
const mid=fb.tau/2, peak=Math.acosh(1+a*d/2);
close(fb.t,leg.end.t);close(fb.tau,leg.end.tau);close(peak,fb.phiPeak);close(Math.tanh(peak),ship.atTau(mid).V[0]);
function analytic(tau) {
  const s=Math.min(tau,fb.tau-tau),phi=a*s,x=(Math.cosh(phi)-1)/a,t=Math.sinh(phi)/a;
  return tau<=mid?{x,t,phi}:{x:d-x,t:fb.t-t,phi};
}
// Probe the function used by the animation itself, without a browser.
const env={TeXCast:{component(){}},SRKitIntroPhysics:{shipYears:fb.tau,homeYears:fb.t,distance:d,a}};
const src=readFileSync(new URL('scene.js',import.meta.url),'utf8');
let rayCount=0;
env.observe=(state,mu,right,up,D,seen)=>{
 const actual=SR.optics.aberrate([Math.atanh(state.v),0,0],[mu,right,up]);
 close(actual.D,D);
 for(let k=0;k<3;k++)close(actual.n[k],seen[k]);
 rayCount++;
 return seen;
};
const probe=src.replace('function flight(u)','globalThis.sample=flight; function flight(u)')
 .replace('const frame=at(X,Y,z);','globalThis.pose={X,Y,z,travel,p}; const frame=at(X,Y,z);')
 .replace('return [ray([','return [ray(globalThis.observe(state,mu,L*r*cos(az)/range,L*r*sin(az)/range,D,[')
 .replace('range/D]),D];','range/D])),D];')
 .replace('const gauge=mix(z,.68,inside);','const gauge=mix(z,.68,inside); Object.assign(globalThis.pose,{X:clockX,Y:clockY,z:gauge,yaw,pitch,roll,distance});')
 .replace('const component={svg,','globalThis.draw=svg; const component={svg,');
runInNewContext(probe,env);
const pose=time=>{env.draw({time});return env.pose};
const start=pose(4),finish=pose(10);
close(finish.travel-start.travel,360);
close(finish.p-start.p,4);
let prior=pose(0),maxStep=0;
for(let frame=1;frame<=1020;frame++){
 const next=pose(frame/30);
 const step=Math.hypot(next.X-prior.X,next.Y-prior.Y);
 maxStep=Math.max(step,maxStep);
 assert.ok(step<18 && Math.abs(next.z-prior.z)<.04);
 assert.ok(next.X-33*next.z>0 && next.X+33*next.z<1280);
 assert.ok(next.Y-86*next.z>0 && next.Y+86*next.z<720);
 for(const key of ['yaw','pitch','roll'])assert.ok(Math.abs(next[key]-prior[key])<.03);
 prior=next;
}
assert.ok(rayCount>573300);
console.log('SRKit.optics.aberrate directions and Doppler factors checked',rayCount);
console.log('All 1020 camera intervals checked. Largest clock-centre step (pixels)',maxStep);
close(fb.t,5.872593685); close(fb.tau,3.54209405); close(Math.tanh(peak),.949653947);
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
const beta=.6,gamma=1/Math.sqrt(1-beta*beta);
const n=SR.shoot.lightDirection([beta*gamma,0,0],[0,1,0]);
// One mirror separation is 120 drawing units. On the platform the path is
// vertical. On the train each reflection advances 60 * 1.5 units.
close(120/1.2,Math.hypot(120,60*1.5)/1.5);
close(60/(120/1.2),beta);
close(n[0],beta);close(n[1],1/gamma);close(Math.hypot(...n),1);
close((2/n[1])/2,1.25);close(5/gamma,4);
assert.equal(fb.t.toFixed(3),'5.873');assert.equal(fb.tau.toFixed(3),'3.542');
const fixture={distance:d,a,beta,gamma,homeYears:fb.t,shipYears:fb.tau,peakBeta:Math.tanh(peak),engineSHA256:createHash('sha256').update(readFileSync(engine)).digest('hex')};
const data='// Generated from SRKit JS/Wasm by check.mjs.\n'+'globalThis.SRKitIntroPhysics = '+JSON.stringify(fixture,null,2)+';\n';
if(process.argv.includes('--write'))writeFileSync(new URL('physics.js',import.meta.url),data);
else assert.equal(readFileSync(new URL('physics.js',import.meta.url),'utf8'),data);
console.log('Verified 501 worldline samples + light direction and 4:5 tick ratio:',fixture);
