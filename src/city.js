import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const S=64;
const G=new T.BoxGeometry(1,1,1);
const pal={road:0x394451,walk:0x9d9b9a,curb:0xc4b6a6,line:0xf3d9a1,white:0xe4e6e4,soil:0x9a8869,grass:0x638b57,leaf:0x39734c,leaf2:0x6b9650,trunk:0x79533d,metal:0x586779,roof:0x5a6775,glass:0x578fa9,glass2:0x8bbac5,light:0xe7be83,brick:0x99665b,brick2:0xb5816b,cream:0xd4bfa2,stone:0x8f9da4,shadow:0x444d60,water:0x72a8bc,green:0x75966b};
function rng(x,z){let h=Math.imul(x+731,374761393)^Math.imul(z+541,668265263);return ()=>{h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}}
const temp=new T.Object3D();
function batch(parent,items){const buckets=new Map();for(const a of items){let key=a[6]+':'+(a[7]||0);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(a);}
 for(const [key,list] of buckets){const [co,em]=key.split(':').map(Number);const m=new T.MeshStandardMaterial({color:co,roughness:.87,emissive:em||0,emissiveIntensity:em?.45:0});const mesh=new T.InstancedMesh(G,m,list.length);list.forEach((a,i)=>{temp.position.set(a[0],a[1],a[2]);temp.scale.set(a[3],a[4],a[5]);temp.rotation.set(0,0,0);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.castShadow=co!==pal.road&&co!==pal.walk&&co!==pal.glass&&co!==pal.glass2;mesh.computeBoundingSphere();parent.add(mesh);}}
function tree(A,x,z,s=1){A.push([x,1.55*s,z,.37*s,3.1*s,.37*s,pal.trunk],[x,3.25*s,z,2.5*s,1.65*s,2.5*s,pal.leaf],[x-.6*s,4.2*s,z,1.5*s,1.1*s,1.6*s,pal.leaf2],[x+.7*s,3.7*s,z-.45*s,1.3*s,1.3*s,1.5*s,pal.leaf2]);}
function building(A,b,r,detail){const {x,z,w,d,h,style}=b, facade=[pal.brick,pal.stone,pal.cream,0x536d83][style], trim=[pal.brick2,0xb7c8cb,0xb8a18a,0x9ab6c7][style];const put=(...a)=>A.push(a);
 put(x,h/2,z,w,h,d,facade);put(x,h+.22,z,w+.36,.44,d+.36,trim);put(x,h+.46,z,w-.7,.13,d-.7,pal.roof);
 if(!detail){for(let y=6;y<h-2;y+=8){for(const sign of [-1,1]){put(x,y,z+sign*(d/2+.03),w-.8,1.6,.10,pal.glass);put(x+sign*(w/2+.03),y,z,.10,1.6,d-.8,pal.glass);}}return;}
 let floors=Math.floor((h-3)/3.8),cols=Math.max(3,Math.floor(w/3.6)),rows=Math.max(3,Math.floor(d/3.6));
 for(let f=0;f<floors;f++){let y=3.6+f*3.8;if(y>h-1.2)break;for(const sign of [-1,1]){
  for(let k=0;k<cols;k++){let px=x+(k-(cols-1)/2)*(w-2)/cols,co=r()>.75?pal.glass2:pal.glass;put(px,y,z+sign*(d/2+.065),2.0,2.45,.13,trim);put(px,y,z+sign*(d/2+.15),1.62,2.07,.075,co);if(style===3)put(px,y,z+sign*(d/2+.2),.07,2.1,.08,trim);}
  for(let k=0;k<rows;k++){let pz=z+(k-(rows-1)/2)*(d-2)/rows;put(x+sign*(w/2+.065),y,pz,.13,2.45,2.0,trim);put(x+sign*(w/2+.15),y,pz,.075,2.07,1.62,r()>.8?pal.glass2:pal.glass);}
 }
 if(f%3===0){put(x,y+1.68,z,w+.26,.17,d+.26,trim);}
 }
 // base, shopfronts, roof equipment and raised rooftop parapet
 for(let i=-1;i<=1;i++){put(x+i*3.8,1.55,z+d/2+.12,3.25,2.7,.25,pal.shadow);put(x+i*3.8,2.85,z+d/2+.6,3.4,.24,1.25,style===0?0x9f424d:0x3f7473);}
 put(x,h+.48,z+d/2-.17,w,.65,.31,trim);put(x,h+.48,z-d/2+.17,w,.65,.31,trim);put(x+w/2-.17,h+.48,z,.31,.65,d,trim);put(x-w/2+.17,h+.48,z,.31,.65,d,trim);
 put(x-w*.24,h+1.1,z+d*.18,3.1,1.3,2.3,pal.metal);put(x-w*.24,h+1.83,z+d*.18,2.8,.15,1.9,pal.shadow);
 if(style===0||style===2){let tx=x+w*.24,tz=z-d*.22;for(let k of [-1,1])for(let q of [-1,1])put(tx+k*.8,h+1.1,tz+q*.8,.22,2.0,.22,pal.metal);put(tx,h+2.5,tz,2.8,2.1,2.8,0x9c7759);put(tx,h+3.65,tz,2.95,.22,2.95,pal.shadow);for(let j=0;j<3;j++)put(tx,h+1.7+j*.72,tz,2.91,.12,2.91,pal.metal);}
 else {put(x+w*.26,h+2.8,z-d*.2,.18,5.2,.18,pal.metal);put(x+w*.26,h+4.5,z-d*.2,2.3,.13,.13,pal.metal);}
 if(style===0){for(let f=0;f<floors;f++){let y=3+f*3.8;if(y>h-1)break;put(x+w/2+.8,y,z-d*.22,1.6,.15,3.2,pal.shadow);put(x+w/2+1.55,y+.55,z-d*.22,.10,1.0,3.2,pal.metal);for(let j=0;j<4;j++)put(x+w/2+1.55,y+.5,z-d*.22+(j-1.5)*.9,.14,1.1,.10,pal.metal);}}
}
// Coordinate-addressed world. The original 7x7 central district remains unchanged.
export function describeBlock(ix,iz){
 if((ix===1&&iz===0)||(ix===0&&iz===0))return null;
 let r=rng(ix,iz),h=16+r()*78,w=25+r()*12,d=25+r()*12,style=Math.floor(r()*4);
 if(ix===0&&iz===-1){h=31;w=34;d=34;style=2;}
 if(Math.abs(ix)<=1&&Math.abs(iz)<=1&&!(ix===0&&iz===-1))h+=16;
 if(Math.max(Math.abs(ix),Math.abs(iz))>3){
  // Occasional single-block parks; never consecutive along a row or column.
  if(((ix%5+5)%5===1)&&((iz%5+5)%5===2)&&r()<.65)return null;
  h=Math.max(34,h);
 }
 return {id:ix+','+iz,ix,iz,x:ix*S,z:iz*S,w,d,h,style};
}
export class City{
 constructor(scene){this.scene=scene;this.chunks=new Map();this.descriptors=new Map();this.last='';this.pending=[];this.wanted=new Map();this.infinite=true;this.bounds=Infinity;this.generated=0;}
 descriptor(ix,iz){const k=ix+','+iz;if(!this.descriptors.has(k))this.descriptors.set(k,describeBlock(ix,iz));return this.descriptors.get(k);}
 get spawn(){return this.descriptor(0,-1);}
 get buildings(){return [...this.descriptors.values()].filter(Boolean);}
 anchorReady(b){return this.chunks.has(b.id);}
 make(ix,iz,detail){const p=new T.Group(),A=[],x=ix*S,z=iz*S,r=rng(ix,iz);p.name='chunk '+ix+','+iz;
 A.push([x,-.13,z,S,.25,S,pal.road],[x,.09,z,46,.20,46,pal.walk],[x,.21,z,42,.08,42,pal.curb]);
 for(let i=-4;i<=4;i++){A.push([x+i*6,.012,z+32,3,.027,.13,pal.line],[x+32,.012,z+i*6,.13,.027,3,pal.line]);}
 if(detail){for(let j=0;j<7;j++){A.push([x-19+j*6,.024,z+25,2.8,.033,2,pal.white],[x+25,.024,z-19+j*6,2,.033,2.8,pal.white]);}for(let sign of [-1,1]){tree(A,x+sign*21,z+sign*15,.7+r()*.22);A.push([x+sign*21,1.65,z-sign*21,.14,3.3,.14,pal.metal],[x+sign*21,3.28,z-sign*21,.75,.16,.3,pal.light,pal.light]);}}
 const b=this.descriptor(ix,iz);if(b)building(A,b,r,detail);else {A.push([x,.28,z,41,.08,41,pal.grass],[x,.34,z,3,.12,41,pal.cream],[x,.34,z,41,.12,3,pal.cream],[x+10,.39,z-10,11,.12,9,pal.water]);for(let k=0;k<(detail?12:5);k++)tree(A,x+(r()-.5)*36,z+(r()-.5)*36,.7+r()*.5);}
 batch(p,A);return {p,detail};}
 install(k,detail){let [x,z]=k.split(',').map(Number),old=this.chunks.get(k),fresh=this.make(x,z,detail);this.scene.add(fresh.p);this.chunks.set(k,fresh);if(old)this.dispose(old);this.generated++;}
 dispose(v){this.scene.remove(v.p);v.p.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.material.dispose();}});}
 update(pos,vel,anchor,force=false,wall=null){
  const cx=Math.round(pos.x/S),cz=Math.round(pos.z/S),ax=Math.round((pos.x+vel.x*3)/S),az=Math.round((pos.z+vel.z*3)/S),pin=new Set([anchor?.id,wall?.id].filter(Boolean));
  const key=[cx,cz,ax,az,...pin].join(':');
  if(force||key!==this.last){this.last=key;let wanted=new Map();
   const add=(x,z,detail)=>{let k=x+','+z;wanted.set(k,!!(wanted.get(k)||detail));};
   // An all-direction safety ring protects sudden turns; velocity expands the forward ring.
   for(let z=cz-4;z<=cz+4;z++)for(let x=cx-4;x<=cx+4;x++){let d=Math.max(Math.abs(x-cx),Math.abs(z-cz));add(x,z,d<=1);}
   for(let z=az-2;z<=az+2;z++)for(let x=ax-2;x<=ax+2;x++)add(x,z,Math.max(Math.abs(x-ax),Math.abs(z-az))<=1);
   for(const k of pin){let [x,z]=k.split(',').map(Number);add(x,z,true);}
   // Keep one extra block of hysteresis and never replace a pinned mesh.
   for(const [k,v] of this.chunks){let [x,z]=k.split(',').map(Number);let d=Math.max(Math.abs(x-cx),Math.abs(z-cz));if(!wanted.has(k)&&d<=5)wanted.set(k,v.detail&&d<=2);if(wanted.has(k)&&v.detail&&d<=2)wanted.set(k,true);}
   this.wanted=wanted;for(const [k,v] of this.chunks){if(!wanted.has(k)&&!pin.has(k)){this.dispose(v);this.chunks.delete(k);}}
   // Bounded descriptor cache; pinned IDs survive independently of LOD.
   for(const k of this.descriptors.keys()){let [x,z]=k.split(',').map(Number);if(Math.max(Math.abs(x-cx),Math.abs(z-cz))>7&&!wanted.has(k)&&!pin.has(k)&&k!=='0,-1')this.descriptors.delete(k);}
   this.pending=[...wanted].filter(([k,d])=>!this.chunks.has(k)||this.chunks.get(k).detail!==d&&!pin.has(k)).map(([k,d])=>({k,d,missing:!this.chunks.has(k)})).sort((a,b)=>{let dist=q=>{let [x,z]=q.k.split(',').map(Number);return Math.min(Math.hypot(x-cx,z-cz),Math.hypot(x-ax,z-az)+1);};return Number(b.missing)-Number(a.missing)||dist(a)-dist(b);});
   // Coarse shells are immediately available inside the collision/anchor safety ring.
   for(let z=cz-2;z<=cz+2;z++)for(let x=cx-2;x<=cx+2;x++){let k=x+','+z;if(!this.chunks.has(k))this.install(k,false);}
  }
  // Incremental mesh integration, with a full initial skyline before play.
  let start=performance.now(),count=0,limit=force?Infinity:2;
  while(this.pending.length&&count<limit&&(force||performance.now()-start<4)){let {k,d}=this.pending.shift();if(!this.wanted.has(k))continue;let old=this.chunks.get(k);if(old&&(old.detail===d||pin.has(k)))continue;this.install(k,d);count++;}
 }
 nearby(pos,r=100){let out=[],pad=r+22;for(let z=Math.ceil((pos.z-pad)/S);z<=Math.floor((pos.z+pad)/S);z++)for(let x=Math.ceil((pos.x-pad)/S);x<=Math.floor((pos.x+pad)/S);x++){let b=this.descriptor(x,z);if(b&&Math.abs(b.x-pos.x)<r+b.w/2&&Math.abs(b.z-pos.z)<r+b.d/2)out.push(b);}return out;}
 surface(pos){let y=0;for(const b of this.nearby(pos,5)){if(Math.abs(pos.x-b.x)<b.w/2&&Math.abs(pos.z-b.z)<b.d/2)y=Math.max(y,b.h+.53);}return y;}
}
export function makeTraffic(scene){const group=new T.Group();scene.add(group);let r=rng(98,24),cars=[],people=[],geo=new T.BoxGeometry(1,1,1),materials=new Map();function cube(parent,x,y,z,w,h,d,c){let m=materials.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,roughness:.85});materials.set(c,m);}let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=true;parent.add(o);return o}
 for(let i=0;i<22;i++){let g=new T.Group();group.add(g);let c=i%3===0?0xe2b82d:[0x517da8,0xc65859,0xd9d6c9,0x344753][i%4];cube(g,0,.62,0,1.78,.72,3.65,c);cube(g,0,1.1,-.18,1.55,.55,1.9,0x779eae);cube(g,0,1.40,-.18,1.6,.17,1.72,c);for(let a of [-1,1])for(let b of [-1,1])cube(g,a*.84,.33,b*1.03,.32,.55,.65,0x222a34);for(let a of [-1,1]){cube(g,a*.56,.65,1.86,.38,.19,.08,0xfff3bb);cube(g,a*.56,.65,-1.86,.38,.19,.08,0xd45246);}if(i%3===0)cube(g,0,1.56,0,.65,.16,.34,0xf8df82);cars.push({g,lane:(i%7-3)*64+27+(i%2)*9,axis:i%2,dir:i%4<2?1:-1,t:r()*448-224,v:7+r()*5});}
 for(let i=0;i<24;i++){let g=new T.Group();group.add(g);let skin=[0xe4ad83,0x9c694c,0xc88c63,0xf0c4a1][i%4],c=[0x497c9e,0xa65c64,0xe3a75c,0x6b8765,0x725b8c][i%5];cube(g,0,.97,0,.45,.50,.30,c);cube(g,0,1.47,0,.51,.51,.45,skin);cube(g,0,1.69,-.035,.54,.18,.49,0x4c352e);let legs=[];for(let s of [-1,1]){let l=new T.Group();l.position.set(s*.12,.72,0);g.add(l);cube(l,0,-.22,0,.19,.45,.23,0x35465c);cube(l,0,-.44,.045,.21,.17,.30,0x303340);legs.push(l);cube(g,s*.31,.93,0,.15,.45,.18,c);}people.push({g,legs,axis:i%2,lane:(i%7-3)*64+21,dir:i%4<2?1:-1,t:r()*448-224,v:.8+r()*.6});}
 // Recycle the fixed traffic pool only when outside the nearby visible area.
 const wrap=(v,center,span)=>center+((v-center+span/2)%span+span)%span-span/2;
 function place(o,pos,dt,person){const axis=o.axis?'z':'x',cross=o.axis?'x':'z',range=person?256:384;
  o.t=wrap(o.t+o.dir*o.v*dt,pos[axis],range);
  let laneOffset=person?21:27+(o.axis?0:9);
  let base=o.lane-laneOffset;
  if(Math.abs(o.lane-pos[cross])>range*.54)o.lane=Math.round((pos[cross]-laneOffset)/S)*S+laneOffset+(Math.round(base/S)%3)*S;
  o.g.position.set(o.axis?o.lane:o.t,person?.23:0,o.axis?o.t:o.lane);
  o.g.rotation.y=o.axis?(o.dir>0?0:Math.PI):(o.dir>0?Math.PI/2:-Math.PI/2);
  o.g.visible=Math.hypot(o.g.position.x-pos.x,o.g.position.z-pos.z)<(person?85:150)&&pos.y<(person?90:150);
 }
 return {update(dt,time,pos){for(const o of cars)place(o,pos,dt,false);for(const o of people){place(o,pos,dt,true);if(o.g.visible)o.legs.forEach((l,i)=>l.rotation.x=Math.sin(time*6+i*Math.PI)*.55);}}};
}
