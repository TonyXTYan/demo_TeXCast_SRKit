"""Independent DOP853 surface-ray and star projection checks."""
from pathlib import Path
from subprocess import check_output
import sys, json, numpy as np
from scipy.integrate import solve_ivp

here=Path(__file__).resolve().parent
data=json.loads(check_output(['node','-e',"""
require(process.argv[1]);
require('./magnetar.js');
const m=Magnetar,angles=Array.from({length:141},(_,j)=>(j/140)**.8*Math.PI/2);
const lines=angles.map(a=>[a,m.swept(a),m.radial(m.swept(a))]);
const phase=Array.from({length:126},(_,j)=>2*Math.PI*j/126);
for(const t of phase){
  if(/NaN|Infinity|undefined/.test(m.surface(t)))throw Error('Non-finite drawing');
}
console.log(JSON.stringify({m,lines,axes:phase.map(t=>m.magneticAxis(t))}))
""", str(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here/'srkit.js')],cwd=here))
m,lines=data['m'],np.asarray(data['lines'])
print('Mass kg',m['massKg'],'r_s km',m['schwarzschildRadiusM']/1000,'apparent radius km',m['apparentRadiusM']/1000)
assert abs(m['schwarzschildRadiusM']-2*1.4*1.3271244e20/299792458**2)<1e-7
assert m['radiusM']==12000
U=m['compactness']
axes=np.array(data['axes'])
assert max(abs(np.linalg.norm(axes,axis=1)-1))<1e-12
print('Visible angle (degrees)',np.rad2deg(m['visibleAngle']),'surface fraction',(1-np.cos(m['visibleAngle']))/2)
print('Both centres visible at phase zero',np.rad2deg(np.arccos([axes[0,2],-axes[0,2]])))
assert max(np.arccos([axes[0,2],-axes[0,2]]))<m['visibleAngle']
# Integrate the ray outward from the surface to its null infinity crossing.
# u=R/r, u0=1, du/dphi=-sqrt(1-U) cot(alpha)
def escape(phi,state): return state[0]
escape.terminal=True
errors=[]
for a,angle,r in lines[1:]:
    ray=solve_ivp(lambda p,w:(w[1],1.5*U*w[0]**2-w[0]),[0,3.2],[1,-np.sqrt(1-U)/np.tan(a)],rtol=5e-13,atol=1e-15,method='DOP853',events=escape)
    assert ray.success
    errors.append(abs(angle-ray.t_events[0][0]))
print('Max sweep error radians',max(errors))
print('Max normalized projected radius error',max(abs(lines[:,2]-np.sin(lines[:,0]))))
assert max(errors)<1e-10
assert max(abs(lines[:,2]-np.sin(lines[:,0])))<1e-6
