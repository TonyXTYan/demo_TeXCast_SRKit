// Execute the same native clock model used by the component. No camera data.
import assert from 'node:assert/strict';
import './srkit.js';
import './physics.js';
import './galaxy.js';
import './orbit.js';
import './view.js';
const {year=SRKit.units.YEAR,beta,gamma,shipYears}=SRKitIntroPhysics;
const {knots,segment,elapsed,clocks,comparison,epoch,ignition,arrival,lane}=View;
const {tick,meet}=comparison;
const near=(x,y,tol,label)=>assert.ok(Math.abs(x-y)<=tol,label+' '+x+' vs '+y+' tol '+tol);
const T=shipYears*year;
const times=new Set([0,meet,10,10.43,10.74,10.75,10.8,10.9,11.13,12.05,12.28,
 12.35,12.6,12.85,13.25,13.4,13.45,13.5,13.55,13.72,13.85,13.95,14.65,15.5,16.42,
 16.55,16.6,16.65,16.78,16.8,16.85,16.86,16.9,16.95,18.57510680775,21.25,21.58,
 21.65,22.65,23.45,24.4,26,26.25,26.95,27.05,27.2,28,28.95,29.68,29.92,
 29.98,30.1,30.35,30.6,30.65,30.68,30.71,30.96,31.53,34]);
let min=Infinity,max=0;
for(let i=0;i<knots.length;i++){
 const [t,s]=knots[i];times.add(t);
 const q=elapsed(t);
 near(q.tau,s,1.3e-7,'knot value');
 for(const j of [i-1,i])if(j>=0&&j<knots.length-1){
   const side=segment(j,t);
   near(side.tau,s,1.3e-7,'one-sided time');
   near(side.rate,q.rate,1e-7,'one-sided rate');
 }
 if(!i){
   const r=Math.hypot(beta*(t-meet),lane);
   near(q.rate,1+beta**2*(t-meet)/r,1e-12,'ignition rate');
   near(epoch,t-meet+r,1e-12,'retarded epoch');
 }
 if(i===knots.length-1)near(q.rate,1,1e-12,'arrival rate');
}
const fields=['blue','home','violet','source','pulse'];
let prev=clocks(-.001);
for(let i=0;i<=30000;i++){
 const t=i/1000,w=clocks(t);
 min=Math.min(min,w.rate);max=Math.max(max,w.rate);
 for(const k of fields)assert.ok(w[k]>prev[k],k+' stalled at '+t);
 near(w.blue,epoch+elapsed(t).tau,1e-7,'Blue proper seconds');
 near(w.violet,w.home/gamma,1e-7,'coasting proper seconds');
 prev=w;
}
assert.ok(min>=1);
near(clocks(meet).blue,0,1e-12,'zero');
near(clocks(ignition).source,(ignition-meet)/gamma,1e-12,'reception');
near(clocks(arrival).blue-epoch,T,1e-7,'arrival');
// Verify the one-sided slopes in the physical variable. The smooth time
// factor is integrated exactly by subtracting elapsed(t) at the endpoints.
// Small differences of 9e11-second timestamps need a floating-point floor.
let sides=0;
for(const t of times){
 if(t>=arrival)continue;
 const w=clocks(t),C=Math.cosh(w.F.phi),v=w.F.v;
 for(const sign of [-1,1]){
   const h=sign*1e-5,other=clocks(t+h),dt=elapsed(t+h).tau-elapsed(t).tau;
   const tol=1e-8+16*Number.EPSILON*Math.max(1,Math.abs(w.home));
   const predicted=dt*C,curve=Math.abs(predicted*dt)*1.04/year;
   near(other.home-w.home,predicted,tol+curve,'dt/dtau at '+t);
   near(other.violet-w.violet,predicted/gamma,tol+curve/gamma,'dViolet/dtau at '+t);
   if(t+h<=ignition)near(other.source-w.source,h/gamma,1e-10,'Violet phase until launch');
   if(t>=ignition&&t+h>=ignition){
     // Differentiate the retarded central ray, including observer motion.
     const dx=beta*gamma*w.source-w.F.x*year,n=dx/Math.hypot(dx,lane);
     const slope=(1+n*v)/(gamma*(1+n*beta));
     const x2=beta*gamma*other.source-other.F.x*year,m=x2/Math.hypot(x2,lane);
     const slope2=(1+m*other.F.v)/(gamma*(1+m*beta));
     near(other.source-w.source,slope*predicted,6*tol+5*curve+Math.abs((slope-slope2)*predicted),'dSignal/dtau at '+t);
   }
   // Unwrapped phase approaches the same limit. At a mirror it is
   // the spatial velocity of the photon that changes sign.
   const width=2e-4+20*(Math.abs(other.home-w.home)+Math.abs(h));
   near(other.pulse/tick,w.pulse/tick,width/tick,'Violet pulse at '+t);
   sides++;
 }
}
// A received pulse at each mirror flash has a known emission time. Check
// non-integer film times in the comparison, camera turn and launch.
for(let j=-1;j<=12;j++){
 let a=0,b=18;
 for(let k=0;k<66;k++){const t=(a+b)/2;if(clocks(t).pulse<j*tick)a=t;else b=t}
 const w=clocks(b),dz=gamma*(j*tick-w.source),x=beta*gamma*w.source-w.F.x*year;
 const r0=Math.hypot(x,lane),r1=Math.hypot(x+beta*dz,lane+tick*(j%2?-.5:.5));
 near(dz+w.k*(r1-r0),0,1e-7,'Violet mirror reception '+j);
}
console.log('Clock derivatives, joins and unwrapped phases checked',sides,'sides, 30001 SR-voyage samples. Rate range',min,max,'Blue seconds per second.');
