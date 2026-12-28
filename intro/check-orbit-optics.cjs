// Independent moving observer projection check with native SRKit and GRKit Wasm. MIT.
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
const p=process.argv[2];if(!p)throw Error('Supply pinned GRKit Wasm');
const bytes=fs.readFileSync(p);
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'2e055eb0678726e363aba8f5b067ff00da11f614159544b7aee6cd7753b9e46f');
const gr=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
global.TeXCast={component(){}};
for(const f of fs.readFileSync(__dirname+'/intro.tex','utf8').match(/script=\{([^}]+)\}/)[1].split(','))require(__dirname+'/'+f);
const {sin,cos,hypot,atan2}=Math;
const d=(a,b)=>hypot(...a.map((x,i)=>x-b[i])),norm=a=>a.map(x=>x/hypot(...a));
function boost(o,n,sign=1){
 const b=hypot(...o.beta),w=o.beta.map(x=>sign*(b?Math.atanh(b)/b*x:0));
 return [...SRKit.optics.aberrateMany(w,new Float64Array(n))];
}
function project(o,n){const [x,y,z]=n,xx=x*cos(o.delta)+z*sin(o.delta),zz=z*cos(o.delta)-x*sin(o.delta),k=2*o.f/(1+zz);return [o.cx+k*xx,o.cy+k*y,zz]}
function unproject(o,p){const u=(p[0]-o.cx)/(2*o.f),v=(p[1]-o.cy)/(2*o.f),k=1/(1+u*u+v*v),x=2*u*k,y=2*v*k,z=2*k-1;
 return [x*cos(o.delta)-z*sin(o.delta),y,x*sin(o.delta)+z*cos(o.delta)]}
let errScreen=0,errInverse=0,errLimb=0,errNative=0,num=0,nativeSamples=0,rear=0,nearNative=0;
for(const t of [30,31,32,34,34.5,35,36,38,39.5,40.7,41.5,42,42.5,43.3,46,50,58]){
 const o=Optical.pose(t);
 assert.equal(o.f,702);
 for(let i=0;i<128;i++){
  const a=2*Math.PI*i/128,n=[sin(o.edge)*cos(a),sin(o.edge)*sin(a),cos(o.edge)];
  const p=project(o,boost(o,n));
  const rad=hypot(p[0]-o.sx,p[1]-o.sy);
  errLimb=Math.max(errLimb,Math.abs(rad-o.radius));
  assert(Math.abs(rad-o.radius)<2e-8);
 }
 for(let j=0;j<1024;j++){
  const mu=1-2*(j+.5)/1024,phi=j*2.39996322972865332,s=Math.sqrt(1-mu*mu),u=cos(phi),v=sin(phi);
  // Inverse of independent observer-oriented source tetrad.
  const n=[mu*o.cq-s*u*o.sq,s*v,-mu*o.sq-s*u*o.cq];
  const q=Optical.map(o,n),unlensed=boost(o,[s*u,s*v,mu]),front=project(o,unlensed)[2];
  assert.equal(q.behind,front<0); assert(Math.abs(q.front-front)<1e-12);
  const [a,b]=Lens.trace(mu,o.r);
  for(const [ang,sign,p] of [[a,1,q.primary],[b,-1,q.secondary]]){
   if(ang==null){assert.equal(p,null);continue}
   const vv=[sign*u*sin(ang),sign*v*sin(ang),cos(ang)],expected=project(o,boost(o,vv));
   if(!p){assert(expected[2]<=-.9999999);continue}
   const err=d(norm(unproject(o,p)),norm(unproject(o,expected)));
   errScreen=Math.max(errScreen,err);assert(err<1e-12);
   const inverse=boost(o,unproject(o,p),-1);
   errInverse=Math.max(errInverse,d(inverse.slice(0,3),vv));assert(d(inverse.slice(0,3),vv)<1e-12);
   const theta=atan2(hypot(inverse[0],inverse[1]),inverse[2]);
   if(theta>.0005&&theta>o.edge+1e-8&&theta<Math.PI-1e-8){
    const native=gr.gr_beta(o.r/SRKitBoundOrbit.M,theta),want=sign*Math.acos(mu),err=Math.abs(native-want);
    errNative=Math.max(errNative,err);nativeSamples++; if(o.r<200)nearNative=Math.max(nearNative,err);
    assert(err<4e-6,`native r=${o.r} theta=${theta} err=${err}`);
   }
   if(sign<0&&q.behind&&p[2]>0)rear++;
   num++;
  }
 }
}
console.log(JSON.stringify({num,errScreen,errInverse,errLimb,nativeSamples,errNative,nearNative,rear}));
