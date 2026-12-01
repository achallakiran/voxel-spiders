import {rng} from './districts.js?v=050';
const C={road:0x394451,walk:0xaaa6a1,curb:0xc4b6a6,line:0xf1d9a0,white:0xe8e7df,soil:0x8e785b,grass:0x648f59,leaf:0x39734c,leaf2:0x6b9650,trunk:0x79533d,metal:0x586779,water:0x72a8bc,stone:0xb8b4a7};
const flowers=[0xe2a650,0xe8c16d,0xd95e7f,0xf0b1bf,0xded3b8,0x9a87ca,0x6e96ce,0xe47253,0xf4d986,0xaac774,0xc77cb6,0xf4eee2];
const leaves=[0x38754b,0x548749,0x729b4f,0x8caa58,0x507d65,0x376d63,0x9a9f51,0xb38c4e];
const wood=0x9a7655,steel=0x4d5962;
function tree(A,x,z,s,type,lod=2,base=.25){
 let c=leaves[type%8],p=(dx,y,dz,w,h,d,co)=>A.push([x+dx*s,base+y*s,z+dz*s,w*s,h*s,d*s,co]);
 p(0,1.5,0,.32,3,.32,C.trunk);
 if(lod===0){p(0,3.7,0,2.9,2.4,2.9,c);return;}
 if(type===4||type===5){for(let i=0;i<4;i++){let w=3.15-i*.64;p(0,2.6+i*.68,0,w,.84,w,i%2?C.leaf:c);}return;}
 if(type===2||type===6){p(0,3.5,0,2.3,2.6,2.2,c);p(0,5,0,1.25,1.15,1.2,C.leaf2);return;}
 p(0,3.3,0,2.7,1.45,2.65,c);p(-.67,4.12,.24,1.5,1.35,1.6,type===7?0xd4a657:C.leaf2);p(.68,3.9,-.45,1.55,1.45,1.5,c);
 if(lod===2){p(.10,4.7,-.05,1.25,.68,1.15,c);p(-1.0,3.45,-.66,.9,1.1,1.1,c);}
}
function bench(A,x,z,axis=0){let p=(dx,y,dz,w,h,d,c)=>A.push([x+(axis?dz:dx),y,z+(axis?dx:dz),axis?d:w,h,axis?w:d,c]);p(0,.74,0,2.0,.15,.64,wood);p(0,1.13,-.25,2,.48,.12,wood);for(const s of [-1,1]){p(s*.70,.48,0,.13,.50,.52,steel);p(s*.94,.99,0,.12,.12,.69,steel);}}
function planter(A,x,z,style,r){A.push([x,.51,z,2.0,.53,1.25,C.stone],[x,.82,z,1.78,.17,1.03,C.soil]);for(let i=0;i<5;i++){let px=x+(i-2)*.30,pz=z+(r()-.5)*.60;A.push([px,1.02,pz,.14,.38,.14,C.leaf],[px,1.25,pz,.30,.22,.30,flowers[(style+i)%12]]);}}
function lamp(A,x,z,axis){A.push([x,.43,z,.48,.38,.48,steel],[x,2.2,z,.16,4,.16,steel],[x+(axis?.32:0),4.23,z+(axis?0:.32),axis?.85:.28,.17,axis?.28:.85,steel],[x+(axis?.49:0),4.1,z+(axis?0:.49),.38,.20,.38,0xffdfaa,0xffcf85]);}
function hydrant(A,x,z){A.push([x,.49,z,.32,.55,.32,0xa9413d],[x,.84,z,.42,.20,.42,0xc65849],[x,.62,z,.62,.19,.19,0xa9413d]);}
function bin(A,x,z){A.push([x,.65,z,.58,.80,.55,0x53665d],[x,1.08,z,.66,.12,.63,steel]);}
function bollard(A,x,z){A.push([x,.70,z,.19,.94,.19,steel],[x,1.06,z,.21,.12,.21,0xd6c7a3]);}
export function street(A,ix,iz,lod,b){
 const r=rng(ix+381,iz-541),p=(...v)=>A.push(v);
 p(0,-.13,0,64,.25,64,C.road);p(0,.09,0,46,.20,46,C.walk);p(0,.21,0,42,.08,42,C.curb);
 // Centerlines split at the block edge; intersections themselves stay clear.
 for(const s of [-1,1])for(let i=-3;i<=3;i++){p(i*6,.012,s*31.94,3,.027,.12,C.line);p(s*31.94,.012,i*6,.12,.027,3,C.line);}
 if(lod===0)return;
 for(const s of [-1,1])for(let i=-2;i<=2;i++){
  p(s*26,.026,i*2.15+26*s,1.8,.045,.76,C.white);
  p(i*2.15+26*s,.026,s*26,.76,.045,1.8,C.white);
 }
 // Crosswalks span the road in two halves belonging to adjacent chunks.
 for(const s of [-1,1])for(const t of [-1,1])for(let i=0;i<4;i++){
  p(s*(24.6+i*1.85),.027,t*23.9,.82,.035,2.4,C.white);
  p(s*23.9,.027,t*(24.6+i*1.85),2.4,.035,.82,C.white);
 }
 if(lod===2){
  for(const side of [-1,1])for(let k=-3;k<=3;k++){p(side*22.45,.21,k*6,1,.035,.10,0x858783);p(k*6,.21,side*22.45,.10,.035,1,0x858783);}
  for(const side of [-1,1]){
   tree(A,side*21.5,-side*10,.78+r()*.24,Math.floor(r()*8),lod);
   lamp(A,side*22,side*17,1);lamp(A,-side*17,side*22,0);
   hydrant(A,side*22,side*10);bin(A,-side*10,side*21.8);
   if(b&&['commercial','entertainment','civic'].includes(b.district)){planter(A,side*7,side*21,Math.floor(r()*12),r);bench(A,side*13,-side*21);}
   else {bench(A,side*11,side*21);planter(A,side*17,-side*21,Math.floor(r()*12),r);}
   for(let k=0;k<3;k++)bollard(A,side*(19.3+k*1.2),side*22.2);
  }
 }
}
export function park(A,ix,iz,lod){
 let r=rng(ix-99,iz+211),p=(...v)=>A.push(v);
 p(0,.28,0,41,.08,41,C.grass);
 p(0,.34,0,3,.12,41,0xd3c6a9);p(0,.34,0,41,.12,3,0xd3c6a9);
 p(10,.36,-10,12,.13,10,C.stone);p(10,.44,-10,10.8,.07,8.8,C.water);
 // Paved central plaza and low fountain with a small stylized water column.
 p(0,.40,0,8,.15,8,C.stone);p(0,.65,0,5.2,.35,5.2,C.stone);p(0,.88,0,4.6,.12,4.6,C.water);p(0,1.13,0,.72,.44,.72,C.stone);
 if(lod>0){p(0,1.66,0,.22,1.0,.22,0xa4d9e3);p(0,2.14,0,.80,.10,.80,0xa4d9e3);}
 const sites=[[-15,-15],[-7,-15],[-15,-7],[-7,-7],[-15,7],[-7,7],[-15,15],[-7,15],[7,7],[15,7],[7,15],[15,15],[17,-17]];
 for(let i=0;i<(lod===2?sites.length:lod===1?8:3);i++){let [x,z]=sites[i];tree(A,x,z,.85+r()*.30,Math.floor(r()*8),lod,.32);}
 if(lod===2){for(const s of [-1,1]){bench(A,s*5,3.5);bench(A,s*5,-3.5);bench(A,3.5,s*14,1);for(let j=0;j<3;j++)planter(A,s*(6+j*4),s*19,Math.floor(r()*12),r);lamp(A,s*2.8,s*17,0);}
  // Low ornamental bridge over the pond; no new swing anchors.
  p(10,.72,-10,2.8,.25,11.2,wood);for(const s of [-1,1]){p(10+s*1.3,1.13,-10,.13,.15,10.7,wood);for(let k=-2;k<=2;k++)p(10+s*1.3,.98,-10+k*2,.14,.65,.14,wood);}
 }
}
