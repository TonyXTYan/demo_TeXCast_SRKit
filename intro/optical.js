// The view from the ship near the star. Starlight is bent by a Schwarzschild field (lens.js)
// for an observer at rest there, and then aberrated by the ship's own speed. MIT.
// The ride leaves the star's pull out. It ends at rest, View.live's apoapsis from the centre.
(function(){
'use strict';
const {PI,cos,sin,tan,hypot,min,max,sqrt,atan2}=Math;
const deg=PI/180,clamp=t=>max(0,min(1,t)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const KM=SRKit.units.YEAR*299792.458,start=28.75,dock=View.live.orbit.elements.apoapsisKm;
// The camera has one focal length and looks 0.78 rad to the left of the star all the way.
const f=702,cx=318,cy=342,aim=.78;
// Directions are [right, down, towards the star], unit vectors towards the source.
function boost(o,x,y,z,inverse=false){
 const [a,b,c]=o.beta,g=o.gamma,s=inverse?-1:1;
 if(!(a||b||c))return [x,y,z,1];
 const d=s*(x*a+y*b+z*c),D=g*(1+d),k=s*(g+g*g*d/(g+1));
 return [(x+k*a)/D,(y+k*b)/D,(z+k*c)/D,D];
}
function screen(o,x,y,z){
 const p=boost(o,x,y,z),u=p[0]*o.ca+p[2]*o.sa,w=p[2]*o.ca-p[0]*o.sa;
 if(w<=-.9999999)return null;
 const k=2*f/(1+w);
 return [cx+k*u,cy+k*p[1],w,p[3]];
}
function pose(t,params={}){
 const probe=t>=start,e=(a,b)=>ease((t-a)/(b-a)),blend=e(start,31.3);
 const C=View.variant(params.beta,params.g).clocks(t),live=C.orbit;
 // A radius or an azimuth from the sandbox is a view from rest there.
 const placed=params.radius!=null||params.orbit!=null;
 const r=min(Lens.maxKm,params.radius??live?.radiusKm??C.F.remaining*KM+dock);
 const q=params.orbit!=null?params.orbit*deg:live?live.azimuthRad%(2*PI):0;
 const radial=placed?0:live?live.betaRadial:-C.F.v,sideways=placed||!live?0:live.betaTangential;
 const tilt=-16*deg*blend,ci=cos(tilt),si=sin(tilt),turn=placed||!live?0:live.turn*PI/2;
 const beta=probe?[-sideways*ci,sideways*si,-radial]:[0,0,0],gamma=1/sqrt(1-beta[0]**2-beta[1]**2-beta[2]**2);
 // The star is the cap z >= cos(edge). A boost turns it into the directions n with A.n >= B,
 // again a cap, and the stereographic camera draws every cap as a circle.
 const edge=Lens.limb(r),c=cos(edge),A=beta.map((v,i)=>(i===2)+(gamma*gamma*beta[2]/(gamma+1)+gamma*c)*v);
 const B=gamma*(beta[2]+c),delta=aim-atan2(A[0],A[2]),ca=cos(delta),sa=sin(delta);
 const x=A[0]*ca+A[2]*sa,den=A[2]*ca-A[0]*sa+B;
 return {t,probe,blend,r,orbit:q/deg,q,tilt,delta,turn,f,cx,cy,sx:cx+2*f*x/den,sy:cy+2*f*A[1]/den,
  radius:2*f*sin(edge)/den,edge,beta,gamma,inspect:params.images??'all',
  cq:cos(q),sq:sin(q),ca,sa,ci,si};
}
function map(o,n){
 const mu=n[0]*o.cq-n[2]*o.sq,l=-n[2]*o.cq-n[0]*o.sq;
 const right=l*o.ci+n[1]*o.si,down=n[1]*o.ci-l*o.si;
 const m=hypot(right,down),u=m?right/m:1,v=m?down/m:0;
 const [theta,other]=Lens.trace(mu,o.r),s=boost(o,right,down,mu),front=s[2]*o.ca-s[0]*o.sa;
 const image=a=>screen(o,sin(a)*u,sin(a)*v,cos(a));
 return {primary:image(theta),secondary:other==null?null:image(-other),mu,front,theta,other,behind:front<0};
}
// The ship on the same projection as the light. Its nose points at the star until it turns
// into the orbit. At the start this agrees with the shot before it.
function model(o){
 const shipx=318+10*o.blend,shipy=342+42*o.blend,dist=702/.92;
 const x=(shipx-cx)/(2*f),y=(shipy-cy)/(2*f),m=1+x*x+y*y;
 const center=[2*x/m,2*y/m,(2-m)/m].map(v=>v*dist),c=cos(o.turn),s=sin(o.turn);
 const camera=([a,b,z])=>[a*o.ca+z*o.sa,b,z*o.ca-a*o.sa];
 const bow=camera([-s*o.ci,s*o.si,c]),keel=camera([o.si,o.ci,0]),beam=camera([-c*o.ci,c*o.si,-s]);
 function project([x,y,z]){
  const [X,Y,Z]=center.map((v,j)=>v+x*bow[j]+y*keel[j]+z*beam[j]);
  const scale=2*f/(hypot(X,Y,Z)+Z);
  return [cx+scale*X,cy+scale*Y];
 }
 return {project,shipx,shipy,gauge:f/dist,bow,keel,beam,center};
}
// The star's markings go through the same projection as the light around it.
function surface(o,spin){
 if(o.radius<.01)return '';
 const k=tan(o.edge/2)/100;
 const project=(x,y)=>{
  const a=x*k,b=y*k,s=1/(1+a*a+b*b),p=screen(o,2*a*s,2*b*s,2*s-1);
  return [100*(p[0]-o.sx)/o.radius,100*(p[1]-o.sy)/o.radius];
 };
 const basis=([a,b,c])=>{const l=a*o.cq+c*o.sq;return [l*o.ci+b*o.si,b*o.ci-l*o.si,c*o.cq-a*o.sq]};
 return '<g transform="translate('+o.sx+' '+o.sy+') scale('+o.radius/100+')">'+
   Magnetar.surface(spin,o.r,'stereographic',0,{project,basis})+'</g>';
}
globalThis.Optical={pose,map,model,surface,boost,screen,start,dock};
})();
