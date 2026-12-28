// Round-trip the production camera in Galactic XYZ and optionally invert
// on-screen rays with the original GRKit geodesics. MIT.
// node check-projection.cjs [intro-directory [path/to/grkit.wasm]]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(process.argv[2]||__dirname);
let scene;
global.TeXCast={component:(name,c)=>{if(name==='srkit-intro')scene=c}};
const files=fs.readFileSync(root+'/intro.tex','utf8').match(/script=\{([^}]+)\}/)[1];
for(const f of files.split(','))require(root+'/'+f);
const gr=process.argv[3]?new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[3]))).exports:null;
if(gr)assert.equal(gr.gr_abi(),1);
const {sin,cos,asin,atan2,hypot,abs,max,sqrt,PI}=Math,deg=PI/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const r=hypot(...v);return v.map(x=>x/r)};
const lin=(a,b,c,d)=>a.map((x,j)=>x*c+b[j]*d);
const cross=(a,b)=>a.map((_,j)=>a[(j+1)%3]*b[(j+2)%3]-a[(j+2)%3]*b[(j+1)%3]);
const diff=(a,b)=>hypot(...lin(a,b,1,-1));
const angle=(a,b)=>atan2(hypot(...cross(a,b)),dot(a,b));
const turn=(a,b,t)=>lin(a,b,cos(t),sin(t));
const M=1.4*1.3271244e20/(299792458**2*1000),R=12;
const field=Galaxy.slice(0,9715).map(([x,y,z])=>unit([x-Target[0],y,z]));
for(let k=0;k<Milky.xyz.length;k+=4){
  const p=Milky.xyz;
  field.push(unit([p[k]-Target[0],p[k+1],p[k+2]]));
}
assert.equal(field.length,72395);
let poses=0,rays=0,worst=0,limbError=0,inverted=0,inverseError=0,joinPx=0,hullError=0;
function verify(t,params={},stride=37){
  const o=Optical.pose(t,params);
  const axis=[cos(o.q),-sin(o.q),0],south=[0,0,-1];
  const down=turn(south,cross(south,axis),-o.tilt);
  const forward=turn(axis,cross(down,axis),-o.delta),right=cross(down,forward);
  function recover(x,y){
    const u=x-o.cx,v=y-o.cy,ang=2*atan2(hypot(u,v),2*o.f);
    return u||v?turn(forward,unit(lin(right,down,u,v)),ang):forward;
  }
  const limb=asin(R/o.r*sqrt((1-2*M/o.r)/(1-2*M/R)));
  assert(abs(limb-o.edge)<1e-12);
  for(let j=0;j<360;j+=4){
    const p=recover(o.sx+o.radius*cos(j*deg),o.cy+o.radius*sin(j*deg));
    limbError=max(limbError,abs(angle(axis,p)-limb));
  }
  // Hull points are metres from the observer in the local orthonormal frame.
  // Check them through the same inverse camera used for the distant sky.
  const b=o.blend,model=Optical.model(o),bearing=.78+(50*deg-.78)*b;
  const h=turn(forward,right,bearing),bow=turn(h,down,-7*deg*b);
  const keel=turn(cross(bow,cross(down,h)),cross(down,h),-16*deg*b);
  const port=cross(bow,keel);
  const centre=recover(318+10*b,342+57*b),dist=(1-b)*702/.92+b*702*500/410;
  for(const [x,y,z] of [[0,0,0],[-212,-29,230],[-212,-29,-230],[241,0,0],[0,60,0],[0,-60,0]]){
    const expected=centre.map((v,j)=>v*dist+x*bow[j]+y*keel[j]+z*port[j]);
    hullError=max(hullError,angle(expected,recover(...model.project([x,y,z]))));
  }
  const counts={primary:0,secondary:0,rear:0};
  for(let j=0;j<field.length;j+=stride){
    const n=field[j],mu=dot(n,axis),front=dot(n,forward);
    const s=Optical.map(o,[n[0],-n[2],n[1]]);
    assert.equal(s.behind,front<0);
    assert(abs(s.front-front)<1e-12&&abs(s.mu-mu)<1e-12);
    const tangent=unit(lin(n,axis,1,-mu)),pair=Lens.trace(mu,o.r);
    for(let k=0;k<2;k++){
      const a=pair[k],p=k?s.secondary:s.primary;
      if(a===null){assert.equal(p,null);continue}
      const expected=turn(axis,tangent,k?-a:a);
      if(!p){assert(dot(expected,forward)<-.9999998);continue}
      const received=recover(p[0],p[1]);
      worst=max(worst,diff(expected,received),abs(p[2]-dot(expected,forward)));
      assert(hypot(p[0]-o.sx,p[1]-o.cy)+1e-6>=o.radius);
      rays++;
      if(p[0]<0||p[0]>1280||p[1]<0||p[1]>720)continue;
      counts[k?'secondary':'primary']++;
      if(k&&front<0&&dot(received,forward)>0)counts.rear++;
      if(gr){
        const theta=angle(axis,received),u=unit(lin(received,axis,1,-dot(received,axis)));
        const inv=turn(axis,u,gr.gr_beta(o.r/M,theta));
        inverseError=max(inverseError,angle(n,inv));inverted++;
      }
      if(!k&&t===30.6){
        // Wide shot at the joint, yaw π/2 − 0.78, zero pitch, roll and bank.
        const x=n[0]*sin(.78)-n[1]*cos(.78),z=n[0]*cos(.78)+n[1]*sin(.78);
        const q=[318+1404*x/(1+z),342-1404*n[2]/(1+z)];
        joinPx=max(joinPx,diff(p.slice(0,2),q));
      }
    }
  }
  poses++;return counts;
}
const first=Optical.pose(30.6),last=Optical.pose(34);
assert(first.probe&&first.blend===0&&abs(first.f-702)<1e-8&&first.r===Lens.maxKm);
assert(last.r===100&&abs(last.q-112*deg)<1e-12&&abs(last.tilt-22*deg)<1e-12);
assert(last.cy===338&&abs(last.f-702)<1e-10&&abs(last.delta-55*deg)<1e-12&&abs(last.cx-(last.ax-2*last.f*Math.tan(last.delta/2)))<1e-12);
verify(30.6,{},1);
let peakTurnDeg=0,peakGrowthPx=0,prev=first;
for(let i=919;i<1020;i++){
  const t=i/30,o=Optical.pose(t);
  peakTurnDeg=max(peakTurnDeg,abs(o.q-prev.q)/deg);
  peakGrowthPx=max(peakGrowthPx,abs(o.radius-prev.radius));
  assert(o.r<=prev.r+1e-6&&o.q>=prev.q&&o.blend>=prev.blend);
  verify(t);prev=o;
}
for(const radius of [82,100,260,600,1e4,1e6,Lens.maxKm]){
  for(const orbit of [-180,-87,0,112,180])verify(34,{radius,orbit});
}
const finale=verify(34,{},1);
console.log({poses,rays,worst,limbError,hullError,joinPx,peakTurnDeg,peakGrowthPx,finale});
assert(worst<5e-9&&limbError<1e-12&&hullError<1e-12);
assert(peakTurnDeg<2.5&&peakGrowthPx<4&&joinPx<.3);
assert.deepEqual(finale,{primary:16638,secondary:36385,rear:6812});
if(gr)assert(inverted>0&&inverseError<1e-7);

// The diffuse field uses an inverse angular lookup for every sky sample.
// Probe the limb, the Einstein ring and the full outward hemisphere.
// Keep subpixel and resolvable directions separate at large radii.
let densityRays=0,peakDensity=0,peakClose=0,peakResolved=0;
for(const r of [82,100,260,600,3000,1e4,1e5,1e6,1e7,Lens.maxKm]){
  const inv=Milky.inverse(r),edge=Lens.limb(r);
  let prev=-PI;
  for(let j=0;j<=4096;j++){
    const theta=edge+(PI-edge)*(j/4096)**3;
    const beta=inv(theta);
    assert(beta>=prev-1e-10&&abs(beta)<=PI+1e-8);prev=beta;
    const check=gr?gr.gr_beta(r/M,theta):null;
    if(gr){
      const err=abs(beta-check);
      peakDensity=max(peakDensity,err);
      if(r===100)peakClose=max(peakClose,err);
      if(theta>=.0005)peakResolved=max(peakResolved,err);
    }
    densityRays++;
  }
  const ring=Lens.trace(1,r)[0];assert(abs(inv(ring))<1e-6);
}
console.log(gr?{inverted,inverseError,densityRays,peakDensity,peakClose,peakResolved}:
  {densityRays,geodesicCrosscheck:'Supply grkit.wasm as the second argument to enable'});
if(gr)assert(peakClose<1e-7&&peakResolved<1e-6&&peakDensity<2e-5);
// Confirm the rendered layer counts the same geometric images before
// display thresholds, without accidentally counting the legacy V/I subset.
const dummy={lens:last.f,cx:last.cx,cy:last.cy,wide:1};
Milky.render({phi:0,x:Target[0]},dummy,last,1);
assert.deepEqual(Milky.last,{primary:16638,secondary:36365,rear:6796});

// The camera move must carry the existing hull, mirrors and bench through
// the change from the flight's projection to the local observer geometry.
// Compare the actual SVG paths on either side, at 0.001 px precision.
function bench(time){
  const s=scene.svg({time},undefined,false);
  const paths=Array.from(s.matchAll(/<path [^>]+>/g),m=>m[0])
    .filter(p=>p.includes('stroke="#5ad2ff"')||p.includes('stroke="#ffb547"'));
  assert(paths.length>100);
  return paths;
}
const left=bench(30.6-1e-5),right=bench(30.6+1e-5);
assert.equal(left.length,right.length);
for(let i=0;i<left.length;i++)assert.equal(left[i],right[i]);
console.log('Continuous hull and clock paths at joint',left.length);
