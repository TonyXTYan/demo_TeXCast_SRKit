// The endpoint worldline and every sky boost run in the pinned SRKit Wasm build.
(function(){
'use strict';
const S=globalThis.SRKit,P=globalThis.SRKitIntroPhysics;
const orbitModel=SRKitBoundOrbit.create(),orbitFilm=orbitModel.presentation();
function build(P,g){
const leg=S.plan.line({t:0,tau:0,X:[0,0,0]},[P.distance,0,0],P.a,12);
const ship=S.Worldline.from(leg.pieces.map(({g})=>g));
function flight(u){
  // The braking leg is the time-reversed first leg. Use the short arc
  // to retain precision when there are only metres left in 28,376 ly.
  const tau=P.shipYears*u,back=u>.5,w=ship.atTau(back?P.shipYears*(1-u):tau);
  const dx=2*Math.sinh(w.phi/2)**2/P.a;
  const remaining=back?dx:P.distance-w.X[0];
  return {tau,remaining,t:back?P.homeYears-w.t:w.t,x:back?P.distance-dx:w.X[0],
          v:u===1?0:w.V[0],phi:u===1?0:w.phi};
}
// Screen time is a coordinate on one monotone map of Blue proper time.
// All durations below are seconds unless marked by yr. No camera states enter.
const comparison={tick:28/30,meet:104/30};
const {tick,meet}=comparison,yr=S.units.YEAR,T=P.shipYears*yr;
const ignition=16.5,arrival=30,sightStart=12.6;
const lane=230*tick/120; // light-seconds
const range=s=>Math.hypot(P.beta*s,lane);
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
const kAt=t=>smooth(clamp((t-sightStart)/(ignition-sightStart)));
// As the diagram becomes a received-light view, advance Blue's observation
// event by the signal travel time. The source event never backs up.
function before(t){
 const s=t-meet,r=range(s),k=kAt(t),h=ignition-sightStart,q=clamp((t-sightStart)/h);
 return {tau:s+k*r,rate:1+k*P.beta**2*s/r+6*q*(1-q)*r/h};
}
const epoch=before(ignition).tau,lead=P.beta*epoch/yr;
const encounter=(Math.atanh(P.beta)+Math.acosh(P.gamma*(1+P.a*lead)))/P.a;
const K=encounter*yr;
const knots=[[ignition,0],[17,3.3],[17.4,75],[17.75,130000],
 [18.5,1.29*yr],[19.23,K-11000],[19.45,K-32],[19.7,K-4],
 [20.1,K-1.15],[20.57,K],[21.04,K+1.3],[21.3,K+9],[21.55,K+450],
 [22.43,6.22*yr],[23.5,T/2],[25.22,T-3.68*yr],[26.72,T-.66*yr],
 [27.9,T-.088*yr],[28.75,T-.003*yr],[29.25,T-100],[29.65,T-2],[arrival,T]];
// Keep the same alignment, overtake, midpoint and arrival marks on the
// film strip for alternative experiments, with positive proper-time rates.
if(g!==1||P.beta!==.9){
 knots[4][1]=.45*K;
 knots[13][1]=(K+T/2)/2;
}
const slope=j=>(knots[j+1][1]-knots[j][1])/(knots[j+1][0]-knots[j][0]);
const rates=knots.map((_,i)=>!i?before(ignition).rate:i===knots.length-1?1:Math.min(slope(i-1),slope(i)));
// Integrate a positive rate. Adjacent intervals share both the rate and
// its zero derivative. The quintic adds only the required surplus time.
function segment(i,t){
 const [a,s]=knots[i],h=knots[i+1][0]-a,x=(t-a)/h,l=rates[i],r=rates[i+1],extra=slope(i)-(l+r)/2;
 return {tau:s+h*(l*x+(r-l)*x**3*(1-x/2)+extra*x**3*(10+x*(-15+6*x))),
    rate:l+(r-l)*smooth(x)+extra*30*x*x*(1-x)**2};
}
function elapsed(t){
 if(t<=ignition){const q=before(t);return {tau:q.tau-epoch,rate:q.rate}}
 if(t>=arrival){const q=orbitFilm.atScreenSeconds(t-arrival);return {tau:T+q.properSeconds,rate:q.playbackProperSecondsPerScreenSecond}};
 return segment(knots.findIndex(k=>k[0]>t)-1,t);
}
function timeAt(t){return clamp(elapsed(t).tau/T)}
function clocks(t){
 if(t>arrival){
   const a=clocks(arrival),o=orbitFilm.atScreenSeconds(t-arrival);
   // Match the original inertial endpoint clock and local ship proper time.
   // No distant retarded light-cone solution through the local GR patch.
   return {...a,blue:a.blue+o.properSeconds,home:a.home+o.coordinateSeconds,
     violet:null,source:null,pulse:null,earthSeen:null,gap:null,
     signalsValid:false,continuation:o,rate:o.playbackProperSecondsPerScreenSecond};
 }
 const q=elapsed(t),u=clamp(q.tau/T),F=flight(u);
 const blue=epoch+q.tau,home=epoch+F.t*yr+Math.min(0,q.tau)+Math.max(0,q.tau-T);
 const k=kAt(t),gap=P.beta*home-F.x*yr;
 const violet=home/P.gamma; // Earth-simultaneous Violet event
 const R=pastRay(gap,lane,0,P.beta)[3];
 const source=t<ignition?(t-meet)/P.gamma:(home-R)/P.gamma;
 // Retard the moving pulse itself, not just the hull centre. Solve in
 // seconds relative to the known central emission event for precision.
 let pulse=source;
 if(k>0){
   const x=t<ignition?P.beta*(t-meet):gap-P.beta*R;
   const r=Math.hypot(x,lane);
   let lo=-6,hi=6;
   for(let i=0;i<51;i++){
     const z=(lo+hi)/2,phase=(source+z)/tick;
     const y=lane+tick*(Math.abs((phase+100)%2-1)-.5);
     const err=P.gamma*z+k*(Math.hypot(x+P.beta*P.gamma*z,y)-r);
     if(err>0)hi=z;else lo=z;
   }
   pulse=source+(lo+hi)/2;
 }
 // A reference clock at the departure origin. Its light-cone coordinate
 // is t−x in years with c=1. Use expm1 for the high-rapidity cancellation.
 const earthSeen=epoch+Math.min(0,q.tau)+Math.max(0,q.tau-T)+yr*(
    u<=.5?-Math.expm1(-F.phi)/P.a:(P.homeYears-P.distance)+Math.expm1(-F.phi)/P.a);
 return {F,u,blue,home,violet,earthSeen,source,pulse,k,rate:q.rate,gap:gap/yr,signalsValid:true};
}
// Sandbox changes have their own SRKit worldline and clock law.
const model={P,g,flight,timeAt,rays,sky,encounter,pastRay,comparison,clocks,lead,epoch,ignition,arrival,elapsed,knots,segment,lane,
 orbitModel,orbitFilm,dispose:()=>ship.free()};
return model;
}
// Sun-centred axes along the SGR 1806−20 sightline and its tangent plane.
// Camera axes are forward, down, left, with screen right at decreasing l.
const sky=Galaxy.slice(0,9715).map(([x,y,z,V,bv])=>{
 const ci=Math.max(-.39,Math.min(2.3,bv));
 const temp=bv===null?3000:4600*(1/(.92*ci+1.7)+1/(.92*ci+.62));
 return {x,y,z,temp,mira:bv===null,power:10**(-.4*V)*(x*x+y*y+z*z)};
});
const directions=new Float64Array(3*sky.length),r2=new Float64Array(sky.length);
function rays(state,emit){
 for(let i=0;i<sky.length;i++){
   const {x,y,z}=sky[i],dx=x-state.x;
   r2[i]=dx*dx+y*y+z*z;
   const r=Math.sqrt(r2[i]);
   directions[3*i]=dx/r;directions[3*i+1]=-z/r;directions[3*i+2]=y/r;
 }
 const w=[state.phi,0,0],batch=S.optics.aberrateMany(w,directions);
 for(let i=0;i<sky.length;i++){
   const q=sky[i],D=batch[4*i+3];
   const flux=q.power*S.optics.searchlight(D).pointFlux/r2[i];
   emit(i,[batch[4*i],batch[4*i+1],batch[4*i+2]],D,q.temp*D,flux,q.mira);
 }
}
// In the instantaneous Blue frame r(0)=(x,y,z), dr/dt=(b,0,0).
// Solve |r(-R)|=R point by point for the inertially moving hull.
function pastRay(x,y,z,b){
 const k=1-b*b,R=(Math.sqrt(x*x+k*(y*y+z*z))-b*x)/k;
 return [x-b*R,y,z,R];
}
const original=build(P,1);
let active=null;
function variant(beta=P.beta,g=1){
 if(beta===P.beta&&g===1)return original;
 if(active&&active.P.beta===beta&&active.g===g)return active;
 if(!(beta>=.4&&beta<=.97&&g>=.5&&g<=1.65))throw Error("Outside the lab range");
 const a=g*P.a,fb=S.trip.flipBurn(P.distance,a);
 if(active)active.dispose();
 active=build({...P,beta,gamma:1/Math.sqrt(1-beta**2),a,homeYears:fb.t,shipYears:fb.tau,peakBeta:Math.tanh(fb.phiPeak)},g);
 return active;
}
globalThis.View=Object.assign(original,{variant});
})();
