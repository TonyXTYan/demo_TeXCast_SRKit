// The five clocks tested on the live worldlines, including inertial coasting
// after the recorded flight and sandbox acceleration profiles.
import assert from 'node:assert/strict';
import './physics.js';
import './srkit.js';
import './galaxy.js';
import './orbit.js';
import './view.js';
const yr=SRKit.units.YEAR,keys=['home','blue','violet','source','earthSeen'];
let worstE=0,worstV=0,worstSlope=0,points=0;
for(const [beta,g] of [[.9,1],[.9,.5],[.9,1.65],[.4,1],[.97,1]]){
 const m=View.variant(beta,g),{gamma}=m.P;
 let prev=m.clocks(16.499);
 for(let i=16500;i<=34000;i++){
   const t=i/1000,q=m.clocks(t);
   for(const k of keys)assert(q[k]>prev[k],k+' stalled '+t+' '+beta+' '+g);
   const elapsed=q.home-q.earthSeen,travel=q.F.x*yr;
   const e=Math.abs(elapsed-travel);
   const v=Math.abs((q.home-gamma*q.source)-Math.hypot(travel-beta*gamma*q.source,m.lane));
   worstE=Math.max(e,worstE);worstV=Math.max(v,worstV);
   assert(e<.002&&v<.002&&Math.abs(q.home-gamma*q.violet)<.001);
   assert(q.earthSeen<=q.home+.0005&&q.source<=q.violet);
   const delta=q.blue-prev.blue;
   if(i>16500&&delta>.1){
     const received=(q.earthSeen-prev.earthSeen)/delta;
     const lo=Math.exp(-Math.max(prev.F.phi,q.F.phi)),hi=Math.exp(-Math.min(prev.F.phi,q.F.phi));
     const err=Math.max(0,lo-received,received-hi);
     worstSlope=Math.max(worstSlope,err);
     assert(err<1e-5);
   }
   points++;prev=q;
 }
 // In the live orbit all of them add its time: a few thousandths of a second a screen second.
 const a=m.clocks(m.film),b=m.clocks(m.film+60),O=View.live.at(60),dt=O.coordinateSeconds;
 for(const [k,value] of Object.entries({blue:O.properSeconds,home:dt,violet:dt/gamma,earthSeen:dt,source:dt/(gamma*(1-beta))})){
   assert(Math.abs(b[k]-a[k]-value)<.002,k+' live rate');
 }
 if(g===1&&beta===.9)console.log('At arrival, Julian years since alignment',Object.fromEntries(keys.map(k=>[k,m.clocks(m.arrival)[k]/yr])));
}
console.log({points,worstEarthLightTimeSeconds:worstE,worstVioletLightTimeSeconds:worstV,worstEarthRate:worstSlope});
