// Check the actual source field before projection and tone mapping. MIT.
// node check-3d.cjs [Navigator-stars.json Iwanek2023_Table1_GalMirasDist.txt]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
global.TeXCast={component(){}};
const files=fs.readFileSync(path.join(__dirname,'intro.tex'),'utf8').match(/script=\{([^}]+)\}/)[1];
for(const f of files.split(',')) require(path.join(__dirname,f));
const {hypot,atan2,atan,sin,cos,abs,max,min,exp,sqrt,PI}=Math,d=PI/180;
const pc=3.2615637771674333,nav=9715,ogle=62680,xyz=Milky.xyz;
assert.equal(xyz.length,4*ogle);
assert(abs(Target[0]-8700*pc)<1e-9);
assert(process.argv.length===2||process.argv.length===4,'Supply both source tables or neither');
function pin(p,digest){
  const bytes=fs.readFileSync(p);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);return bytes;
}
// Independently parse the original columns and rotate via dot products.
// XYZ axes are the destination, increasing Galactic l, and increasing b.
if(process.argv.length===4){
  const stars=JSON.parse(pin(process.argv[2],'380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e')).stars;
  const miras=pin(process.argv[3],'293eab845998412e67cecdd5a4f6da4bf95683615c9a15650abc2bda79b57a29').toString('latin1');
  const sph=(l,b)=>[cos(l*d)*cos(b*d),sin(l*d)*cos(b*d),sin(b*d)];
  const x=sph(Target[1],Target[2]),y=sph(Target[1]+90,0),z=x.map((_,j)=>x[(j+1)%3]*y[(j+2)%3]-x[(j+2)%3]*y[(j+1)%3]);
  function error(l,b,r,row){
    const s=sph(l,b);
    return hypot(...[x,y,z].map((a,k)=>(a[0]*s[0]+a[1]*s[1]+a[2]*s[2])*r-row[k]));
  }
  let navPeakLy=0,oglePeakLy=0,matched=0;
  assert.equal(stars.length,nav);
  stars.forEach(([l,b,r,V,ci],j)=>{
    navPeakLy=max(navPeakLy,error(l,b,r,Galaxy[j]));
    assert.equal(Galaxy[j][3],V);assert.equal(Galaxy[j][4],ci);
  });
  for(const line of miras.split('\n')){
    if(!line.startsWith('OGLE-'))continue;
    const v=line.trim().split(/\s+/),r=+v.at(-6),sigma=+v.at(-5);
    if(!(sigma>0&&sigma<.15*r))continue;
    const j=4*matched++;
    oglePeakLy=max(oglePeakLy,error(+v[8],+v[9],r*pc,xyz.subarray(j,j+3)));
    assert(abs(+v[12]-xyz[j+3])<1e-6);
  }
  console.log({nav,navPeakLy,matched,oglePeakLy});
  assert(matched===ogle&&navPeakLy<1e-4&&oglePeakLy<1e-4);
}
const parallax=[];
let count=0,maxDirection=0,maxShift=0,maxDistanceLy=0;
let minImpactLy=Infinity;
const samples=[0,.12,.34,.5,.72,.9,1];
for(const u of samples){
  const state=View.flight(u),boost=exp(state.phi);
  const {rays,r2}=Milky.field(state.x,state.phi);
  assert.equal(rays.length,4*ogle);assert.equal(r2.length,ogle);
  const cells=new Set();
  function check(x,y,z,n,j,D){
    // Half-angle aberration with a stable reciprocal expression near the rear pole.
    const dx=x-state.x,p=hypot(y,z),r=hypot(dx,p);
    assert(r>0&&p>0);
    minImpactLy=min(minImpactLy,p);
    const h=dx>=0?p/(r+dx):(r-dx)/p,a=2*atan(h/boost),k=sin(a)/p;
    const shift=(boost+h*h/boost)/(1+h*h);
    maxDirection=max(maxDirection,hypot(n[j]-cos(a),n[j+1]+z*k,n[j+2]-y*k));
    maxShift=max(maxShift,abs(D/shift-1));count++;
    if(u===0||u===1){
      const col=Math.floor((atan2(z,y)/PI+1)*16)%32,row=min(15,Math.floor(8*(1+dx/r)));
      cells.add(row*32+col);
    }
    return r;
  }
  for(let j=0;j<ogle;j++){
    const i=4*j,x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    const r=check(x,y,z,rays,i,rays[i+3]);
    maxDistanceLy=max(maxDistanceLy,abs(sqrt(r2[j])-r));
    if(u===1){
      const transverse=hypot(y,z);
      parallax.push((atan2(transverse,x-state.x)-atan2(transverse,x))/d);
    }
  }
  View.rays(state,(j,n,D)=>{
    if(j<nav)check(Galaxy[j][0],Galaxy[j][1],Galaxy[j][2],n,0,D);
  });
  if(u===0||u===1){
    console.log('Occupied equal-solid-angle cells before aberration at',u,'of ship proper time',cells.size,'/ 512');
    assert.equal(cells.size,u===0?512:502);
  }
}
parallax.sort((a,b)=>a-b);
const medianDeg=(parallax[ogle/2-1]+parallax[ogle/2])/2;
console.log({count,maxDirection,maxShift,maxDistanceLy,minImpactLy,medianDeg,minDeg:parallax[0],maxDeg:parallax.at(-1)});
assert(count===samples.length*(ogle+nav)&&maxDirection<1e-9&&maxShift<1e-8&&maxDistanceLy<1e-8);
assert(parallax[0]>0&&medianDeg>60&&parallax.at(-1)<180);
