// Rebuild the browser map directly from GRKit grkit-web. MIT. See LENS.md.
// node lens.cjs "$GRKIT/labs/grkit.wasm" [--check]
'use strict';
const {readFileSync,writeFileSync}=require('node:fs'),{createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {PI,cos,asin,acos,asinh,sinh,sqrt,exp,log,abs,max}=Math;
const wasm=readFileSync(process.argv[2]);
const gr=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
assert.equal(gr.gr_abi(),1);
console.log('GRKit SHA-256',createHash('sha256').update(wasm).digest('hex'));
// M is GM/c² in kilometres for 1.4 solar masses (IAU nominal solar GM).
const M=1.4*1.3271244e20/299792458**2/1000,R=12,ap=R/sqrt(1-2*M/R);
const rmin=60,rmax=149597870.7;
const limb=r=>asin(ap*sqrt(1-2*M/r)/r);
const limit=r=>-gr.gr_beta(r/M,limb(r));
function angle(r,b,o){
  assert.equal(gr.gr_image(r/M,b,o),3);
  return new Float64Array(gr.memory.buffer,gr.gr_out(),3)[0];
}
const rMap=y=>exp(log(rmin)+.5*(1+y)*log(rmax/rmin));
// Tensor-product Chebyshev interpolation. The angular coordinate and
// amplitude scale resolve the shrinking ring over six decades of radius.
const n=28,pts=Array.from({length:n},(_,i)=>cos((i+.5)*PI/n));
const dct=vals=>pts.map((_,k)=>vals.reduce((sum,v,i)=>sum+v*cos(k*(i+.5)*PI/n),0)*(k?2:1)/n);
function fit(order){
  const rows=pts.map(y=>{
    const r=rMap(y),q=sqrt(4*M/r),end=asinh((order?limit(r):PI)/(2*q));
    return dct(pts.map(x=>{
      const z=(1+x)*.5*end,b=2*q*sinh(z),w=q*exp(-z);
      // Remove the unlensed primary angle. The scale w comes from
      // the thin lens, but the tabulated solution is the full geodesic.
      return (angle(r,b,order)-(order?0:b))/w;
    }));
  });
  return pts.map((_,j)=>dct(rows.map(row=>row[j])));
}
const model={M,ap,rmin,rmax,end:dct(pts.map(y=>limit(rMap(y)))),a:fit(0),b:fit(1)};
const compact=(k,v)=>typeof v==='number'&&k!== 'M'&&k!=='ap'?(abs(v)<1e-15?0:+v.toPrecision(13)):v;
function install(model){
  'use strict';
  const {M,ap,rmin,rmax,end,a,b}=model;
  const {PI,asin,acos,sqrt,asinh,exp,log,min,max}=Math;
  function series(c,x){
    let s=0,p=0;
    for(let i=c.length-1;i>0;i--){const v=c[i]+(2*x)*s-p;p=s;s=v}
    return c[0]+x*s-p;
  }
  let radius=0,A,B,q,e0,e1,edge,last;
  function observer(r){
    if(!Number.isFinite(r)||r<rmin||r>rmax)throw RangeError('Static observer radius must be 60 km to 1 au');
    if(r===radius)return;
    const y=2*log(r/rmin)/log(rmax/rmin)-1;
    edge=asin(ap*sqrt(1-2*M/r)/r);
    last=series(end,y);
    q=sqrt(4*M/r);
    e0=2/asinh(PI/(2*q));e1=2/asinh(last/(2*q));
    A=a.map(row=>series(row,y));B=b.map(row=>series(row,y));
    radius=r;
  }
  function trace(mu,rKm){
    observer(rKm);
    const beta=acos(min(1,max(-1,mu))),z=asinh(beta/(2*q)),w=q*exp(-z);
    if(beta===PI)return [PI,null];
    const direct=min(PI,max(beta,beta+w*series(A,z*e0-1)));
    if(beta===0)return [direct,direct]; // the two roots coincide on a ring
    return [direct,beta>=last?null:max(edge,min(direct,w*series(B,z*e1-1)))];
  }
  globalThis.Lens=Object.freeze({trace,limb(rKm){observer(rKm);return edge},
    limit(rKm){observer(rKm);return last},minKm:rmin,maxKm:rmax});
}
const output='// Generated with GRKit by lens.cjs. MIT. See LENS.md.\n('+install.toString() +')('+JSON.stringify(model,compact)+');\n';
const file=__dirname+'/lens.js';
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),output);
else writeFileSync(file,output);
require('./lens.js');
assert.throws(()=>Lens.trace(0,59),RangeError);
assert.throws(()=>Lens.trace(0,2*rmax),RangeError);
// Compare off-grid interpolated angles with gr_image and invert them via
// independent calls to gr_beta. No interpolation nodes are test inputs.
let seed=0x21a79e8;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let err=0,inv=0,relative=0,limitErr=0,nrays=0;
for(const r of [rmin,72,90,100,128,150,300,600,2400,1e6,rmax,...Array.from({length:91},()=>rMap(random()*2-1))]){
  const last=limit(r),q=sqrt(4*M/r);
  limitErr=max(limitErr,abs(last-Lens.limit(r)));
  assert.ok(last>0&&last<PI/2);
  for(let i=0;i<=180;++i){
    const u=i/180;
    for(const mu of [cos(PI*u),cos(2*q*sinh(u*asinh(PI/(2*q)))),cos(last*u*.999999),cos(last+1e-8)]){
      const beta=acos(mu),angles=Lens.trace(mu,r);
      assert.equal(angles[1]===null,beta>=last);
      for(const [k,theta] of angles.entries()){
        if(theta===null)continue;
        assert.ok(theta>=Lens.limb(r)&&theta<=PI);
        if(beta===PI){assert.equal(theta,PI);continue}
        const exact=angle(r,beta,k);
        nrays++;err=max(err,abs(exact-theta));
        relative=max(relative,abs(exact-theta)/exact);
        inv=max(inv,abs(gr.gr_beta(r/M,theta)-(k?-beta:beta)));
      }
    }
  }
}
console.log({nrays,err,relative,inv,limitErr,bytes:output.length});
assert.ok(nrays>100000&&err<1e-7&&relative<1e-6&&inv<2e-7&&limitErr<1e-9);
