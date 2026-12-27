#!/usr/bin/env node
// Verify every trip/clock value quoted in the TeXCast component against the real SRKit JS/Wasm API.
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
for(let i=0;i<=500;i++){
 const tau=fb.tau*i/500, f=analytic(tau), w=ship.atTau(tau);
 close(f.x,w.X[0]);close(f.t,w.t);close(Math.tanh(f.phi),w.V[0]);
}
ship.free();
const beta=.6,gamma=1/Math.sqrt(1-beta*beta);
const n=SR.shoot.lightDirection([beta*gamma,0,0],[0,1,0]);
close(n[0],beta);close(n[1],1/gamma);close(Math.hypot(...n),1);
close((2/n[1])/2,1.25);close(5/gamma,4);
assert.equal(fb.t.toFixed(3),'5.873');assert.equal(fb.tau.toFixed(3),'3.542');
const fixture={distance:d,a,beta,gamma,homeYears:fb.t,shipYears:fb.tau,peakBeta:Math.tanh(peak),engineSHA256:createHash('sha256').update(readFileSync(engine)).digest('hex')};
const data='// Generated from SRKit JS/Wasm by check.mjs.\n'+'globalThis.SRKitIntroPhysics = '+JSON.stringify(fixture,null,2)+';\n';
if(process.argv.includes('--write'))writeFileSync(new URL('physics.js',import.meta.url),data);
else assert.equal(readFileSync(new URL('physics.js',import.meta.url),'utf8'),data);
console.log('Verified 501 worldline samples + light direction and 4:5 tick ratio:',fixture);
