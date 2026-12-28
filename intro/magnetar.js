// Original Schwarzschild surface projection for SGR 1806−20. MIT. See MAGNETAR.md and FINITE.md.
(function(){
'use strict';
const S=globalThis.SRKit,units=S?.units||{GM_SUN:1.3271244e20,G:6.6743e-11,C:299792458};
const {PI,sin,cos,sqrt,acos,atan2,hypot}=Math, tau=2*PI;
const radiusM=12000,massKg=1.4*units.GM_SUN/units.G;
const rs=S?.gr?.schwarzschildRadius(massKg)??2*units.G*massKg/units.C**2;
const U=rs/radiusM, apparentRadiusM=radiusM/sqrt(1-U);
if(!(U>0&&U<2/3))throw Error('The surface must lie outside the photon sphere');
// Gauss–Legendre on [0,1]. u=R/r=1−t² regularizes the grazing ray.
const quadrature=[];
for(let j=1;j<=40;j++){
  let x=cos(PI*(j-.25)/40.5),d;
  for(let k=0;k<8;k++){
    let p=1,q=0;
    for(let n=1;n<=40;n++){const prev=q;q=p;p=((2*n-1)*x*q-(n-1)*prev)/n}
    d=40*(x*p-q)/(x*x-1);x-=p/d;
  }
  quadrature.push([(1+x)/2,1/((1-x*x)*d*d)]);
}
function swept(alpha){
  const s=sin(alpha),c=cos(alpha),a=(1-U)*c*c,b=2-3*U;
  let sum=0;
  // q²=a+s²*b*t² makes the integrand regular even for near-grazing rays.
  const lo=sqrt(a),hi=sqrt(a+b*s*s),width=b*s*s/(hi+lo);
  if(!s)return 0;
  for(const [node,w] of quadrature){
    const q=lo+width*node,tt=(q+lo)*node/(hi+lo);
    sum+=w/sqrt(1+s*s*tt*tt*(3*U-1-U*tt)/(q*q));
  }
  return 2*sum*s/(hi+lo);
}
// The infinity table includes the singular endpoint at grazing incidence.
// For finite cameras only a smooth, short integral from 0 to R/r_o is
// removed. Over the allowed domain R/r_o <= 0.24, the normalized integrand
// has no singularity. Eight Gauss–Legendre nodes on [0,1] are sufficient.
const N=1024,step=PI/(2*N);
const infinity=Float64Array.from({length:N+1},(_,j)=>swept(PI*j/(2*N)));
const sines=Float64Array.from({length:N+1},(_,j)=>sin(PI*j/(2*N)));
const gl8=[.1834346424956498,.525532409916329,.7966664774136267,.9602898564975363];
const weights=[.362683783378362,.3137066458778873,.2223810344533745,.1012285362903763];
function tailAt(x){
  const nodes=new Float64Array(8),factors=new Float64Array(8);
  for(let j=0;j<8;j++){
    const u=x*(1+(j<4?-1:1)*gl8[j%4])/2;
    nodes[j]=u*u*(1-U*u);
    factors[j]=weights[j%4]*x/2;
  }
  return s=>{
    let sum=0;
    for(let j=0;j<8;j++)sum+=factors[j]/sqrt(1-U-s*s*nodes[j]);
    return sum*s;
  };
}
function table(observerKm){
  if(!(observerKm>=50)||typeof observerKm!=='number')throw RangeError('Use a static observer at r ≥ 50 km.');
  const x=(radiusM/1000)/observerKm;
  const tail=tailAt(x);
  const angles=x?infinity.map((v,i)=>v-tail(sines[i])):infinity;
  const visibleAngle=angles[N],limb=cos(visibleAngle);
  const edge=x*sqrt((1-U*x)/(1-U));
  const angularRadius=Math.asin(edge);
  // Divide by the projected limb radius. The same radial law should be
  // used for the surrounding stars. The asymptotic limit is sin(alpha).
  function radial(psi,projection='equidistant'){
    if(psi>visibleAngle)return null;
    let l=0,h=N;
    while(h-l>1){const m=(h+l)>>1;if(angles[m]<psi)l=m;else h=m}
    const q=sin((l+(psi-angles[l])/(angles[h]-angles[l]))*step);
    if(!edge||projection==='orthographic')return q;
    const v=q*edge;
    if(projection==='equidistant')return Math.asin(v)/angularRadius;
    if(projection==='stereographic')return q*(1+sqrt(1-edge*edge))/(1+sqrt(1-v*v));
    if(projection==='perspective')return q*sqrt((1-edge*edge)/(1-v*v));
    throw RangeError('Unknown surface projection');
  }
  return Object.freeze({observerKm,visibleAngle,limb,angularRadius,radial,
    swept:x?alpha=>swept(alpha)-tail(sin(alpha)):swept});
}
const far=table(Infinity),{visibleAngle,radial}=far,cache=new Map();
function at(observerKm=Infinity){
  if(observerKm===Infinity)return far;
  if(cache.has(observerKm))return cache.get(observerKm);
  const view=table(observerKm);
  if(cache.size>=8)cache.delete(cache.keys().next().value);
  cache.set(observerKm,view);
  return view;
}
const fmt=x=>x.toFixed(2), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(v,k)=>v.map(x=>x*k);
const add=(u,v,a,b)=>[a*u[0]+b*v[0],a*u[1]+b*v[1],a*u[2]+b*v[2]];
const unit=v=>mul(v,1/hypot(...v));
const axis=unit([.36,-.88,.3]),left=unit([axis[1],-axis[0],0]),up=cross(axis,left);
const tilt=65*PI/180;
function magneticAxis(phase){return add(axis,add(left,up,cos(phase),sin(phase)),cos(tilt),sin(tilt))}
function surface(phaseRad=0,observerKm=Infinity,projection='equidistant',h=0,options=null){
  const {limb,visibleAngle,radial}=at(observerKm);
  if(!Number.isFinite(h)||Math.abs(h)>=1||(h!==0&&projection!=='stereographic'))
    throw RangeError('Use |h| < 1 for a finite off-axis stereographic disk.');
  // For a horizontal camera yaw delta relative to the stellar axis,
  // h = tan(delta/2) tan(angularRadius/2). After normalizing the actual
  // shifted limb to a unit circle, z goes to (z-h)/(1-hz).
  function pointXY(v){
    const psi=Math.min(visibleAngle,acos(Math.min(1,Math.max(limb,v[2]))));
    const r=radial(psi,projection);
    const k=100*r/(hypot(v[0],v[1])||1);
    if(options?.project)return options.project(k*v[0],k*v[1]);
    if(!h)return [k*v[0],k*v[1]];
    const x=k*v[0]/100,y=k*v[1]/100,b=1-h*x,d=b*b+h*h*y*y;
    return [100*((x-h)*b-h*y*y)/d,100*(1-h*h)*y/d];
  }
  function project(v){
    const [x,y]=pointXY(v);
    return fmt(x)+','+fmt(y);
  }
  const basis=options?.basis??(v=>v),pole=basis(magneticAxis(phaseRad));
  let out='<g stroke-linejoin="round" stroke-linecap="round" fill="none"><defs>'+
    '<radialGradient id="nsCore" cx=".42" cy=".38" r=".65"><stop stop-color="#205572"/><stop offset=".65" stop-color="#103757"/><stop offset=".955" stop-color="#0a233c"/><stop offset="1" stop-color="#31869d"/></radialGradient>'+
    '<radialGradient id="nsGlow"><stop offset=".66" stop-color="#50ddf8" stop-opacity=".4"/><stop offset="1" stop-color="#1d8fc5" stop-opacity="0"/></radialGradient></defs>'+
    '<circle r="146" fill="url(#nsGlow)"/><circle r="100" fill="url(#nsCore)"/>';
  // Small circles (latitude, longitude and cap contours) clipped analytically.
  function ring(n,colat,colour,w,opacity,fill='none',segments=44){
    const a=cos(colat),b=sin(colat),r=hypot(n[0],n[1]);
    const j=r>1e-10?[-n[1]/r,n[0]/r,0]:[0,1,0],i=cross(n,j);
    const cut=(limb-a*n[2])/(r*b||1e-14);
    if(cut>=1)return;
    const end=cut<=-1?PI:acos(cut),count=Math.max(8,Math.ceil(segments*end/PI));
    const point=t=>add(n,add(i,j,cos(t),sin(t)),a,b);
    let d='';
    for(let k=0;k<=count;k++)d+=(k?' ':'M')+project(point(end*(2*k/count-1)));
    if(cut<=-1)d+='Z';
    else if(fill!=='none'){
      const p=point(-end),q=point(end);
      // The map preserves winding but can stretch a limb arc beyond π.
      const sweep=q[0]*p[1]>q[1]*p[0]?1:0;
      const [px,py]=pointXY(p),[qx,qy]=pointXY(q);
      const large=(sweep?1:-1)*(qx*py-qy*px)<0?1:0;
      d+='A100,100 0 '+large+' '+sweep+' '+project(p)+'Z';
    }
    out+='<path d="'+d+'" stroke="'+colour+'" stroke-width="'+w+'" opacity="'+opacity+'" fill="'+fill+'"/>';
  }
  for(let j=1;j<12;j++)ring(basis(axis),j*PI/12,'#70dfe0',j===6?1.15:.78,j===6?.65:.4);
  for(let j=0;j<10;j++){
    const a=phaseRad+j*PI/10;
    ring(basis(add(left,up,cos(a),sin(a))),PI/2,'#63c3df',.8,.4);
  }
  for(const s of [1,-1]){
    const n=mul(pole,s),c=s===1?'#ffb544':'#46e6ff',hi=s===1?'#fff1ad':'#b1ffff';
    for(const k of [41,34,27,21])ring(n,k*PI/180,c,.6,.105,c,36);
    ring(n,.48,c,1,.78,'none',32);
    ring(n,.327,hi,.9,.92,c,30);
    ring(n,.244,hi,.8,1,hi,26);
    ring(n,.152,'#fffee8',1,1,'#fffee8',24);
  }
  return out+'<circle r="99.4" stroke="#a1eaf1" stroke-width="1.2"/></g>';
}
globalThis.Magnetar={surface,at,visibleAngle,massKg,radiusM,schwarzschildRadiusM:rs,apparentRadiusM,compactness:U,radial,swept,magneticAxis};
})();
