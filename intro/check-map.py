"""Check map.js against a second route: SciPy integrals written from GALAXY.md, not from the code.

python3 check-map.py [miras.js]

miras.js is the OGLE sample that the earlier film drew: git show 55ca5ae:intro/miras.js.
With it, the model's density is also compared with where those stars are.
"""
import base64,json,re,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.integrate import quad,simpson
from scipy.interpolate import interp1d

here=Path(__file__).resolve().parent
JS=r"""
global.TeXCast={component(){}};
const fs=require('fs'),d=process.argv[1]+'/';
for(const f of ['physics','srkit','galaxy','map','lens','sky'])require(d+f+'.js');
const G=Galactic,r=Math.PI/180,x=[0,300,5000,14000,20000,28374];
const dir=(l,b)=>G.toFlight(Math.cos(l*r)*Math.cos(b*r),Math.sin(l*r)*Math.cos(b*r),Math.sin(b*r));
const looks=[[0,3],[0,-5],[0,10],[30,0],[45,5],[80,0],[120,-20],[180,0],[270,8],[0,90]];
const out={limits:x.map(G.limit),target:Target,
 stars:x.map(q=>{const s=G.stars(q);return {n:s.n,measured:s.measured}}),
 glow:x.map(q=>{const m=Milky.glow(q,0);return looks.map(([l,b])=>Milky.read(m,...dir(l,b))[1])}),looks,x,
 dust:G.between(-G.R0,0,0,...(()=>{const g=G.toGal(Target[0],0,0);return [g[0]-G.R0,g[1],g[2]]})()),
 moved:G.catalogue.filter(c=>c.moved).length,
 catalogue:G.catalogue.map(c=>[...c.p,c.V,c.M,c.T]),raw:Galaxy.slice(0,9715)};
fs.writeSync(1,JSON.stringify(out));
"""
got=json.loads(subprocess.run(['node','-e',JS,str(here)],capture_output=True,check=True).stdout)

# --- The model again, from the text. Kiloparsecs and magnitudes throughout.
ly=1/3261.5637771674333
R0=26000*ly
def phi(M):
    M=np.asarray(M,float);m=np.minimum(M,15)
    return np.where((M<-6)|(M>19),0,4.03e-3*10**(.04*(m-1.28))*(1+10**(-(.74-.04)/3.40*(m-1.28)))**-3.40)
ms=lambda M:np.where(M<3.7,.44*np.exp(1.5e-4*np.clip(M+8,0,None)**3.5),1.)
line=lambda *p:interp1d(*zip(*p),bounds_error=False,fill_value=(p[0][1],p[-1][1]))
Tdw=line((-6,38000),(-4,30000),(-2,20000),(0,10800),(2,8400),(4,6100),(6,5100),(9,3900),(16,2800))
Tgi=line((-6,5200),(-3,3900),(-1,4100),(1,4700),(4,5100),(16,5100))
VH=line((2700,6.6),(3000,5.6),(3500,4.3),(4000,3.4),(4500,2.7),(5000,2.1),(5800,1.5),(6500,1.05),(7500,.65),(10000,0),(15000,-.4),(30000,-.9),(50000,-1))
edges=np.arange(-6,15.001,.25)
sub=20
M=(edges[:-1,None]+(np.arange(sub)+.5)/sub*.25).ravel();c=np.repeat((edges[:-1]+edges[1:])/2,sub)
f=phi(c)*.25/sub*1e9;s=ms(c)                     # per cubic kiloparsec in each fine bin
def H(T):                                         # linear in M_V inside each quarter magnitude
    e=edges-VH(T(edges));return np.interp(M,edges,e)
rows=dict(young=(H(Tdw),np.where(c<2.5,f*s,0)),old=(H(Tdw),np.where(c<2.5,0,f*s)),oldg=(H(Tgi),f*(1-s)),
          thick=(H(Tdw),np.where(c<4,0,f*s)),thickg=(H(Tgi),f*(1-s)),bar=(H(Tdw),np.where(c<4,0,f*s)),barg=(H(Tgi),f*(1-s)))
LV=lambda *k:sum((rows[i][1]*10**(-.4*(M-4.83))).sum() for i in k)   # solar V units per kpc^3
ax=np.array([1.5,.6,.4])
wt=dict.fromkeys(['young','old','oldg'],1-.037)
wt.update(dict.fromkeys(['thick','thickg'],.037*LV('young','old','oldg')/LV('thick','thickg')))
wt.update(dict.fromkeys(['bar','barg'],1.5e10/3/(8*np.pi*ax.prod())/LV('bar','barg')))
arm=lambda x,y,R:1+.4*np.cos(4*(np.arctan2(y,x)-np.log(np.maximum(R,ly)/R0)/np.tan(np.radians(12)))+.8*np.pi)
def rho(x,y,z):
    R=np.hypot(x,y);a=abs(z);d=np.exp((R0-R)/2.6)*arm(x,y,R)/arm(-R0,0,R0)
    t=np.radians(-27);u=np.sqrt(((x*np.cos(t)+y*np.sin(t))/1.5)**2+((y*np.cos(t)-x*np.sin(t))/.6)**2+(z/.4)**2)
    return dict(young=d*np.exp(-a/.1),old=d*np.exp(-a/.3),thick=np.exp((R0-R)/2-a/.9),bar=np.exp(-u))
kind=lambda k:k if k=='young' else k.rstrip('g')
opac=lambda x,y,z:.7*np.exp((R0-np.hypot(x,y))/2.80-abs(z)/.125)
VEIL=3**-1.61
# Flight axes from the two angles of the target
l0,b0=np.radians(got['target'][1:])
ahead=np.array([np.cos(b0)*np.cos(l0),np.cos(b0)*np.sin(l0),np.sin(b0)])
where=lambda x:np.array([-R0,0,0])+x*ly*ahead

# --- 1. Dust. The measured A_K of the cluster that holds SGR 1806-20 is 3.0 +- 0.3.
D=8.7
A=quad(lambda s:opac(*(where(0)+s*ahead)),0,D,limit=200)[0]
print(f'A_V to the target {A:.2f}, map.js {got["dust"]:.2f}; A_K = {A*.112:.2f}, measured 3.0 +- 0.3')
assert abs(A/got['dust']-1)<.01 and abs(A*.112-3)<.1

# --- 2. The model near the Sun, against measurements that it wasn't fitted to.
j=(1-.037)*LV('young','old','oldg')/1e9+wt['thick']*LV('thick','thickg')/1e9
S=(1-.037)*(LV('young')*.2+LV('old','oldg')*.6)/1e6+wt['thick']*LV('thick','thickg')*1.8/1e6
print(f'V light near the Sun {j:.4f} L/pc3 (Flynn et al. 0.056), column {S:.1f} L/pc2 (24.4)')
assert abs(j/.056-1)<.15 and abs(S/24.4-1)<.3

# --- Sight lines over the sphere, equal areas
def sphere(n):
    i=np.arange(n)+.5;z=1-2*i/n;p=np.pi*(1+5**.5)*i
    return np.stack([np.sqrt(1-z*z)*np.cos(p),np.sqrt(1-z*z)*np.sin(p),z])
u=sphere(1600);r=np.geomspace(2e-3,30,360)
def along(x,u=u,r=r):
    o=where(x);P=o[:,None,None]+u[:,:,None]*r
    k=opac(*P);A=np.concatenate([np.zeros((u.shape[1],1)),np.cumsum((k[:,1:]+k[:,:-1])/2*np.diff(r),1)],1)+k[:,:1]*r[0]
    return P,A,rho(*P)
def cumul(k,mags):                                 # stars per kpc^3 brighter than a magnitude
    o=np.argsort(mags);m=mags[o];n=np.concatenate([[0],np.cumsum(rows[k][1][o])])*wt[k]
    return lambda q:n[np.searchsorted(m,q)]
def fainter(k,mags,shown):                         # light of the stars fainter than a magnitude
    o=np.argsort(mags);m=mags[o];L=np.concatenate([np.cumsum((rows[k][1][o]*10**(-.4*shown[o]))[::-1])[::-1],[0]])*wt[k]
    return lambda q:L[np.searchsorted(m,q)]
mod=5*np.log10(r*100)
P,A,d=along(0)
V65=sum(simpson(cumul(k,M)(6.5-mod-A)*d[kind(k)]*r**2,x=r,axis=1) for k in rows)
raw=np.array(got['raw']);bright=raw[raw[:,3]<=6.5];dirs=bright[:,:3]/np.linalg.norm(bright[:,:3],axis=1)[:,None]
left=np.array([-np.sin(l0),np.cos(l0),0]);up=np.cross(ahead,left)
sinb=abs(dirs@np.array([ahead[2],left[2],up[2]]))
total=V65.mean()*4*np.pi
print(f'Stars at V <= 6.5: model {total:.0f}, catalogue {len(bright)}')
for a in range(4):
    q=(abs(u[2])>=a/4)&(abs(u[2])<(a+1)/4)
    print(f'  |sin b| {a/4:.2f}-{a/4+.25:.2f}: model {V65[q].mean()*np.pi:.0f}, catalogue {((sinb>=a/4)&(sinb<(a+1)/4)).sum()}')
assert .7<total/len(bright)<1.5
faint=sum(simpson(fainter(k,M,M)(6.5-mod-A)*d[kind(k)]*10**(-.4*A)*1e-4,x=r,axis=1) for k in rows)
pole=faint[abs(u[2])>.97].mean();plane=faint[abs(u[2])<.05].mean()
mu=lambda I:-2.5*np.log10(I*(np.pi/180/3600)**2)
print(f'Starlight fainter than V = 6.5: {mu(pole):.1f} at the poles, {mu(plane):.1f} in the plane, mag per square arcsecond')

# --- 3. What is drawn: the number of stars, and the glow of the rest.
cat=np.array(got['catalogue'])
for i,x in enumerate(got['x']):
    H0=got['limits'][i]
    P,A,d=along(round(x/2)*2)
    e=np.linalg.norm(P-where(0)[:,None,None],axis=0)
    # from the Sun: the catalogue's own stars are left out of the model
    s0=(np.arange(12)+.5)/12
    AE=sum(opac(*(where(0)[:,None,None]+(P-where(0)[:,None,None])*q)) for q in s0)*e/12 if x<4000 else np.full_like(e,99.)
    lim=np.where(e<50.01*ly,-99,1)
    want=0
    for k in rows:
        mh=rows[k][0];n=rows[k][1]*wt[k]
        w=np.zeros_like(e)
        base=cumul(k,mh)(H0-mod-A*VEIL)
        if x<4000:                                   # subtract those that Earth sees at V <= 6.5
            cut=6.5-5*np.log10(e*100)-AE;top=H0-mod-A*VEIL
            for b in range(0,len(M),sub):
                w-=((M[b:b+sub,None,None]<=cut)&(mh[b:b+sub,None,None]<=top)).sum(0)*n[b]
            w=np.where(e<50.01*ly,-base,w)
        want+=simpson((base+w)*d[kind(k)]*r**2,x=r,axis=1).mean()*4*np.pi
    n=got['stars'][i];have=n['n']-n['measured'];sigma=(have-want)/np.sqrt(want)
    # the glow
    ok=[]
    for (l,b),g in zip(got['looks'],got['glow'][i]):
        l,b=np.radians([l,b]);v=np.array([[np.cos(l)*np.cos(b)],[np.sin(l)*np.cos(b)],[np.sin(b)]])
        _,A1,d1=along(round(x/2)*2,v);I=0
        for k in rows:
            hue=np.interp(np.log(12000 if k=='young' else 4900),np.log([800,2700,5300,6800,12000,40000]),[116,180,232,248,222,181])/255
            I+=hue*simpson(fainter(k,rows[k][0],rows[k][0])(H0-mod-A1*VEIL)*d1[kind(k)]*10**(-.4*A1*VEIL)*1e-4,x=r)[0]
        ok.append(g/I-1)
    print(f'x = {x:6.0f} ly, H < {H0:.2f}: model stars {have}, integral {want:.0f} ({sigma:+.1f} sigma); measured {n["measured"]}; glow {min(ok):+.1%} to {max(ok):+.1%}')
    assert abs(have/want-1)<.03 and max(map(abs,ok))<.12

# --- 4. Where the OGLE Miras are. Along each line of sight their distances don't
# depend on which fields the survey observed, only on the shape of the Galaxy.
if len(sys.argv)>1:
    t=re.search(r"\}\)\('([^']+)'\)",Path(sys.argv[1]).read_text()).group(1)
    v=np.frombuffer(base64.b64decode(t),'<f8').reshape(-1,4)[:,:3]
    g=v@np.stack([ahead,left,up]);dist=np.linalg.norm(g,axis=1)*ly
    L=(np.degrees(np.arctan2(g[:,1],g[:,0]))+180)%360-180;B=np.degrees(np.arcsin(g[:,2]*ly/dist))
    print('Median distance of the Miras, kpc, against old stars in the model, 1.5 < |b| < 6 degrees')
    off=[]
    for l in range(-10,11,4):
        q=(abs(L-l)<2)&(abs(B)>1.5)&(abs(B)<6)&(dist<20)
        w=0
        for b in (2,3,4,5):
            a=np.radians([l,b]);e=np.array([np.cos(a[0])*np.cos(a[1]),np.sin(a[0])*np.cos(a[1]),np.sin(a[1])])
            z=np.linspace(.05,20,400);p=rho(*(where(0)[:,None]+e[:,None]*z))
            w=w+(p['old']*(1-.037)*LV('old','oldg')+p['thick']*wt['thick']*LV('thick','thickg')+p['bar']*wt['bar']*LV('bar','barg'))*z**2
        m=np.interp(.5,np.cumsum(w)/w.sum(),z);off.append(m-np.median(dist[q]))
        print(f'  l = {l:4d}: Miras {np.median(dist[q]):.2f} ({q.sum()} stars), model {m:.2f}')
    assert max(map(abs,off))<1.5
print('Moved in along their directions because the parallax made them too bright:',got['moved'])
