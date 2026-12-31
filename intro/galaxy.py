"""Rotate the Navigator star table into the SGR 1806−20 frame. python3 galaxy.py stars.json"""
from pathlib import Path
from math import sin,cos,hypot,radians,isfinite
import json,sys,hashlib
def raw(i,digest):
    data=Path(sys.argv[i]).read_bytes()
    assert hashlib.sha256(data).hexdigest()==digest
    return data
l0,b0=map(radians,(9.995920219,-.241943574))
pc=3.2615637771674333
D=8700*pc
def point(l,b,r):
    a,h=radians(l)-l0,radians(b)
    x,z=cos(h)*cos(a),sin(h)
    v=[round(c*r,4) for c in (cos(b0)*x+sin(b0)*z,cos(h)*sin(a),-sin(b0)*x+cos(b0)*z)]
    assert abs(hypot(*v)-r)<.0001
    return v
stars=json.loads(raw(1,'380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e'))['stars']
rows=[point(l,b,r)+[v,ci] for l,b,r,v,ci,*_ in stars if r>0 and all(map(isfinite,(l,b,r,v,ci)))]
assert len(rows)==9715
def js(k,v):return 'globalThis.'+k+'='+json.dumps(v,separators=(',',':'),allow_nan=False)+';\n'
notice="""// SIMBAD, CDS Strasbourg, ODbL. See GALAXY.md.
// Galactic XYZ rotated toward SGR 1806−20 (ly), magnitude and B−V.
"""
Path(__file__).with_name('galaxy.js').write_text(notice+js('Target',[D,9.995920219,-.241943574])+js('Galaxy',rows))
print(len(rows),D)
