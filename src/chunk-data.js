import {rng,districtAt} from './world/districts.js?v=050';
import {templates,structures,rooftopBoxes} from './world/buildings.js?v=050';
const S=64;
export const pal={road:0x394451,walk:0x9d9b9a,curb:0xc4b6a6,line:0xf3d9a1,white:0xe4e6e4,soil:0x9a8869,grass:0x638b57,leaf:0x39734c,leaf2:0x6b9650,trunk:0x79533d,metal:0x586779,roof:0x5a6775,glass:0x578fa9,glass2:0x8bbac5,light:0xe7be83,brick:0x99665b,brick2:0xb5816b,cream:0xd4bfa2,stone:0x8f9da4,shadow:0x444d60,water:0x72a8bc,green:0x75966b};
function tree(A,x,z,s=1){A.push([x,1.55*s,z,.37*s,3.1*s,.37*s,pal.trunk],[x,3.25*s,z,2.5*s,1.65*s,2.5*s,pal.leaf],[x-.6*s,4.2*s,z,1.5*s,1.1*s,1.6*s,pal.leaf2],[x+.7*s,3.7*s,z-.45*s,1.3*s,1.3*s,1.5*s,pal.leaf2]);}

const accents=[0x9d4d4d,0x357d77,0x395c85,0xc99a51], glass=[0x456f85,0x6e9fb5,0xa1c5d0],dark=0x424955;
export function describeBlock(ix,iz){
 if((ix===1&&iz===0)||(ix===0&&iz===0))return null;
 let r=rng(ix,iz),district=districtAt(ix,iz),h=district.min+r()*(district.max-district.min),w=28+r()*10,d=28+r()*10,type=district.types[Math.floor(r()*district.types.length)];
 const spawn=ix===0&&iz===-1;
 if(spawn){h=31;w=34;d=34;type=7;}
 if(Math.max(Math.abs(ix),Math.abs(iz))>3&&((ix%5+5)%5===1)&&((iz%5+5)%5===2)&&r()<.65)return null;
 // A tall frontage at regular intervals maintains real web opportunities in low-rise districts.
 if(!spawn&&(ix+iz)%4===0)h=Math.max(h,58);
 let parts=structures(type,w,d,h,spawn);parts.push(...rooftopBoxes(parts,spawn,type));
 return {id:ix+','+iz,ix,iz,x:ix*S,z:iz*S,w,d,h,type,style:type,district:district.name,spawn,parts};
}
function building(A,b,r,lod){
 const [name,facade,trim,style]=templates[b.type],put=(...a)=>A.push(a),glassStyle=style==='glass',retail=style==='retail',stone=style==='stone',deco=style==='deco',brick=style==='brick';
 for(const p of b.parts){
  const {x,z,w,d,y0,y1,role}=p,H=y1-y0,mid=(y0+y1)/2;
  if(role==='hvac'||role==='tank'||role==='access'){
   let co=role==='tank'?0xa17c56:pal.metal;put(x,mid,z,w,H,d,co);put(x,y1+.20,z,w+.12,.40,d+.12,trim);put(x,y1+.46,z,w,.13,d,pal.roof);
   if(lod===2&&role==='hvac')for(let i=-1;i<=1;i++)put(x+i*.7,mid,z+d/2+.03,.42,.7,.07,dark);
   if(lod===2&&role==='tank')for(let i=1;i<=3;i++){let y=y0+H*i/4;put(x,y,z,w+.10,.12,d+.10,pal.metal);}
   continue;
  }
  let co=role==='crown'?trim:facade;put(x,mid,z,w,H,d,co);
  put(x,y1+.20,z,w+.18,.40,d+.18,trim);put(x,y1+.465,z,Math.max(.1,w-.12),.13,Math.max(.1,d-.12),pal.roof);
  if(lod===0||role==='crown'){
   if(role==='crown'&&lod>0&&w>2&&d>2){for(const sign of [-1,1]){put(x,y0+H*.50,z+sign*(d/2+.04),w*.48,Math.min(H*.56,w*.48),.08,dark);put(x+sign*(w/2+.04),y0+H*.50,z,.08,Math.min(H*.56,d*.48),d*.48,dark);}}
   continue;
  }
  // Medium detail preserves the rhythm of all four façades.
  const step=glassStyle?3.7:4.2,cols=Math.max(1,Math.floor(w/(glassStyle?4.2:4.8))),rows=Math.max(1,Math.floor(d/(glassStyle?4.2:4.8)));
  const bottom=Math.max(y0+2.4,y0===0?5.4:0);
  if(lod===1){for(let y=bottom;y<y1-1;y+=step*2){for(const sign of [-1,1]){put(x,y,z+sign*(d/2+.04),w*.88,1.8,.08,glass[0]);put(x+sign*(w/2+.04),y,z,.08,1.8,d*.88,glass[0]);}}continue;}
  let floor=0;
  if(b.type===15&&y0>0&&w>=5&&d>=5){
   const clockY=y1-Math.min(3.4,H*.27),sz=Math.min(w*.57,d*.57,H*.43);
   for(const sign of [-1,1]){let zz=z+sign*(d/2+.24),xx=x+sign*(w/2+.24);put(x,clockY,zz,sz+.36,sz+.36,.13,dark);put(x,clockY,zz+sign*.09,sz,sz,.07,0xe8d8b8);put(x,clockY+sz*.14,zz+sign*.16,.13,sz*.29,.04,dark);put(x+sz*.13,clockY,zz+sign*.16,sz*.27,.13,.04,dark);put(xx,clockY,z,.13,sz+.36,sz+.36,dark);put(xx+sign*.09,clockY,z,.07,sz,sz,0xe8d8b8);put(xx+sign*.16,clockY+sz*.14,z,.04,sz*.29,.13,dark);put(xx+sign*.16,clockY,z+sz*.13,.04,.13,sz*.27,dark);}
  }
  for(let y=bottom;y<y1-1.25;y+=step,floor++){
   for(const sign of [-1,1]){
    for(let k=0;k<cols;k++){let px=x+(k-(cols-1)/2)*w/cols,gw=Math.min(glassStyle?3.0:2.2,w/cols*.74),gh=glassStyle?2.7:2.35,g=glass[Math.floor(r()*glass.length)];
     put(px,y,z+sign*(d/2+.09),gw+.24,gh+.28,.16,trim);put(px,y,z+sign*(d/2+.20),gw,gh,.075,b.type===19?dark:g);
     if((brick||stone)&&floor%3===0&&k%3===1){put(px,y-1.45,z+sign*(d/2+.40),gw+.48,.19,.68,trim);}
    }
    for(let k=0;k<rows;k++){let pz=z+(k-(rows-1)/2)*d/rows,gw=Math.min(glassStyle?3.0:2.2,d/rows*.74),gh=glassStyle?2.7:2.35;
     put(x+sign*(w/2+.09),y,pz,.16,gh+.28,gw+.24,trim);put(x+sign*(w/2+.20),y,pz,.075,gh,gw,b.type===19?dark:glass[Math.floor(r()*glass.length)]);
    }
   }
   if(floor%3===0||deco){put(x,y+1.52,z,w+.24,.16,d+.24,trim);}
  }
  // Art Deco vertical pilasters, glass mullions, stone corner quoins.
  if(deco||glassStyle||stone){for(const sign of [-1,1]){for(const k of [-1,0,1]){let px=x+k*w*.40;put(px,mid,z+sign*(d/2+.12),deco?.45:.24,H,.24,trim);let pz=z+k*d*.40;put(x+sign*(w/2+.12),mid,pz,.24,H,deco?.45:.24,trim);}}}
  // Ground floor entrances, lobby glazing, awnings, storefront panels.
  if(y0===0){for(const sign of [-1,1]){for(let k=-1;k<=1;k++){let px=x+k*Math.min(5,w*.26);put(px,2.0,z+sign*(d/2+.10),3.6,3.4,.18,dark);put(px,2.0,z+sign*(d/2+.23),3.12,2.85,.09,glass[1]);if(retail||brick){let ac=accents[(b.type+k+4)%4];put(px,3.75,z+sign*(d/2+.46),3.85,.30,.82,ac);put(px,4.18,z+sign*(d/2+.18),3.55,.38,.14,trim);}}}
   for(const sign of [-1,1])put(x+sign*(w/2+.06),2.0,z,.12,3.1,Math.min(8,d*.56),glass[0]);
   for(const sign of [-1,1]){
    let front=z+sign*(d/2+.31);
    if(b.type===14){put(x,5.7,front,Math.min(w*.75,18),2.4,.30,0xa54c60);put(x,5.7,front+sign*.18,Math.min(w*.63,15),1.65,.07,0xe6c681);for(let k=-5;k<=5;k++)put(x+k*1.25,4.8,front+sign*.22,.22,.22,.12,0xffd794,0xffd794);}
    if(b.type===16||b.type===17){for(const k of [-2,-1,1,2])put(x+k*w*.15,3.2,front,.48,5.9,.42,trim);put(x,6.35,front,w*.78,.50,.54,trim);}
    if(b.type===18){for(const k of [-1,1]){put(x+k*w*.21,2.5,front,w*.26,4.4,.25,pal.metal);for(let j=0;j<7;j++)put(x+k*w*.21,.6+j*.57,front+sign*.14,w*.26,.065,.05,dark);}}
    if(b.type===10||b.type===12){put(x,4.8,front,Math.min(w*.80,20),.85,.26,accents[b.type%4]);for(let k=-3;k<=3;k++)put(x+k*1.6,4.8,front+sign*.15,.72,.26,.06,trim);}
   }
  }
  // Low-profile edge trim, deliberately below collision surface. Structural equipment uses the shared boxes.
  if(!b.spawn&&w>10&&d>10){for(const sign of [-1,1]){put(x,y1+.29,z+sign*(d/2-.18),w,.32,.22,trim);put(x+sign*(w/2-.18),y1+.29,z,.22,.32,d,trim);}}
 }
}
export function generateChunk(ix,iz,lod){
 const A=[],x=0,z=0,r=rng(ix,iz);
 A.push([x,-.13,z,S,.25,S,pal.road],[x,.09,z,46,.20,46,pal.walk],[x,.21,z,42,.08,42,pal.curb]);
 for(let i=-4;i<=4;i++){A.push([x+i*6,.012,z+32,3,.027,.13,pal.line],[x+32,.012,z+i*6,.13,.027,3,pal.line]);}
 if(lod===2){for(let j=0;j<7;j++){A.push([x-19+j*6,.024,z+25,2.8,.033,2,pal.white],[x+25,.024,z-19+j*6,2,.033,2.8,pal.white]);}for(let sign of [-1,1]){tree(A,x+sign*21,z+sign*15,.7+r()*.22);A.push([x+sign*21,1.65,z-sign*21,.14,3.3,.14,pal.metal],[x+sign*21,3.28,z-sign*21,.75,.16,.3,pal.light,pal.light]);}}
 const raw=describeBlock(ix,iz),b=raw?{...raw,x:0,z:0}:null;if(b)building(A,b,r,lod);else {A.push([x,.28,z,41,.08,41,pal.grass],[x,.34,z,3,.12,41,pal.cream],[x,.34,z,41,.12,3,pal.cream],[x+10,.39,z-10,11,.12,9,pal.water]);for(let k=0;k<(lod===2?12:lod===1?5:2);k++)tree(A,x+(r()-.5)*36,z+(r()-.5)*36,.7+r()*.5);}

 const buckets=new Map();for(const a of A){let k=a[6]+':'+(a[7]||0);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(...a.slice(0,6));}
 return [...buckets].map(([key,items])=>({key,data:new Float32Array(items)}));
}
export {rng};
