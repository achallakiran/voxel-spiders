const S=64;
export const pal={road:0x394451,walk:0x9d9b9a,curb:0xc4b6a6,line:0xf3d9a1,white:0xe4e6e4,soil:0x9a8869,grass:0x638b57,leaf:0x39734c,leaf2:0x6b9650,trunk:0x79533d,metal:0x586779,roof:0x5a6775,glass:0x578fa9,glass2:0x8bbac5,light:0xe7be83,brick:0x99665b,brick2:0xb5816b,cream:0xd4bfa2,stone:0x8f9da4,shadow:0x444d60,water:0x72a8bc,green:0x75966b};
function rng(x,z){let h=Math.imul(x+731,374761393)^Math.imul(z+541,668265263);return ()=>{h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}}

function tree(A,x,z,s=1){A.push([x,1.55*s,z,.37*s,3.1*s,.37*s,pal.trunk],[x,3.25*s,z,2.5*s,1.65*s,2.5*s,pal.leaf],[x-.6*s,4.2*s,z,1.5*s,1.1*s,1.6*s,pal.leaf2],[x+.7*s,3.7*s,z-.45*s,1.3*s,1.3*s,1.5*s,pal.leaf2]);}
function building(A,b,r,lod){const {x,z,w,d,h,style}=b, facade=[pal.brick,pal.stone,pal.cream,0x536d83][style], trim=[pal.brick2,0xb7c8cb,0xb8a18a,0x9ab6c7][style];const put=(...a)=>A.push(a);
 put(x,h/2,z,w,h,d,facade);put(x,h+.22,z,w+.36,.44,d+.36,trim);put(x,h+.46,z,w-.7,.13,d-.7,pal.roof);
 if(lod===0)return;
 if(lod===1){for(let y=6;y<h-2;y+=8){for(const sign of [-1,1]){put(x,y,z+sign*(d/2+.03),w-.8,1.6,.10,pal.glass);put(x+sign*(w/2+.03),y,z,.10,1.6,d-.8,pal.glass);}}return;}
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
