"""Install the offline controls around an unmodified native TeXCast scene."""
from pathlib import Path
import sys,re,hashlib
root=Path(__file__).resolve().parent
read=lambda f:(root/f).read_text(encoding='utf-8')
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'build/release/intro.html'
dest=src.with_name("SRKit-Gravity.html")
s=src.read_text(encoding='utf-8')
for f in re.search(r'script=\{([^}]+)\}',read('intro.tex')).group(1).split(','):
    assert read(f) in s,f
s=re.sub('<title>.*?</title>','<title>SRKit · Two light clocks</title>',s,count=1)
s=s.replace('<main id="deck">','<div id="deck">',1).replace('</main>','</div>',1)
s=s.replace('</head>','<style>'+read('lab.css')+'</style></head>',1)
s=s.replace('</body>',read('lab.html')+'<script>'+read('lab.js')+'</script></body>',1)
assert s.count('id="studio"')==1 and s.count('id="deck"')==1 and not re.search('<script[^>]+src=',s)
dest.write_text(s,encoding='utf-8')
print(dest,dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
