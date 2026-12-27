"""Pin the measured stars. Sun-centred XYZ, +X toward SGR, Y along l, Z toward Galactic N. Units ly."""
from pathlib import Path
import numpy as np, json, hashlib
import sys,base64
p=Path(sys.argv[1])
assert hashlib.sha256(p.read_bytes()).hexdigest()=='293eab845998412e67cecdd5a4f6da4bf95683615c9a15650abc2bda79b57a29'
raw=np.array([[float(s[a:b]) for a,b in [(52,62),(63,73),(286,296),(297,306),(80,87)]] for s in p.read_text(encoding='latin1').splitlines() if s.startswith('OGLE-')])
l,b,d,e,I=raw.T
keep=(d>0)&(e>0)&(e<.15*d)
l,b,d,e,I=raw[keep].T
assert len(d)==62680
l0,b0=np.radians([9.995920219,-.241943574]);a=np.radians(l)-l0;h=np.radians(b)
d=d*3.2615637771674333
x0,z0=np.cos(h)*np.cos(a),np.sin(h)
x=d*(np.cos(b0)*x0+np.sin(b0)*z0)
y=d*np.cos(h)*np.sin(a)
z=d*(-np.sin(b0)*x0+np.cos(b0)*z0)
assert np.max(np.abs(np.hypot(x,np.hypot(y,z))-d))<1e-8
v=np.column_stack([x,y,z,I,e*3.2615637771674333])
assert np.isfinite(v).all()
# Store the four quantities used for rendering, in catalogue order.
data=base64.b64encode(v[:,:4].astype('<f8').tobytes()).decode()
js="""// OGLE, Iwanek et al. 2023, Table 1. CC BY 4.0. See GALAXY.md for derivation and selection.
globalThis.Milky={xyz:(function(s){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const bytes=new Uint8Array(62680*32);
 let n=0,x=0,j=0;
 for(let i=0;i<s.length;i++){
   if(s[i]==='=')break;
   x=(x<<6)|alphabet.indexOf(s[i]);n+=6;
   if(n>=8){n-=8;bytes[j++]=x>>>n}
 }
 if(j!==bytes.length)throw Error('Damaged OGLE table');
 const data=new DataView(bytes.buffer),a=new Float64Array(62680*4);
 for(let j=0;j<a.length;j++)a[j]=data.getFloat64(j*8,true);
 return a;
})('"""+data+"""')};
"""
Path(__file__).with_name('miras.js').write_text(js)
print('Stars',len(v),'median formal fractional distance uncertainty',np.median(e*3.2615637771674333/d),'I missing',sum(I<=0))
