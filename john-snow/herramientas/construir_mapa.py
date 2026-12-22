"""Genera el plano del juego a partir de las calles digitalizadas del plano de John Snow (1854).

Uso: python3 herramientas/construir_mapa.py   (necesita pandas, numpy y shapely)
Escribe data/soho.json (calles, domicilios y fuentes) y data/soho-base.svg (dibujo de fondo).
El resultado es siempre el mismo: la semilla es fija, asi que los domicilios no cambian de sitio.
Procedencia y licencia de los datos: data/LICENCIA.md
"""
import heapq,json,random,re,unicodedata
from pathlib import Path
import numpy as np,pandas as pd
from shapely.geometry import LineString,Polygon,Point,box
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
random.seed(1854)
RAIZ=Path(__file__).resolve().parent.parent
s=pd.read_csv(RAIZ/'herramientas/datos/calles-segmentos.csv'); s=s[s.name!='Map Frame']
X0,X1,Y0,Y1,S=5.4,19.75,4.95,16.4,79
W,Hh=round((X1-X0)*S),round((Y1-Y0)*S)
px=lambda x,y:((x-X0)*S,(Y1-y)*S)
frame=box(0,0,W,Hh); big=frame.buffer(40)
ANCHO={'Oxford Street':27,'Regent Street':27,'Coventry Street':19,'Regents Quadrant':24,'Broad Street':22,'Great Marlborough Street':20,'Wardour Street':16,'Princes Street (III)':16,'Berwick Street':15,'Poland Street':16,'Dean Street':16,'Golden Square':15,'Soho Square':17,'Brewer Street':15,'Marshall Street':14,'Great Windmill Street':14,'Old Compton Street':15,'Great Pulteney Street':15,'Warwick Street':15}
def ancho(n):
    if n in ANCHO:return ANCHO[n]
    return 8 if any(k in n for k in('Mews','Yard','Court','Place','Buildings','Unknown','Alley','Passage')) else 13
seg=[]
for r in s.itertuples():
    l=LineString([px(r.x1,r.y1),px(r.x2,r.y2)])
    if l.length>.5 and l.intersects(big): seg.append((r.name,ancho(r.name),l))
vias=unary_union([l.buffer(w/2,cap_style=1) for _,w,l in seg])
vias=vias.buffer(1.5).buffer(-1.5)
bl=big.difference(vias); blocks=[p for p in bl.geoms if p.area>60]
plaza=[]; res=[]
gs=Point(px(12.0,8.25)); ss=Point(px(18.0,15.75))
for b in blocks: (plaza if (b.contains(gs) or b.contains(ss)) else res).append(b)
tonos=['#dcc39a','#d5ba8f','#e2cba5','#cfb185','#d9c09a','#c9ab80']
lots=[];tree=[];used=[]
from shapely.prepared import prep
occ=[]  # poligonos ocupados
grid={}
def libres(p):
    c=p.centroid;k=(int(c.x//40),int(c.y//40));o=[]
    for i in(-1,0,1):
        for j in(-1,0,1): o+=grid.get((k[0]+i,k[1]+j),[])
    return o,k
bt=STRtree(res)
casas={}
for n,w,l in sorted(seg,key=lambda t:-t[1]):
    dx,dy=l.coords[1][0]-l.coords[0][0],l.coords[1][1]-l.coords[0][1]; L=l.length;ux,uy=dx/L,dy/L
    for lado in(1,-1):
        nx,ny=-uy*lado,ux*lado; t=0
        while t<L-3:
            a=random.uniform(9,15); a=min(a,L-t); d=random.uniform(13,21) if w>9 else random.uniform(9,13); o=w/2+.6
            q=[(l.coords[0][0]+ux*u+nx*v,l.coords[0][1]+uy*u+ny*v) for u,v in((t,o),(t+a,o),(t+a,o+d),(t,o+d))]
            t+=a; p=Polygon(q)
            if not p.is_valid or p.area<40: continue
            ob,k=libres(p)
            p=p.difference(vias)
            for z in ob:
                if p.intersects(z): p=p.difference(z.buffer(.3))
            for z in plaza: p=p.difference(z)
            if p.geom_type!='Polygon':
                if p.is_empty: continue
                p=max((g for g in p.geoms),key=lambda g:g.area)
            if p.geom_type!='Polygon' or p.area<38 or not p.intersects(frame): continue
            grid.setdefault(k,[]).append(p); lots.append((p,random.choice(tonos)))
            c=(l.coords[0][0]+ux*(t-a/2)+nx*(o+6),l.coords[0][1]+uy*(t-a/2)+ny*(o+6))
            if frame.buffer(-26).contains(Point(c)) and p.contains(Point(c)): casas.setdefault(n,[]).append(c)
f1=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def path(p): 
    c=list(p.exterior.simplify(.3).coords)[:-1]; r='M'+'L'.join(f'{f1(x)} {f1(y)}' for x,y in c)+'Z'
    for i in p.interiors: r+='M'+'L'.join(f'{f1(x)} {f1(y)}' for x,y in list(i.coords)[:-1])+'Z'
    return r
out=[]
out.append('<path class="manz" d="'+''.join(path(b) for b in res)+'"/>')
for c in tonos: out.append(f'<path class="casa" fill="{c}" d="'+''.join(path(p) for p,t in lots if t==c)+'"/>')
g=''
for b in plaza:
    j=b.buffer(-7)
    if j.is_empty: continue
    out.append(f'<path class="jardin" d="{path(b)}"/><path class="seto" d="{path(j)}"/>')
    x0,y0,x1,y1=j.bounds
    for _ in range(60):
        q=Point(random.uniform(x0,x1),random.uniform(y0,y1))
        if j.buffer(-5).contains(q): g+=f'<circle cx="{f1(q.x)}" cy="{f1(q.y)}" r="{random.uniform(2.6,4.4):.1f}"/>'
out.append(f'<g class="arbol">{g}</g>')
# nombres
porn={}
for n,w,l in seg: porn.setdefault(n,[]).append(l)
def linea(n,cerca=None):
    m=linemerge(porn[n]) if len(porn[n])>1 else porn[n][0]
    gs_=list(m.geoms) if hasattr(m,'geoms') else [m]
    return max(gs_,key=lambda g:g.intersection(frame).length)
NOM={'Oxford Street':17,'Regent Street':17,'Broad Street':15,'Great Marlborough Street':12,'Wardour Street':12,'Berwick Street':12,'Poland Street':12,'Dean Street':12,'Marshall Street':11,'Carnaby Street':11,'King Street (I)':11,'Brewer Street':12,'Great Windmill Street':11,'Silver Street':11,'Rupert Street':11,'Old Compton Street':12,'Great Pulteney Street':11,'Little Windmill Street':10,'Warwick Street':11,'Bridle Street':10,'Peter Street':10,'Frith Street':11,'Noel Street':11,'Portland Street':10,'Princes Street (III)':11,'St Anns Court':8,'Little Pulteney Street':10,'Golden Square':0,'Argyll Street':10,'Marylebone Street':10,'Coventry Street':12,'Greek Street':10,'Hopkins Street':10,'Old Burlington Street':10,'Saville Row':10}
MUESTRA={'Bridle Street':'Bridle Lane','King Street (I)':'King Street','Princes Street (III)':'Princes Street','St Anns Court':'St Ann’s Court'}
defs='';txt='';OFF={'Broad Street':64,'Warwick Street':30,'Marshall Street':66,'Poland Street':66,'Brewer Street':72,'Carnaby Street':44,'Berwick Street':28}
for i,(n,fs) in enumerate(NOM.items()):
    if not fs or n not in porn: continue
    l=linea(n).intersection(frame.buffer(-4))
    if hasattr(l,'geoms'): l=max(l.geoms,key=lambda g:g.length)
    l=l.simplify(4); c=list(l.coords); lab=MUESTRA.get(n,n)
    if c[-1][0]<c[0][0]-4 or (abs(c[-1][0]-c[0][0])<=4 and c[-1][1]>c[0][1]): c=c[::-1]
    need=len(lab)*fs*.52
    if l.length<need*.98: fs=max(8,fs*l.length/need*.98)
    defs+=f'<path id="c{i}" d="M'+'L'.join(f'{f1(x)} {f1(y)}' for x,y in c)+'"/>'
    txt+=f'<text font-size="{fs:.1f}" dy="{fs*.32:.1f}"><textPath href="#c{i}" startOffset="{OFF.get(n,50)}%">{lab}</textPath></text>'

# ---- calles, domicilios y fuentes del juego ----
F=[ # id, nombre, x, y, tipo
('broad','Broad Street',12.571,11.727,'historica'),('warwick','Warwick Street',10.661,7.429,'historica'),
('lmarl','Little Marlborough Street',8.864,12.754,'historica'),('gmarl','Great Marlborough Street',8.695,14.905,'historica'),
('rupert','Rupert Street',16.435,9.252,'historica'),('bridle','Bridle Lane',13.521,7.958,'historica'),
('dean','Dean Street',18.914,9.738,'historica'),('poland','Poland Street',12.05,14.35,'asilo'),
('berwick','Berwick Street',14.45,13.0,'inventada'),('carnaby','Carnaby Street',9.75,10.75,'inventada'),
('marshall','Marshall Street',10.75,12.35,'inventada'),('king','King Street',8.35,10.2,'inventada')]
J=['Wardour Street','Dean Street','Berwick Street','Poland Street','King Street (I)','Carnaby Street','Golden Square','Brewer Street','Rupert Street','Great Windmill Street','Marshall Street','Silver Street','Broad Street','Great Marlborough Street','Warwick Street','Bridle Street','Great Pulteney Street','Little Windmill Street','Hopkins Street','Portland Street','Noel Street','Little Pulteney Street','Argyll Place','Peter Street','St Anns Court','Little Dean Street','Meards Court/Street','Cross Street','Cambridge Street','Bentinck Street','Old Compton Street','West Street','Tyler Street','Blenheim Street','Argyll Street','Marylebone Street']
g={}  # red de calles, para medir distancias andando
def ad(a,b,w): g.setdefault(a,[]).append((b,w)); g.setdefault(b,[]).append((a,w))
k=lambda x,y:(round(x,2),round(y,2))
for r in s.itertuples(): ad(k(r.x1,r.y1),k(r.x2,r.y2),float(np.hypot(r.x1-r.x2,r.y1-r.y2)))
nod=np.array(list(g));kn=list(g)
def cerca(x,y):
    d=np.hypot(nod[:,0]-x,nod[:,1]-y); i=int(d.argmin()); return kn[i],float(d[i])
def dij(o,d0):
    D={o:d0};q=[(d0,o)]
    while q:
        d,u=heapq.heappop(q)
        if d>D[u]:continue
        for v,w in g[u]:
            if d+w<D.get(v,1e9): D[v]=d+w; heapq.heappush(q,(d+w,v))
    return D
ds=[dij(*cerca(f[2],f[3])) for f in F]
slug=lambda t:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',t.lower()).encode('ascii','ignore').decode()).strip('-')
VISIBLE={**MUESTRA,'Meards Court/Street':'Meards Court'}
fuentes=[dict(id=a,nombre=b,x=round(px(c,d)[0]),y=round(px(c,d)[1]),origen='inventada' if e=='inventada' else 'historica') for a,b,c,d,e in F]
puestos=[]; calles=[]; dom=[]
for n in J:
    t=s[(s.name==n)&((s.x1+s.x2)/2>7)&((s.x1+s.x2)/2<19.6)&((s.y1+s.y2)/2>5)&((s.y1+s.y2)/2<16.4)]
    L=np.hypot(t.x1-t.x2,t.y1-t.y2)
    dist=[round(float(sum(l*(D_.get(k(r.x1,r.y1),99)+D_.get(k(r.x2,r.y2),99))/2 for l,r in zip(L,t.itertuples()))/L.sum()),2) for D_ in ds]
    nombre=VISIBLE.get(n,n); cid=slug(nombre)
    libres_=[]
    for c in casas.get(n,[]):
        if all(np.hypot(c[0]-f['x'],c[1]-f['y'])>30 and not(abs(c[0]-f['x'])<48 and 24<c[1]-f['y']<46) for f in fuentes) and all(np.hypot(c[0]-o[0],c[1]-o[1])>17 for o in puestos):
            libres_.append(c); puestos.append(c)
    for i,c in enumerate(libres_): dom.append(dict(id=f'{cid}-{i+1}',calle=cid,num=1+i*2+(i%2),x=round(c[0]),y=round(c[1])))
    calles.append(dict(id=cid,nombre=nombre,poblacion=round(float(L.sum()),2),dist=dist,d=''.join('M'+'L'.join(f'{f1(x)} {f1(y)}' for x,y in l.coords) for l in porn[n])))
json.dump(dict(ancho=W,alto=Hh,metrosPorUnidad=round(54/S,4),fuentes=fuentes,calles=calles,domicilios=dom),open(RAIZ/'data/soho.json','w'),ensure_ascii=False,separators=(',',':'))
defs=defs.replace('id="c','id="rotulo-'); txt=txt.replace('#c','#rotulo-')
open(RAIZ/'data/soho-base.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {Hh}"><defs>{defs}</defs>'+''.join(out)+f'<g class="nom">{txt}</g></svg>\n')
print(W,Hh,len(calles),'calles',len(dom),'domicilios; minimo por calle',min(sum(o['calle']==c['id'] for o in dom) for c in calles))
for c in calles:
    m=sum(o['calle']==c['id'] for o in dom)
    if m<4: print('pocos domicilios:',c['nombre'],m)
