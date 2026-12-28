#!/usr/bin/env node
// Run: node check-orbit.cjs <pinned GRKit wasm> <pinned SRKit JS/Wasm>
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const Orb=require('./orbit.js'), oracle=require('./orbit-oracle.json');
const close=(a,b,r=2e-11,at=2e-14,label='')=>{
  assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=at+r*Math.max(Math.abs(a),Math.abs(b)),
    label+': '+a+' vs '+b);
};
const c=Orb.C, M=Orb.M;
const grPath=process.argv[2], srPath=process.argv[3];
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
  assert(O.insertionAt(0).beta===0&&before.properAccelerationMs2>Orb.STANDARD_G && after.properAccelerationMs2===0);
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
const O=Orb.create(), film=O.presentation(),half=film.firstPeriScreenSeconds,period=film.radialScreenPeriod;
let prev=film.atScreenSeconds(0);
for(let i=1;i<=24000;i++){
  const s=i/1200*2.5,q=film.atScreenSeconds(s);
  assert(q.properSeconds>=prev.properSeconds&&q.coordinateSeconds>=prev.coordinateSeconds);
  assert(q.playbackProperSecondsPerScreenSecond>0&&q.playbackCoordinateSecondsPerScreenSecond>0);
  if(q.phase==='orbit')identity(q,O);
  prev=q; metrics.clockScheduleSamples++;
}
for(const knot of [film.attitudeTurnScreenSeconds,film.insertionEndScreenSeconds,...film.knots.map(k=>film.insertionEndScreenSeconds+k.screenSecondsIntoInbound),
  half,film.firstApoScreenSeconds,half+period,film.firstApoScreenSeconds+period]){
  const lo=film.atScreenSeconds(knot-1e-8),at=film.atScreenSeconds(knot),hi=film.atScreenSeconds(knot+1e-8);
  close(lo.playbackProperSecondsPerScreenSecond,at.playbackProperSecondsPerScreenSecond,1e-10,2e-5,'smooth rate at boundary');
  close(hi.playbackProperSecondsPerScreenSecond,at.playbackProperSecondsPerScreenSecond,1e-10,2e-5,'smooth rate at boundary');
  assert(lo.properSeconds<=at.properSeconds&&at.properSeconds<=hi.properSeconds);
}
const one=film.atScreenSeconds(half),two=film.atScreenSeconds(half+period);
close(one.radiusKm,100,1e-15,0);close(two.radiusKm,100,1e-15,0);
close(two.properSeconds-one.properSeconds,O.periods.properSeconds,1e-15,1e-8);
close(two.azimuthRad-one.azimuthRad,O.periods.azimuthRad,1e-15,1e-12);
assert.throws(()=>Orb.create({periapsisKm:5}),RangeError);
assert.throws(()=>Orb.create({apoapsisKm:100,periapsisKm:100}),RangeError);
assert.throws(()=>O.atProperSeconds(-1),RangeError);
assert.throws(()=>O.atPeriOffset(Infinity),RangeError);

async function finish(){
  if(srPath){
    assert.equal(sha(srPath),'da1c475fa243b4f551642f90c6b980ab126d48793484d28e2f3b40aad55224a9');
    await import(pathToFileURL(resolve(srPath)));
    const S=globalThis.SRKit;
    for(let i=0;i<=100;i++){
      const z=O.atAnomaly(Math.PI*i/100,i%2===0), b=[z.betaRadial,z.betaTangential,0],
        gamma=1/Math.sqrt(1-z.beta*z.beta), w=O.rapidityVector(z);
      const directions=new Float64Array([1,0,0,-1,0,0,0,1,0,0,-1,0,.6,0,.8]);
      const seen=S.optics.aberrateMany(w,directions);
      for(let k=0;k<directions.length/3;k++){
        const n=Array.from(directions.slice(3*k,3*k+3)),dot=n.reduce((a,x,j)=>a+x*b[j],0);
        const D=gamma*(1+dot);
        const expected=n.map((x,j)=>(x+(gamma+gamma*gamma/(gamma+1)*dot)*b[j])/D);
        for(let j=0;j<3;j++){
          const err=Math.abs(seen[4*k+j]-expected[j]);metrics.rayMax=Math.max(metrics.rayMax,err);
          close(seen[4*k+j],expected[j],0,2e-12,'SRKit static tetrad boost');
        }
        close(seen[4*k+3],D,0,2e-12,'frequency shift');
      }
    }
  }
  console.log(JSON.stringify({status:'PASS',oracleCases:oracle.cases.length,metrics,default:{e:O.elements,periods:O.periods,insertion:O.insertion,firstPeriScreenSeconds:half,screenPeriod:period},nativeGR:!!gr,nativeSR:!!srPath},null,2));
}
finish().catch(e=>{console.error(e);process.exit(1)});
