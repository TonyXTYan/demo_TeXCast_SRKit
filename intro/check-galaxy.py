"""Validate the delivered all-sky catalogue, optionally against both raw inputs.

python3 check-galaxy.py [stars.json miras.txt]
"""
from collections import Counter
from pathlib import Path
from statistics import median
from math import atan2,cos,degrees,hypot,isfinite,pi,radians,sin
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
assert len(rows)==len({tuple(r) for r in rows})==15061
assert digest(json.dumps(rows[:10965],separators=(',',':')).encode())=="e79fbff5281caeeb9635887ef960b1a503dc376370707ce5b25582e7ad8cca8b"
for i,(x,y,z,m,c) in enumerate(rows):
    assert all(map(isfinite,(x,y,z,m))) and hypot(x,y,z)>0
    if i<9715:
        assert (m<=6.5 or hypot(x,y,z)<50.01) and isfinite(c)
    elif i<10965:
        assert x>=D+1 and 0<m<=22.337 and c is None
    else:
        assert 10<=m-5.711<=19 and 1000*pc-.001<=hypot(x,y,z)<=30000*pc+.001 and c is None
assert sum(s[3]<=6.5 for s in rows[:9715])==8607

def coverage(sample,origin):
    counts=Counter()
    front=0
    for x,y,z,*_ in sample:
        u=(x-origin)/hypot(x-origin,y,z)
        a=atan2(z,y)/pi
        front+=u>=0
        counts[(min(15,int((1+u)*8)),min(31,int((1+a)*16)))]+=1
    coarse=Counter()
    for (i,j),count in counts.items():coarse[i//2,j//2]+=count
    return (len(counts),len(coarse),len(sample)-front,front)

for label,sample,origin,expected in [
    ("Navigator at Sun",rows[:9715],0,(512,128,4822,4893)),
    ("V sample at target",rows[9715:10965],D,(103,30,0,1250)),
    ("I sample at target",rows[10965:],D,(501,128,2162,1934)),
    ("All at Sun",rows,0,(512,128,4822,10239)),
    ("All at halfway",rows,D/2,(163,59,9729,5332)),
    ("All at target",rows,D,(501,128,11875,3186))]:
    actual=coverage(sample,origin)
    assert actual==expected,(label,actual,expected)
    print(label,actual[0],"/ 512 and",actual[1],"/ 128 occupied cells, rear and forward",actual[2:])

if len(sys.argv)==1:sys.exit(0)
if len(sys.argv)!=3:sys.exit(__doc__)
nav,ogle=[Path(x).read_bytes() for x in sys.argv[1:]]
assert digest(nav)=="380f52e30c8ac56860dd6a3deb133488e042a7996910a53901bca853a1de281e"
assert digest(ogle)=="293eab845998412e67cecdd5a4f6da4bf95683615c9a15650abc2bda79b57a29"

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
for output,src in zip(rows[:9715],stars):
    l,b,d=unrotate(output)
    assert delta(l,src[0])*cos(radians(b))<.002 and abs(b-src[1])<.002
    assert abs(d-src[2])<.0001 and output[3:]==src[3:5]

# Use whitespace tokens here, independently of the fixed-width converter.
raw={}
colours=[]
for line in ogle.decode("latin1").splitlines():
    if not line.startswith("OGLE-"):continue
    f=line.split()
    l,b,I,V,dist,err=map(float,[f[8],f[9],f[12],f[14],f[-6],f[-5]])
    if not 0<err<.15*dist:continue
    if I>0 and V>0:colours.append(V-I)
    key=(l,b,dist)
    assert key not in raw
    raw[key]=(I,V)
assert len(colours)==17636 and round(median(colours),3)==5.711
for i,output in enumerate(rows[9715:],9715):
    l,b,d=unrotate(output)
    key=(round(l,6),round(b,6),round(d/pc,3))
    I,V=raw.pop(key)
    if i<10965:assert output[3]==V>0
    else:assert V==-99.999 and abs(output[3]-I-5.711)<1e-9
print("Matched all",len(rows),"rotated positions, distances and brightness fields to raw input.")
