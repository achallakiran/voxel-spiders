import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {pal,rng,describeBlock,generateChunk} from './chunk-data.js?v=050';
export {describeBlock};
const S=64,G=new T.BoxGeometry(1,1,1),temp=new T.Object3D();
const capacity=n=>2**Math.ceil(Math.log2(Math.max(1,n)));
export class City{
 constructor(scene){this.scene=scene;this.chunks=new Map();this.descriptors=new Map();this.last='';this.pending=[];this.wanted=new Map();this.infinite=true;this.bounds=Infinity;this.generated=0;this.originX=0;this.originZ=0;this.rebases=0;this.materials=new Map();this.pool=new Map();this.poolBytes=0;this.poolCount=0;this.reused=0;this.jobs=new Map();this.ready=[];this.seq=0;this.worker=null;this.workerFailed=false;this.pins=new Set();this.quality=1;
  try{if(typeof Worker!=='undefined'){this.worker=new Worker(new URL('./chunk-worker.js?v=050',import.meta.url),{type:'module'});this.worker.onmessage=e=>this.receive(e.data);this.worker.onerror=()=>this.disableWorker();}}catch(e){this.disableWorker();}
 }
 disableWorker(){if(this.worker)this.worker.terminate();this.worker=null;this.workerFailed=true;this.jobs.clear();this.last='';}
 receive(m){let j=this.jobs.get(m.key);if(!j||j.token!==m.token)return;this.jobs.delete(m.key);if(m.error){this.disableWorker();return;}if(this.wanted.get(m.key)===m.lod)this.ready.push(m);}
 descriptor(ix,iz){const k=ix+','+iz;if(!this.descriptors.has(k)){let b=describeBlock(ix,iz);this.descriptors.set(k,b?{...b,x:b.x-this.originX,z:b.z-this.originZ,volumes:b.parts.map((p,i)=>({id:k,partId:k+':'+i,ix,iz,x:b.x+p.x-this.originX,z:b.z+p.z-this.originZ,w:p.w,d:p.d,y0:p.y0,h:p.y1,role:p.role}))}:null);}return this.descriptors.get(k);}
 get spawn(){return this.descriptor(0,-1);}
 get buildings(){return [...this.descriptors.values()].filter(Boolean);}
 anchorReady(b){return this.chunks.has(b.id);}
 material(key){if(!this.materials.has(key)){const [co,em]=key.split(':').map(Number);this.materials.set(key,new T.MeshStandardMaterial({color:co,roughness:[0x456f85,0x6e9fb5,0xa1c5d0].includes(co)?.37:.83,metalness:[0x456f85,0x6e9fb5,0xa1c5d0].includes(co)?.18:0,emissive:em||0,emissiveIntensity:em?.45:0}));}return this.materials.get(key);}
 take(key,n){let cap=capacity(n),id=key+'@'+cap,list=this.pool.get(id),mesh;if(list?.length){mesh=list.pop();this.poolBytes-=cap*64;this.poolCount--;this.reused++;}else{mesh=new T.InstancedMesh(G,this.material(key),cap);mesh.userData.poolKey=id;mesh.userData.capacity=cap;}mesh.count=n;return mesh;}
 recycle(mesh){let cap=mesh.userData.capacity,id=mesh.userData.poolKey;if(!id||this.poolCount>=128||this.poolBytes+cap*64>8*1024*1024){mesh.dispose();return;}let list=this.pool.get(id);if(!list)this.pool.set(id,list=[]);list.push(mesh);this.poolCount++;this.poolBytes+=cap*64;}
 make(ix,iz,lod,groups=generateChunk(ix,iz,lod)){const p=new T.Group();p.position.set(ix*S-this.originX,0,iz*S-this.originZ);p.name='chunk '+ix+','+iz;
  for(const {key,data} of groups){const n=data.length/6,mesh=this.take(key,n),co=Number(key.split(':')[0]);for(let i=0;i<n;i++){let a=i*6;temp.position.set(data[a],data[a+1],data[a+2]);temp.scale.set(data[a+3],data[a+4],data[a+5]);temp.rotation.set(0,0,0);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.castShadow=lod===2&&co!==pal.road&&co!==pal.walk&&co!==pal.glass&&co!==pal.glass2&&![0x456f85,0x6e9fb5,0xa1c5d0].includes(co);mesh.computeBoundingSphere();p.add(mesh);}
  return {p,lod};
 }
 install(k,lod,groups){let [x,z]=k.split(',').map(Number),old=this.chunks.get(k),fresh=this.make(x,z,lod,groups);this.scene.add(fresh.p);this.chunks.set(k,fresh);if(old)this.dispose(old);this.generated++;}
 dispose(v){this.scene.remove(v.p);for(const o of [...v.p.children]){v.p.remove(o);if(o.isInstancedMesh)this.recycle(o);}}
 setQuality(q){q=Math.max(0,Math.min(2,q));if(q!==this.quality){this.quality=q;this.last='';}}
 // Keep integer world IDs; only rendering/physics local coordinates shift.
 rebase(dx,dz){if(!dx&&!dz)return;this.originX+=dx;this.originZ+=dz;this.rebases++;for(const b of this.descriptors.values())if(b){b.x-=dx;b.z-=dz;for(const p of b.volumes){p.x-=dx;p.z-=dz;}}for(const v of this.chunks.values()){v.p.position.x-=dx;v.p.position.z-=dz;}}
 update(pos,vel,anchor,force=false,wall=null){
  const cx=Math.round((pos.x+this.originX)/S),cz=Math.round((pos.z+this.originZ)/S),ax=Math.round((pos.x+this.originX+vel.x*3)/S),az=Math.round((pos.z+this.originZ+vel.z*3)/S);
  const pin=new Set([anchor?.id,wall?.id].filter(Boolean));this.pins=pin;
  const key=[cx,cz,ax,az,this.quality,...pin].join(':');
  if(force||key!==this.last){this.last=key;let wanted=new Map(),radius=this.quality===0?3:4,near=this.quality===2?2:1;
   const add=(x,z,lod)=>{let k=x+','+z;wanted.set(k,Math.max(wanted.get(k)??0,lod));};
   for(let z=cz-radius;z<=cz+radius;z++)for(let x=cx-radius;x<=cx+radius;x++){let d=Math.max(Math.abs(x-cx),Math.abs(z-cz));add(x,z,d<=near?2:d<=3?1:0);}
   for(let z=az-2;z<=az+2;z++)for(let x=ax-2;x<=ax+2;x++)add(x,z,Math.max(Math.abs(x-ax),Math.abs(z-az))<=1?1:0);
   for(const k of pin){let [x,z]=k.split(',').map(Number);add(x,z,2);}
   for(const [k,v] of this.chunks){let [x,z]=k.split(',').map(Number);let d=Math.max(Math.abs(x-cx),Math.abs(z-cz));if(!wanted.has(k)&&d<=radius+1)wanted.set(k,0);if(wanted.has(k)&&v.lod===2&&d<=near+1)wanted.set(k,2);}
   this.wanted=wanted;for(const [k,v] of this.chunks){if(!wanted.has(k)&&!pin.has(k)){this.dispose(v);this.chunks.delete(k);}}
   for(const k of this.descriptors.keys()){let [x,z]=k.split(',').map(Number);if(Math.max(Math.abs(x-cx),Math.abs(z-cz))>7&&!wanted.has(k)&&!pin.has(k)&&k!=='0,-1')this.descriptors.delete(k);}
   this.ready=this.ready.filter(j=>wanted.get(j.key)===j.lod);
   // Emergency shells are small and immediate; full details are generated off-thread.
   for(let z=cz-2;z<=cz+2;z++)for(let x=cx-2;x<=cx+2;x++){let k=x+','+z;if(!this.chunks.has(k))this.install(k,0);}
   this.pending=[...wanted].filter(([k,l])=>!this.chunks.has(k)||this.chunks.get(k).lod!==l&&!pin.has(k)).map(([k,lod])=>({key:k,lod,missing:!this.chunks.has(k)})).sort((a,b)=>{let dist=q=>{let [x,z]=q.key.split(',').map(Number);return Math.min(Math.hypot(x-cx,z-cz),Math.hypot(x-ax,z-az)+1);};return Number(b.missing)-Number(a.missing)||dist(a)-dist(b);});
  }
  // Initial loading uses coarse shells before showing the world, no full-detail stalls.
  if(force){for(const [k] of this.wanted)if(!this.chunks.has(k))this.install(k,0);this.pending=[...this.wanted].filter(([k,l])=>this.chunks.get(k).lod!==l&&!pin.has(k)).map(([key,lod])=>({key,lod}));}
  if(this.worker){
   if([...this.jobs.values()].some(j=>performance.now()-j.time>5000))this.disableWorker();
   else while(this.pending.length&&this.jobs.size<3&&this.ready.length<6){let q=this.pending.shift();if(this.jobs.has(q.key)||this.ready.some(j=>j.key===q.key)||this.wanted.get(q.key)!==q.lod)continue;let [ix,iz]=q.key.split(',').map(Number),m={...q,ix,iz,token:++this.seq,time:performance.now()};this.jobs.set(q.key,m);try{this.worker.postMessage(m);}catch(e){this.disableWorker();break;}}
  }
  let start=performance.now(),count=0,limit=1;
  if(this.worker){while(this.ready.length&&count<limit&&performance.now()-start<3){let m=this.ready.shift();if(this.wanted.get(m.key)!==m.lod||this.pins.has(m.key)&&this.chunks.has(m.key))continue;this.install(m.key,m.lod,m.groups);count++;}}
  else while(this.pending.length&&count<limit&&performance.now()-start<3){let m=this.pending.shift();if(this.wanted.get(m.key)!==m.lod||this.pins.has(m.key)&&this.chunks.has(m.key))continue;this.install(m.key,m.lod);count++;}
  // Requeue obsolete worker results when the desired LOD changes mid-flight.
  if(!this.pending.length&&!this.jobs.size&&!this.ready.length){for(const [k,lod] of this.wanted)if((!this.chunks.has(k)||this.chunks.get(k).lod!==lod)&&!(this.pins.has(k)&&this.chunks.has(k)))this.pending.push({key:k,lod});}
 }
 nearby(pos,r=100){let out=[],pad=r+22,wx=pos.x+this.originX,wz=pos.z+this.originZ;for(let z=Math.ceil((wz-pad)/S);z<=Math.floor((wz+pad)/S);z++)for(let x=Math.ceil((wx-pad)/S);x<=Math.floor((wx+pad)/S);x++){let b=this.descriptor(x,z);if(b&&Math.abs(b.x-pos.x)<r+b.w/2&&Math.abs(b.z-pos.z)<r+b.d/2)for(const p of b.volumes)if(Math.abs(p.x-pos.x)<r+p.w/2&&Math.abs(p.z-pos.z)<r+p.d/2)out.push(p);}return out;}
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
 return {rebase(dx,dz){for(const o of [...cars,...people]){o.t-=o.axis?dz:dx;o.lane-=o.axis?dx:dz;o.g.position.x-=dx;o.g.position.z-=dz;}},update(dt,time,pos){for(const o of cars)place(o,pos,dt,false);for(const o of people){place(o,pos,dt,true);if(o.g.visible)o.legs.forEach((l,i)=>l.rotation.x=Math.sin(time*6+i*Math.PI)*.55);}}};
}
