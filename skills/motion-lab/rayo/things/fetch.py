# Baja de Quaternius sólo los .obj/.mtl de list.json. files.json = listado de sus carpetas de Drive
import json,sys,os,urllib.request,concurrent.futures as cf
idx,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'list.json')))
F={}
for (p,n,_),l in json.load(open(idx)):
    for f,k,i in l: F[(p,f)]=i
def one(a):
    p,f=a; o=f'{out}/{p}__{f}'
    if os.path.exists(o): return
    i=F.get((p,f)) 
    if not i: return f'no está {p} {f}'
    b=urllib.request.urlopen(urllib.request.Request(f'https://drive.google.com/uc?export=download&id={i}',headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
    if b[:15].lower().startswith(b'<!doctype html'): return f'Drive no lo dio: {f}'
    open(o,'wb').write(b)
for r in cf.ThreadPoolExecutor(5).map(one,{(d['pack'],d['file']+e) for d in L.values() for e in ('.obj','.mtl')}):
    if r: print(r)
