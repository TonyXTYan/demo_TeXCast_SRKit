"""Rotate the Navigator and OGLE distance samples into the SGR 1806−20 frame."""
from pathlib import Path
from math import sin,cos,hypot,radians,atan2,isfinite,pi,log10
from collections import defaultdict
from statistics import median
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
miras=raw(2,'293eab845998412e67cecdd5a4f6da4bf95683615c9a15650abc2bda79b57a29').decode('latin1')
bins=defaultdict(list)
extra=defaultdict(list)
colours=[]
for line in miras.splitlines():
    if not line.startswith('OGLE-'):continue
    l,b,d,err,v=map(float,(line[52:62],line[63:73],line[286:296],line[297:306],line[94:101]))
    if not 0<err<.15*d:continue
    I=float(line[80:87])
    x,y,z=point(l,b,d*pc)
    if v==-99.999 and 10<=I<=19 and 1000<=d<=30000:
        # All directions at the nominal destination. Include both hemispheres.
        radius=hypot(x-D,y,z)
        mu=(x-D)/radius
        az=(atan2(z,y)+pi)/(2*pi)
        key=min(15,int((mu+1)*8)),min(31,int(az*32))
        extra[key].append((I+5*log10(radius/(d*pc)),x,y,z,I))
    if v<=0:continue
    if I>0:colours.append(v-I)
    if x<D+1:continue
    mu=(x-D)/hypot(x-D,y,z)
    bins[int(12*mu),int((atan2(z,y)+pi)*24/pi)].append([x,y,z,v,None])
sample=sorted((i,key,r) for key,rs in bins.items() for i,r in enumerate(sorted(rs,key=lambda v:v[3])))[:1250]
rows.extend(r for _,_,r in sample)
assert len(rows)==10965 and len(colours)==17636
offset=round(median(colours),3)
assert offset==5.711
# Select the brightest distance-scaled proxy in each equal-area cell,
# then the second brightest in each cell, and so on.
assert sum(map(len,extra.values()))==44485
extended=sorted((rank,key,r) for key,rs in extra.items()
                for rank,r in enumerate(sorted(rs)))[:4096]
rows.extend([x,y,z,round(I+offset,3),None] for rank,key,(_,x,y,z,I) in extended)
assert len(rows)==15061 and len(set(tuple(r) for r in rows))==15061
def js(k,v):return 'globalThis.'+k+'='+json.dumps(v,separators=(',',':'),allow_nan=False)+';\n'
notice="""// SIMBAD, CDS Strasbourg, ODbL. Iwanek et al. 2023, OGLE. See GALAXY.md.
// Galactic XYZ rotated toward SGR 1806−20 (ly), magnitude proxy and B−V. OGLE I + 5.711 at indices >= 10965.
"""
Path(__file__).with_name('galaxy.js').write_text(notice+js('Target',[D,9.995920219,-.241943574])+js('Galaxy',rows))
print(len(rows),len(sample),len(extended),D,offset)
