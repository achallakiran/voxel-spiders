import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {WATER_Y} from '../world/waterfront.js?v=052';
export function makeBoats(scene){
 const root=new T.Group();scene.add(root);const geo=new T.BoxGeometry(1,1,1),mats=new Map(),boats=[];
 function box(g,x,y,z,w,h,d,c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.65}));let o=new T.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);}
 for(let i=0;i<8;i++){const g=new T.Group();root.add(g);let type=i%3,L=type===0?10:type===1?7:5,W=type===0?3.5:2.5,c=[0xe3d7bd,0x8b5050,0xe1bc6b][type];
  box(g,0,.1,0,W,.65,L*.83,0x344d5f);box(g,0,.48,0,W*.85,.20,L*.85,c);box(g,0,.32,L*.44,W*.62,.50,L*.13,c);
  box(g,0,.95,-L*.13,W*.65,.75,L*.40,c);box(g,0,1.34,-L*.13,W*.72,.12,L*.43,0xe3e0d1);
  for(const s of [-1,1]){box(g,s*W*.33,1.04,-L*.13,.06,.36,L*.31,0x6b9db1);box(g,s*W*.33,.68,L*.19,.10,.10,L*.30,c);}
  box(g,0,1.02,L*.07,W*.56,.33,.07,0x6b9db1);
  if(type===0){box(g,0,1.55,-L*.27,.18,.43,.18,0x4f5c62);box(g,0,1.72,-L*.27,.74,.10,.10,0x4f5c62);}
  for(let j=0;j<4;j++)for(const s of [-1,1])box(g,s*(.8+j*.34),.015,-L*.52-j*.65,.22,.035,.52,0x92c7d4);
  boats.push({g,x:243+i*12.5,z:i*51-180,dir:i%2?1:-1,speed:2.8+i%3*.8});
 }
 return {update(dt,time,pos,ox,oz){for(const b of boats){let center=pos.z+oz;b.z+=b.dir*b.speed*dt;if(b.z<center-230)b.z+=460;if(b.z>center+230)b.z-=460;b.g.position.set(b.x-ox,WATER_Y+.07+Math.sin(time*1.8+b.x)*.035,b.z-oz);b.g.rotation.y=b.dir>0?0:Math.PI;b.g.rotation.z=Math.sin(time*1.35+b.x)*.018;b.g.visible=Math.hypot(b.g.position.x-pos.x,b.g.position.z-pos.z)<280;}}};
}
