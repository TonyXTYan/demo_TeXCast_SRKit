// Directly sample rendering staging, independent of the physical time law.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=__dirname,read=f=>fs.readFileSync(path.join(root,f),'utf8');
let scene;
global.TeXCast={component:(name,c)=>scene=c};
for(const f of read('intro.tex').match(/script=\{([^}]+)\}/)[1].split(',')){
  if(f==='scene.js')new Function(read(f).replace('  const star=optics.probe?[optics.sx,optics.sy??optics.cy]:ray([1,0,0]);',
    '  globalThis.cameraStage={lens,focal,inside,enter,leave,distance,signedG,exhaustAngle,exhaustFire,plumeLength,optics};const star=optics.probe?[optics.sx,optics.sy??optics.cy]:ray([1,0,0]);'))();
  else require(path.join(root,f));
}
function stage(t){scene.svg({time:t},undefined,false);return global.cameraStage}
for(let n=398;n<=1260;n++){const q=stage(n/30);assert.equal(q.focal,702);assert.equal(q.lens,702);if(q.optics.probe)assert.equal(q.optics.f,702)}
for(const t of [16.51,16.7,17,17.3]){const q=stage(t);assert.equal(q.inside,0);assert.equal(q.signedG,1);assert.equal(q.exhaustAngle,0);assert.equal(q.exhaustFire,1);assert.equal(q.plumeLength,112)}
for(const t of [28.4,28.6,29.2,29.99]){const q=stage(t);assert.equal(q.inside,0);assert.equal(q.signedG,-1);assert.equal(q.exhaustAngle,Math.PI);assert.equal(q.exhaustFire,1);assert.equal(q.plumeLength,260)}
assert.equal(stage(20.57).inside,1);
for(const t of [31,32,33.9]){const q=stage(t);assert.equal(q.exhaustAngle,0);assert.equal(q.exhaustFire,1);assert.equal(q.optics.state.phase,'insertion')}
for(const t of [0,16.5,30,30.5,34.01,42,50])assert.equal(stage(t).exhaustFire,0);
console.log('Fixed focal length across 863 frames, external acceleration and braking, and no exhaust during coast');
