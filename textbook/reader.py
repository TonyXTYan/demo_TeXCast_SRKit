"""Give the standard TeXCast edition a cover, linked problems and offline experiments."""
import base64
import runpy
from pathlib import Path
from lxml import html

out=Path("build/relativity.html")
raw=out.read_text()
if 'id="sr-course"' in raw:
    raw=Path("build/aux/reader-original.html").read_text()
else:
    Path("build/aux/reader-original.html").write_text(raw)
before,_,body=raw.partition('<main id="top">')
body,_,after=body.partition('</main>')
doc=html.fragment_fromstring(body)
def encoded(path):
    return base64.b64encode(Path(path).read_bytes()).decode()
def svgfile(name):
    return "data:image/svg+xml;base64,"+encoded('art/'+name+'.svg')
def element(tag,txt='',**attrs):
    item=html.Element(tag,attrs)
    item.text=txt
    return item
title=doc.find_class("ltx_title_document")[0]
by=doc.find_class('ltx_authors')[0]
cover=html.fragment_fromstring('''<div id="sr-course">
<div class="words"><div class="kicker">SR Kit · Course book</div>
<div class="byline">Based on the lessons by <a href="https://github.com/TonyXTYan/demo_TeXCast_SRKit">TonyXTYan</a></div>
<a class="begin" href="#Ch1">Start with the light clock →</a></div>
<img alt="Two paths from departure to reunion. The home clock ticks ten times and the traveller’s clock ticks eight times."></div>''')
cover[1].set('src',svgfile('cover'))
cover[0].insert(1,title)
cover[0].insert(2,by)
doc.insert(0,cover)
panel=doc.get_element_by_id('Ch4.F2.g1')
panel.set('src',svgfile('l04-rindler'))
panel.set('alt','Flashes leaving home before the 0.969 year horizon meet the ship. Later ones miss.')
# Only the first eight chapters have corresponding slide lessons.
lessons=['01-light','02-simultaneity','03-twins','04-horizons','05-galaxy','06-sky','07-loops','08-charts']
for n,lesson in enumerate(lessons,1):
    chapter=doc.get_element_by_id('Ch'+str(n))
    url='https://tonyxtyan.github.io/demo_TeXCast_SRKit/lessons/'+lesson+'/lesson'
    chapter.find_class('tc-margintoc')[0].append(html.fragment_fromstring(
        f'<span class="study"><a href="{url}.html">Lesson {n} slides</a><a href="{url}-handout.pdf">Handout</a></span>'))
    target=chapter.find_class('ltx_section')[-1]
    lab=element('aside',hidden='hidden',**{'class':'experiment tc-margin','data-number':str(n)})
    target.insert(1,lab)
    for letter in 'AB':
        key=str(n)+letter
        for src,where,dest,link in [(chapter,'exercise','answer','Solution'),(doc.get_element_by_id('Chx1'),'answer','exercise','Problem')]:
            mark,=[x for x in src.find_class('ltx_font_bold') if x.text==key+'.']
            par=mark.getparent()
            par.set('id',where+key)
            par.append(element('a',link+' '+key,href='#'+dest+key,**{'class':'jump'}))
after=runpy.run_path("vector_steps.py")["install"](doc,after)
pdf=encoded("build/relativity.pdf")
before=before.replace('href="relativity.pdf"',f'download="relativity.pdf" href="data:application/pdf;base64,{pdf}"')
before=before.replace('</style>',Path('course.css').read_text()+'</style>')
before=before.replace('Book<span>kaobook</span>', 'TeXCast<span>Special Relativity</span>')
after=after.replace('</body>','<script>'+Path('scenes.js').read_text()+Path('labs.js').read_text()+Path('probe.js').read_text()+'</script></body>')
out.write_text(before+'<main id="top">'+html.tostring(doc,encoding='unicode')+'</main>'+after)
