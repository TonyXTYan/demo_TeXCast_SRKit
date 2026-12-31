// The orbit of the live version, against a high-precision fixture (make-oracle.py), a
// separate integration of the geodesic equations, and GRKit's own if its Wasm is supplied:
// node check-orbit.cjs [path/to/grkit.wasm]. MIT.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const Orb=require('./orbit.js'), oracle=require('./orbit-oracle.json');
const close=(a,b,r=2e-11,at=2e-14,label='')=>{
  assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=at+r*Math.max(Math.abs(a),Math.abs(b)),
    label+': '+a+' vs '+b);
};
const c=Orb.C, M=Orb.M;
const grPath=process.argv[2];
const sha=x=>createHash('sha256').update(fs.readFileSync(x)).digest('hex');
const gr=grPath?new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(grPath))).exports:null;
if(gr){assert.equal(sha(grPath),'2e055eb0678726e363aba8f5b067ff00da11f614159544b7aee6cd7753b9e46f');assert.equal(gr.gr_abi(),1)}
const get=(n)=>Array.from(new Float64Array(gr.memory.buffer,gr.gr_out(),n));
const metrics={oracleMaxRel:0,grFactsMaxRel:0,grOrbitMaxRelR:0,grOrbitMaxAbsAzimuth:0,grOrbitMaxAbsTSeconds:0,normMax:0,rayMax:0,clockScheduleSamples:0,grTraceRows:0};
function oracleCmp(a,b,label){
  close(a,b,5e-12,3e-15,label);
  if(Math.abs(b)>1e-12)metrics.oracleMaxRel=Math.max(metrics.oracleMaxRel,Math.abs(a-b)/Math.abs(b));
}
function identity(q,O){
  assert(q.radiusKm>=O.elements.periapsisKm&&q.radiusKm<=O.elements.apoapsisKm);
  const f=1-2*O.units.massKm/q.radiusKm, L=O.elements.angularMomentumKm, E=O.elements.energy;
  const norm=-f*q.dCoordinateDProper**2+q.radialProperRate**2/f+(L/q.radiusKm)**2;
  metrics.normMax=Math.max(metrics.normMax,Math.abs(norm+1),Math.abs(q.gammaStatic**2*(1-q.beta**2)-1));
  close(norm,-1,0,2e-14,'timelike norm');
  close(q.gammaStatic*q.radiusKm*q.betaTangential,L,1e-13,1e-15,'L');
  close(q.gammaStatic*Math.sqrt(f),E,1e-13,1e-15,'E');
  close(Math.hypot(...q.positionKm),q.radiusKm,5e-16,1e-12,'position');
  assert(q.beta<1 && q.betaTangential>0);
  if(q.outward)assert(q.radialProperRate>=0);else assert(q.radialProperRate<=0);
}
for(const f of oracle.cases){
  const O=Orb.create(f), P=O.periods, e=O.elements;
  for(const k of ['energy','angularMomentumKm'])oracleCmp(e[k],f[k],k);
  oracleCmp(P.properSeconds,f.properPeriodSeconds,'period tau');
  oracleCmp(P.coordinateExcessSeconds,f.coordinateExcessPeriodSeconds,'period t-tau');
  oracleCmp(P.azimuthRad,f.azimuthPeriodRad,'period phi');
  for(const s of f.samples){
    const q=O.atAnomaly(s.eta,true),n=O.atAnomaly(s.eta,false);
    for(const z of [q,n])identity(z,O);
    for(const key of ['radiusKm','betaTangential'])oracleCmp(q[key],s[key],key);
    oracleCmp(q.betaRadial,s.outboundBetaRadial,'outbound v_r');
    oracleCmp(n.betaRadial,-s.outboundBetaRadial,'inbound v_r');
    oracleCmp(q.periOffsetSeconds,s.fromPeriProperSeconds,'offset tau');
    oracleCmp(q.periOffsetCoordinateExcessSeconds,s.fromPeriCoordinateExcessSeconds,'offset extra');
    oracleCmp(q.periOffsetAzimuthRad,s.fromPeriAzimuthRad,'offset phi');
    oracleCmp(n.periOffsetSeconds,-s.fromPeriProperSeconds,'offset tau inward');
    const qi=O.atPeriOffset(s.fromPeriProperSeconds), ni=O.atPeriOffset(-s.fromPeriProperSeconds);
    close(qi.radiusKm,q.radiusKm,2e-11,1e-10,'time inverse');
    close(ni.radiusKm,n.radiusKm,2e-11,1e-10,'time inverse inward');
    const qi2=O.atProperSeconds(q.properSeconds);
    close(qi2.radiusKm,q.radiusKm,2e-7,1e-4,'absolute time inverse');
  }
  // Independent numerical derivative of the trajectory and proper clock.
  let seen=0;
  for(let i=1;i<=1000;i++){
    const eta=Math.PI*i/1001,q=O.atAnomaly(eta,true);
    identity(q,O);
    const h=Math.min(1e-5,q.periOffsetSeconds*.00001,(P.halfProperSeconds-q.periOffsetSeconds)*.00001);
    if(h>5e-10&&q.radiusKm<.999*f.apoapsisKm){
      const lo=O.atPeriOffset(q.periOffsetSeconds-h),hi=O.atPeriOffset(q.periOffsetSeconds+h);
      const dR=(hi.radiusKm-lo.radiusKm)/(2*h*c),dphi=(hi.periOffsetAzimuthRad-lo.periOffsetAzimuthRad)/(2*h);
      close(dR,q.radialProperRate,5e-4,4e-8,'dr/d(c tau)');
      close(dphi,q.azimuthPerProperSecond,4e-3,2e-8,'dphi/dtau');seen++;
    }
  }
  assert(seen>500);
  const before=O.insertionAt(O.insertion.properSeconds),after=O.continued(O.atAnomaly(Math.PI,false));
  for(const key of ['radiusKm','azimuthRad','properSeconds','coordinateSeconds','coordinateExcessSeconds',
    'dCoordinateDProper','radialProperRate','azimuthPerProperSecond','betaRadial','betaTangential','gammaStatic','beta'])
    close(before[key],after[key],1e-13,2e-14,'insertion continuity '+key);
  assert(O.insertionAt(0).beta===0&&before.properAccelerationMs2>Orb.STANDARD_G&&after.properAccelerationMs2===0);
  if(gr){
    const z=get(gr.gr_facts(0,e.apoapsisKm/M,e.betaApo,Math.PI/2));
    assert.equal(z.length,7);
    const native=[z[0],z[1]*M,z[2]*M,z[3]*M,z[4],z[5]*M/c];
    const want=[e.energy,e.angularMomentumKm,e.periapsisKm,e.apoapsisKm,P.apsidalAdvanceRad,P.coordinateSeconds];
    const extreme=f.apoapsisKm>1e8;
    native.forEach((v,i)=>{
      const tol=extreme&&i===2?5e-5:extreme&&(i===3||i===5)?3e-8:1e-8;
      close(v,want[i],tol,1e-12,'GRKit gr_facts '+i);
      metrics.grFactsMaxRel=Math.max(metrics.grFactsMaxRel,Math.abs(v/want[i]-1));
    });
    // A GRKit independently integrated geodesic (Kerr-Schild, a=0)
    // over compact test ellipses; not the same Darwin formula.
    if(f.apoapsisKm<=1000){
      const values=get(gr.gr_orbit(0,e.apoapsisKm/M,e.betaApo,Math.PI/2,2,2*e.apoapsisKm/M,20000));
      assert.equal(values[0],0);
      for(let i=1;i<values.length;i+=5){
        const [tau,t,r,phi]=values.slice(i,i+4);
        const q=O.atProperSeconds(tau*M/c);
        metrics.grTraceRows++;
        metrics.grOrbitMaxRelR=Math.max(metrics.grOrbitMaxRelR,Math.abs(q.radiusKm/(r*M)-1));
        metrics.grOrbitMaxAbsAzimuth=Math.max(metrics.grOrbitMaxAbsAzimuth,Math.abs(q.azimuthRad-phi));
        metrics.grOrbitMaxAbsTSeconds=Math.max(metrics.grOrbitMaxAbsTSeconds,Math.abs(q.coordinateSeconds-t*M/c));
        close(q.radiusKm,r*M,1e-6,1e-8,'native integrated r');
        close(q.azimuthRad,phi,2e-6,1e-8,'native integrated phi');
        close(q.coordinateSeconds,t*M/c,1e-7,1e-9,'native integrated coordinate t');
      }
    }
  }
}
// The ellipse of the live version, integrated from its apoapsis with Runge-Kutta steps of the
// second-order geodesic equations: r'' = -M/r^2 + L^2/r^3 - 3ML^2/r^4 and phi' = L/r^2.
const live=Orb.live(),O=live.orbit,{apoapsisKm:ra,periapsisKm:rp,angularMomentumKm:L}=O.elements;
let y=[ra,0,0],s=0,steps=0,worstR=0,worstPhi=0;
const slope=([r,u])=>[u,-M/r**2+L*L/r**3-3*M*L*L/r**4,L/r**2],dt=c*O.periods.properSeconds/20000;
const step=(y,k,h)=>y.map((v,i)=>v+h*k[i]);
for(let j=1;j<=60000;j++){
  const a=slope(y),b=slope(step(y,a,dt/2)),d=slope(step(y,b,dt/2)),e=slope(step(y,d,dt));
  y=y.map((v,i)=>v+dt/6*(a[i]+2*b[i]+2*d[i]+e[i]));s+=dt/c;
  if(j%50===0){
    const q=O.atProperSeconds(s);steps++;
    worstR=Math.max(worstR,Math.abs(q.radiusKm-y[0]));worstPhi=Math.max(worstPhi,Math.abs(q.azimuthRad-y[2]));
  }
}
console.log('Three turns against Runge-Kutta: largest difference in radius (km) and angle (rad)',worstR,worstPhi);
assert(steps===1200&&worstR<1e-6&&worstPhi<1e-8);
// Kepler's period is close, and the ellipse turns as the weak-field formula says to first order.
const kepler=2*Math.PI*Math.sqrt(((ra+rp)/2)**3/M)/c,turn=6*Math.PI/O.elements.p;
console.log('Period',O.periods.properSeconds,'Kepler',kepler,'advance',O.periods.apsidalAdvanceRad,'first order',turn);
assert(Math.abs(O.periods.properSeconds/kepler-1)<.1&&O.periods.apsidalAdvanceRad>turn&&O.periods.apsidalAdvanceRad<1.2*turn);

// The live clock: no jump in place, speed, time or rate, from the parked ship to the orbit.
close(live.at(0).rate,1,0,1e-12);assert(live.at(0).beta===0&&live.at(0).radiusKm===ra);
let last=live.at(0),area=0;
for(let j=1;j<=60000;j++){
  const t=j/1000,q=live.at(t);
  assert(q.properSeconds>last.properSeconds&&q.coordinateSeconds>last.coordinateSeconds&&q.rate<=last.rate+1e-15);
  area+=(q.rate+last.rate)/2000;
  assert(Math.abs(q.radiusKm-last.radiusKm)<.05&&Math.abs(q.beta-last.beta)<1e-4&&q.azimuthRad>=last.azimuthRad-1e-12);
  if(q.phase==='orbit')identity(q,O);
  last=q;metrics.clockScheduleSamples++;
}
close(area,last.properSeconds,1e-5,1e-6,'proper time is the integral of the rate');
for(const t of [live.turnSeconds,live.end]){
  const a=live.at(t-1e-9),b=live.at(t+1e-9);
  for(const k of ['radiusKm','azimuthRad','beta','properSeconds','coordinateSeconds','rate','turn'])close(a[k],b[k],1e-6,1e-8,k+' at '+t);
}
const turnA=live.at(live.end+3),turnB=live.at(live.end+3+live.revolutionSeconds);
close(turnA.radiusKm,turnB.radiusKm,1e-9,0);close(turnB.azimuthRad-turnA.azimuthRad,O.periods.azimuthRad,1e-9,0);
// What the text says: the pull where the ship parks, and the nearest place 1 g can hold.
const pull=c*c*1000*M/ra**2/Math.sqrt(1-2*M/ra)/Orb.STANDARD_G,hold=c*Math.sqrt(1000*M/Orb.STANDARD_G);
close(live.holdG,pull,1e-12);
console.log({holdG:live.holdG,burnG:live.burnG,nearestHoldKm:hold,slowDown:1/live.slow});
assert(Math.round(live.holdG/1e7)===59&&Math.round(live.burnG/1e7)===73&&Math.round(hold/1e5)===44&&Math.round(1/live.slow/10)===72);
assert.throws(()=>Orb.create({periapsisKm:5}),RangeError);
assert.throws(()=>Orb.create({apoapsisKm:100,periapsisKm:100}),RangeError);
assert.throws(()=>O.atProperSeconds(-1),RangeError);
assert.throws(()=>O.atPeriOffset(Infinity),RangeError);
console.log({oracleCases:oracle.cases.length,...metrics,grkit:!!gr});
