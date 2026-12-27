"""Independent checks for outgoing Schwarzschild rays, finite static observers."""
import json
from pathlib import Path
from subprocess import check_output
import sys, re
from xml.etree.ElementTree import fromstring

import numpy as np
from scipy.integrate import solve_ivp

here=Path(__file__).resolve().parent
engine=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here/"srkit.js"
js=r"""
const assert=require('node:assert/strict')
require(process.argv[1])
require('./magnetar.js')
const m=Magnetar
const distances=[50,54.12,60,99.91,100,165.11,200,600,149597870.7,Infinity]
const aa=Array.from({length:141},(_,j)=>(j/140)**.8*Math.PI/2)
const projections=['equidistant','stereographic','perspective','orthographic']
const samples=distances.map(d=>{
 const v=m.at(d)
 assert.equal(m.at(d),v)
 assert.equal(v.radial(v.visibleAngle+1e-12),null)
 assert.equal(v.radial(0),0)
 let last=-Infinity
 const lines=aa.map(a=>{
   const psi=v.swept(a)
   assert.ok(psi>last)
   last=psi
   return [psi,...projections.map(p=>v.radial(psi,p))]
 })
 for(const p of projections)assert.ok(Math.abs(v.radial(v.visibleAngle,p)-1)<1e-14)
 const svg=m.surface(0,d,'stereographic')
 const h=Math.tan(55*Math.PI/360)*Math.tan(v.angularRadius/2)
 const shifted=m.surface(0,d,'stereographic',h)
 return {angle:v.visibleAngle,angularRadius:v.angularRadius,lines,svg,shifted}
})
for (const x of [49.99,-1,NaN,null,'50'])assert.throws(()=>m.at(x),RangeError)
for(let j=0;j<126;j++){
 const t=2*Math.PI*j/126
 const shifted=m.surface(t,50+550*j/125,'stereographic',.1*Math.cos(t))
 assert.ok(!/NaN|Infinity|undefined|null/.test(shifted))
 assert.equal(m.surface(t),m.surface(t,Infinity,'stereographic'))
 for(const p of projections){
   const svg=m.surface(t,50+550*j/125,p)
   assert.ok(!/NaN|Infinity|undefined|null/.test(svg))
 }
}
console.log(JSON.stringify({m,distances,aa,samples}))
"""
data=json.loads(check_output(["node","-e",js,str(engine)],cwd=here))
m=data["m"]
R=m["radiusM"]/1000
U=m["compactness"]
r=np.array([d or np.inf for d in data["distances"]])
aa=np.asarray(data["aa"])
x=R/r
samples=data["samples"]
lines=np.array([v["lines"] for v in samples])
assert lines.shape==(len(r),len(aa),5)
assert np.isfinite(lines).all()
# Compare actual SVG vertices against a yawed stereographic projection
# normalized by the projected angular limb endpoints, including rounding.
def vertices(svg):
    for path in fromstring(svg).iter("path"):
        for x,y in re.findall(r"(-?\d+\.\d+),(-?\d+\.\d+)",path.get("d")):
            yield complex(float(x),float(y))/100
worst=0
for v in samples:
    original=np.array(list(vertices(v["svg"])))
    shifted=np.array(list(vertices(v["shifted"])))
    assert len(original)==len(shifted)>700
    assert np.all(abs(shifted)<1.00008)
    if v["angularRadius"]==0:
        assert np.array_equal(original,shifted)
        continue
    delta=np.deg2rad(55)
    t=np.tan(v["angularRadius"]/2)
    # Draw rays on the unit sphere, rotate, then reproject at the camera.
    ray=t*original
    local_x,local_y,local_z=2*ray.real,2*ray.imag,1-abs(ray)**2
    screen_x=local_x*np.cos(delta)+local_z*np.sin(delta)
    screen_z=local_z*np.cos(delta)-local_x*np.sin(delta)
    projected=(screen_x+1j*local_y)/(1+abs(ray)**2+screen_z)
    left,right=np.tan((delta+np.array([-1,1])*v["angularRadius"])/2)
    target=(2*projected-left-right)/(right-left)
    worst=max(worst,abs(target-shifted).max())
assert worst<.00017,worst
print('Maximum rounded off-axis SVG vertex residual',worst,'disk radii')
assert np.all(np.diff(lines[:,-1,0])>0)

# One independent radial IVP per launch angle. Its event times are the
# angular sweeps ψ at all matching observer radii along the same ray.
def event(target):
    return lambda phi,state:state[0]-target
events=[event(t) for t in x]
events[-1].terminal=True
ref=np.zeros((len(r),len(aa)))
for j,a in enumerate(aa[1:],1):
    sol=solve_ivp(lambda phi,w:(w[1],1.5*U*w[0]**2-w[0]),[0,3.2],
                  [1,-np.sqrt(1-U)/np.tan(a)],rtol=5e-13,atol=1e-15,
                  method='DOP853',events=events)
    assert sol.success and all(len(z)==1 for z in sol.t_events)
    ref[:,j]=[z[0] for z in sol.t_events]
error=abs(ref-lines[:,:,0]).max()
assert error<1e-10,error

# A static observer measures sin θ = b sqrt(1-r_s/r)/r.
theta=np.arcsin(np.outer(x*np.sqrt((1-U*x)/(1-U)),np.sin(aa)))
limb=np.asarray([v['angularRadius'] for v in samples])
assert abs(limb-theta[:,-1]).max()<1e-14
projections=[theta,np.tan(theta/2),np.tan(theta),np.sin(theta)]
proj_errors=[]
for k,y in enumerate(projections):
    target=np.empty_like(y)
    target[:-1]=y[:-1]/y[:-1,-1:]
    target[-1]=np.sin(aa)
    proj_errors.append(abs(target-lines[:,:,k+1]).max())
assert max(proj_errors)<1e-6,proj_errors
print(len(aa[1:])*len(r),'finite and asymptotic observer events, max residual',error,'rad')
print('Max radial errors by projection (equidistant, stereographic, perspective, orthographic)',proj_errors)
for d,t,l in zip(r,ref[:,-1],limb):
    print(f'{d:g} km, limb angle {np.degrees(l):.7f} deg, surface cut {np.degrees(t):.7f} deg, visible {50*(1-np.cos(t)):.7f}%')
