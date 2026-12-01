import {riverX,isOpenWater} from '../world/waterfront.js?v=052';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {rng} from '../world/districts.js?v=050';
const colors=[0xdcb342,0x517da8,0xc65859,0xd9d6c9,0x344753,0x6e9484,0xa58ab2,0x8d8277];
const glass=0x6e94aa,tire=0x242b34,trim=0x535d66;
export const vehicleTypes=['compact','sedan','suv','wagon','coupe','van','pickup','electric','taxi','taxi-wagon','taxi-van','city-bus','express-bus','minibus','box-truck','delivery-truck','flatbed','utility-truck'];
const config=[
 [1.65,3.1,.66,1.15],[1.8,4.2,.74,1.34],[2,4.4,.9,1.66],[1.8,4.4,.78,1.48],[1.86,3.8,.55,1.12],[2,4.6,.84,1.9],[2,4.8,.92,1.62],[1.85,4.1,.69,1.32],
 [1.8,4.3,.74,1.38],[1.85,4.5,.8,1.5],[2,4.7,.84,1.9],[2.55,9.3,1.1,2.72],[2.5,8.4,1.1,2.64],[2.15,6.1,.9,2.22],[2.5,6.5,1.0,2.7],[2.1,5.3,.86,2.2],[2.4,6.8,1.0,2.1],[2.3,5.7,.9,2.25]];
export function vehicleParts(type,color){
 const [w,l,base,top]=config[type],a=[],p=(...x)=>a.push(x),bus=type>=11&&type<=13,truck=type>=14,van=type===5||type===10,taxi=type>=8&&type<=10;
 if(taxi)color=type===10?0xe5bc45:0xe6b52d;
 p(0,.44+base/2,0,w,base,l,color);
 if(bus||van){let H=top-.44-base;p(0,.44+base+H/2,-.10,w*.94,H,l*.88,color);for(let s of [-1,1])for(let z=-l*.32;z<l*.34;z+=1.15)p(s*(w*.475),top-.47,z,.06,.66,.90,glass);
 p(0,top-.45,l*.45,w*.82,.70,.06,glass);p(0,top-.45,-l*.45,w*.77,.65,.06,glass);
 if(bus){p(0,.81,0,w+.03,.24,l+.04,0xe4dec8);p(w*.48,1.30,l*.24,.08,1.42,.80,trim);}
 }else if(truck){let H=top-.44-base;p(0,.44+base+H*.32,l*.30,w*.92,H*.64,l*.31,color);p(0,top-.65,l*.46,w*.80,.55,.06,glass);if(type!==16)p(0,.44+base+H*.45,-l*.16,w*.94,H*.9,l*.57,type===14?0xe0dcd1:color);else{p(0,.44+base+.08,-l*.16,w*.98,.16,l*.57,trim);for(let s of [-1,1])p(s*w*.46,.44+base+.34,-l*.16,.09,.42,l*.57,trim);}}
 else{let H=top-.44-base;H=Math.max(.25,H);let roofL=l*(type===3||type===9?.60:.49),roofZ=-l*.06;p(0,.44+base+H/2,roofZ,w*.82,H,roofL,glass);p(0,.44+base+H+.05,roofZ,w*.88,.12,roofL*.94,color);for(let s of [-1,1])p(s*w*.42,.44+base+H/2,roofZ,.08,H,roofL*.96,trim);if(type===6)p(0,.44+base+.06,-l*.32,w*.83,.12,l*.29,trim);}
 for(let s of [-1,1])for(let q of [-1,1])p(s*w*.47,.34,q*l*.29,.34,.63,.70,tire);
 if(l>6)for(let s of [-1,1])p(s*w*.47,.34,-l*.40,.34,.63,.70,tire);
 for(let s of [-1,1]){p(s*w*.32,.69,l*.5+.025,.34,.19,.06,0xfff0b9);p(s*w*.32,.69,-l*.5-.025,.34,.19,.06,0xc44842);}
 for(let s of [-1,1])p(0,.48,s*l*.50,w*.91,.14,.09,trim);
 if(taxi){p(0,top+.19,-.10,.68,.23,.37,0xffe59a);for(let s of [-1,1])p(s*w*.5,.81,0,.025,.16,l*.62,trim);}
 return a;
}
const skin=[0xe8b38a,0xb58058,0x8d5e45,0xf1c8aa,0xcb986e,0xa86e50],shirts=[0x426d8b,0xa75b65,0xe0aa56,0x668a68,0x7d6b97,0xc5b5a2,0x344b5c,0xc77d54],hair=[0x392e2c,0x594033,0x76543a,0x282b30];
export function pedestrianParts(i){let s=skin[i%skin.length],c=shirts[(i*3+Math.floor(i/6))%shirts.length],h=hair[(i*5)%hair.length],tall=1+(i%5-2)*.045,body=[],leg=[];
 body.push([0,1.02,0,.48,.55,.32,c],[0,1.53,0,.49,.48,.45,s],[0,1.76,-.025,.52,.17,.48,h],[0,1.12,.18,.16,.22,.045,i%4===0?0xe4d6bd:c]);
 if(i%5===0)body.push([0,1.50,-.24,.40,.45,.16,h]);
 if(i%4===1)body.push([0,1.56,.24,.39,.10,.04,0x3c4551]);
 if(i%4===2)body.push([0,1.78,0,.58,.12,.54,c],[0,1.69,.27,.41,.06,.24,c]);
 if(i%4===3)body.push([.28,1.0,-.20,.24,.32,.18,0x876749]);
 for(const q of [-1,1])body.push([q*.32,.98,0,.15,.40,.18,c],[q*.32,.75,.01,.14,.14,.15,s]);
 leg.push([0,-.22,0,.20,.45,.23,0x344657],[0,-.46,.06,.22,.15,.31,0x33383d]);
 return {body,leg,tall};
}
export const signalGreen=(axis,time)=>{let phase=((time%24)+24)%24;return axis===0?phase<10:phase>=12&&phase<22;};
const wrap=(v,center,span)=>center+((v-center+span/2)%span+span)%span-span/2;
const nearest=v=>Math.round((v-32)/64)*64+32;
const ahead=(v,dir)=>dir>0?Math.ceil((v-32)/64)*64+32:Math.floor((v-32)/64)*64+32;
export function makeTraffic(scene){
 const group=new T.Group();scene.add(group);let originX=0,originZ=0;const r=rng(98,24),cars=[],people=[],geo=new T.BoxGeometry(1,1,1),materials=new Map(),temp=new T.Object3D();
 function model(parent,parts){let buckets=new Map();for(const a of parts){let c=a[6];if(!buckets.has(c))buckets.set(c,[]);buckets.get(c).push(a);}for(const [c,items] of buckets){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));let mesh=new T.InstancedMesh(geo,materials.get(c),items.length);items.forEach((a,i)=>{temp.position.set(a[0],a[1],a[2]);temp.scale.set(a[3],a[4],a[5]);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix)});mesh.computeBoundingSphere();mesh.receiveShadow=true;parent.add(mesh);}}
 for(let i=0;i<36;i++){let type=i%18,g=new T.Group(),axis=i%2,dir=i%4<2?1:-1;group.add(g);model(g,vehicleParts(type,colors[i%8]));let lane=32+64*(Math.floor(i/4)%7-3)+dir*(axis?4:-4),l=config[type][1];let t=(Math.floor(i/28)*96)+(i%4)*19-150+r()*6;cars.push({g,type,axis,dir,lane,t,v:0,max:type>=11?6.5+r()*2:8+r()*4,l});}
 for(let i=0;i<32;i++){let g=new T.Group();group.add(g);const p=pedestrianParts(i);g.scale.setScalar(p.tall);model(g,p.body);let legs=[];for(let q of [-1,1]){let l=new T.Group();l.position.set(q*.13,.67,0);model(l,p.leg);g.add(l);legs.push(l);}let axis=i%2,dir=i%4<2?1:-1;people.push({g,legs,axis,dir,lane:32+64*(Math.floor(i/4)%7-3)+(i%3===0?11:-11),t:r()*240-120,v:.9+r()*.5});}
 // Small reusable signal heads show the same phase used by the traffic controller.
 const signals=new T.Group();group.add(signals);let heads=[];
 for(let i=0;i<18;i++){let g=new T.Group(),axis=i%2;signals.add(g);model(g,[[0,1.9,0,.13,3.8,.13,trim],[0,3.7,0,.44,1.05,.35,tire]]);let lights=[];for(let j=0;j<3;j++){let m=new T.MeshBasicMaterial({color:0x22282c}),o=new T.Mesh(geo,m);o.position.set(0,4.02-j*.31,.20);o.scale.set(.25,.24,.06);g.add(o);lights.push(m);}heads.push({g,axis,lights});}
 function recycle(o,pos,person){let axis=o.axis?'z':'x',cross=o.axis?'x':'z',range=person?256:384,offset=person?(o.dir>0?11:-11):o.dir*(o.axis?4:-4);
  o.t=wrap(o.t,pos[axis],range);
  if(Math.abs(o.lane-pos[cross])>range*.52)o.lane=nearest(pos[cross])+offset+64*((o.type??Math.floor(o.t/20))%3-1);
 }
 function place(o,pos,person){o.g.position.set(o.axis?o.lane:o.t,person?.24:0,o.axis?o.t:o.lane);o.g.rotation.y=o.axis?(o.dir>0?0:Math.PI):(o.dir>0?Math.PI/2:-Math.PI/2);const wx=o.g.position.x+originX,wz=o.g.position.z+originZ;o.g.visible=Math.hypot(o.g.position.x-pos.x,o.g.position.z-pos.z)<(person?85:150)&&pos.y<(person?90:150)&&!isOpenWater(wx,wz)&&!(o.axis&&riverX(wx));}
 return {cars,people,rebase(dx,dz){originX+=dx;originZ+=dz;for(const o of [...cars,...people]){o.t-=o.axis?dz:dx;o.lane-=o.axis?dx:dz;o.g.position.x-=dx;o.g.position.z-=dz;}},
 update(dt,time,pos){
  for(const o of cars)recycle(o,pos,false);
  for(const o of cars){let target=o.max,ix=ahead(o.t,o.dir),dist=(ix-o.t)*o.dir,stop=10+o.l/2;
   if(!signalGreen(o.axis,time)&&dist>=stop-.25&&dist<stop+22)target=Math.min(target,Math.sqrt(Math.max(0,dist-stop)*6));
   let clearance=Infinity;for(const q of cars){if(q===o||q.axis!==o.axis||q.dir!==o.dir||Math.abs(q.lane-o.lane)>.1)continue;let along=(q.t-o.t)*o.dir;if(along<=0)continue;let gap=along-(o.l+q.l)*.5-2;clearance=Math.min(clearance,Math.max(0,gap));if(gap<20)target=Math.min(target,Math.sqrt(Math.max(0,gap)*5));}
   o.v+=(target-o.v)*Math.min(1,dt*(target<o.v?5:2));let step=Math.min(o.v*dt,clearance);if(!signalGreen(o.axis,time)&&dist>=stop-.25)step=Math.min(step,Math.max(0,dist-stop));o.t+=o.dir*step;place(o,pos,false);
  }
  for(const o of people){recycle(o,pos,true);let d=(ahead(o.t,o.dir)-o.t)*o.dir,go=signalGreen(o.axis,time)||d>14||d<10;let step=go?o.v*dt:0;o.t+=o.dir*step;place(o,pos,true);if(o.g.visible)o.legs.forEach((l,i)=>l.rotation.x=go?Math.sin(time*6+i*Math.PI)*.55:0);}
  let cx=nearest(pos.x),cz=nearest(pos.z);for(let i=0;i<heads.length;i++){let h=heads[i],j=Math.floor(i/2),x=cx+(j%3-1)*64,z=cz+(Math.floor(j/3)-1)*64;h.g.position.set(x+(h.axis?9:-9),.24,z+(h.axis?-9:9));h.g.visible=!riverX(h.g.position.x+originX);h.g.rotation.y=h.axis?0:Math.PI/2;let green=signalGreen(h.axis,time),phase=time%24,amber=h.axis?phase>=22:phase>=10&&phase<12;h.lights[0].color.setHex(!green&&!amber?0xf04b43:0x282d32);h.lights[1].color.setHex(amber?0xffc14b:0x282d32);h.lights[2].color.setHex(green?0x56e080:0x282d32);}
 }};
}
