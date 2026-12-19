"""Real AP district boundaries -> src/mapdata.js (committed, so the normal build needs no extra Python deps).
Source: https://github.com/satdixit/india-shapefiles  (STATES/ANDHRA PRADESH/ANDHRA PRADESH_NEW_DISTRICTS.geojson, 26 districts)
Usage: pip install shapely numpy pillow; python3 scripts/build_map.py path/to/ANDHRA_PRADESH_NEW_DISTRICTS.geojson
Markapuram and Polavaram (created 2026, absent from the source) are carved out of their parents
(Prakasam; Alluri Sitharama Raju + Eluru) by nearest-centre, so their shapes are approximate."""
import json, sys, base64, math
import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import shape
from shapely.ops import unary_union
TX=1024
# geojson NAME -> index in the 28-district list of build_data.py
IDX={'AlluriSitharama Raju District':0,'Anakapalli':1,'Ananthapuram':2,'Annamayya District':3,'Bapatla':4,'Chittoor':5,'KonaSeema':6,'East Godavari':7,'Eluru':8,'Guntur':9,'Kakinada':10,'Krishna':11,'Kurnool':12,'Nandyal':14,'NTR District':15,'Palnadu':16,'Manyam District':17,'Prakasam':19,'sri potti sriramulu Nellore':20,'Sri Satyasai District':21,'Srikakulam':22,'Sri Balaji Dist.':23,'Visakhapatnam':24,'Vizianagaram':25,'West Godavari':26,'YSR Kadapa':27}
CEN={13:(79.1,15.6),18:(81.55,17.55),19:(79.9,15.35),0:(82.75,18.25),8:(81.15,16.8)}  # project centres (lon,lat)
P=lambda lo,la:((lo-81)*9.6,(16.2-la)*10)
fs=json.load(open(sys.argv[1]))['features']
geoms={}
for f in fs:
    n=f['properties']['NAME'];assert n in IDX,n
    geoms[IDX[n]]=shape(f['geometry']).buffer(0).simplify(.003,preserve_topology=True)
union=unary_union(list(geoms.values())).buffer(.01).buffer(-.01)
poly=max(union.geoms,key=lambda g:g.area) if union.geom_type=='MultiPolygon' else union
ring=[(round(x,4),round(y,4)) for x,y in poly.simplify(.004).exterior.coords][:-1]
def near(p):return min(range(len(ring)),key=lambda i:(ring[i][0]-p[0])**2+(ring[i][1]-p[1])**2)
iN,iS=near((84.7,19.15)),near((80.2,13.5))
def arc(a,b):
    out=[];i=a
    while True:
        out.append(ring[i])
        if i==b:break
        i=(i+1)%len(ring)
    return out
A,B=arc(iN,iS),arc(iS,iN)
coast,border=(A,B) if sum(p[0] for p in A)/len(A)>sum(p[0] for p in B)/len(B) else (B,A)
if coast[0][1]<coast[-1][1]:coast=coast[::-1];border=border[::-1]   # coast N->S, border S->N
if border[0]!=coast[-1]:border=border[::-1] if border[-1]==coast[-1] else border
print('ring',len(ring),'coast',len(coast),coast[0],coast[-1],'border',len(border),border[0],border[-1])
pts=[P(*p) for p in coast+border]
x0,x1=min(p[0] for p in pts)-2,max(p[0] for p in pts)+2;z0,z1=min(p[1] for p in pts)-2,max(p[1] for p in pts)+2;sx,sz=x1-x0,z1-z0
im=Image.new('L',(TX,TX),255);dr=ImageDraw.Draw(im)
def px(lo,la):
    x,z=P(lo,la);return((x-x0)/sx*TX-.5,(z-z0)/sz*TX-.5)
for k,g in geoms.items():
    for part in (g.geoms if g.geom_type.startswith('Multi') else [g]):
        pl=[px(*c) for c in part.exterior.coords];dr.polygon(pl,fill=k,outline=k,width=2)
a=np.array(im)
jj,ii=np.mgrid[0:TX,0:TX];X=x0+(ii+.5)/TX*sx;Z=z0+(jj+.5)/TX*sz
def dist(c):cx,cz=P(*CEN[c]);return np.hypot(X-cx,Z-cz)
for parent,child in((19,13),(0,18),(8,18)):
    m=(a==parent)&(dist(child)<dist(parent));a[m]=child
cen=[]
for k in range(28):
    m=(a==k);ys,xs=np.nonzero(m);assert len(xs),k
    mx,my=xs.mean(),ys.mean();j=np.argmin((xs-mx)**2+(ys-my)**2)
    x,z=x0+(xs[j]+.5)/TX*sx,z0+(ys[j]+.5)/TX*sz;cen.append([round(x/9.6+81,4),round(16.2-z/10,4)])
flat=a.flatten();rle=bytearray();i=0
while i<len(flat):
    v=flat[i];n=1
    while i+n<len(flat) and flat[i+n]==v and n<65535:n+=1
    rle+=bytes([v,n&255,n>>8]);i+=n
open('src/mapdata.js','w').write('export default '+json.dumps(dict(tx=TX,coast=coast,border=border,cen=cen,rle=base64.b64encode(bytes(rle)).decode()),separators=(',',':')))
simp={'type':'FeatureCollection','features':[{'type':'Feature','properties':{'NAME':f['properties']['NAME']},'geometry':json.loads(json.dumps(geoms[IDX[f['properties']['NAME']]].__geo_interface__))} for f in fs]}
json.dump(simp,open('assets/geo/ap_districts_simplified.geojson','w'),separators=(',',':'))
Image.fromarray(a*9%250).save('/tmp/idmap.png');print('rle bytes',len(rle),'centres',cen[13],cen[18])
