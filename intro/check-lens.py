"""Independent null-geodesic integration and a rear-hemisphere catalogue example."""
import json
from pathlib import Path
from subprocess import check_output
import sys
from math import acos, asin, cos, sin, tan, hypot, pi, sqrt, degrees, radians, isfinite
from scipy.integrate import solve_ivp

here = Path(__file__).resolve().parent
catalogue = str(here/'galaxy.js')
data = json.loads(check_output(['node', '-e', r"""
require('./lens.js');require(process.argv[1]);require('./map.js');
const {PI,cos,sin,hypot}=Math,d=PI/180;
const samples=[];
for(const r of [60,65.8,74,81.4,100,126,174,250,379.4,600,1e4,1e6,Lens.maxKm]){
  const limit=Lens.limit(r),edge=Lens.limb(r);
  const angles=[0,.01,5,17.6,27.32,40,52,63,74,85.13,90,91,100,120,135,155,171,179.95];
  for(const b of [...angles.map(x=>x*d),limit-1e-6,limit+1e-6]){
    const [direct,secondary]=Lens.trace(cos(b),r);
    samples.push({r,b,direct,secondary,edge,limit});
  }
}
// Positive Galactic longitude tilts the boresight left of the magnetar.
// Compare the same inertial star before and after the angular map.
const rear=[], f=[cos(55*d),sin(55*d),0];
const drawn=Galactic.stars(Target[0]);
for(let i=0;i<drawn.n;i++){
  const [X,Y,Z]=drawn.data.subarray(7*i,7*i+3);
  const x=X-Target[0],dist=hypot(x,Y,Z),mu=x/dist;
  const src=(x*f[0]+Y*f[1])/dist;
  if(src>=0)continue;
  const [a,s]=Lens.trace(mu,100);
  if(s===null)continue;
  const img=cos(s)*f[0]-sin(s)*Y*f[1]/hypot(Y,Z);
  if(img<=0)continue;
  rear.push({i,x,Y,Z,src,img,s,b:Math.acos(mu)});
}
console.log(JSON.stringify({samples,rear}));
""", catalogue], cwd=here))

M=1.4*1.3271244e20/(299792458**2*1000)  # GM/c², km
R=12.0
ap=R/sqrt(1-2*M/R)
def escape(phi,w):return w[0]
def turn(phi,w):return w[1]
escape.terminal=True
escape.direction=-1
turn.direction=-1

def trace(r,theta):
    # Use w=r_observer/r with azimuth phi as the independent variable.
    # The initial direction belongs to a local static orthonormal frame.
    A=M/r
    sol=solve_ivp(lambda phi,w:(w[1],3*A*w[0]**2-w[0]),(0,2*pi),
                  (1.,sqrt(1-2*A)/tan(theta)),events=(escape,turn),
                  method='DOP853',rtol=3e-13,atol=1e-14)
    assert sol.success and len(sol.t_events[0])==1
    closest=r/sol.y_events[1][0][0] if len(sol.t_events[1]) else r
    return pi-sol.t_events[0][0],closest

errors=[]
previous=None
for z in data['samples']:
    r,b,edge,limit=z['r'],z['b'],z['edge'],z['limit']
    if previous!=r:
        assert abs(asin(ap*sqrt(1-2*M/r)/r)-edge)<1e-13
        source,closest=trace(r,edge)
        assert abs(closest-R)<1e-8 and abs(source+limit)<2e-9
        assert 0<limit<pi/2
        previous=r
    assert z['direct'] is not None and (z['secondary'] is None)==(b>=limit)
    for angle,expected in ((z['direct'],b),(z['secondary'],-b)):
        if angle is None:continue
        assert isfinite(angle) and edge<=angle<=pi
        got,closest=trace(r,angle)
        errors.append(abs(got-expected))
        assert closest>R
assert max(errors)<5e-8
print(len(errors),'integrated rays, max source angle residual',max(errors),'rad')
assert len(data['rear'])>0
# Choose a source at least two degrees behind the camera plane,
# with a clear separation from the opaque edge.
p=min((z for z in data['rear'] if z['src']<cos(radians(92))),key=lambda z:z['b'])
x,y,z=p['x'],p['Y'],p['Z']
axis=(cos(radians(55)),sin(radians(55)),0)
src=(x*axis[0]+y*axis[1])/hypot(x,y,z)
ray=cos(p['s'])*axis[0]-sin(p['s'])*y*axis[1]/hypot(y,z)
assert abs(src-p['src'])<1e-12 and abs(ray-p['img'])<1e-12 and src<0<ray
got,closest=trace(100,p['s'])
assert abs(got+p['b'])<5e-8 and closest>R
print(len(data['rear']),'rear-sky sources with forward secondary images')
print('Star',p['i'],'of the map at arrival','source separation',degrees(p['b']),'deg, image separation',
      degrees(p['s']),'deg, source and image to boresight',degrees(acos(src)),degrees(acos(ray)),
      'deg, periapsis',closest,'km')
