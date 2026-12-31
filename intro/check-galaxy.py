"""Validate the measured stars, optionally against the Navigator table they come from.

python3 check-galaxy.py [stars.json]
"""
from pathlib import Path
from math import atan2,cos,degrees,hypot,isfinite,radians,sin
import hashlib,json,sys

def digest(b):
    return hashlib.sha256(b).hexdigest()

data=Path(__file__).with_name("galaxy.js").read_text(encoding="utf-8")
def field(key):
    return json.loads(data.split("globalThis."+key+"=")[1].split(";")[0])
D,l0,b0=field("Target")
pc=3.2615637771674333
assert abs(D-8700*pc)<1e-10
rows=field("Galaxy")
assert len(rows)==9715
assert digest(json.dumps(rows,separators=(',',':')).encode())=="432c3ddb0e4dd91764079e1975a85ebdce33ab3f340cf867a46b57523f4e1ea9"
for x,y,z,m,c in rows:
    assert all(map(isfinite,(x,y,z,m,c))) and 0<hypot(x,y,z) and (m<=6.5 or hypot(x,y,z)<50.01)
assert sum(s[3]<=6.5 for s in rows)==8607

if len(sys.argv)==1:sys.exit(0)
if len(sys.argv)!=2:sys.exit(__doc__)
nav=Path(sys.argv[1]).read_bytes()
assert digest(nav)=="380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e"

# Recover the original catalogue fields by the inverse tangent rotation.
def unrotate(row):
    x,y,z=row[:3]
    u=x*cos(radians(b0))-z*sin(radians(b0))
    w=x*sin(radians(b0))+z*cos(radians(b0))
    l=(degrees(atan2(y,u))+l0)%360
    b=degrees(atan2(w,hypot(u,y)))
    return l,b,hypot(u,y,w)

def delta(a,b):
    return abs((a-b+180)%360-180)

stars=json.loads(nav)["stars"]
assert len(stars)==9715
for output,src in zip(rows,stars):
    l,b,d=unrotate(output)
    assert delta(l,src[0])*cos(radians(b))<.002 and abs(b-src[1])<.002
    assert abs(d-src[2])<.0001 and output[3:]==src[3:5]
print('All 9,715 rows match the Navigator table')
