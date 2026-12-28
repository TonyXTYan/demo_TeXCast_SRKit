// Static Schwarzschild viewpoints in the illustrative close approach.
// The SRKit worldline ends at one au. Only the virtual viewpoint goes closer.
(function(){
'use strict';
const {PI,cos,sin,tan,hypot,min,max,sqrt}=Math;
const deg=PI/180,clamp=t=>max(0,min(1,t)),ease=x=>(x=clamp(x),x*x*(3-2*x));
function pose(t,params={}){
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
function map(o,n){
 const mu=n[0]*o.cq-n[2]*o.sq,l=-n[2]*o.cq-n[0]*o.sq;
 const right=l*o.ci+n[1]*o.si,down=n[1]*o.ci-l*o.si;
 const m=hypot(right,down),u=m?right/m:1,v=m?down/m:0;
 const front=mu*o.ca-right*o.sa;
 const [theta,other]=Lens.trace(mu,o.r);
 function screen(angle,sgn){
  const h=cos(angle),b=sin(angle)*sgn,x=h*o.sa+u*b*o.ca,z=h*o.ca-u*b*o.sa;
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
 const shipx=318+10*b,shipy=342+57*b,dist=702/.92+(702*500/410-702/.92)*b;
 const x=(shipx-cx)/(2*f),y=(shipy-cy)/(2*f),m=1+x*x+y*y;
 const center=[2*x/m,2*y/m,(2-m)/m].map(v=>v*dist);
 const yaw=.78+(50*deg-.78)*b,pitch=-7*deg*b,roll=16*deg*b;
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
 return '<g transform="translate('+o.sx+' '+o.cy+') scale('+o.radius/100+')">'+
   Magnetar.surface(spin,o.r,'stereographic',o.h)+'</g>';
}
globalThis.Optical={pose,map,model,surface};
})();
