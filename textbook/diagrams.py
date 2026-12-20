"""Prepare the original SR Kit panels and the additional course diagrams."""
from pathlib import Path
from math import cos, sin, pi, sqrt, acosh, log10, exp
import subprocess
art=Path('art')
Path('figures').mkdir(exist_ok=True)
sea,navy,gold,blue,rose,grid='#006960','#132e3b','#c78300','#2a78d6','#bd426f','#d1ddd9'
def save(name,w,h,items,bg='#fcfcfb'):
    src=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="100%" height="100%" fill="{bg}"/><g font-family="DejaVu Sans" font-size="17" fill="{navy}">' + ''.join(items) + '</g></svg>'
    file=art/(name+'.svg')
    if not file.exists() or file.read_text()!=src: file.write_text(src)
def curve(points,c=navy,width=2,dash=''):
    d=' '.join(f'{x:.3f},{y:.3f}' for x,y in points)
    return f'<polyline points="{d}" fill="none" stroke="{c}" stroke-width="{width}" stroke-dasharray="{dash or "none"}"/>'
def dot(x,y,c,r=5): return f'<circle cx="{x}" cy="{y}" fill="{c}" r="{r}"/>'
def label(x,y,s,c=navy,a='middle'): return f'<text x="{x}" y="{y}" fill="{c}" text-anchor="{a}">{s}</text>'
def cover():
    # Equal scales. Events at the vertices of a 6 by 10 twin journey.
    p=[]
    for i in range(-20,21):
        for v in (-.6,.6):
            p.append(curve([(450+62*i,655),(450+62*i+v*670,-15)],'#c1dad5',1.3))
    for i in range(-30,31):
        for v in (-.6,.6):
            p.append(curve([(0,338+62*i+450*v),(900,338+62*i-450*v)],'#c1dad5',1.3))
    for x in (170,730):
        p.append(curve([(450,600),(x,320),(450,40)],gold,3))
    for i in range(1,10): p.append(curve([(450,600-56*i),(450+56*min(i,10-i),600-56*i)],gold,1.5))
    p.extend([curve([(450,600),(450,40)],sea,6),curve([(450,600),(618,320),(450,40)],navy,6)])
    for i in range(11): p.append(dot(450,600-56*i,sea,7))
    for i in range(9): p.append(dot(450+42*min(i,8-i),600-70*i,navy,8))
    for x,y in [(450,600),(618,320),(450,40)]:p.extend([dot(x,y,navy,13),dot(x,y,'white',6)])
    save('cover',900,640,p,'#eef6f3')
cover()
for i in range(1,4):
    p=[curve([(25,147),(25,27)],sea,3),label(12,92,'h')]
    if i>=2: p += [curve([(25,147),(115,147),(115,27),(25,27)],navy,2,'5 4'),label(70,170,'v Δt')]
    if i>=3: p += [curve([(25,147),(115,27)],gold,4),label(54,73,'Δt'),dot(115,27,navy)]
    save('tick'+str(i),145,180,p)
    p=[curve([(25,12),(25,165),(162,165)]),label(24,20,'10',navy,'end'),label(25,185,0),label(89,185,4),label(153,185,8),label(95,205,'ship yr'),label(36,35,'home yr',sea,'start')]
    if i>=2:p+=[curve([(25,165),(89,135)],blue,3),dot(89,135,blue,4),label(14,141,'2')]
    if i>=3:p+=[curve([(89,135),(153,15)],blue,3),dot(153,15,blue,4)]
    save('news'+str(i),177,212,p)
# Course charts
g=9.80665*31557600/299792458
for step in range(1,5):
    p=[label(48,23,'Ship years',navy,'start'),label(308,333,'Distance in light-years (log scale)')]
    for i in range(0,31,5):
        y=280-7.8*i
        p+=[curve([(48,y),(555,y)],grid,1),label(36,y+6,i,navy,'end')]
    for i,t in enumerate(['1','10','100','1k','10k','100k','1M','10M']):
        x=48+72*i
        p+=[curve([(x,46),(x,280)],grid,1),label(x,303,t)]
    def point(d):return 48+72*log10(d),280-7.8*2*acosh(1+g*d/2)/g
    p.append(curve([point(10**(j/40)) for j in range(281)],sea,3))
    for d,name,dx,dy in [(4.2465,'Proxima',11,6),(26000,'Centre',-10,-12),(100000,'Far side',10,20),(2500000,'Andromeda',-7,-13)][:step]:
        x,y=point(d)
        p+=[dot(x,y,rose,6),label(x+dx,y+dy,name,navy,'start' if dx>0 else 'end')]
    save('trip'+str(step),587,350,p)
for step in range(1,4):
    v=sqrt(g*100/(1+g*100))
    def orbit(phi):return 256+128*cos(phi),176-128*sin(phi)
    p=[curve([orbit(j*pi/180) for j in range(361)],grid,2),
        dot(256,176,navy),label(255,201,'Sun'),dot(*orbit(0),blue,6),label(397,181,'Send',blue,'start')]
    p += [curve([orbit(v*j/60) for j in range(60*(step-1)+1)],blue,4)] if step>1 else []
    if step>1: p += [curve([orbit(0),(256,176)],gold,3),label(319,167,'R',gold),label(219,182,'Relay',navy,'end')]
    if step>2:p += [curve([(256,176),orbit(2*v)],gold,3),dot(*orbit(2*v),blue,6),label(190,52,'Receive',blue,'end')]
    save('circle'+str(step),512,350,p)
    def panel(u,w):return (260+97*(w-u),202-97*(u+w))
    p=[curve([panel(-1,-1),panel(1,-1),panel(1,1),panel(-1,1),panel(-1,-1)],navy,2),
       label(297,29,'Future',navy,'start'),label(295,390,'Past',navy,'start'),label(49,208,'Left',navy,'end'),label(469,208,'Right',navy,'start')]
    for i in range(-3,4):
        for branch in (0,1):
            p.append(curve([panel(*((i/4,b) if branch else (b,i/4))) for b in [-1,1]],grid,1))
    p += [curve([panel(-1,-1),panel(1,1)],sea,3),label(244,121,'Home',sea,'end')]
    if step>=2: p += [curve([panel(-.5,-.5),panel(-.5,.5)],gold,4),dot(*panel(-.5,-.5),sea),label(242,301,'Send',navy,'end')]
    if step>=3: p += [curve([panel(-.5,.5),panel(.5,.5)],gold,4),dot(*panel(.5,.5),sea),dot(*panel(-.5,.5),rose),label(371,208,'Echo',rose,'start')]
    save('diamond'+str(step),520,400,p)
    p=[curve([(30,18),(30,155),(193,155)]),curve([(30,40),(193,40)],rose,2,'5 4'),label(35,29,'limit',rose,'start'),
       label(18,160,'0'),label(181,177,'4'),label(109,177,'ship yr')]
    p+=[curve([(30+38*j/40,40+115*exp(-g*j/40)) for j in range([27,90,161][step-1])],sea,3)]
    save('limit'+str(step),200,192,p)
for svg in art.glob('*.svg'):
    pdf=svg.with_suffix('.pdf')
    if not pdf.exists() or pdf.stat().st_mtime < svg.stat().st_mtime:
        subprocess.run(['rsvg-convert','-f','pdf','-o',pdf,svg],check=True)
for name,source,n,w,h in [('limit','limit',3,44,42),('tick','tick',3,37,44),('news','news',3,43,52),('ship','l01-ship-step',4,89,76),('cone','l02-cone-step',4,88,73),
        ('flashes','l02-sim-step',4,104,68),('twins','l03-bounce-step',5,57,85),
        ('sky','l06-sky-',4,79,79),('trip','trip',4,104,66),('circle','circle',3,102,70),
        ('diamond','diamond',3,98,78)]:
    Path('figures/'+name+'.tex').write_text(
        r'\begin{tcslide}[name=%s,steps=%d,size={%d}{%d}]{}'%(name,n,w,h)+'\n'+
        r'  \tcFrames[in=page,align=center,graphics={width=%dmm,height=%dmm,keepaspectratio}]{art/%s}{1,...,%d}'%(w-1,h-1,source,n)+'\n'+
        r'\end{tcslide}'+'\n')
