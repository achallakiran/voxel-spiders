// One continuous 112m river east of the central city. Every transverse street
// has a real crossing, so neutral steering never needs a forced turn.
export const WATER_Y=-5.4;
export const riverTile=ix=>ix===4||ix===5;
export const riverX=x=>x>232&&x<344;
const roadLine=v=>Math.round((v-32)/64)*64+32;
export const isOpenWater=(x,z)=>riverX(x)&&Math.abs(z-roadLine(z))>12;
export const bridgeKind=row=>((row%3+3)%3===0?'suspension':(row%3+3)%3===1?'truss':'viaduct');
const stone=0xa9a99d,steel=0x617c85,trim=0xc5c2b0,deck=0x394451,walk=0xb7b2a5,water=0x508da6;
export function riverDescriptor(ix,iz){
 if(!riverTile(ix))return null;
 const parts=[],add=(x,z,y0,y1,w,d,role)=>parts.push({x,z,y0,y1,w,d,role});
 // Dry promenades extend eight meters into each edge of the river tile.
 add(ix===4?-28:28,0,-6,-.53,8,64,'bank');
 if(((iz%3)+3)%3===0)add(ix===4?-21:21,0,-.9,-.53,6,7,'pier');
 for(const sign of [-1,1]){
  const row=iz+(sign===-1?-1:0),kind=bridgeKind(row),z=sign*26;
  add(0,z,-.90,-.53,64,12,'bridgeDeck');
  const H=kind==='suspension'?53:kind==='truss'?43:35;
  // Two separate real pillars per crossing segment (one on each side of street).
  add(0,sign*21.5,-6,H,3.5,3.5,'bridgeTower');
  // Crossbar half connects to the neighbouring tile, but does not block the road.
  add(0,sign*27,H-4,H-1,3.1,10,'bridgeBeam');
  add(0,sign*21.5,H,H+1.5,2.7,2.7,'bridgeCrown');
 }
 return {id:ix+','+iz,ix,iz,x:ix*64,z:iz*64,w:64,d:64,h:55,type:-1,style:-1,district:'waterfront',parts};
}
export function renderRiver(A,ix,iz,lod,b){
 const p=(...a)=>A.push(a);
 p(0,WATER_Y-.12,0,64,.24,64,water);
 for(const q of b.parts){
  const {x,z,w,d,y0,y1,role}=q,co=role==='bank'?stone:role==='pier'?0x957656:role==='bridgeDeck'?deck:role==='bridgeTower'?stone:steel;
  p(x,(y0+y1)/2,z,w,y1-y0,d,co);
  p(x,y1+.265,z,w,.53,d,role==='bank'?walk:role==='pier'?0xb09169:role==='bridgeDeck'?deck:trim);
  if(lod>0&&role==='bridgeTower'){for(let y=2;y<y1-1;y+=7){p(x,y,z,w+.18,.30,d+.18,trim);}p(x,y1-1.3,z,w+.24,.24,d+.24,steel);}
 }
 const bank=ix===4?-28:28,edge=ix===4?-24:24;
 // Promenade paving, lamps, railing and benches. Road crossing gaps remain clear.
 if(lod>0){
  for(let k=-3;k<=3;k++){p(bank,.016,k*6,7.9,.035,.12,stone);}
  for(const sign of [-1,1]){
   if(((iz%3)+3)%3!==0)p(edge,.62,sign*9,.14,.14,18,steel);else p(edge,.62,sign*11,.14,.14,14,steel);
   for(let j=0;j<5;j++)if(((iz%3)+3)%3!==0||j>0)p(edge,.43,sign*(2+j*3.5),.16,.86,.16,steel);
   p(bank,1.85,sign*14,.16,3.7,.16,steel);p(bank,3.71,sign*14,.65,.18,.40,trim);p(bank,3.58,sign*14,.46,.12,.31,0xf9d7a0,0xf9d7a0);
   if(lod===2){p(bank,.64,sign*5,.62,.16,2.2,0x9a7655);p(bank+(ix===4?-.28:.28),1.05,sign*5,.13,.42,2.2,0x9a7655);for(const k of [-1,1])p(bank,.36,sign*5+k*.72,.58,.50,.14,steel);}
  }
 }
 for(const sign of [-1,1]){
  const row=iz+(sign===-1?-1:0),kind=bridgeKind(row),H=kind==='suspension'?53:kind==='truss'?43:35;
  const z=sign*21.5;
  // All spans share a drivable roadway and a narrow walkway on each side.
  p(0,.10,sign*21.0,64,.20,2.0,walk);
  for(let i=-4;i<=4;i++)p(i*6,.014,sign*31.92,3,.028,.12,0xf1d9a0);
  if(lod>0){
   p(0,.65,sign*20.15,64,.14,.15,steel);
   for(let i=-5;i<=5;i++)p(i*5.6,.45,sign*20.15,.13,.90,.14,steel);
   // Voxel stepped cable profile, identical silhouette across medium/near LOD.
   const step=lod===2?4:8;
   for(let x=-32+step/2;x<32;x+=step){
    let u=Math.abs(x)/32,y=kind==='suspension'?H-2-(H-13)*u*u:kind==='truss'?H-3-(H-12)*u:H-4-(H-9)*u;
    p(x,y,z,step+.08,.52,.52,steel);
    if(lod===2&&Math.abs(x)>3){p(x,y/2,z,.16,y,.16,steel);}
   }
   if(lod===2)for(let i=-2;i<=2;i++){let x=i*12;p(x,2.1,sign*22,.13,4.0,.13,steel);p(x,4.07,sign*22,.55,.18,.40,trim);p(x,3.94,sign*22,.35,.13,.30,0xf6d6a5,0xf6d6a5);}
  }
 }
 // Thin scattered glints supplement the continuous water surface without affecting physics.
 if(lod>0)for(let i=0;i<6;i++){let x=((i*19+iz*7+ix*3)%45+45)%45-22,z=((i*13+iz*5)%32+32)%32-16;p(x,WATER_Y+.014,z,2.5+(i%3),.018,.12,0x80b4c4);}
}
