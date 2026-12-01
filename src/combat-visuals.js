import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {MOVES} from './combat.js?v=055';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
// Articulated chamber, extension and recovery; signs adapted from Stone Lotus
// to this rig's downward limb axes and +Z forward convention.
export function combatPose(h,combat){
 let a=combat.action;if(!a&&!combat.guard&&combat.stagger<=0&&combat.health>0)return;
 let {rig,head,arms,legs}=h;
 const guard=()=>{rig.rotation.set(.10,0,0);for(const arm of arms){arm.a.rotation.set(-.66,0,arm.s*.27);arm.el.rotation.set(-1.65,0,0);}for(const l of legs){l.hip.rotation.x=-.16;l.knee.rotation.x=.33;}rig.position.y-=.08;};
 if(combat.health<=0){rig.rotation.x=-1.45;rig.position.y=.40;return;}
 if(combat.stagger>0&&!a){rig.rotation.x=-.30;rig.rotation.z=Math.sin(combat.stagger*14)*.12;for(const arm of arms){arm.a.rotation.x=.28;arm.a.rotation.z=arm.s*.45;}return;}
 guard();if(!a)return;
 let m=MOVES[a.name],p=a.t/m.duration,hit=m.hit/m.duration,wind=hit*.57;
 let chamber=p<wind?ease(p/wind):1-ease((p-wind)/(hit-wind)),strike=p<wind?0:p<hit?ease((p-wind)/(hit-wind)):1-ease((p-hit)/(1-hit));
 chamber=clamp(chamber,0,1);strike=clamp(strike,0,1);
 let side=a.side||1,lead=arms[side>0?1:0],other=arms[side>0?0:1],leg=legs[side>0?1:0],base=legs[side>0?0:1];
 if(m.web){
  const shot=ease(a.t/.12),pull=ease((a.t-.12)/Math.max(.12,m.hit-.12)),recover=1-ease((a.t-m.hit)/(m.duration-m.hit));
  let reach=shot*recover;
  if(a.name==='webStrike'||a.name==='aerial'){
   rig.rotation.x=.10+.35*reach-.28*strike;rig.rotation.y=side*.15*reach;head.rotation.x=-.15*reach;
   lead.a.rotation.set(-1.42*reach-.30,0,side*.38);lead.el.rotation.x=-.22-.28*pull;other.a.rotation.x=-.35;other.el.rotation.x=-.92;
   leg.hip.rotation.x=-.72*reach-1.0*strike;leg.knee.rotation.x=.95*reach*(1-strike)+.12;base.hip.rotation.x=.35*reach;base.knee.rotation.x=.6*reach;
  }else if(a.name==='webThrow'){
   rig.rotation.y=side*(.75*chamber-1.05*strike);rig.rotation.x=.12-.22*strike;
   lead.a.rotation.set(-1.32*reach,0,side*(.35+.75*strike));lead.el.rotation.x=-1.2*chamber-.18;other.a.rotation.x=-1.05*reach;other.el.rotation.x=-.8;leg.hip.rotation.x=-.25*strike;
  }else{
   rig.rotation.x=.12-.34*pull*recover;rig.rotation.y=side*.15*reach;lead.a.rotation.set(-1.42*reach+.54*pull*recover,0,side*.30);lead.el.rotation.x=-.12-1.36*pull*recover;
   other.a.rotation.x=-.72;other.el.rotation.x=-1.3;leg.hip.rotation.x=-.18*pull;base.knee.rotation.x=.36;
  }
  h.combatArm=lead;
 }else if(a.name==='kick'){
  rig.rotation.y=side*(.42*chamber-.78*strike);rig.rotation.z=-side*.20*strike;rig.rotation.x=-.13*strike;rig.position.y+=.05*strike;
  leg.hip.rotation.set(-1.04*chamber-1.45*strike,side*.22*strike,side*(.74*chamber+.32*strike));leg.knee.rotation.x=1.95*chamber+.09*strike;base.hip.rotation.x=-.18;base.knee.rotation.x=.36;
  lead.a.rotation.x=-.50;other.a.rotation.x=-.78;lead.a.rotation.z=side*.45;other.a.rotation.z=-side*.36;
 }else{
  let counter=a.name==='counter',power=a.name==='cross'?1.15:1;
  rig.rotation.y=side*(.32*chamber-.47*strike)*power;rig.rotation.x=.09+.12*strike-(counter?.30*chamber:0);
  rig.rotation.z=counter?side*.21*chamber:0;head.rotation.y=-rig.rotation.y*.38;
  lead.a.rotation.set(.38*chamber-1.57*strike-.25,0,side*(.26+.12*strike));lead.el.rotation.x=-1.76*chamber-.10*strike-.22;
  other.a.rotation.x=-.64+.35*strike;other.el.rotation.x=-1.75;leg.hip.rotation.x=-.35*strike;base.hip.rotation.x=.19*strike;leg.knee.rotation.x=.28;
 }
}
export function makeCombatModels(scene,combat){
 const root=new T.Group();scene.add(root);const geo=new T.BoxGeometry(1,1,1),materials=new Map(),models=[];
 function cube(parent,x,y,z,w,h,d,c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.87}));let o=new T.Mesh(geo,materials.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;}
 function grp(parent,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
 const indicatorGeo=new T.TorusGeometry(.20,.038,5,12),white=new T.MeshBasicMaterial({color:0xffffff}),amber=new T.MeshBasicMaterial({color:0xffca45}),red=new T.MeshBasicMaterial({color:0xff5a51});
 for(let i=0;i<6;i++){let g=grp(root),body=grp(g,0,.90,0),type=i%3,w=type===2?1.14:type===1?.83:1,skin=[0xbd8768,0x99684c,0xdeb08c][i%3],shirt=[0x344354,0x6d4b74,0x784d43][type],pants=0x3b4149;
  cube(body,0,.18,0,.60*w,.65,.36,shirt);cube(body,0,-.18,0,.53*w,.18,.37,0x262f39);cube(body,0,.58,0,.26,.17,.25,skin);
  let head=grp(body,0,.86,0);cube(head,0,0,0,.62*w,.60,.55,skin);cube(head,0,.26,-.025,.65*w,.17,.60,0x292b31);cube(head,0,.08,-.26,.64*w,.35,.10,0x292b31);
  for(let s of [-1,1]){cube(head,s*.14*w,.035,.286,.10,.06,.028,0x302e31);cube(head,s*.15*w,.115,.286,.15,.035,.033,0x3b2927);}
  cube(head,0,-.16,.287,.22,.036,.027,0x6d4038);
  if(type===2)cube(head,0,-.23,.29,.40,.12,.06,0x4c3630);
  let arms=[],legs=[];
  for(let s of [-1,1]){let a=grp(body,s*.39*w,.35,0),el=grp(a,0,-.29,0);cube(a,0,-.14,0,.22*w,.30,.24,shirt);cube(el,0,-.11,0,.19*w,.25,.22,skin);cube(el,0,-.29,.01,.23*w,.20,.24,0x454249);arms.push({a,el,s});let hip=grp(body,s*.16*w,-.23,0),knee=grp(hip,0,-.32,0);cube(hip,0,-.15,0,.24*w,.34,.26,pants);cube(knee,0,-.14,0,.21*w,.30,.24,pants);cube(knee,0,-.32,.075,.25*w,.16,.39,0x292e36);legs.push({hip,knee,s});}
  let wrap=grp(body);for(let j=0;j<4;j++)cube(wrap,0,-.10+j*.19,0,.70*w,.045,.48,0xece5d9);for(let j=0;j<3;j++){let strip=cube(wrap,0,.16,.25,.71*w,.045,.035,0xfaf4e8);strip.rotation.z=(j-1)*.48;}wrap.visible=false;
  let mark=new T.Mesh(indicatorGeo,white);mark.position.y=2.18;root.add(mark);
  let bar=grp(root);cube(bar,0,0,0,.85,.075,.04,0x28313c);let fill=cube(bar,0,.002,.028,.80,.045,.025,0xdc725e);
  models.push({g,body,head,arms,legs,mark,bar,fill,wrap});g.visible=mark.visible=bar.visible=false;
 }
 // bounded reusable voxel hit particles; no geometry allocated per hit.
 const sparkMat=new T.MeshBasicMaterial({color:0xffdb94}),sparks=Array.from({length:36},()=>{let g=new T.Mesh(geo,sparkMat);root.add(g);g.visible=false;return {g,t:0,v:V()};});let cursor=0;
 function emit(e){for(let i=0;i<7;i++){let p=sparks[cursor++%sparks.length],a=i*Math.PI*2/7;p.t=.17+i*.016;p.g.position.set(e.x,e.y,e.z);p.v.set(Math.cos(a)*3,1.3+Math.sin(a)*1.2,Math.sin(a)*3);p.g.scale.setScalar(.055+i%3*.022);p.g.visible=true;}}
 return {rebase(dx,dz){for(let p of sparks)if(p.t>0){p.g.position.x-=dx;p.g.position.z-=dz;}},update(dt,clock,camera,enabled){
  for(let i=0;i<models.length;i++){let m=models[i],e=combat.enemies[i];m.g.visible=enabled&&e.active;m.mark.visible=m.bar.visible=false;if(!m.g.visible)continue;
   m.wrap.visible=!e.dead&&(e.bound>0||e.state==='tethered');m.g.position.set(e.x,e.y,e.z);m.g.rotation.set(0,e.yaw,0);m.body.position.set(0,.90,0);m.body.rotation.set(0,0,0);
   let wave=Math.sin(clock*8+i);for(const a of m.arms){a.a.rotation.set(e.state==='approach'?wave*.4*a.s:-.45,0,a.s*.15);a.el.rotation.set(e.state==='approach'?-.35:-1.25,0,0);}for(const l of m.legs){l.hip.rotation.set(e.state==='approach'?-wave*.42*l.s:0,0,0);l.knee.rotation.x=e.state==='approach'?Math.max(0,wave*l.s)*.40:.10;}
   if(e.state==='bound'||e.state==='tethered'){m.body.rotation.x=.12;for(const a of m.arms){a.a.rotation.set(.04,0,a.s*.04);a.el.rotation.x=-.15;}for(const l of m.legs){l.hip.rotation.x=-.12;l.knee.rotation.x=.22;}}
   if(e.state==='windup'){let f=clamp(e.timer/[.70,.48,.95][e.type],0,1);m.body.rotation.y=.42*f;m.arms[1].a.rotation.x=.33*f;m.arms[1].el.rotation.x=-1.75;m.mark.visible=true;m.mark.material=f<.40?white:f<.78?amber:red;m.mark.position.set(e.x,e.y+2.20,e.z);m.mark.quaternion.copy(camera.quaternion);m.mark.scale.setScalar(1+.2*Math.sin(clock*14));}
   if(e.state==='recover'){let f=clamp(e.timer/.60,0,1);m.body.rotation.y=-.36*f;m.arms[1].a.rotation.x=-1.42*f;m.arms[1].el.rotation.x=-.10;}
   if(e.state==='stagger'){m.body.rotation.x=-.42*clamp(e.timer*3,0,1);m.body.rotation.z=.18;for(let a of m.arms)a.a.rotation.z=a.s*.45;}
   if(e.dead){m.g.rotation.x=-Math.min(Math.PI/2,e.timer*5);m.g.position.y=e.y+.12;}
   else{m.bar.visible=true;m.bar.position.set(e.x,e.y+2.01,e.z);m.bar.quaternion.copy(camera.quaternion);m.fill.scale.x=.8*e.hp/e.maxHp;m.fill.position.x=-.4+.4*e.hp/e.maxHp;}
  }
  for(const e of combat.events.splice(0))if(enabled)emit(e);
  for(const p of sparks){if(p.t<=0)continue;p.t-=dt;p.g.visible=enabled&&p.t>0;p.g.position.addScaledVector(p.v,dt);p.v.y-=8*dt;}
 }};
}
