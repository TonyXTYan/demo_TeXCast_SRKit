import fitz,sys
from PIL import Image
doc=fitz.open('build/relativity.pdf')
size=float(sys.argv[1]) if len(sys.argv)>1 else .42
pages=list(map(int,sys.argv[2:])) or list(range(1,len(doc)+1))
cols=min(len(pages),max(1,int(1600/(596*size))))
for i,n in enumerate(pages):
    page=doc[n-1]
    pix=page.get_pixmap(matrix=fitz.Matrix(size,size))
    im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    w,h=im.width+4,im.height+4
    if not i: out=Image.new('RGB',(cols*w,((len(pages)+cols-1)//cols)*h),'#bbb')
    out.paste(im,((i%cols)*w,(i//cols)*h))
    txt=page.get_text()
    print(n,len(txt),txt[:50].replace('\n',' '))
out.save('build/proof.png')
