import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const C={boy:{main:0xc72b45,light:0xef4759,side:0x214e9c,dark:0x142e64,accent:0xf8f4eb,trim:0x151b33,skin:0xeeb18b,hair:0x492a22},girl:{main:0xf1edf9,light:0xffffff,side:0x292440,dark:0x18172e,accent:0xef438f,trim:0x3b1d45,skin:0xeeb18b,hair:0x61392a}};
const materials=new Map(), boxGeo=new T.BoxGeometry(1,1,1);
function mat(c,em=0){let k=c+':'+em;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,roughness:.78,metalness:.04,emissive:em,emissiveIntensity:em?.65:0}));return materials.get(k)}
function box(p,x,y,z,w,h,d,c,em=0){const m=new T.Mesh(boxGeo,mat(c,em));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const color=new T.Color();
// Exposed-face voxel mesher: one mesh per sculpted volume, not one object per voxel.
function sculpt(parent,rx,ry,rz,step,power,paint,offset=[0,0,0]){
 const nx=Math.ceil(rx/step),ny=Math.ceil(ry/step),nz=Math.ceil(rz/step),cells=new Map();
 const id=(x,y,z)=>x+','+y+','+z;
 for(let y=-ny;y<=ny;y++)for(let x=-nx;x<=nx;x++)for(let z=-nz;z<=nz;z++){
  const a=x*step,b=y*step,c=z*step;
  if(Math.pow(Math.abs(a/rx),power)+Math.pow(Math.abs(b/ry),power)+Math.pow(Math.abs(c/rz),power)<=1)cells.set(id(x,y,z),[x,y,z]);
 }
 const dirs=[[1,0,0,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[-1,0,0,[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]],[0,1,0,[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],[0,-1,0,[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],[0,0,1,[[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]]],[0,0,-1,[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]]];
 const pos=[],nor=[],col=[],half=step/2;
 for(const [x,y,z] of cells.values())for(const [dx,dy,dz,verts] of dirs){
  if(cells.has(id(x+dx,y+dy,z+dz)))continue;
  color.setHex(paint(x*step,y*step,z*step,dx,dy,dz));const hash=((x*73856093^y*19349663^z*83492791)>>>0)%19; color.multiplyScalar(.92+hash/180);
  for(const v of [0,1,2,0,2,3]){let q=verts[v];pos.push(x*step+q[0]*half+offset[0],y*step+q[1]*half+offset[1],z*step+q[2]*half+offset[2]);nor.push(dx,dy,dz);col.push(color.r,color.g,color.b)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeBoundingSphere();
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function pixels(p,pattern,x,y,z,step,palette){const w=pattern[0].length;for(let r=0;r<pattern.length;r++)for(let c=0;c<pattern[r].length;c++){const k=pattern[r][c];if(palette[k]!==undefined)box(p,x+(c-(w-1)/2)*step,y+((pattern.length-1)/2-r)*step,z,step*.99,step*.99,step*.65,palette[k]);}}
function line(p,a,b,r,c){const av=new T.Vector3(...a),bv=new T.Vector3(...b),delta=bv.clone().sub(av);const m=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),5),mat(c));m.position.copy(av.add(bv).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());p.add(m);return m}
const emblem=['...XX...','X..XX..X','.X.XX.X.','..XXXX..','XX.XX.XX','..XXXX..','.X.XX.X.','X..XX..X'];
function build(type,scene){
 const c=C[type],girl=type==='girl',root=group(scene),rig=group(root,0,1.43,0),torso=group(rig),head=group(rig,0,.86,0);
 // torso and sculpted waist; separate joint groups for smooth animation
 sculpt(torso,.43,.49,.25,.075,3.4,(x,y,z)=>Math.abs(x)>.29?c.side:c.main,[0,.12,0]);
 sculpt(torso,.38,.20,.245,.075,4,()=>c.side,[0,-.31,0]);
 box(torso,0,-.17,.255,.57,.085,.035,c.dark);
 pixels(torso,emblem,0,.17,.30,.045,{X:c.accent});
 pixels(torso,emblem,0,.17,-.30,.045,{X:c.accent});
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const a=group(rig,s*.47,.36,0),el=group(a,0,-.31,0),hand=group(el,0,-.30,0);
  sculpt(a,.145,.20,.15,.055,3.5,()=>girl?c.main:c.side,[0,-.15,0]);
  sculpt(el,.135,.18,.14,.052,3.5,(x,y)=>y<.02?c.accent:girl?c.main:c.main,[0,-.13,0]);
  sculpt(hand,.16,.14,.145,.052,3.2,()=>girl?c.accent:c.main,[0,-.045,0]);
  box(hand,s*.125,-.045,.085,.085,.13,.13,girl?c.main:c.light);
  for(let j=0;j<3;j++)box(hand,(j-1)*.075,-.16,.045,.066,.055,.14,girl?c.accent:c.light);
  box(el,0,-.22,.14,.15,.07,.055,c.trim);box(el,0,-.22,.175,.066,.038,.035,c.accent);
  arms.push({a,el,hand,s});
  const hip=group(rig,s*.21,-.42,0),knee=group(hip,0,-.43,0),foot=group(knee,0,-.38,0);
  sculpt(hip,.18,.25,.19,.065,3.4,()=>c.side,[0,-.19,0]);sculpt(knee,.17,.24,.18,.06,3.5,(x,y)=>y<.02?(girl?c.accent:c.main):c.side,[0,-.17,0]);
  sculpt(foot,.20,.14,.29,.055,3.8,()=>girl?c.main:c.main,[0,-.025,.09]);
  box(foot,0,-.15,.09,.39,.065,.53,0xf3edf2);box(foot,0,-.07,.28,.32,.06,.11,girl?c.accent:c.light);
  for(let j=0;j<3;j++)box(foot,0,.07-j*.012,.08+j*.085,.23,.023,.045,c.accent);
  legs.push({hip,knee,foot,s});
 }
 const masked=group(head),unmasked=group(head);
 const rx=.79,ry=.76,rz=.70,st=.057,pow=2.8;
 const faceZ=(x,y)=>rz*Math.pow(Math.max(0,1-Math.pow(Math.abs(x/rx),pow)-Math.pow(Math.abs(y/ry),pow)),1/pow);
 const surf=(p,x,y,w,h,d,co)=>box(p,x,y,faceZ(x,y)+.025+d/2,w,h,d,co);
 // Sculpted rounded head with built-in web pattern on mask shell.
 sculpt(masked,rx,ry,rz,st,pow,(x,y,z,dx,dy,dz)=>{
  if(girl)return c.main;
  const lon=Math.atan2(x,z),lat=Math.atan2(y,Math.hypot(x,z));
  const mer=Math.abs(Math.sin(lon*4)),par=Math.abs(Math.sin((lat+.07)*5.3));
  return mer<.14||par<.12?0x852538:c.main;
 });
 // expressive angular eye lenses follow the curved surface cell by cell.
 function maskEye(s){const rows=['..XXXXXX.','.XXXXXXXX','XXXXXXXXX','XXXXXXXX.','.XXXXXX..','..XXXX...'];
 for(let r=0;r<rows.length;r++)for(let j=0;j<rows[r].length;j++)if(rows[r][j]==='X'){
 const x=s*(.13+j*.055),y=.19-r*.057+j*.018;surf(masked,x,y,.071,.071,.034,c.trim);
 }
 for(let r=1;r<rows.length-1;r++)for(let j=1;j<rows[r].length-1;j++)if(rows[r][j]==='X'&&rows[r-1][j]==='X'&&rows[r+1][j]==='X'&&rows[r][j-1]==='X'&&rows[r][j+1]==='X'){
 const x=s*(.13+j*.055),y=.19-r*.057+j*.018;surf(masked,x,y,.057,.057,.063,0xf9f7ff);
 }}
 maskEye(-1);maskEye(1);
 if(girl){
  // open hood rim, carved in stepped blocks around the mask rather than a solid overlapping sphere
  for(let k=0;k<=22;k++){let a=Math.PI*.08+k*Math.PI*.84/22;let x=.82*Math.cos(a),y=.78*Math.sin(a);box(masked,x,y,.30,.145,.14,.43,c.main);box(masked,x*.91,y*.92,.54,.085,.09,.16,c.accent);}
  for(const s of [-1,1])for(let j=0;j<5;j++){box(masked,s*(.75-j*.025),.16-j*.14,.25,.13,.15,.51,c.main);box(masked,s*(.69-j*.024),.16-j*.14,.52,.065,.15,.13,c.accent)}
 }
 sculpt(unmasked,rx,ry,rz,st,pow,(x,y,z)=>{if(y>.48||z<-.16&&y>-.42||Math.abs(x)>.65&&y>.05)return c.hair;return c.skin;});
 // Hair locks are individually stepped and sculpted; dark roots and lighter tips.
 const locks=girl?[[-.48,.46,.28,.26,.25,.42,-.56],[-.22,.61,.30,.28,.25,.43,-.72],[.12,.62,.30,.30,.23,.43,-.70],[.44,.53,.27,.25,.23,.38,.35],[.61,.28,.04,.16,.31,.30,.10]]:[[-.50,.42,.32,.23,.22,.34,-.48],[-.26,.59,.33,.26,.24,.39,-.60],[.04,.64,.30,.28,.22,.42,-.52],[.32,.59,.28,.27,.23,.39,.42],[.55,.39,.20,.20,.25,.34,.42]];
 for(const [x,y,z,a,b,d,rot] of locks){const g=group(unmasked,x,y,z);g.rotation.z=rot;sculpt(g,a,b,d,.055,2.8,(x,y,z)=>y>.08?girl?0x8a5035:0x68402e:c.hair);}
 for(const s of [-1,1]){sculpt(unmasked,.13,.18,.13,.045,2.5,()=>c.skin,[s*.77,-.12,-.015]);box(unmasked,s*.82,-.11,.075,.075,.12,.045,0xd88e72);}
 const pony=group(unmasked,.38,.52,-.52);if(girl){
  box(pony,0,.01,-.07,.24,.20,.20,c.accent);
  for(let j=0;j<6;j++){const seg=group(pony,.10+j*.085,.05-j*.15,-.15-j*.11);seg.rotation.z=.35;sculpt(seg,.24-j*.018,.21,.24-j*.012,.06,2.8,(x,y)=>y>.05?0x895137:c.hair);}
 }
 const eyes=group(unmasked),closed=group(unmasked),brows=group(unmasked),mouths=[];
 for(const s of [-1,1]){
  // layered whites, irises, dark outline, highlights.
  const ex=s*.31;
  for(let r=0;r<6;r++)for(let j=0;j<5;j++){if((r===0||r===5)&&(j===0||j===4))continue;let x=ex+(j-2)*.055,y=.145-r*.06;surf(eyes,x,y,.060,.066,.038,0x382629);}
  for(let r=0;r<4;r++)for(let j=0;j<3;j++){let x=ex+(j-1)*.063,y=.087-r*.068;surf(eyes,x,y,.068,.072,.065,0xfff5ee);}
  for(let r=0;r<4;r++)for(let j=0;j<2;j++){let x=ex+(j-.65)*.059,y=.08-r*.064;surf(eyes,x,y,.063,.069,.085,r===3?0x8c5533:0x392422);}
  surf(eyes,ex-.025,.077,.066,.067,.114,0xffffff);surf(eyes,ex+.048,-.071,.034,.036,.111,0xe9d0a6);
  for(let j=0;j<5;j++){const x=ex+(j-2)*.055,y=.015+.045*(1-Math.abs(j-2)/2);surf(closed,x,y,.064,.045,.066,0x4a2b29);}
  for(let j=0;j<4;j++){let x=ex+(j-1.5)*.065,y=.245+(j===1||j===2?.025:0);surf(brows,x,y,.068,.055,.05,c.hair);}
  for(let j=0;j<3;j++)surf(unmasked,s*(.36+j*.045),-.23,.048,.035,.023,0xe58e85);
 }
 surf(unmasked,0,-.14,.105,.09,.09,0xf2bc96);
 const patterns=[['X.....X','.XXXXX.','..XXX..'],['.XXX.','XXXXX','XX.XX','XXXXX','.XXX.'],['X...X','.XXX.'],['..X..','.XXX.','XX.XX']];
 for(let i=0;i<patterns.length;i++){let g=group(unmasked);let pat=patterns[i];for(let r=0;r<pat.length;r++)for(let j=0;j<pat[r].length;j++)if(pat[r][j]==='X'){const x=(j-(pat[r].length-1)/2)*.055,y=-.29-r*.048;surf(g,x,y,.059,.052,.043,0x762f33);if(i===0&&r===1&&j>1&&j<5)surf(g,x,y+.008,.056,.024,.060,0xffeae1);}g.visible=i===0;mouths.push(g);}
 closed.visible=false;masked.visible=false;
 return {root,rig,torso,head,arms,legs,masked,unmasked,eyes,closed,brows,mouths,pony,type};
}

export {build,box,group,mat,clamp};
