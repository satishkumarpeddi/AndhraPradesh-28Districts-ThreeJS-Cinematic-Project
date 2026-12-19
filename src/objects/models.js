import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.65,metalness:0,...o});
const rb=(w,h,d,r=.03)=>new RoundedBoxGeometry(w,h,d,2,Math.max(.002,Math.min(r,w/2-.001,h/2-.001,d/2-.001)));
const cyl=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,s);
const mk=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o;};
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const mats={
 stone:M(0xb89f7c,{roughness:.85}),dark:M(0x4b4036,{roughness:.9}),cream:M(0xeadcc0,{roughness:.7}),
 gold:M(0xe0b040,{metalness:1,roughness:.3}),red:M(0xb5412e,{roughness:.6}),green:M(0x3f7a38,{roughness:.8}),
 leaf:M(0x2f8a3a,{roughness:.7,side:THREE.DoubleSide}),trunk:M(0x6b4a2c,{roughness:.9}),sand:M(0xe6cf98,{roughness:.95}),
 water:M(0x2a86a8,{roughness:.08,metalness:.1,clearcoat:1}),rock:M(0x8a7766,{roughness:.95}),white:M(0xf4f1ea,{roughness:.55,clearcoat:.2}),
 grass:M(0x58963a,{roughness:.9}),
};
const foamMat=()=>new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false});
const stripeTex=(()=>{const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d');g.fillStyle='#bfe9f5';g.fillRect(0,0,16,128);
 for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,255,'+(.4+.5*((i*37)%10)/10)+')';g.fillRect((i*5)%14,(i*29)%110,2+(i%3),12+(i*7)%30);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;})();

function palm(h=.9,seed=1){const g=new THREE.Group(),r=rng(seed);
 const tr=mk(cyl(.03,.05,h,6),mats.trunk,0,h/2,0);tr.rotation.z=.12;g.add(tr);
 const top=new THREE.Group();top.position.set(-.05,h,0);g.add(top);
 for(let i=0;i<8;i++){const f=mk(new THREE.ConeGeometry(.07,.55,4),mats.leaf);f.scale.set(1,1,.25);f.geometry.translate(0,.27,0);
  const p=new THREE.Group();p.rotation.y=i/8*6.283;f.rotation.z=-1.25-r()*.2;p.add(f);top.add(p);}
 g.userData.anim=t=>{top.rotation.z=Math.sin(t*1.6+seed)*.05;};return g;}
function tree(h=.5,seed=1,col=0x2f7d34){const r=rng(seed),g=new THREE.Group();
 g.add(mk(cyl(.025,.04,h*.5,5),mats.trunk,0,h*.25,0));
 const c=mk(new THREE.IcosahedronGeometry(h*.35,1),M(new THREE.Color(col).offsetHSL(r()*.04,0,(r()-.5)*.08),{roughness:.85}),0,h*.65,0);c.scale.y=1.15;g.add(c);return g;}
function hill(r,h,col,seed=1){const R=rng(seed),g=new THREE.ConeGeometry(r,h,10,3);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const j=(R()-.5)*r*.18;p.setX(i,p.getX(i)+j);p.setZ(i,p.getZ(i)+(R()-.5)*r*.18);}g.computeVertexNormals();return mk(g,M(col,{roughness:.95,flatShading:true}),0,h/2,0);}
function trees(g,n,rad,seed,hh=.45,cx=0,cz=0,y=0){const r=rng(seed);for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r())*rad,t=tree(hh*(.7+r()*.6),seed+i);t.position.set(cx+Math.cos(a)*d,y,cz+Math.sin(a)*d);g.add(t);}}
function gopuram(tiers,w,col,band){const g=new THREE.Group();g.add(mk(rb(w*1.5,.1,w*1.5,.02),mats.stone,0,.05,0));
 for(let i=0;i<tiers;i++){const ww=w*(1-i*.13),y=.1+i*.2;g.add(mk(rb(ww,.17,ww*.8,.02),M(col,{roughness:.7}),0,y+.09,0));g.add(mk(rb(ww*1.04,.03,ww*.84,.01),M(band,{roughness:.5}),0,y+.19,0));
  for(let k=-1;k<=1;k+=2)g.add(mk(rb(ww*.12,.1,.04,.01),mats.dark,k*ww*.25,y+.1,ww*.4+.01));}
 const ty=.1+tiers*.2;g.add(mk(cyl(.07,.09,.1,10),mats.gold,0,ty+.05,0));g.add(mk(new THREE.SphereGeometry(.07,10,8),mats.gold,0,ty+.14,0));g.add(mk(cyl(.008,.008,.2,5),mats.gold,0,ty+.28,0));return g;}
function fortG(sc=1,col=0xb59a75){const g=new THREE.Group(),m=M(col,{roughness:.9});const s=1.0;
 [[0,-s],[0,s],[-s,0],[s,0]].forEach(([x,z],i)=>{const w=mk(rb(i<2?2*s:.14,.5,i<2?.14:2*s,.02),m,x,.25,z);g.add(w);
  for(let k=-5;k<=5;k++){const c=mk(rb(.1,.07,.16,.01),m,x+(i<2?k*.18:0),.54,z+(i<2?0:k*.18));if(i>=2)c.rotation.y=Math.PI/2;g.add(c);}});
 [[-s,-s],[s,-s],[-s,s],[s,s]].forEach(([x,z])=>{g.add(mk(cyl(.17,.2,.75,12),m,x,.37,z));g.add(mk(cyl(.2,.17,.06,12),m,x,.77,z));g.add(mk(new THREE.ConeGeometry(.16,.2,12),mats.red,x,.9,z));});
 g.add(mk(rb(.5,.5,.2,.03),m,0,.25,s+.02));g.add(mk(new THREE.CircleGeometry(.12,12),mats.dark,0,.2,s+.13));
 g.add(mk(rb(.7,.75,.7,.04),m,0,.37,-.1));g.add(mk(new THREE.SphereGeometry(.2,12,8,0,6.283,0,1.57),mats.cream,0,.75,-.1));
 g.add(mk(cyl(.02,.02,.4,4),mats.dark,.3,1,-.1));const fl=mk(new THREE.PlaneGeometry(.22,.12),M(0xff7a1a,{side:2,emissive:0xff6a10,emissiveIntensity:.3}),.41,1.14,-.1);g.add(fl);
 g.userData.anim=t=>{fl.rotation.y=Math.sin(t*3)*.3;};return g;}
function waterDisc(r,col=0x2a86a8){return mk(cyl(r,r,.05,40),M(col,{roughness:.06,clearcoat:1,metalness:.1}),0,.025,0);}
function ripples(g,r,n=3){const ms=[];for(let i=0;i<n;i++){const m=mk(new THREE.RingGeometry(.9,.95,40),foamMat());m.rotation.x=-1.5708;m.position.y=.06;g.add(m);ms.push(m);}
 return t=>ms.forEach((m,i)=>{const u=((t*.25+i/n)%1);m.scale.setScalar(r*(.15+u*.8));m.material.opacity=.5*(1-u);});}

const B={
temple(o={},seed=1){const c=[0xeadcc0,0xd9a35d,0xf1e8d6,0xc98c5a][seed%4],g=gopuram(5,.9,c,[0xb5412e,0x8d2f22,0xc9482b][seed%3]);
 g.add(mk(rb(1.1,.3,.5,.03),mats.cream,0,.25,.75));g.add(mk(rb(1.2,.05,.6,.02),mats.red,0,.42,.75));
 for(let i=-2;i<=2;i++)g.add(mk(cyl(.025,.025,.26,6),mats.stone,i*.22,.25,1.02));
 if(o.sun){const d=mk(cyl(.3,.3,.04,28),M(0xffb020,{emissive:0xff8a00,emissiveIntensity:.9,metalness:.8,roughness:.3}),0,1.45,0);d.rotation.x=1.5708;g.add(d);
  for(let i=0;i<12;i++){const r=mk(rb(.04,.2,.02,.005),mats.gold,Math.cos(i/12*6.283)*.42,1.45,Math.sin(i/12*6.283)*0.001);r.rotation.z=i/12*6.283-1.5708;r.position.y=1.45+Math.sin(i/12*6.283)*.42;r.position.x=Math.cos(i/12*6.283)*.42;g.add(r);}
  g.userData.anim=t=>{d.rotation.z=t*.8;};}
 g.scale.setScalar(1.15);return g;},
hilltemple(o,seed){const g=new THREE.Group();g.add(hill(1.3,1.6,0x5d8a4a,seed));const t=gopuram(4,.55,0xeadcc0,0xb5412e);t.position.y=1.5;t.scale.setScalar(.8);g.add(t);trees(g,10,1.0,seed,.4,0,0,.1);return g;},
fort(o,seed){const g=fortG(1,[0xb59a75,0x9c8a78,0xc3a47a][seed%3]);g.scale.setScalar(.85);return g;},
canyonfort(){const g=new THREE.Group();const m=mk(cyl(1.0,1.3,1.1,14),M(0xa5633d,{roughness:.95,flatShading:true}),0,.55,0);g.add(m);
 const r=mk(new THREE.TorusGeometry(1.35,.14,8,40),M(0x2f7f9a,{roughness:.1,clearcoat:1}),0,.08,0);r.rotation.x=1.5708;g.add(r);
 const f=fortG(1,0xc2926a);f.scale.setScalar(.52);f.position.y=1.1;g.add(f);return g;},
tower(){const g=new THREE.Group(),m=M(0xc3b090,{roughness:.9});g.add(mk(rb(1.8,.08,1.8,.02),mats.stone,0,.04,0));
 [[.42,.36,.5],[.38,.33,.5],[.34,.3,.4]].forEach(([a,b,h],i)=>{const y=.08+[0,.5,1.0][i];g.add(mk(cyl(a-.02,b+.04,h,18),m,0,y+h/2,0));
  for(let k=0;k<6;k++){const an=k/6*6.283;g.add(mk(rb(.07,.12,.03,.01),mats.dark,Math.cos(an)*(a-.0),y+h*.55,Math.sin(an)*(a-.0)));}});
 for(let k=0;k<14;k++){const an=k/14*6.283;const c=mk(rb(.07,.09,.07,.01),m,Math.cos(an)*.3,1.57,Math.sin(an)*.3);g.add(c);}
 g.add(mk(cyl(.3,.3,.04,16),m,0,1.5,0));g.scale.setScalar(1.15);return g;},
cave(o,seed){const g=new THREE.Group();const ge=new THREE.IcosahedronGeometry(1.1,2),p=ge.attributes.position,R=rng(seed+9);
 for(let i=0;i<p.count;i++){const k=1+(R()-.5)*.18;p.setXYZ(i,p.getX(i)*k,Math.max(p.getY(i),-.1)*k,p.getZ(i)*k);}ge.computeVertexNormals();
 const mh=mk(ge,M(0x8c7a68,{roughness:.95,flatShading:true}),0,.1,0);mh.scale.set(1.2,.85,1);g.add(mh);
 const e=mk(new THREE.CircleGeometry(.36,20),new THREE.MeshBasicMaterial({color:0x1a0f08}),0,.4,1.02);e.scale.y=1.25;g.add(e);
 const gl=mk(new THREE.TorusGeometry(.38,.045,8,24),M(0xff9a3a,{emissive:0xff8a2a,emissiveIntensity:.9}),0,.4,1.03);gl.scale.y=1.25;g.add(gl);
 trees(g,6,.7,seed,.35,0,-.2,.7);g.userData.anim=t=>{gl.material.emissiveIntensity=.7+.25*Math.sin(t*4);};return g;},
stupa(){const g=new THREE.Group();g.add(hill(1.3,.7,0x8a7a66,3));
 for(let i=0;i<3;i++)g.add(mk(cyl(.75-i*.1,.8-i*.1,.1,24),mats.cream,0,.75+i*.1,0));
 g.add(mk(new THREE.SphereGeometry(.55,24,12,0,6.283,0,1.571),mats.white,0,1.05,0));g.add(mk(rb(.2,.12,.2,.02),mats.cream,0,1.65,0));
 for(let i=0;i<3;i++)g.add(mk(cyl(.16-i*.04,.16-i*.04,.02,14),mats.gold,0,1.75+i*.06,0));g.add(mk(cyl(.01,.01,.3,4),mats.gold,0,1.9,0));return g;},
toys(){const g=new THREE.Group();g.add(mk(rb(1.8,.1,1.1,.03),M(0x9b6a3c,{roughness:.6}),0,.05,0));
 const cols=[0xd8352b,0xf2b61d,0x2f8f4e,0x2a6fd6,0xe0589a];const spin=[];
 for(let i=0;i<5;i++){const pts=[[0,0],[.12,0],[.17,.1],[.14,.2],[.06,.3],[.06,.36],[.1,.42],[.07,.5],[0,.52]].map(([x,y])=>new THREE.Vector2(x*(.8+i*.08),y*(1+i*.12)));
  const m=mk(new THREE.LatheGeometry(pts,24),M(cols[i],{roughness:.35,clearcoat:1}),-.7+i*.35,.1,i%2*.2-.1);g.add(m);spin.push(m);}
 g.userData.anim=t=>spin.forEach((m,i)=>m.rotation.y=t*(2+i));g.scale.setScalar(1.1);return g;},
banyan(o,seed){const g=new THREE.Group(),R=rng(5);g.add(mk(cyl(.2,.3,.9,10),mats.trunk,0,.45,0));
 for(let i=0;i<14;i++){const a=R()*6.283,d=.3+R()*.8,c=mk(new THREE.IcosahedronGeometry(.45+R()*.25,1),M(0x2f7a32+Math.floor(R()*20)*256,{roughness:.85}),Math.cos(a)*d,.95+R()*.35,Math.sin(a)*d);c.scale.y=.7;g.add(c);}
 for(let i=0;i<16;i++){const a=i/16*6.283,d=.5+R()*.7;g.add(mk(cyl(.012,.016,.9,4),mats.trunk,Math.cos(a)*d,.5,Math.sin(a)*d));}return g;},
hills(o,seed){const g=new THREE.Group(),c=[0x4e8a5a,0x3d7a4e,0x5b9560,0x467e52];[[ -.7,0,.9,1.3],[.6,.2,1,1.7],[0,-.6,.9,1.1],[1.2,.8,.7,.9],[-.9,.8,.7,.8]].forEach(([x,z,r,h],i)=>{const m=hill(r,h,c[i%4],seed+i);m.position.x=x;m.position.z=z;g.add(m);});
 const mist=mk(cyl(1.7,1.7,.05,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.25,depthWrite:false}),0,.35,0);g.add(mist);
 const rv=mk(new THREE.TorusGeometry(1.2,.1,6,30,4),mats.water,0,.06,0);rv.rotation.x=1.5708;g.add(rv);
 g.userData.anim=t=>{mist.position.y=.35+.04*Math.sin(t);};return g;},
valley(){const g=B.hills({},7);const m=g.children[g.children.length-1];
 for(let i=0;i<6;i++)g.add(mk(rb(1.5-i*.05,.015,.05,.005),M(0x1f5a2c),0,.05+.06*i,.6+i*.12));return g;},
forest(o,seed){const g=new THREE.Group();g.add(mk(cyl(1.5,1.55,.05,30),mats.grass,0,.025,0));trees(g,50,1.35,seed+3,.8,0,0,.05);return g;},
beach(o,seed){const g=new THREE.Group();g.add(mk(cyl(1.3,1.3,.06,32,1),mats.sand,0,.03,.4));
 const sea=mk(new THREE.CircleGeometry(1.5,32,0,3.1416),M(0x1d9fb8,{roughness:.1,clearcoat:1}),0,.04,-.55);sea.rotation.x=-1.5708;sea.rotation.z=3.1416;g.add(sea);
 const w=[];for(let i=0;i<3;i++){const a=mk(new THREE.RingGeometry(1.0,1.04,40,1,.15,2.85),foamMat());a.rotation.x=-1.5708;a.rotation.z=3.1416;a.position.y=.07;g.add(a);w.push(a);}
 [[-.5,.5],[.1,.8],[.6,.4]].forEach(([x,z],i)=>{const p=palm(.9+i*.1,seed+i);p.position.set(x,.05,z);g.add(p);});
 g.userData.anim=t=>{w.forEach((a,i)=>{const u=(t*.3+i/3)%1;a.position.z=-.55+u*.65;a.material.opacity=.7*(1-u);});g.children.forEach(c=>c.userData.anim&&c.userData.anim(t));};
 g.userData.sub=true;g.scale.setScalar(.95);return g;},
waterfall(){const g=new THREE.Group();[[0,.5,0,1.7,1.0,.7],[-.7,.4,.2,.8,.8,.6],[.7,.35,.2,.8,.7,.6]].forEach(([x,y,z,w,h,d])=>g.add(mk(rb(w,h,d,.06),M(0x5a4a3c,{roughness:.95}),x,y,z)));
 g.add(mk(rb(1.7,.12,.7,.05),mats.grass,0,1.04,0));const t=stripeTex.clone();t.needsUpdate=true;t.repeat.set(1,2);
 const f=mk(new THREE.PlaneGeometry(.45,1.0),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.92}),0,.55,.37);g.add(f);
 g.add(mk(cyl(.7,.7,.04,24),M(0x57c5dc,{roughness:.05,clearcoat:1}),0,.03,.75));const rp=ripples(g,.6);rp.y=0;
 const mi=[];for(let i=0;i<5;i++){const s=mk(new THREE.SphereGeometry(.15,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false}),0,.1,.6);g.add(s);mi.push(s);}
 trees(g,6,.5,4,.5,0,-.1,1.1);g.userData.anim=t2=>{t.offset.y=-t2*1.2;rp(t2);mi.forEach((s,i)=>{s.position.set((i-2)*.12,.15+.1*Math.sin(t2*1.5+i),.6);});};return g;},
lake(o,seed){const g=new THREE.Group();g.add(mk(cyl(1.5,1.55,.04,40),mats.sand,0,.02,0));g.add(mk(cyl(1.35,1.35,.06,40),M(0x3a8fae,{roughness:.05,clearcoat:1}),0,.04,0));
 const rp=ripples(g,1.3);for(let i=0;i<14;i++){const a=i/14*6.283+seed;g.add(mk(new THREE.ConeGeometry(.03,.35,4),mats.green,Math.cos(a)*1.3,.2,Math.sin(a)*1.3));}
 const bt=new THREE.Group();bt.add(mk(rb(.35,.07,.12,.03),mats.red,0,.1,0));g.add(bt);trees(g,5,.3,9,.5,-1.7,0.2,0);
 g.userData.anim=t=>{rp(t);bt.position.set(Math.cos(t*.4)*.7,0,Math.sin(t*.4)*.7);bt.rotation.y=-t*.4;};return g;},
birds(){const g=B.lake({},3);const bs=[];const R=rng(2);for(let i=0;i<8;i++){const b=new THREE.Group();b.add(mk(new THREE.SphereGeometry(.06,8,6),mats.white,0,0,0)).scale.z=1.8;const w1=mk(new THREE.PlaneGeometry(.2,.07),M(0xf0f0f0,{side:2}),.1,0,0),w2=mk(new THREE.PlaneGeometry(.2,.07),M(0xf0f0f0,{side:2}),-.1,0,0);b.add(w1,w2);b.userData={w1,w2,ph:R()*6,r:.4+R()*.9};g.add(b);bs.push(b);}
 const prev=g.userData.anim;g.userData.anim=t=>{prev(t);bs.forEach((b,i)=>{const a=t*.7+b.userData.ph;b.position.set(Math.cos(a)*b.userData.r*1.2,.8+.15*Math.sin(t*2+i),Math.sin(a)*b.userData.r*1.2);b.rotation.y=-a;b.userData.w1.rotation.z=Math.sin(t*10+i)*.7;b.userData.w2.rotation.z=-Math.sin(t*10+i)*.7;});};return g;},
backwater(){const g=new THREE.Group();g.add(mk(cyl(1.5,1.5,.05,30),mats.grass,0,.025,0));
 const cur=new THREE.CatmullRomCurve3([[-1.4,0,.6],[-.5,0,.1],[.3,0,.5],[1.4,0,-.1]].map(a=>new THREE.Vector3(...a)));
 const pts=cur.getPoints(30),pos=[],idx=[];pts.forEach((p,i)=>{const tg=cur.getTangent(i/30),nx=new THREE.Vector3(-tg.z,0,tg.x).multiplyScalar(.28);pos.push(p.x+nx.x,.07,p.z+nx.z,p.x-nx.x,.07,p.z-nx.z);if(i<30){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}});
 const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setIndex(idx);ge.computeVertexNormals();g.add(mk(ge,M(0x2a86a8,{roughness:.05,clearcoat:1,side:2})));
 [[-1,-.3],[-.5,-.4],[.1,-.2],[.8,-.5],[-.8,.6],[0,1.0],[.9,.5]].forEach(([x,z],i)=>{const p=palm(1,i+3);p.position.set(x,.05,z);g.add(p);});
 const hb=new THREE.Group();hb.add(mk(rb(.4,.08,.14,.03),mats.cream,0,.12,0));hb.add(mk(new THREE.CylinderGeometry(.08,.08,.3,10,1,false,0,3.14),mats.red,0,.2,0)).rotation.z=1.57;g.add(hb);
 g.userData.anim=t=>{const u=(t*.05)%1,p=cur.getPoint(u),tg=cur.getTangent(u);hb.position.set(p.x,0,p.z);hb.rotation.y=-Math.atan2(tg.z,tg.x);g.children.forEach(c=>c.userData.anim&&c.userData.anim(t));};return g;},
barrage(){const g=new THREE.Group();g.add(mk(rb(3.2,.05,1.1,.02),M(0x2a86a8,{roughness:.06,clearcoat:1}),0,.03,0));g.children[0].rotation.y=0;
 for(let i=0;i<11;i++)g.add(mk(rb(.08,.4,.3,.02),mats.stone,-1.2+i*.24,.25,0));g.add(mk(rb(2.8,.06,.34,.02),mats.cream,0,.47,0));
 for(let i=0;i<10;i++)g.add(mk(rb(.17,.28,.03,.01),M(0x6b4a2c,{roughness:.7}),-1.08+i*.24,.2,.02));
 const t=stripeTex.clone();t.needsUpdate=true;t.repeat.set(4,1);const f=mk(new THREE.PlaneGeometry(2.8,.4),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.8}),0,.07,.4);f.rotation.x=-1.5708;g.add(f);
 g.userData.anim=tm=>{t.offset.y=-tm*.8;};g.scale.setScalar(.85);return g;},
riverfront(){const g=new THREE.Group();g.add(mk(rb(3,.04,1.3,.02),M(0x3d96b5,{roughness:.06,clearcoat:1}),0,.02,0));
 for(let i=0;i<4;i++)g.add(mk(rb(1.6-.0,.08,.2,.02),mats.stone,-.4,.04+i*.08,.8+(-i)*.0-.0+.0).clone().translateZ(i*.0));
 for(let i=0;i<4;i++){const s=mk(rb(1.5,.08,.22,.02),mats.stone,-.4,.08+i*.08,.8+i*.2);g.add(s);}
 g.add(mk(rb(3,.05,.14,.01),mats.dark,0,.5,-.2));for(let i=0;i<9;i++){g.add(mk(rb(.05,.45,.12,.01),mats.stone,-1.4+i*.35,.25,-.2));}
 const p=gopuram(2,.35,0xeadcc0,0xb5412e);p.position.set(.9,.04,.9);g.add(p);g.scale.setScalar(.85);return g;},
mangrove(o,seed){const g=new THREE.Group();g.add(waterDisc(1.5,0x3f8f86));const R=rng(seed);const rp=ripples(g,1.4,2);
 for(let i=0;i<14;i++){const a=R()*6.283,d=.2+R()*1.1,m=new THREE.Group();for(let k=0;k<5;k++){const r=mk(cyl(.01,.015,.3,4),mats.trunk,Math.cos(k*1.26)*.07,.15,Math.sin(k*1.26)*.07);r.rotation.z=Math.cos(k*1.26)*.3;r.rotation.x=Math.sin(k*1.26)*.3;m.add(r);}
  m.add(mk(new THREE.IcosahedronGeometry(.2,1),M(0x2d7a45,{roughness:.8}),0,.42,0));m.position.set(Math.cos(a)*d,.05,Math.sin(a)*d);g.add(m);}
 g.userData.anim=t=>rp(t);return g;},
island(o,seed){const g=new THREE.Group();g.add(waterDisc(1.55,0x2a86a8));const rp=ripples(g,1.5,3);const l=mk(new THREE.SphereGeometry(.85,20,10),mats.sand,0,0,0);l.scale.set(1,.2,.8);l.position.y=.05;g.add(l);
 const t=mk(new THREE.SphereGeometry(.8,16,8,0,6.283,0,1.4),mats.grass,0,.07,0);t.scale.set(1,.2,.8);g.add(t);
 [[-.4,.1],[.3,-.1],[.1,.3]].forEach(([x,z],i)=>{const p=palm(.8,seed+i);p.position.set(x,.12,z);g.add(p);});
 if(seed%2===0){const s=mk(cyl(.07,.1,.8,10),mats.white,.5,.5,.1);g.add(s);g.add(mk(cyl(.1,.1,.08,10),mats.red,.5,.94,.1));}
 g.userData.anim=t2=>{rp(t2);g.children.forEach(c=>c.userData.anim&&c.userData.anim(t2));};return g;},
rocks(o,seed){const g=new THREE.Group(),R=rng(seed+4);for(let i=0;i<9;i++){const r=.25+R()*.4,m=mk(new THREE.DodecahedronGeometry(r,0),M(0xb48a75,{roughness:.95,flatShading:true}),(R()-.5)*1.8,r*.6,(R()-.5)*1.4);m.scale.y=.7;m.rotation.set(R(),R(),R());g.add(m);}
 const b=mk(new THREE.DodecahedronGeometry(.3,0),M(0xa07a68,{roughness:.95,flatShading:true}),0,1.05,0);g.add(b);g.add(mk(new THREE.DodecahedronGeometry(.45,0),M(0xb48a75,{roughness:.95,flatShading:true}),0,.55,0));return g;},
submarine(){const g=new THREE.Group();g.add(mk(cyl(1.3,1.3,.06,28),mats.sand,0,.03,0));const pts=[[0,0],[.12,.05],[.22,.25],[.24,.7],[.24,1.4],[.2,1.9],[.1,2.1],[0,2.15]].map(([r,y])=>new THREE.Vector2(r,y));
 const s=mk(new THREE.LatheGeometry(pts,20),M(0x3c4a58,{roughness:.4,metalness:.5,clearcoat:.4}),0,.35,0);s.rotation.z=-1.5708;s.position.set(1.05,.42,0);s.rotation.y=0;g.add(s);
 const tw=mk(rb(.4,.28,.12,.04),M(0x2d3946,{metalness:.5,roughness:.4}),.1,.72,0);g.add(tw);[-.7,.0,.7].forEach(x=>g.add(mk(rb(.14,.2,.22,.03),mats.stone,x*.8,.15,0)));
 g.add(mk(rb(.5,.4,.4,.03),mats.cream,-.9,.2,.6));g.scale.setScalar(.95);return g;},
arch(){const g=new THREE.Group();g.add(hill(1.2,.5,0x7a6a55,8));const m=M(0x8a6f58,{roughness:.95,flatShading:true});
 const a=mk(new THREE.TorusGeometry(.65,.22,8,24,Math.PI),m,0,.6,0);g.add(a);[-.65,.65].forEach(x=>g.add(mk(cyl(.22,.3,.6,8),m,x,.3,0)));return g;},
};
export function build(type,seed=1){
 let g;
 if(type==='suntemple')g=B.temple({sun:true},seed);else g=(B[type]||B.temple)({},seed);
 g.userData.type=type;
 const blob=mk(new THREE.CircleGeometry(1.8,24),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));blob.rotation.x=-1.5708;blob.position.y=.01;
 const wrap=new THREE.Group();wrap.add(blob);wrap.add(g);wrap.userData.anim=t=>{const c=[g,...g.children];c.forEach(o=>o.userData&&o.userData.anim&&o.userData.anim(t));};
 const ring=mk(new THREE.RingGeometry(1.7,1.82,48),new THREE.MeshBasicMaterial({color:0xffc247,transparent:true,opacity:.0,depthWrite:false}));ring.rotation.x=-1.5708;ring.position.y=.03;wrap.add(ring);wrap.userData.ring=ring;
 return wrap;
}
export {tree,palm,mats};
