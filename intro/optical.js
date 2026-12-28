// Schwarzschild rays from the actual bound trajectory. Static reference
// projection retained solely for independent numerical fixtures.
(function(){
'use strict';
const {PI,cos,sin,tan,hypot,min,max,sqrt}=Math;
const deg=PI/180,clamp=t=>max(0,min(1,t)),ease=x=>(x=clamp(x),x*x*(3-2*x));
function staticPose(t,params={}){
 const e=(a,b)=>ease((t-a)/(b-a)),blend=e(30.6,33.42);
 const growth=e(30.6,33.18);
 const r=params.radius??(1/((1-growth*growth)/Lens.maxKm+growth*growth/100));
 const orbit=params.orbit??112*e(30.6,33.92),tilt=22*deg*blend;
 const q=orbit*deg,delta=.78+(55*deg-.78)*blend;
 const cy=342-4*blend;
 const aim=318+1404*tan(.39),ax=aim+(481+820*tan(55*deg/2)-aim)*blend;
 // Preserve the outgoing camera focal length during the entire optical
 // illustration. Point the camera at the staged target without a zoom.
 const f=702,a=tan(delta/2),cx=ax-2*f*a,edge=Lens.limb(r);
 const b=tan(edge/2),h=a*b;
 const sx=cx+2*f*a*(1+b*b)/(1-h*h),radius=2*f*b*(1+a*a)/(1-h*h);
 const probe=t>=30.6,inspect=params.images??'all';
 return {t,probe,blend,r,orbit,q,tilt,delta,ax,cx,cy,sx,f,h,radius,inspect,edge,
  cq:cos(q),sq:sin(q),ca:cos(delta),sa:sin(delta),ci:cos(tilt),si:sin(tilt)};
}
// Local directions [right, down, centre] are orthonormal. The source
// direction is mapped by Schwarzschild first, then the orbit's instantaneous
// observer boost, then the same fixed-focal camera projection. This closed
// form is the batched SRKit optics convention, tested against its Wasm API.
function boost(o,x,y,z,inverse=false){
 const b=o.beta;if(!b)return [x,y,z,1];
 const sign=inverse?-1:1,bx=sign*b[0],by=sign*b[1],bz=sign*b[2],g=o.gamma;
 const d=x*bx+y*by+z*bz,D=g*(1+d),k=g+g*g*d/(g+1);
 return [(x+k*bx)/D,(y+k*by)/D,(z+k*bz)/D,D];
}
function projectRay(o,x,y,z,reverse=false){
 const p=boost(o,x,y,z,reverse);
 if(reverse)return p;
 const xx=p[0]*o.ca+p[2]*o.sa,zz=p[2]*o.ca-p[0]*o.sa;
 if(zz<=-.9999999)return null;
 const k=2*o.f/(1+zz);
 return [o.cx+k*xx,o.cy+k*p[1],zz,p[3]*o.gravityD];
}
function pose(t,params={}){
 if(t<30)return staticPose(t,params);
 const o=View.orbitFilm.atScreenSeconds(t-30),r=o.radiusKm,q=o.azimuthRad%(2*PI);
 const edge=Lens.limb(r),tilt=0,ci=1,si=0;
 const beta=[-o.betaTangential,0,-o.betaRadial],gamma=o.gammaStatic;
 // Lorentz-transform the stellar spherical cap z>=cos(edge). Its exact
 // moving direction set is A·n' >= B; |A|²-B²=sin(edge)². The exact
 // stereographic centre and radius then follow without a fitted disk.
 const c=cos(edge),A=beta.map((v,i)=>(i===2?1:0)+(gamma*gamma*beta[2]/(gamma+1)+gamma*c)*v);
 const B=gamma*(beta[2]+c);
 const delta=.78-Math.atan2(A[0],A[2]),ca=cos(delta),sa=sin(delta);
 const x=A[0]*ca+A[2]*sa,z=A[2]*ca-A[0]*sa,den=z+B;
 const f=702,cx=318,cy=342;
 if(!(den>0))throw Error('Stellar cap leaves chart');
 return {t,probe:true,moving:true,blend:ease((t-30)/1.4),r,
  orbit:q/deg,q,tilt,delta,ax:cx+2*f*x/den,cx,cy,sx:cx+2*f*x/den,sy:cy+2*f*A[1]/den,
  f,h:0,radius:2*f*sin(edge)/den,inspect:params.images??'all',edge,
  cq:cos(q),sq:sin(q),ca,sa,ci,si,beta,gamma,gravityD:View.orbitModel.localGravityFrequencyFactor(o),state:o};
}
function map(o,n){
 const mu=n[0]*o.cq-n[2]*o.sq,l=-n[2]*o.cq-n[0]*o.sq;
 const right=l*o.ci+n[1]*o.si,down=n[1]*o.ci-l*o.si;
 const m=hypot(right,down),u=m?right/m:1,v=m?down/m:0;
 const n0=o.moving?boost(o,right,down,mu):[right,down,mu];
 const front=n0[2]*o.ca-n0[0]*o.sa;
 const [theta,other]=Lens.trace(mu,o.r);
 function screen(angle,sgn){
  const h=cos(angle),b=sin(angle)*sgn;
  if(o.moving)return projectRay(o,u*b,v*b,h);
  const x=h*o.sa+u*b*o.ca,z=h*o.ca-u*b*o.sa;
  if(z<=-.9999999)return null;
  const k=2*o.f/(1+z);
  return [o.cx+k*x,o.cy+k*b*v,z];
 }
 return {primary:screen(theta,1),secondary:other==null?null:screen(other,-1),
   mu,front,theta,other,behind:front<0};
}
// Local model on the same projection as the light from the star. At the
// entrance this agrees with the outgoing shot, including the tangent basis.
function model(o){
 const {cx,cy,f,blend:b}=o;
 const shipx=318+10*b,shipy=342+(o.moving?22:57)*b,dist=o.moving?702/.92:702/.92+(702*500/410-702/.92)*b;
 const x=(shipx-cx)/(2*f),y=(shipy-cy)/(2*f),m=1+x*x+y*y;
 const center=[2*x/m,2*y/m,(2-m)/m].map(v=>v*dist);
 const heading=o.moving?(o.state.phase==='attitude'?-PI/2*ease(o.t-30):
  -PI/2):null;
 const yaw=o.moving?o.delta+heading:.78+(50*deg-.78)*b,pitch=-7*deg*b,roll=16*deg*b;
 const forward=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],across=[-cos(yaw),0,sin(yaw)],down=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)];
 const column=down.map((v,j)=>v*cos(roll)+across[j]*sin(roll));
 const beam=across.map((v,j)=>v*cos(roll)-down[j]*sin(roll));
 function project([x,y,z]){
   const [X,Y,Z]=center.map((v,j)=>v+x*forward[j]+y*column[j]+z*beam[j]);
   const scale=2*f/(hypot(X,Y,Z)+Z);
   return [cx+scale*X,cy+scale*Y];
 }
 return {project,shipx,shipy,gauge:f/dist};
}
function surface(o,spin){
 if(o.radius<.01)return '';
 if(o.moving){
  // The same aberration as surrounding rays, not a post-hoc disk scale.
  // Rotate the fixed stellar spin axis into the observer-facing tangent plane.
  const tanEdge=tan(o.edge/2);
  const project=(x,y)=>{
   const a=x*tanEdge/100,b=y*tanEdge/100,k=1/(1+a*a+b*b);
   const p=projectRay(o,2*a*k,2*b*k,2*k-1);
   if(!p)throw Error('Stellar point outside projection');
   return [100*(p[0]-o.sx)/o.radius,100*(p[1]-o.sy)/o.radius];
  };
  const basis=([a,b,c])=>[a*o.cq+c*o.sq,b,-a*o.sq+c*o.cq];
  return '<g transform="translate('+o.sx+' '+o.sy+') scale('+o.radius/100+')">'+
   Magnetar.surface(spin,o.r,'stereographic',0,{project,basis})+'</g>';
 }
 return '<g transform="translate('+o.sx+' '+o.cy+') scale('+o.radius/100+')">'+
   Magnetar.surface(spin,o.r,'stereographic',o.h)+'</g>';
}
globalThis.Optical={pose,staticPose,map,model,surface,boost,projectRay};
})();
