import {isOpenWater,WATER_Y} from './world/waterfront.js?v=052';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {pal,rng,describeBlock,generateChunk} from './chunk-data.js?v=052';
export {describeBlock};
const S=64,G=new T.BoxGeometry(1,1,1),temp=new T.Object3D();
const capacity=n=>2**Math.ceil(Math.log2(Math.max(1,n)));
export class City{
 constructor(scene){this.scene=scene;this.chunks=new Map();this.descriptors=new Map();this.last='';this.pending=[];this.wanted=new Map();this.infinite=true;this.bounds=Infinity;this.generated=0;this.originX=0;this.originZ=0;this.rebases=0;this.materials=new Map();this.pool=new Map();this.poolBytes=0;this.poolCount=0;this.reused=0;this.jobs=new Map();this.ready=[];this.seq=0;this.worker=null;this.workerFailed=false;this.pins=new Set();this.quality=1;
  try{if(typeof Worker!=='undefined'){this.worker=new Worker(new URL('./chunk-worker.js?v=052',import.meta.url),{type:'module'});this.worker.onmessage=e=>this.receive(e.data);this.worker.onerror=()=>this.disableWorker();}}catch(e){this.disableWorker();}
 }
 disableWorker(){if(this.worker)this.worker.terminate();this.worker=null;this.workerFailed=true;this.jobs.clear();this.last='';}
 receive(m){let j=this.jobs.get(m.key);if(!j||j.token!==m.token)return;this.jobs.delete(m.key);if(m.error){this.disableWorker();return;}if(this.wanted.get(m.key)===m.lod)this.ready.push(m);}
 descriptor(ix,iz){const k=ix+','+iz;if(!this.descriptors.has(k)){let b=describeBlock(ix,iz);this.descriptors.set(k,b?{...b,x:b.x-this.originX,z:b.z-this.originZ,volumes:b.parts.map((p,i)=>({id:k,partId:k+':'+i,ix,iz,x:b.x+p.x-this.originX,z:b.z+p.z-this.originZ,w:p.w,d:p.d,y0:p.y0,h:p.y1,role:p.role}))}:null);}return this.descriptors.get(k);}
 get spawn(){return this.descriptor(0,-1);}
 get buildings(){return [...this.descriptors.values()].filter(Boolean);}
 anchorReady(b){return this.chunks.has(b.id);}
 material(key){if(!this.materials.has(key)){const [co,em]=key.split(':').map(Number);this.materials.set(key,new T.MeshStandardMaterial({color:co,roughness:co===0x508da6?.28:[0x456f85,0x6e9fb5,0xa1c5d0].includes(co)?.37:.83,metalness:co===0x508da6?.13:[0x456f85,0x6e9fb5,0xa1c5d0].includes(co)?.18:0,emissive:em||0,emissiveIntensity:em?.45:0}));}return this.materials.get(key);}
 take(key,n){let cap=capacity(n),id=key+'@'+cap,list=this.pool.get(id),mesh;if(list?.length){mesh=list.pop();this.poolBytes-=cap*64;this.poolCount--;this.reused++;}else{mesh=new T.InstancedMesh(G,this.material(key),cap);mesh.userData.poolKey=id;mesh.userData.capacity=cap;}mesh.count=n;return mesh;}
 recycle(mesh){let cap=mesh.userData.capacity,id=mesh.userData.poolKey;if(!id||this.poolCount>=128||this.poolBytes+cap*64>8*1024*1024){mesh.dispose();return;}let list=this.pool.get(id);if(!list)this.pool.set(id,list=[]);list.push(mesh);this.poolCount++;this.poolBytes+=cap*64;}
 make(ix,iz,lod,groups=generateChunk(ix,iz,lod)){const p=new T.Group();p.position.set(ix*S-this.originX,0,iz*S-this.originZ);p.name='chunk '+ix+','+iz;
  for(const {key,data} of groups){const n=data.length/6,mesh=this.take(key,n),co=Number(key.split(':')[0]);for(let i=0;i<n;i++){let a=i*6;temp.position.set(data[a],data[a+1],data[a+2]);temp.scale.set(data[a+3],data[a+4],data[a+5]);temp.rotation.set(0,0,0);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.castShadow=lod===2&&co!==pal.road&&co!==pal.walk&&co!==pal.glass&&co!==pal.glass2&&co!==0x508da6&&![0x456f85,0x6e9fb5,0xa1c5d0].includes(co);mesh.computeBoundingSphere();p.add(mesh);}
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
 nearby(pos,r=100){let out=[],pad=r+34,wx=pos.x+this.originX,wz=pos.z+this.originZ;for(let z=Math.ceil((wz-pad)/S);z<=Math.floor((wz+pad)/S);z++)for(let x=Math.ceil((wx-pad)/S);x<=Math.floor((wx+pad)/S);x++){let b=this.descriptor(x,z);if(b&&Math.abs(b.x-pos.x)<r+b.w/2&&Math.abs(b.z-pos.z)<r+b.d/2)for(const p of b.volumes)if(Math.abs(p.x-pos.x)<r+p.w/2&&Math.abs(p.z-pos.z)<r+p.d/2)out.push(p);}return out;}
 isWater(pos){return isOpenWater(pos.x+this.originX,pos.z+this.originZ);}
 waterLevel(){return WATER_Y;}
 surface(pos){let y=this.isWater(pos)?WATER_Y:0;for(const b of this.nearby(pos,5)){if(Math.abs(pos.x-b.x)<b.w/2&&Math.abs(pos.z-b.z)<b.d/2)y=Math.max(y,b.h+.53);}return y;}
}
export {makeTraffic} from './entities/traffic.js?v=052';
