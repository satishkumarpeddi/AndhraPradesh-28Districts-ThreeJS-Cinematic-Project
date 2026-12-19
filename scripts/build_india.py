"""All-India state outlines -> src/indiadata.js (committed).
Source: satdixit/india-shapefiles  INDIA/INDIA_STATES.geojson
Usage: pip install shapely; python3 scripts/build_india.py path/to/INDIA_STATES.geojson"""
import json, sys
from shapely.geometry import shape
from shapely.ops import unary_union
TOL=.03
def rings(g):
    parts=g.geoms if g.geom_type.startswith('Multi') else [g]
    return [[[round(x,3),round(y,3)] for x,y in p.exterior.coords][:-1] for p in parts if p.area>.01]
fs=json.load(open(sys.argv[1]))['features'];states=[];geoms=[]
for f in fs:
    g=shape(f['geometry']).buffer(0).simplify(TOL,preserve_topology=True);geoms.append(g)
    states.append(dict(n=f['properties']['STNAME_SH'],ap=f['properties']['STNAME']=='ANDHRA PRADESH',rings=rings(g)))
u=unary_union(geoms).buffer(.02).simplify(TOL)
open('src/indiadata.js','w').write('export default '+json.dumps(dict(states=states,union=rings(u)),separators=(',',':')))
print(len(states),'states',sum(len(r) for s in states for r in s['rings']),'pts')
