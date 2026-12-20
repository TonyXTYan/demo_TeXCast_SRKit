"""Use text-bearing SVG originals for responsive steps, keeping TeXCast print posters."""
from copy import deepcopy
import json
from pathlib import Path
import re
from lxml import etree, html

# Use semantic colours so the original line and text colours work on dark pages too.
palette = {
    '#fcfcfb':'paper', '#ffffff':'paper', '#52514e':'muted', '#555':'muted',
    '#0b0b0b':'ink', '#132e3b':'ink', '#006960':'accent', '#006d00':'home',
    '#d1ddd9':'grid', '#e1e0d9':'grid', '#898781':'axis', '#c78300':'sun',
    '#2a78d6':'blue', '#d55181':'rose', '#bd426f':'rose', '#6a28b0':'violet',
}

def source(name, step):
    svg = etree.parse('art/'+name+'.svg').getroot()
    horizon = name == 'l04-rindler'
    if horizon:
        # A small screen cannot fit the original six-line legend next to the chart.
        # Move it to the HTML caption. Reveal the signals in emission order.
        svg.set('viewBox','-78 20 785 730')
        for el in list(svg):
            cls = el.get('class')
            if cls in ('title','subtitle','legend'):
                svg.remove(el)
        for kind in ('signal', 'event'):
            for j,el in enumerate(svg.findall(f'*[@class="{kind}"]')):
                if j >= step and (kind=='signal' or j!=3):
                    svg.remove(el)
    elif name.startswith('l0') and not name.startswith('l06'):
        _,_,w,h = map(float,svg.get('viewBox').split())
        svg.set('viewBox',f'-31 -19 {w+68} {h+68}')
    elif name.startswith('l06'):
        svg.set('viewBox','0 -3 360 375')
    elif name.startswith('trip'):
        svg.set('viewBox','-10 -15 607 390')
    elif name.startswith('diamond'):
        svg.set('viewBox','-28 -12 576 430')
    elif name.startswith('news'):
        svg.set('viewBox','-8 0 194 219')
    svg.set('data-art',re.sub(r'\d+$','',name))
    for el in svg.iter():
        for attr in ('stroke','fill'):
            color=palette.get(el.get(attr))
            if color:
                el.set(attr,'var(--'+color+')')
        if el.tag.endswith('}text'):
            # Give adjacent ticks and axis titles separate room at phone sizes.
            group=el.getparent().get('class','')
            if el.get('class') == 'axis-title':
                if group=='axis x':
                    el.set('dy','44' if horizon else '27')
                elif group=='axis t':
                    el.set('dy','-51' if horizon else '-13')
            elif group=='axis x':
                el.set('dy','12')
                if name.startswith('l01') and el.text=='−4':
                    el.set('text-anchor','start')
            elif group=='labels' and name.startswith('l01'):
                el.set('dx','7')
                el.set('dy','3')
            elif group=='labels' and el.text=='Last chance':
                el.text='Limit'
            elif group=='labels' and el.text=='B: lightlike':
                el.set('y','104')
                el.set('x','197')
            elif group=='labels' and el.text=='Left flash':
                el.set('x',str(max(113,float(el.get('x')))))
            elif group=='labels' and el.text=='C: spacelike':
                el.set('x','389')
            elif name.startswith('trip'):
                if el.text in ('5','15','25'):
                    el.set('class','intermediate')
                if el.text=='Centre':
                    el.set('text-anchor','end')
                    el.set('x','342')
                if el.text=='Far side':
                    el.set('y','137')
                if el.text=='Andromeda':
                    el.set('y','38')
                if el.text=='Proxima':
                    el.set('y','196')
                if el.text=='Distance in light-years (log scale)':
                    el.text='Distance (ly, log scale)'
                    el.set('y','345')
    return etree.tostring(svg,encoding='unicode')

def install(doc, after):
    marker='<script type="application/json" id="figures">'
    pre,rest=after.split(marker,1)
    payload,post=rest.split('</script>',1)
    figures=json.loads(payload)['figures']
    assert len(figures)==len(doc.find_class('plate'))
    for meta,plate in zip(figures,doc.find_class('plate')):
        name=meta['slide']
        tex=Path('figures',name+'.tex').read_text()
        prefix=re.search(r'\{art/([^}]+)\}',tex)[1]
        frames=[source(prefix+str(k),k) for k in range(1,meta['steps']+1)]
        meta.clear()
        meta.update(slide=name,svgSteps=frames,steps=len(frames),labelSize=14)
        plate.set('data-art',name)
    horizon=doc.get_element_by_id('Ch4.F2.g1')
    plate=deepcopy(doc.find_class('plate')[0])
    plate.set('data-index',str(len(figures)))
    plate.set('data-art','horizon')
    plate.set('style','--width:156mm;--ratio:785/730;--sw:100%;--sh:100%')
    image=plate.find('.//img')
    image.set('src',horizon.get('src'))
    image.set('alt',horizon.get('alt'))
    horizon.tag='div'
    horizon.attrib.clear()
    horizon.set('class','horizon')
    horizon.append(plate)
    horizon.append(html.fragment_fromstring('''<div class="legend">
      <span style="--key:var(--blue)">Home</span>
      <span style="--key:var(--rose)">Ship · half-year ticks</span>
      <span style="--key:var(--ink)">Horizon</span>
      <span style="--key:var(--sun)">Signal received</span>
      <span style="--key:var(--axis)">Signal missed</span></div>'''))
    figures.append(dict(slide='horizon',steps=5,svgSteps=[source('l04-rindler',i) for i in range(1,6)]))
    data=json.dumps(dict(figures=figures),ensure_ascii=True).replace('<',r'\u003c')
    return pre+marker+data+'</script>'+post
