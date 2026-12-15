# fondos de MAI Flash → retícula 216×384, paleta corta, en bg.js (índices en base64)
import numpy as np, base64, json
from PIL import Image, ImageFilter, ImageEnhance
W,H=216,384
def load(p):return Image.open(p).convert('RGB').resize((1080,1920),Image.LANCZOS)
day=load('art/gen/dayb.png');n=np.asarray(load('art/gen/night2.png'))
# la noche salió unos pixeles más abajo: se alinea por anclas (altura sobre 960)
y=np.arange(1920);src=np.interp(y/2,[0,108,295,502,580,745,910,960],[0,113,305,520,593,755,917,960])*2
night=Image.fromarray(n[np.clip(src.round().astype(int),0,1919)])
out={}
for k,im,c in(('day',day,56),('night',night,40)):
    s=im.resize((W,H),Image.BOX).filter(ImageFilter.UnsharpMask(1,90,0))
    if k=='day': s=ImageEnhance.Color(s).enhance(.94)
    q=s.quantize(c,method=Image.MEDIANCUT,dither=Image.Dither.NONE,kmeans=2);pal=q.getpalette()[:c*3]
    out[k]={'pal':pal,'px':base64.b64encode(np.asarray(q).astype('u1').tobytes()).decode()};q.convert('RGB').resize((W*3,H*3),0).save(f'art/{k}-216.png')
open('bg.js','w').write('window.BG='+json.dumps(out,separators=(',',':'))+';\n')
