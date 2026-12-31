// Check the stars themselves, before projection and tone mapping. MIT.
// node check-3d.cjs
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
global.TeXCast={component(){}};
for(const f of ['physics','srkit','galaxy','map','lens','orbit','view','sky'])require(path.join(__dirname,f+'.js'));
const {hypot,atan,cos,sin,abs,max,exp,log10,sqrt}=Math,G=Galactic,W=7;
const row=(s,j)=>s.data.subarray(W*j,W*j+W);
// The model's place in the plane, for the extinction and the catalogue's rule.
const place=(X,Y,Z)=>{const g=G.toGal(X,Y,Z);return [g[0]-G.R0,g[1],g[2]]};

// 1. Directions and Doppler factors, against a half-angle form that doesn't cancel.
let count=0,maxDirection=0,maxShift=0;
for(const u of [0,.12,.34,.5,.72,.9,1]){
  const state=View.flight(u),boost=exp(state.phi),{stars,rays}=Milky.field(state.x,state.phi);
  for(let j=0;j<stars.n;j++){
    const [x,y,z]=row(stars,j),dx=x-state.x,p=hypot(y,z),r=hypot(dx,p),i=4*j;
    const h=dx>=0?p/(r+dx):(r-dx)/p,a=2*atan(h/boost),k=sin(a)/p,shift=(boost+h*h/boost)/(1+h*h);
    maxDirection=max(maxDirection,hypot(rays[i]-cos(a),rays[i+1]+z*k,rays[i+2]-y*k));
    maxShift=max(maxShift,abs(rays[i+3]/shift-1));count++;
  }
}
console.log({count,maxDirection,maxShift});
assert(count>150000&&maxDirection<1e-9&&maxShift<1e-8);

// 2. One map: a star seen from two places is the same star, and no star that is
// bright enough at the second place goes missing on the way.
const key=(x,y,z,M)=>[x,y,z,M].map(v=>v.toFixed(4)).join(); // some double stars share a place
for(const [a,b] of [[0,60],[0,800],[5000,5200],[14000,14100],[28000,28374]]){
  const A=G.stars(a),from=Array.from({length:A.n},(_,j)=>Array.from(row(A,j))),B=G.stars(b);
  const there=new Map(Array.from({length:B.n},(_,j)=>{const q=row(B,j);return [key(...q),[q[3],q[5],q[6]]]}));
  const o=place(b,0,0);
  let shared=0,due=0;
  for(const [x,y,z,M,,T,i] of from){
    const d=hypot(x-b,y,z),H=M+5*log10(d/G.TEN)+G.VEIL*G.between(...o,...place(x,y,z)),got=there.get(key(x,y,z,M));
    if(H<B.H-1e-6&&d>.1){due++;assert(got,'A star vanished')}
    if(got){shared++;assert(H<=B.H+1e-6);assert.deepEqual(got.map(v=>+v.toFixed(9)),[M,T,i].map(v=>+v.toFixed(9)))}
  }
  console.log('From',a,'to',b,'ly:',shared,'of',from.length,'stars are in both views,',due,'due');
  assert(shared===due&&shared>50);
}

// 3. Measured and modelled stars never answer for the same place.
const home=[-G.R0,0,0];
for(const x of [0,300,2000]){
  const s=G.stars(x);let measured=0;
  for(let j=0;j<s.n;j++){
    const [X,Y,Z,M,,T,i]=row(s,j),d=hypot(X,Y,Z);
    if(i>=0){measured++;continue}
    const V=M+G.VH(T)+5*log10(d/G.TEN)+G.between(...home,...place(X,Y,Z));
    // The hue has a scatter of 8% that the brightness hasn't, so allow for it here.
    assert(d>50.01&&V>6.5-1.2,'Earth would see this model star');
  }
  assert.equal(measured,s.measured);
}
// From Earth, every catalogue star has its catalogue magnitude and direction.
let off=0;
G.catalogue.forEach((c,i)=>{
  const [X,Y,Z,V]=Galaxy[i],d=hypot(...c.p),r=hypot(X,Y,Z);
  off=max(off,abs(c.V+5*log10(d/G.TEN)+G.between(...home,...place(...c.p))-V),hypot(c.p[0]/d-X/r,c.p[1]/d-Y/r,c.p[2]/d-Z/r));
});
console.log('Catalogue as seen from Earth, largest difference in magnitude or direction',off);
assert(off<1e-9);
