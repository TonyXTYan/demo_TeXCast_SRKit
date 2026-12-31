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
// The measured stars, wherever they are, and every star that the map draws at arrival.
const field=Galaxy.map(([x,y,z])=>unit([x-Target[0],y,z])),drawn=Galactic.stars(Target[0]);
const measured=field.length;assert.equal(measured,9715);
for(let k=0;k<7*drawn.n;k+=7)field.push(unit([drawn.data[k]-Target[0],drawn.data[k+1],drawn.data[k+2]]));
let poses=0,rays=0,worst=0,limbError=0,inverted=0,inverseError=0,joinPx=0,hullError=0;
function verify(t,params={},stride=37){
  const o=Optical.pose(t,params);
  const axis=[cos(o.q),-sin(o.q),0],south=[0,0,-1];
  const down=turn(south,cross(south,axis),-o.tilt),right=cross(down,axis);
  // The camera's axes, delta to the left of the star, and SRKit's own boost for the ship's
  // speed in the frame at rest here. The page uses a closed form of the same boost.
  const fore=lin(axis,right,cos(o.delta),-sin(o.delta)),side=lin(right,axis,cos(o.delta),sin(o.delta));
  const speed=hypot(...o.beta),aim=lin(lin(right,down,o.beta[0],o.beta[1]),axis,1,o.beta[2]);
  const moves=k=>aim.map(v=>speed?k*v*Math.atanh(speed)/speed:0);
  const aberrate=(n,k=1)=>{const q=SRKit.optics.aberrate(moves(k),n);return Array.from(q.n)};
  function recover(x,y,rest=true){
    const u=x-o.cx,v=y-o.cy,ang=2*atan2(hypot(u,v),2*o.f);
    const seen=u||v?turn(fore,unit(lin(side,down,u,v)),ang):fore;
    return rest?unit(aberrate(seen,-1)):seen;
  }
  const limb=asin(R/o.r*sqrt((1-2*M/o.r)/(1-2*M/R)));
  assert(abs(limb-o.edge)<1e-12);
  for(let j=0;j<360;j+=4){
    const p=recover(o.sx+o.radius*cos(j*deg),o.sy+o.radius*sin(j*deg));
    limbError=max(limbError,abs(angle(axis,p)-limb));
  }
  // The ship is a solid body in the same picture: nose to the star, then turned by o.turn
  // in the plane of the orbit, against the direction in which the star passes.
  const b=o.blend,model=Optical.model(o);
  // The camera's roll leaves it alone: its keel stays along Galactic south.
  const along=cross(south,axis),bow=lin(axis,along,cos(o.turn),-sin(o.turn)),port=lin(along,axis,-cos(o.turn),-sin(o.turn));
  if(o.turn>1.57)assert(dot(bow,aim)>=0);
  const centre=recover(318+10*b,342+42*b,false),dist=702/.92;
  for(const [x,y,z] of [[0,0,0],[-212,-29,230],[-212,-29,-230],[241,0,0],[0,60,0],[0,-60,0]]){
    const expected=centre.map((v,j)=>v*dist+x*bow[j]+y*south[j]+z*port[j]);
    hullError=max(hullError,angle(expected,recover(...model.project([x,y,z]),false)));
  }
  const counts={primary:0,secondary:0,rear:0},inMap={primary:0,secondary:0,rear:0};
  const add=(k,j)=>{counts[k]++;if(j>=measured)inMap[k]++};
  for(let j=0;j<field.length;j+=stride){
    const n=field[j],mu=dot(n,axis),front=dot(aberrate(n),fore);
    const s=Optical.map(o,[n[0],-n[2],n[1]]);
    assert.equal(s.behind,front<0);
    assert(abs(s.front-front)<1e-12&&abs(s.mu-mu)<1e-12);
    const tangent=unit(lin(n,axis,1,-mu)),pair=Lens.trace(mu,o.r);
    for(let k=0;k<2;k++){
      const a=pair[k],p=k?s.secondary:s.primary;
      if(a===null){assert.equal(p,null);continue}
      const expected=turn(axis,tangent,k?-a:a),depth=dot(aberrate(expected),fore);
      if(!p){assert(depth<-.9999998);continue}
      const received=recover(p[0],p[1]);
      worst=max(worst,diff(expected,received),abs(p[2]-depth));
      assert(hypot(p[0]-o.sx,p[1]-o.sy)+1e-6>=o.radius);
      rays++;
      if(p[0]<0||p[0]>1280||p[1]<0||p[1]>720)continue;
      add(k?'secondary':'primary',j);
      if(k&&front<0&&p[2]>0)add('rear',j);
      if(gr){
        const theta=angle(axis,received),u=unit(lin(received,axis,1,-dot(received,axis)));
        const inv=turn(axis,u,gr.gr_beta(o.r/M,theta));
        inverseError=max(inverseError,angle(n,inv));inverted++;
      }
      if(!k&&t===Optical.start){
        const [X,U,V]=aberrate([n[0],n[1],n[2]]),x=X*sin(.78)-U*cos(.78),z=X*cos(.78)+U*sin(.78);
        // Wide shot at the joint, yaw π/2 − 0.78, zero pitch, roll and bank.
        const q=[318+1404*x/(1+z),342-1404*V/(1+z)];
        if(1+z>.3)joinPx=max(joinPx,diff(p.slice(0,2),q));
      }
    }
  }
  poses++;return {counts,inMap};
}
// The braking ends beside the star with one focal length, one bearing and no camera move
// towards it. Only the distance left changes its size.
const first=Optical.pose(Optical.start),last=Optical.pose(View.film);
assert(first.probe&&!Optical.pose(Optical.start-1e-6).probe&&first.blend===0&&first.r<Lens.maxKm);
assert(last.r===180&&last.q===0&&last.gamma===1&&last.turn===0);
verify(Optical.start,{},1);
let peakGrowthPx=0,prev=first;
for(let i=863;i<=1179;i++){
  const t=i/30,o=Optical.pose(t),left=View.clocks(t).F.remaining*SRKit.units.YEAR*299792.458;
  assert(abs(o.r/(left+180)-1)<1e-12&&o.q===0&&o.f===702&&diff(Optical.screen(o,0,0,1).slice(0,2),[318+1404*Math.tan(.39),342])<1e-8);
  peakGrowthPx=max(peakGrowthPx,abs(o.radius-prev.radius));
  assert(o.r<=prev.r+1e-6&&o.blend>=prev.blend);
  if(i%4===0)verify(t);prev=o;
}
// The live version: the turn, the burn and more than one orbit. The star stays in view.
for(let t=View.film;t<=View.film+40;t+=.31){
  const o=Optical.pose(t),q=View.live.at(t-View.film);
  assert(o.sx-o.radius>640&&o.sx+o.radius<1210&&o.sy-o.radius>140&&o.sy+o.radius<530,'star out of its place at '+t);
  assert(abs(hypot(...o.beta)-q.beta)<1e-15&&o.r===q.radiusKm);
  verify(t);
}
for(const radius of [62,82,100,260,600,1e4,1e6,Lens.maxKm]){
  for(const orbit of [-180,-87,0,112,180])verify(View.film,{radius,orbit});
}
const finale=verify(View.film,{},1);
console.log({poses,rays,worst,limbError,hullError,joinPx,peakGrowthPx},finale);
assert(worst<5e-9&&limbError<1e-12&&hullError<1e-12);
assert(peakGrowthPx<5&&joinPx<.3);
assert(finale.inMap.rear>400);
if(gr)assert(inverted>0&&inverseError<1e-7);

// The diffuse field uses an inverse angular lookup for every sky sample.
// Probe the limb, the Einstein ring and the full outward hemisphere.
// Keep subpixel and resolvable directions separate at large radii.
let densityRays=0,peakDensity=0,peakClose=0,peakResolved=0;
for(const r of [62,82,100,260,600,3000,1e4,1e5,1e6,1e7,Lens.maxKm]){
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
// Confirm the rendered layer counts the same geometric images before display thresholds.
scene.svg({time:View.film},undefined,()=>{});
assert.deepEqual(Milky.last,finale.inMap);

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
const left=bench(Optical.start-1e-6),right=bench(Optical.start+1e-6);
assert.equal(left.length,right.length);
for(let i=0;i<left.length;i++)assert.equal(left[i],right[i]);
console.log('Continuous hull and clock paths at joint',left.length);
