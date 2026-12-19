import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import DATA from '../data.js';
import MAP from '../mapdata.js';
import INDIA from '../indiadata.js';
const M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.65,metalness:0,...o});

const IN=DATA.intro||0,FPS=30,LEN=DATA.length,SN=DATA.sentences,DS=DATA.districts;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const lerp=(a,b,t)=>a+(b-a)*t;
const backOut=x=>{x=clamp(x);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);};

// ---------- geography ----------
const P=(lon,lat)=>new THREE.Vector3((lon-81)*9.6,0,(16.2-lat)*10);
// real outline + district raster generated from satdixit/india-shapefiles by scripts/build_map.py
const COAST=MAP.coast;
const BORDER=MAP.border;
const POLY=[...COAST,...BORDER];
const SEA=[...COAST,[80.3,13.0],[79.9,11],[79.9,8],[90,8],[90,22],[86.8,20.5],[85.5,19.65]];
const toShape=a=>{const s=new THREE.Shape();a.forEach(([lo,la],i)=>{const v=P(lo,la);i?s.lineTo(v.x,-v.z):s.moveTo(v.x,-v.z);});return s;};
function inside(x,z,poly){let c=false;const pts=poly.map(([lo,la])=>P(lo,la));for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;}
const bb=(()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;POLY.forEach(([lo,la])=>{const v=P(lo,la);a=Math.min(a,v.x);b=Math.max(b,v.x);c=Math.min(c,v.z);d=Math.max(d,v.z);});return{x0:a-2,x1:b+2,z0:c-2,z1:d+2};})();
const CEN=new THREE.Vector3((bb.x0+bb.x1)/2,0,(bb.z0+bb.z1)/2);

// ---------- renderer / scene ----------
let W=1080,H=1920;
const gl=document.createElement('canvas');
const renderer=new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const HOR=new THREE.Color(0xf0cfa4);scene.fog=new THREE.Fog(HOR,170,560);
{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#2f6fae');gr.addColorStop(.6,'#8fbbd8');gr.addColorStop(1,'#f0cfa4');g.fillStyle=gr;g.fillRect(0,0,4,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;scene.background=t;}
const cam=new THREE.PerspectiveCamera(40,9/16,1,2800);
const sun=new THREE.DirectionalLight(0xfff0d8,2.6);sun.position.set(40,60,30);scene.add(sun);scene.add(new THREE.HemisphereLight(0xbcd8ff,0x8a7a5a,.6));

// base land (neighbouring states) + sea + AP slab
const seaMat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uK:{value:1}},fog:false,side:THREE.DoubleSide,vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform float uTime,uK;varying vec3 vW;void main(){vec2 p=vW.xz*.13;float w=(sin(p.x*3.+uTime*.8)+sin(p.y*4.2-uTime*.6)+sin((p.x+p.y)*5.1+uTime*1.1))/3.;
float xc=36.4-.772*(vW.z+29.);float dx=vW.x-xc;float sh=dx>0.?exp(-dx/7.):exp(dx/2.);vec3 deep=vec3(.02,.19,.33),shal=vec3(.06,.6,.66);vec3 c=mix(deep,shal,sh);c+=vec3(.05,.08,.08)*w;c+=pow(max(0.,w),8.)*vec3(1.,.85,.6)*.25;
float f=smoothstep(190.*uK,560.*uK,length(vW-cameraPosition));c=mix(c,vec3(.94,.81,.64),f);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const seaG=new THREE.PlaneGeometry(3000,3000);seaG.rotateX(-Math.PI/2);const sea=new THREE.Mesh(seaG,seaMat);sea.position.set(0,.56,-50);scene.add(sea);

// ---------- all-India map (real state outlines, satdixit/india-shapefiles) ----------
const LIFT=2.6;   // Andhra Pradesh stands this much above the rest of India
// every state/UT is its own extruded block with its own colour and a visible border line
const STATE_COL=[0xe8c872,0xa9d18e,0xf0a97a,0x8fc7d9,0xd7a4d9,0xf2d36b,0x9fd6b8,0xe59b9b,0xb6b9f0,0xc9dc7a];
const IND=(()=>{const g=new THREE.Group();scene.add(g);
 const side=new THREE.MeshBasicMaterial({color:0x6f6446,fog:false,toneMapped:false});
 const lineMat=new THREE.LineBasicMaterial({color:0x3a3320,fog:false,toneMapped:false});
 INDIA.states.forEach((st,si)=>{
  const top=new THREE.MeshBasicMaterial({color:st.ap?0xe8c872:STATE_COL[si%STATE_COL.length],fog:false,toneMapped:false});
  st.rings.forEach(r=>{
   const geo=new THREE.ExtrudeGeometry(toShape(r),{depth:.62,bevelEnabled:false,curveSegments:1});geo.rotateX(-Math.PI/2);g.add(new THREE.Mesh(geo,[top,side]));
   const pts=r.map(([lo,la])=>{const v=P(lo,la);return new THREE.Vector3(v.x,.66,v.z);});
   const ln=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),lineMat);g.add(ln);});});
 return g;})();

// district id texture (weighted voronoi) + terrain colour texture
const TX=MAP.tx,TZ=MAP.tx,sx=bb.x1-bb.x0,sz=bb.z1-bb.z0;
const cpos=DS.map((d,i)=>P(MAP.cen[i][0],MAP.cen[i][1]));
const idData=new Uint8Array(TX*TZ*4);
const idIdx=new Uint8Array(TX*TZ);{const r=atob(MAP.rle);let q=0;for(let i=0;i<r.length;i+=3){const v=r.charCodeAt(i),n=r.charCodeAt(i+1)|(r.charCodeAt(i+2)<<8);idIdx.fill(v,q,q+n);q+=n;}}
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
const vn=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return lerp(lerp(hash(ix,iy),hash(ix+1,iy),u),lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v);};
const fbm=(x,y)=>vn(x,y)*.5+vn(x*2,y*2)*.25+vn(x*4,y*4)*.125;
const ghats=[[84.2,19.0],[83,18.3],[82.2,17.9],[81.6,17.5],[80.6,16.5]].map(a=>P(...a));
const nalla=[[79.9,16.1],[79.2,15.6],[78.9,15.0],[78.8,14.3],[78.7,13.6],[79.3,13.2]].map(a=>P(...a));
const dline=(p,pl)=>{let m=1e9;for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1],abx=b.x-a.x,abz=b.z-a.z,t=clamp(((p.x-a.x)*abx+(p.z-a.z)*abz)/(abx*abx+abz*abz));m=Math.min(m,Math.hypot(p.x-a.x-abx*t,p.z-a.z-abz*t));}return m;};
const coastPts=COAST.filter((_,i)=>i%3===0||i===COAST.length-1).map(a=>P(...a));
const hf=(x,z)=>fbm(x*.35,z*.35)*.6+(1-clamp(Math.min(dline({x,z},ghats),dline({x,z},nalla))/5))*1.4;
const tc=document.createElement('canvas');tc.width=TX;tc.height=TZ;const tg=tc.getContext('2d'),img=tg.createImageData(TX,TZ);
for(let j=0;j<TZ;j++)for(let i=0;i<TX;i++){const x=bb.x0+(i+.5)/TX*sx,z=bb.z0+(j+.5)/TZ*sz;const best=idIdx[j*TX+i];
 const o=(j*TX+i)*4;idData[o]=best;idData[o+3]=255;
 const lon=(x/9.6)+81,lat=16.2-z/10,n=fbm(x*.35,z*.35);
 const dry=clamp((79.6-lon)/1.6)*clamp((17-lat)/1.4);const gh=1-clamp(Math.min(dline({x,z},ghats),dline({x,z},nalla))/4);const delta=clamp(1-Math.hypot(lon-81.2,lat-16.5)/1.6);
 let r=.30,g=.55,b=.2;r=lerp(r,.74,dry);g=lerp(g,.64,dry);b=lerp(b,.38,dry);r=lerp(r,.16,gh*.8);g=lerp(g,.36,gh*.8);b=lerp(b,.17,gh*.8);g+=delta*.12;r-=delta*.05;
 // realism: coastal sand, rocky high ground, baked hillshade (sun from north-west)
 const sand=clamp(1-dline({x,z},coastPts)/.8)*clamp((lon-80)*2+1);r=lerp(r,.86,sand*.85);g=lerp(g,.78,sand*.85);b=lerp(b,.55,sand*.85);
 const hi=clamp((hf(x,z)-.9)/.8);r=lerp(r,.46,hi*.5);g=lerp(g,.42,hi*.5);b=lerp(b,.34,hi*.5);
 const e=.35,hs=clamp(1+(hf(x-e,z-e)-hf(x+e,z+e))*2.2,.55,1.45);
 const k=(.78+n*.5)*hs;img.data[o]=clamp(r*k)*255;img.data[o+1]=clamp(g*k)*255;img.data[o+2]=clamp(b*k)*255;img.data[o+3]=255;}
tg.putImageData(img,0,0);
const baseTex=new THREE.CanvasTexture(tc);baseTex.colorSpace=THREE.SRGBColorSpace;baseTex.flipY=false;baseTex.anisotropy=8;
const idTex=new THREE.DataTexture(idData,TX,TZ,THREE.RGBAFormat);idTex.magFilter=idTex.minFilter=THREE.NearestFilter;idTex.needsUpdate=true;
const topMat=new THREE.ShaderMaterial({uniforms:{tBase:{value:baseTex},tId:{value:idTex},uAct:{value:0},uCur:{value:-1},uFocus:{value:0},uTime:{value:0},uBox:{value:new THREE.Vector4(bb.x0,bb.z0,sx,sz)}},
vertexShader:`varying vec2 vUv;uniform vec4 uBox;void main(){vec4 w=modelMatrix*vec4(position,1.);vUv=(w.xz-uBox.xy)/uBox.zw;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform sampler2D tBase,tId;uniform float uAct,uCur,uTime,uFocus;varying vec2 vUv;
float idAt(vec2 u){return floor(texture2D(tId,u).r*255.+.5);}
void main(){vec3 c=texture2D(tBase,vUv).rgb;float id=idAt(vUv);vec2 px=vec2(1.2/1024.);
float a=idAt(vUv+vec2(px.x,0.)),b=idAt(vUv-vec2(px.x,0.)),d=idAt(vUv+vec2(0.,px.y)),e=idAt(vUv-vec2(0.,px.y));
float bd=step(.5,abs(a-id)+abs(b-id)+abs(d-id)+abs(e-id));
float vis=step(id+.5,uAct);float act=1.-step(.5,abs(id-uCur));
float lum=dot(c,vec3(.3,.59,.11));vec3 un=mix(vec3(lum),c,.35)*.72;
c=mix(un,c*1.05,vis);
c*=mix(1.,.5,uFocus*(1.-act));
float pulse=.5+.5*sin(uTime*4.);
c=mix(c,c*1.3+vec3(.2,.13,.02)*(.6+.4*pulse),act);
vec2 p2=vec2(2.6/1024.);float a2=idAt(vUv+vec2(p2.x,0.)),b2=idAt(vUv-vec2(p2.x,0.)),d2=idAt(vUv+vec2(0.,p2.y)),e2=idAt(vUv-vec2(0.,p2.y));
float eIn=act*step(.5,abs(a2-id)+abs(b2-id)+abs(d2-id)+abs(e2-id));
float eOut=(1.-act)*step(.5,(1.-step(.5,abs(a2-uCur)))+(1.-step(.5,abs(b2-uCur)))+(1.-step(.5,abs(d2-uCur)))+(1.-step(.5,abs(e2-uCur))));
c=mix(c,vec3(1.,.9,.45),max(eIn,eOut)*uFocus*(.75+.25*pulse));
vec3 bc=mix(vec3(.85,.85,.8),vec3(1.,.78,.3),vis);bc=mix(bc,vec3(1.,.95,.6),act);
c=mix(c,bc,bd*mix(.35,.9,max(vis,act)));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
// everything that belongs to Andhra Pradesh sits in apG, which is lifted out of India (see apOff)
const apG=new THREE.Group();scene.add(apG);
const RISE0=IN*.22,RISE1=IN*.68;                     // AP rises while the state borders are on screen
const apRise=t=>sm((t-RISE0)/(RISE1-RISE0));
const apOff=t=>-(LIFT-.1)*(1-apRise(t));
const slabShape=toShape(POLY);
const slabG=new THREE.ExtrudeGeometry(slabShape,{depth:.5+LIFT,bevelEnabled:true,bevelThickness:.1,bevelSize:.1,bevelSegments:2,curveSegments:2});slabG.rotateX(-Math.PI/2);
const slab=new THREE.Mesh(slabG,[topMat,new THREE.MeshBasicMaterial({color:0x6a4a22,fog:false,toneMapped:false})]);apG.add(slab);

// ---------- district blocks: the district being narrated rises above the Andhra Pradesh plateau ----------
const DL=1.5;                       // height of a risen district above Andhra Pradesh
const SLAB_TOP=.6+LIFT;
const distRings=(()=>{ // trace each district's outline from the id raster (interior kept on one side of every edge)
 const W=TX+1,E=Array.from({length:28},()=>new Map());
 const add=(id,a,b)=>{const m=E[id];if(!m.has(a))m.set(a,[]);m.get(a).push(b);};
 for(let j=0;j<TZ;j++)for(let i=0;i<TX;i++){const v=idIdx[j*TX+i];if(v>27)continue;
  const nb=(a,b)=>a<0||b<0||a>=TX||b>=TZ||idIdx[b*TX+a]!==v;
  if(nb(i,j-1))add(v,j*W+i,j*W+i+1);
  if(nb(i+1,j))add(v,j*W+i+1,(j+1)*W+i+1);
  if(nb(i,j+1))add(v,(j+1)*W+i+1,(j+1)*W+i);
  if(nb(i-1,j))add(v,(j+1)*W+i,j*W+i);}
 const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
 const dp=(pts,eps)=>{const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];
  while(st.length){const [a,b]=st.pop();let md=0,mi=-1;const A=pts[a],B=pts[b],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1e-9;
   for(let k=a+1;k<b;k++){const d=Math.abs((pts[k][0]-A[0])*dy-(pts[k][1]-A[1])*dx)/L;if(d>md){md=d;mi=k;}}
   if(md>eps&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b]);}}
  return pts.filter((_,k)=>keep[k]);};
 return E.map(m=>{const rings=[];
  while(m.size){const a0=m.keys().next().value;let a=a0;const pts=[];
   for(;;){const nx=m.get(a);if(!nx)break;const b=nx.pop();if(!nx.length)m.delete(a);pts.push([a%W,(a/W)|0]);a=b;if(a===a0)break;}
   if(pts.length>=8){const h=pts.length>>1;const r=[...dp(pts.slice(0,h+1),1.1),...dp(pts.slice(h).concat([pts[0]]),1.1).slice(1,-1)];if(r.length>=3&&Math.abs(area(r))>6)rings.push(r);}}
  if(!rings.length)return{outer:[],holes:[]};
  const big=rings.reduce((a,r)=>Math.abs(area(r))>Math.abs(area(a))?r:a),sg=Math.sign(area(big));
  return{outer:rings.filter(r=>Math.sign(area(r))===sg),holes:rings.filter(r=>Math.sign(area(r))!==sg)};});})();
const wpt=([i,j])=>new THREE.Vector2(bb.x0+i/TX*sx,-(bb.z0+j/TZ*sz));   // raster -> shape coords (x,-z)
const inRing=(p,r)=>{let c=false;for(let i=0,k=r.length-1;i<r.length;k=i++)if((r[i].y>p.y)!==(r[k].y>p.y)&&p.x<(r[k].x-r[i].x)*(p.y-r[i].y)/(r[k].y-r[i].y)+r[i].x)c=!c;return c;};
const distSide=new THREE.MeshBasicMaterial({color:0xb98a2e,fog:false,toneMapped:false});
const distMesh=distRings.map(d=>{const g=new THREE.Group();
 const outs=d.outer.map(r=>r.map(wpt)),holes=d.holes.map(r=>r.map(wpt));
 outs.forEach(o=>{const sh=new THREE.Shape(o);holes.forEach(h=>{if(inRing(h[0],o))sh.holes.push(new THREE.Path(h));});
  const geo=new THREE.ExtrudeGeometry(sh,{depth:DL,bevelEnabled:false,curveSegments:1});geo.rotateX(-Math.PI/2);g.add(new THREE.Mesh(geo,[topMat,distSide]));});
 g.visible=false;apG.add(g);return g;});
// 0..1 rise of district i at time t: up when its narration starts, back down as the next one begins
const distRise=(i,t)=>{const s=SN[5+i];return sm((t-s.t0)/.9)*(1-sm((t-(s.t1-.4))/.7));};
const GY=.72+LIFT;
const apRimPts=POLY.map(([lo,la])=>{const v=P(lo,la);return new THREE.Vector3(v.x,.66+LIFT,v.z);});
const apRim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(apRimPts),new THREE.LineBasicMaterial({color:0xffd24a,fog:false}));apG.add(apRim);
const apShadow=new THREE.Mesh((()=>{const g=new THREE.ShapeGeometry(slabShape);g.rotateX(-Math.PI/2);return g;})(),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.4,depthWrite:false,fog:false}));apShadow.position.set(1.4,.64,1.4);scene.add(apShadow);
// ghats hills (instanced), rivers
{const geo=new THREE.ConeGeometry(.55,1,6),im=new THREE.InstancedMesh(geo,M(0xffffff,{roughness:.95,flatShading:true}),700);let n=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),col=new THREE.Color();
 const R=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647;})(7);
 const lines=[ghats,nalla];for(let k=0;k<700;k++){const pl=lines[k%2],i=Math.floor(R()*(pl.length-1)),t=R(),a=pl[i],b=pl[i+1];const x=lerp(a.x,b.x,t)+(R()-.5)*7,z=lerp(a.z,b.z,t)+(R()-.5)*7;
  if(!inside(x,z,POLY))continue;const h=.25+R()*.55;m4.compose(new THREE.Vector3(x,GY+h/2-.02,z),q.setFromEuler(new THREE.Euler(0,R()*6,0)),new THREE.Vector3(.45+R()*.5,h,.45+R()*.5));im.setMatrixAt(n,m4);im.setColorAt(n,col.setHSL(.28+R()*.06,.35,.2+R()*.12));n++;}
 im.count=n;apG.add(im);}
const river=(pts,w=.16)=>{const c=new THREE.CatmullRomCurve3(pts.map(a=>{const v=P(...a);v.y=GY+.03;return v;}));const m=new THREE.Mesh(new THREE.TubeGeometry(c,60,w,6),M(0x3a9ac4,{roughness:.05,clearcoat:1}));m.scale.y=.35;m.position.y=-.02;apG.add(m);};
river([[81.4,17.95],[81.6,17.5],[81.75,17.2],[81.78,17.0],[82.0,16.75],[82.3,16.62]]);
river([[79.3,16.45],[79.7,16.55],[80.1,16.52],[80.6,16.52],[80.95,16.3],[81.0,15.95],[80.9,15.85]]);
river([[78.3,15.95],[78.9,15.8],[79.4,15.5],[79.9,15.1]],.1);

// clouds
const cloudTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
const clouds=[];for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:.3,depthWrite:false,fog:false}));s.scale.set(26+(i%4)*7,14,1);s.userData={x:(i*37%160)-90,z:(i*53%120)-60,y:24+(i%3)*4};scene.add(s);clouds.push(s);}

// ---------- places / models ----------
const OFFS={1:[[0,0]],2:[[-1.5,.5],[1.5,-.5]],3:[[-1.7,.8],[1.7,.8],[0,-1.5]],4:[[-1.7,1.1],[1.7,1.1],[-1.7,-1.2],[1.7,-1.2]]};
const segs=[];
DS.forEach((d,di)=>{const s=SN[5+di],dur=s.t1-s.t0,c=cpos[di],n=d.places.length;
 d.places.forEach((p,pi)=>{const o=OFFS[n][pi];let x=c.x+o[0],z=c.z+o[1];let k=0;while(!inside(x,z,POLY)&&k++<40){x=lerp(x,c.x,.12);z=lerp(z,c.z,.12);}
  const t0=pi===0?s.t0:s.t0+Math.max(0,p.frac*dur-.3);
  const pos=new THREE.Vector3(x,GY,z);
  const im=new Image();im.src=p.img;const seg={di,pi,t0,t1:0,pos,im,te:p.te,h:p.type};segs.push(seg);});});
segs.forEach((s,i)=>{s.t1=i<segs.length-1?segs[i+1].t0:SN[33].t0;});
// pins (sentence 3): flat glowing markers
const pins=cpos.map((v,i)=>{const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.RingGeometry(.18,.3,28),new THREE.MeshBasicMaterial({color:0xff9a2e,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
 const dot=new THREE.Mesh(new THREE.CircleGeometry(.14,20),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));dot.rotation.x=-Math.PI/2;dot.position.y=.05;g.add(dot);
 g.position.set(v.x,GY,v.z);g.visible=false;scene.add(g);return g;});

// ---------- camera keys ----------
const keys=[];
const K=(ta,look,d,h,a,drift,vo=0,di=-1,tr=1.3)=>keys.push({ta,look,d,h,a,dr:drift,vo,di,tr});
const S=i=>SN[i].t0;
const INDIA_LOOK=P(80.4,22.3);
const ZS=IN+.3,ZE=S(1)+.2;                        // zoom window
K(0,INDIA_LOOK,90,780,0,.012);                    // whole of India
K(Math.max(.5,ZS-.2),INDIA_LOOK.clone().lerp(CEN,.4),90,600,.05,.012,0,-1,Math.max(.4,ZS-.2));  // slow push-in while the intro plays
// straight (top-down, north-up, no orbit) camera for everything about Andhra Pradesh
K(ZE,CEN.clone(),2,122,0,0,0,-1,ZE-ZS);            // zoom into Andhra Pradesh
K(S(2)+.2,CEN.clone(),2,118,0,0);K(S(3)+.2,CEN.clone(),2,122,0,0);K(S(4)+.2,CEN.clone(),2,118,0,0);
DS.forEach((d,i)=>K(S(5+i)+.55,cpos[i].clone(),1.5,22,0,0,.13,i));
K(S(33),CEN.clone(),2,124,0,0);K(S(34),CEN.clone(),2,122,0,0);K(S(35),CEN.clone(),2,124,0,0);
K(S(36),CEN.clone(),2,130,0,0);K(S(37),CEN.clone(),2,130,0,0);K(S(38),CEN.clone(),2,132,0,0);
function keyLook(k,t){if(k.di<0)return k.look;const p=segs.filter(s=>s.di===k.di);let cur=p[0],prev=null;for(let i=0;i<p.length;i++){if(t>=p[i].t0)cur=p[i],prev=p[i-1]||null;}
 const u=sm((t-cur.t0)/.9);const base=cpos[k.di].clone();const a=prev?prev.pos:cur.pos;const target=prev?a.clone().lerp(cur.pos,u):cur.pos;return base.lerp(target,.7).add(new THREE.Vector3(0,.5+LIFT+DL*distRise(k.di,t),0));}
const keyPos=(k,t)=>{const l=keyLook(k,t),an=k.a+k.dr*(t-k.ta);return{look:l,pos:l.clone().add(new THREE.Vector3(Math.sin(an)*k.d,k.h,Math.cos(an)*k.d))};};
let curVO=0;
function placeCamera(t){let i=0;for(let n=0;n<keys.length;n++){if(t>=keys[n].ta-keys[n].tr)i=n;}
 const k=keys[i];let st=keyPos(k,t),vo=k.vo;
 if(i>0){const u=sm((t-(k.ta-k.tr))/k.tr);if(u<1){const p=keyPos(keys[i-1],t);const arc=clamp(p.look.distanceTo(st.look)*.25,0,16)*Math.sin(Math.PI*u);st={pos:p.pos.lerp(st.pos,u).add(new THREE.Vector3(0,arc,0)),look:p.look.lerp(st.look,u)};vo=lerp(keys[i-1].vo,k.vo,u);}}
 const dx=Math.sin(t*.7)*.04,dy=Math.cos(t*.9)*.03;
 cam.position.copy(st.pos).add(new THREE.Vector3(dx,dy,0));cam.lookAt(st.look);cam.updateMatrixWorld();
 cam.aspect=W/H;cam.updateProjectionMatrix();if(vo>.001)cam.setViewOffset(W,H,0,Math.round(vo*H),W,H);else cam.clearViewOffset();}

// ---------- state at time t ----------
function sentenceAt(t){let r=0;for(let i=0;i<SN.length;i++)if(t>=SN[i].t0-.05)r=i;return r;}
function updateScene(t){
 const ind=1-sm((t-ZS)/(ZE-ZS)),fk=lerp(1,4.2,ind);scene.fog.near=170*fk;scene.fog.far=560*fk;seaMat.uniforms.uK.value=fk;
 seaMat.uniforms.uTime.value=t;topMat.uniforms.uTime.value=t;
 apG.position.y=apOff(t);apShadow.material.opacity=.4*apRise(t);
 distMesh.forEach((g,i)=>{const r=distRise(i,t);g.visible=r>.003;g.scale.y=Math.max(r,.001);g.position.y=SLAB_TOP-.02;});
 const si=sentenceAt(t),s=SN[si];
 // map colouring
 let act=28,cur=-1;
 if(si<4)act=28;else if(si===4)act=lerp(28,0,sm((t-s.t0-1)/1.5)),act=t-s.t0>2.5?0:act;
 if(s.kind==='district'){act=s.di+1;cur=s.di;}else if(si>4&&s.kind==='intro')act=0;
 if(s.kind==='outro'){act=28;if(si===33)cur=((t-s.t0)/(s.t1-s.t0)*30)|0;}
 if(si===1)cur=Math.floor((t-s.t0)/(s.t1-s.t0)*28);
 topMat.uniforms.uFocus.value=s.kind==='district'?1:0;topMat.uniforms.uAct.value=act;topMat.uniforms.uCur.value=cur>27?-1:cur;
 pins.forEach((p,i)=>{const t0=S(3)+i*(SN[3].t1-SN[3].t0)/30,u=(t-t0)/.5;p.visible=u>0&&t<S(33)+8;p.scale.setScalar(Math.max(.001,backOut(u))*(si<33?2.4:1.4));p.position.y=GY+apG.position.y+DL*distRise(i,t);p.children[0].material.opacity=.6+.35*Math.sin(t*4+i);});
 clouds.forEach(c=>{const u=c.userData;c.position.set(((u.x+t*.8+100)%200)-100,u.y,u.z);});
}

// ---------- overlay ----------
const out=document.createElement('canvas');const ctx=out.getContext('2d');
const FT="600 SZpx NST, NSTL, sans-serif";const f=s=>FT.replace('SZ',s);
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
function pill(c,x,y,txt,sz,dot,al=1){c.save();c.globalAlpha=al;c.font=f(sz);const w=c.measureText(txt).width+sz*1.9;const maxw=1000;let sc=w>maxw?maxw/w:1;c.translate(x,y);c.scale(sc,sc);
 rr(c,-w/2,-sz*.95,w,sz*1.9,sz*.95);c.fillStyle='rgba(14,18,26,.82)';c.fill();c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;c.stroke();
 c.beginPath();c.arc(-w/2+sz*.8,0,sz*.2,0,6.283);c.fillStyle=dot;c.fill();c.fillStyle='#fff';c.textBaseline='middle';c.textAlign='left';c.fillText(txt,-w/2+sz*1.2,sz*.04);c.restore();}
function cover(c,im,x,y,w,h,zoom=1){if(!im.naturalWidth)return;const ir=im.naturalWidth/im.naturalHeight,r=w/h;let sw,sh;if(ir>r){sh=im.naturalHeight/zoom;sw=sh*r;}else{sw=im.naturalWidth/zoom;sh=sw/r;}
 c.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,x,y,w,h);}
function card(c,sg,t,alpha,slide,seed){c.save();const x=90,w=900,h=540,y=1120+(1-slide)*80;c.globalAlpha=alpha;c.translate(540,y+h/2);c.rotate((1-slide)*.03*(seed%2?1:-1));c.translate(-540,-(y+h/2));
 c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=40;c.shadowOffsetY=14;rr(c,x-8,y-8,w+16,h+16,34);c.fillStyle='#fff';c.fill();c.shadowColor='transparent';
 c.save();rr(c,x,y,w,h,28);c.clip();cover(c,sg.im,x,y,w,h,1+.07*clamp((t-sg.t0)/Math.max(.5,sg.t1-sg.t0)));c.restore();c.restore();}
const NOISE=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}g.putImageData(d,0,0);return c;})();
const IM=segs.map(s=>s.im);
// India inset (stays on screen while Andhra Pradesh is explained)
const IPX=8,iPath=(rings)=>{const p=new Path2D();rings.forEach(r=>{r.forEach(([lo,la],i)=>{const x=(lo-68)*IPX,y=(37.2-la)*IPX;i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();});return p;};
const indiaPath=iPath(INDIA.union),apPath=iPath(INDIA.states.find(x=>x.ap).rings);
function inset(c,t,s){const al=sm((t-(ZE-.3))/.6)*(1-sm((t-(LEN-1.2))/.6));if(al<=.01)return;
 c.save();c.globalAlpha=al;c.translate(46,250);rr(c,-16,-16,268,292,26);c.fillStyle='rgba(12,16,24,.78)';c.fill();c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=2;c.stroke();
 c.fillStyle='#d8cba0';c.fill(indiaPath);c.fillStyle='#ffb938';c.fill(apPath);c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke(apPath);
 if(s.kind==='district'){const [lo,la]=MAP.cen[s.di],x=(lo-68)*IPX,y=(37.2-la)*IPX,r=7+3*Math.sin(t*6);c.beginPath();c.arc(x,y,r,0,6.283);c.fillStyle='#ff3b30';c.fill();c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke();}
 c.textAlign='center';c.textBaseline='middle';c.font=f(26);c.fillStyle='#fff';c.fillText('భారతదేశం',118,262);c.restore();}
// state-name labels shown on the India map before the zoom
const STL=INDIA.states.filter(st=>st.rings.length).map(st=>{let best=null,ba=0;st.rings.forEach(r=>{let a=0,cx=0,cy=0;for(let i=0;i<r.length;i++){const [x0,y0]=r[i],[x1,y1]=r[(i+1)%r.length],w=x0*y1-x1*y0;a+=w;cx+=(x0+x1)*w;cy+=(y0+y1)*w;}a/=2;if(Math.abs(a)>Math.abs(ba)){ba=a;best=[cx/(6*a),cy/(6*a)];}});
 return{n:st.n,ap:st.ap,area:Math.abs(ba),v:best?P(best[0],best[1]).add(new THREE.Vector3(0,.7,0)):null};}).filter(o=>o.v&&(o.area>2.2||o.ap));
let showTags=true;
const proj=(v)=>{const p=v.clone().project(cam);return{x:(p.x*.5+.5)*1080,y:(-p.y*.5+.5)*1920};};
function overlay(t,frame){const c=ctx;c.setTransform(out.width/1080,0,0,out.height/1920,0,0);
 c.drawImage(gl,0,0,1080,1920);
 // vignette
 const vg=c.createRadialGradient(540,960,500,540,960,1250);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.38)');c.fillStyle=vg;c.fillRect(0,0,1080,1920);
 const si=sentenceAt(t),s=SN[si];c.textBaseline='middle';c.textAlign='center';
 const num=(a,b,u)=>Math.round(lerp(a,b,sm(u)));
 let barVal=0,barMax=28,label='జిల్లాలు';
 if(showTags){
 if(si===0){const a=sm((t-s.t0)/.8);c.globalAlpha=a;c.fillStyle='#fff';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=30;c.font=f(120);c.fillText('ఆంధ్రప్రదేశ్',540,330);c.font=f(70);c.fillStyle='#ffd27a';c.fillText('28 జిల్లాలు',540,450);c.shadowBlur=0;c.globalAlpha=1;barVal=num(0,28,(t-s.t0)/(s.t1-s.t0));}
 if(t<ZE){const la=(1-sm((t-ZS)/(ZE-ZS)))*sm((t-.3)/.7);STL.forEach(o=>{const q=proj(o.v);if(q.x<30||q.x>1050)return;c.save();c.globalAlpha=la*(o.ap?1:.9);c.font=f(o.ap?34:21);c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(20,16,8,.85)';c.strokeText(o.n,q.x,q.y);c.fillStyle=o.ap?'#ffe27a':'#fff';c.fillText(o.n,q.x,q.y);c.restore();});}
 if(t<IN+1.6)pill(c,540,640,'భారతదేశం',64,'#ff9a2e',sm((t-.4)/.8)*(1-sm((t-(IN+.2))/1.0)));
 if(si>=1&&si<=3)barVal=si===3?num(0,28,(t-s.t0)/(s.t1-s.t0)):0;
 if(si===4)barVal=28;
 if(s.kind==='district'){barVal=s.di+1;const al=sm((t-s.t0)/.4)*(1-sm((t-s.t1)/.35+0));
  c.globalAlpha=1;pill(c,540,170,DS[s.di].pill+' జిల్లా',54,'#3ddc84',clamp(sm((t-s.t0+.1)/.4)));
  c.font=f(34);c.fillStyle='rgba(255,255,255,.85)';}
 if(s.kind==='district'||(si<33&&si>=5)){ const act=segs.find(g=>t>=g.t0&&t<g.t1);const prev=act?segs[segs.indexOf(act)-1]:null;
  if(act){const u=sm((t-act.t0)/.5);if(prev&&u<1)card(c,prev,t,1-u,1,prev.pi);card(c,act,t,u,u,act.pi);
   const v=proj(act.pos.clone().add(new THREE.Vector3(0,1.9+DL*distRise(act.di,t),0)));const px=clamp(v.x,250,830),py=clamp(v.y-70,320,1050);
   c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=3;c.beginPath();c.moveTo(px,py+30);c.lineTo(clamp(v.x,60,1020),clamp(v.y+10,330,1100));c.stroke();c.beginPath();c.arc(clamp(v.x,60,1020),clamp(v.y+10,330,1100),9,0,6.283);c.fillStyle='#ffa233';c.fill();
   pill(c,px,py,act.te,46,'#ffa233',u);}}
 if(s.kind==='outro'){barVal=28;const o=si-33;
  if(o<=2){[[1,1400,1],[-1,1650,2.2]].forEach(([dir,y,sp],ri)=>{for(let k=-1;k<7;k++){const cw=330;const x=(k*cw)-((t*620*dir)%cw+cw)%cw;
    const ii=((Math.floor((t*620*dir)/cw)+k)%IM.length+IM.length+ri*30)%IM.length;c.save();c.globalAlpha=.95*sm((t-S(33))/.6);rr(c,x+10,y-110,cw-20,220,22);c.clip();cover(c,IM[ii],x+10,y-110,cw-20,220);c.restore();}});}
  if(o===3||o===4){const bt=1+.1*Math.sin(t*8);c.save();c.translate(540,1300);c.scale(bt*sm((t-s.t0)/.5)*5,bt*sm((t-s.t0)/.5)*5);c.beginPath();c.moveTo(0,25);c.bezierCurveTo(-40,-5,-30,-40,0,-18);c.bezierCurveTo(30,-40,40,-5,0,25);c.fillStyle='#ff3b5c';c.fill();c.restore();
   if(o===4)pill(c,540,1470,'లైక్ చేయండి',56,'#ff3b5c',sm((t-s.t0)/.5));}
  if(o===5){const a=sm((t-s.t0)/.5);pill(c,540,1010,'మీ జిల్లా పేరు కామెంట్ చేయండి',48,'#3ddc84',a);
   c.fillStyle='rgba(10,14,22,.8)';rr(c,40,1090,1000,630,36);c.fill();c.textAlign='center';DS.forEach((d,i)=>{const col=i%3,row=(i/3)|0,x=200+col*340,y=1150+row*58;c.globalAlpha=sm((t-s.t0-.2-i*.04)/.3)*(.75+.25*Math.sin(t*3+i));c.font=f(30);c.fillStyle=i%2?'#ffd27a':'#fff';c.fillText(d.name,x,y,320);});c.globalAlpha=1;}}
 inset(c,t,s);
 // value bar
 const x=60,y=1740,w=960,h=100;c.globalAlpha=1;rr(c,x,y,w,h,30);c.fillStyle='rgba(12,16,24,.85)';c.fill();c.textAlign='left';c.font=f(38);c.fillStyle='#fff';c.fillText(label,x+36,y+34);
 c.textAlign='right';c.font=f(44);c.fillStyle='#ffd27a';c.fillText(barVal+' / 28',x+w-36,y+34);
 rr(c,x+36,y+66,w-72,16,8);c.fillStyle='rgba(255,255,255,.15)';c.fill();const fr=clamp(barVal/28);if(fr>0){const gr=c.createLinearGradient(x+36,0,x+w-36,0);gr.addColorStop(0,'#3ddc84');gr.addColorStop(1,'#ffb347');rr(c,x+36,y+66,Math.max(16,(w-72)*fr),16,8);c.fillStyle=gr;c.fill();}
 }
 // grain + fades
 c.globalAlpha=.035;c.globalCompositeOperation='overlay';const ox=(frame*37)%256,oy=(frame*91)%256;c.drawImage(NOISE,ox,oy,256,256,0,0,1080,1920);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 const fade=Math.max(1-clamp(t/.5),clamp((t-(LEN-.8))/.8));if(fade>0){c.fillStyle=`rgba(0,0,0,${fade})`;c.fillRect(0,0,1080,1920);}
}
function renderAt(t){t=clamp(t,0,LEN);updateScene(t);placeCamera(t);renderer.render(scene,cam);overlay(t,Math.round(t*FPS));}

// ---------- player ----------
function setSize(w,h){W=w;H=h;renderer.setPixelRatio(1);renderer.setSize(w,h,false);out.width=w;out.height=h;}
const q=new URLSearchParams(location.search);setSize(...({'720':[720,1280],'2160':[2160,3840]}[q.get('q')]||[1080,1920]));
async function init(){
 const ff=[new FontFace('NST','url(data:font/woff2;base64,'+DATA.fontTe+')',{weight:'600'}),new FontFace('NSTL','url(data:font/woff2;base64,'+DATA.fontLa+')',{weight:'600'})];
 for(const x of ff){await x.load();document.fonts.add(x);}await document.fonts.load('600 40px NST');await document.fonts.load('600 40px NSTL');
 await Promise.all(IM.map(i=>i.decode().catch(()=>{})));
 document.getElementById('stage').appendChild(out);buildUI();renderAt(0);window.__ready=true;}
window.__len=LEN;window.__intro=IN;window.__render=renderAt;window.__setSize=setSize;window.__setTags=v=>showTags=v;
let T=0,playing=false,speed=1,last=0,audio=null,audioSrc=null,audioCtx=null,audioDst=null;
const syncAudio=()=>{if(!audio)return;if(T<IN){audio.pause();audio.currentTime=0;}else{audio.currentTime=Math.min(T-IN,audio.duration||1e9);}};
const seek=v=>{T=clamp(v,0,LEN);syncAudio();if(playing&&audio&&T>=IN)audio.play().catch(()=>{});};
function buildUI(){
 const $=id=>document.getElementById(id);const sc=$('scrub'),tl=$('time'),pl=$('play'),panel=$('script');
 SN.forEach((s,i)=>{const d=document.createElement('p');d.textContent=s.te;d.id='s'+i;panel.appendChild(d);});
 pl.onclick=()=>{playing=!playing;if(playing&&T>=LEN)seek(0);pl.textContent=playing?'⏸':'▶';last=performance.now();if(audio){if(playing){syncAudio();if(T>=IN)audio.play().catch(()=>{});}else audio.pause();}};
 sc.max=LEN;sc.step=1/FPS;sc.oninput=()=>seek(+sc.value);
 $('speed').onchange=e=>{speed=+e.target.value;if(audio)audio.playbackRate=speed;};
 $('quality').onchange=e=>{const v=e.target.value;({'720':()=>setSize(720,1280),'1080':()=>setSize(1080,1920),'2160':()=>setSize(2160,3840)})[v]();};
 $('tags').onchange=e=>showTags=e.target.checked;
 $('fs').onclick=()=>$('stage').requestFullscreen&&$('stage').requestFullscreen();
 $('dl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([SN.map(s=>s.te).join('\n\n')],{type:'text/plain'}));a.download='voiceover_script_te.txt';a.click();};
 if(DATA.voice){audio=new Audio(DATA.voice);}   // voice-over embedded by build_data.py (assets/audio/voice.mp3)
 $('aud').onchange=e=>{const f=e.target.files[0];if(f){if(audio)audio.pause();audio=new Audio(URL.createObjectURL(f));audioSrc=null;syncAudio();}};
 $('rec').onclick=async()=>{const st=out.captureStream(FPS);if(audio){if(!audioSrc){audioCtx=audioCtx||new AudioContext();audioSrc=audioCtx.createMediaElementSource(audio);audioDst=audioCtx.createMediaStreamDestination();audioSrc.connect(audioDst);audioSrc.connect(audioCtx.destination);}if(audioCtx.state==='suspended')await audioCtx.resume();audioDst.stream.getAudioTracks().forEach(t=>st.addTrack(t));}
  const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));const mr=new MediaRecorder(st,mime?{mimeType:mime,videoBitsPerSecond:40e6}:{videoBitsPerSecond:40e6});const ch=[];mr.ondataavailable=e=>ch.push(e.data);
  mr.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(ch,{type:'video/webm'}));a.download='andhra_pradesh.webm';a.click();playing=false;pl.textContent='▶';};
  seek(0);mr.start();playing=true;speed=1;last=performance.now();const chk=setInterval(()=>{if(T>=LEN-.05){clearInterval(chk);mr.stop();if(audio)audio.pause();}},200);};
 $('png').onclick=async()=>{if(!window.showDirectoryPicker){alert('Use Chrome or Edge');return;}const dir=await showDirectoryPicker();const n=Math.round(LEN*FPS);const st=$('status');
  for(let i=0;i<n;i++){renderAt(i/FPS);const b=await new Promise(r=>out.toBlob(r,'image/png'));const fh=await dir.getFileHandle('frame_'+String(i+1).padStart(4,'0')+'.png',{create:true});const w=await fh.createWritable();await w.write(b);await w.close();st.textContent='frame '+(i+1)+'/'+n;}
  st.textContent='Done. Run: ffmpeg -framerate 30 -i frame_%04d.png -i voice.mp3 -c:v libx264 -crf 14 -pix_fmt yuv420p -c:a aac -shortest out.mp4';};
 window.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('select,input[type=file],input[type=text]'))return;if(e.code==='Space'){e.preventDefault();pl.click();}if(e.code==='ArrowRight')seek(T+2);if(e.code==='ArrowLeft')seek(T-2);});
 let lastS=-1;function loop(now){requestAnimationFrame(loop);if(playing){T+=(now-last)/1000*speed;last=now;if(audio&&playing&&audio.paused&&!audio.ended&&T>=IN&&T<LEN){audio.currentTime=Math.min(T-IN,audio.duration||1e9);audio.play().catch(()=>{});}
  if(audio&&speed===1&&!audio.paused)T=audio.currentTime+IN;if(T>=LEN){T=LEN;playing=false;pl.textContent='▶';}}
  renderAt(T);sc.value=T;tl.textContent=T.toFixed(1)+' / '+LEN+' s';const si=sentenceAt(T);if(si!==lastS){lastS=si;document.querySelectorAll('#script p').forEach(p=>p.classList.remove('on'));const e=$('s'+si);e.classList.add('on');e.scrollIntoView({block:'center'});}}
 requestAnimationFrame(loop);}
init();
