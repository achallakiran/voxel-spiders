import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {build} from './characters.js';
import {City,makeTraffic} from './city.js?v=052';
import {Traversal,segmentBox} from './traversal.js?v=053';
import {makeBoats} from './entities/boats.js?v=052';
import {crawlPose} from './wall-pose.js?v=053';
import {InputManager} from './input.js?v=054';
import {Combat} from './combat.js?v=055';
import {combatPose,makeCombatModels} from './combat-visuals.js?v=055';
const $=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const scene=new T.Scene();scene.background=new T.Color(0xc3c6ce);scene.fog=new T.FogExp2(0xc3c6ce,.0038);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;$('stage').append(renderer.domElement);
const camera=new T.PerspectiveCamera(65,1,.14,700);
scene.add(new T.HemisphereLight(0xc4d9ff,0xa08876,1.55));const sun=new T.DirectionalLight(0xffd2a1,3.35);sun.position.set(-65,105,40);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:220});sun.shadow.bias=-.0005;scene.add(sun,sun.target);
const ground=new T.Mesh(new T.PlaneGeometry(1100,1100),new T.MeshStandardMaterial({color:0x7b888a,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;ground.visible=false;scene.add(ground);
const city=new City(scene),physics=new Traversal(city);city.update(physics.p,physics.v,null,true);const traffic=makeTraffic(scene),boats=makeBoats(scene);
const heroes={boy:build('boy',scene),girl:build('girl',scene)};for(const h of Object.values(heroes)){h.root.scale.setScalar(.69);h.root.visible=false;}
let selected='boy',mask=true,started=false,paused=false,mode=0,yaw=0,pitch=.20,viewDrag=0,poseTime=0,lastState='',last=performance.now(),acc=0,clock=0,camPos=V(),camLook=V(),fps=60;
const BUILD='0.5.5';
let invertHorizontal=false;try{invertHorizontal=localStorage.getItem('voxel-invert-x')==='true';}catch(e){}
const horizontalLook=(delta,sensitivity)=>{yaw+=(invertHorizontal?1:-1)*delta*sensitivity;};
const modes=['Dynamic chase','Front-facing','Cinematic','First person','Panoramic'];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));let camBank=0,poseBlend=0;
const combat=new Combat(city),combatModels=makeCombatModels(scene,combat);
const input=new InputManager(),{keys,touchMove,swings,looks}=input;
const cv=renderer.domElement,down=V(0,-1,0);
function aim(a,u,l){const v=V(...u).normalize(),w=V(...l).normalize();a.a.quaternion.setFromUnitVectors(down,v);a.el.quaternion.setFromUnitVectors(down,w.applyQuaternion(a.a.quaternion.clone().invert()));}
function select(k){selected=k;for(const name of ['boy','girl']){$(name).setAttribute('aria-pressed',name===k);heroes[name].root.visible=name===k;}setMask(mask);}
function setMask(m){mask=m;for(const h of Object.values(heroes)){h.masked.visible=m;h.unmasked.visible=!m;}$('mask').textContent='Mask: '+(m?'on':'off');}
function animate(h,t,dt){let {root,rig,head,arms,legs,pony}=h,st=physics.state,wave=Math.sin(t*10),q=Math.sin(t*4);
 // Preserve the previous articulated pose and blend toward the new phase.
 const joints=[rig,head,...arms.flatMap(a=>[a.a,a.el,a.hand]),...legs.flatMap(l=>[l.hip,l.knee,l.foot])];
 const prev=joints.map(j=>({q:j.quaternion.clone(),p:j.position.clone()}));const hadPose=h.hadPose;h.hadPose=true;
 root.position.copy(physics.p);root.rotation.set(0,Math.atan2(physics.heading.x,physics.heading.z),0,'YXZ');rig.position.set(0,1.43,0);rig.rotation.set(0,0,0);head.position.set(0,.86,0);head.rotation.set(.025*q,.08*Math.sin(t*2),0);head.visible=mode!==3||!started;
 for(const a of arms){a.a.position.set(a.s*.47,.36,0);a.a.rotation.set(0,0,a.s*.16);a.el.rotation.set(-.1,0,0);a.hand.rotation.set(0,0,0);}
 for(const l of legs){l.hip.rotation.set(0,0,l.s*.045);l.knee.rotation.set(.06,0,0);l.foot.rotation.set(0,0,0);}
 if(st==='run'){rig.rotation.x=.15;rig.position.y+=.07*Math.abs(wave);for(const a of arms){a.a.rotation.x=wave*.65*a.s;a.el.rotation.x=-.8;}for(const l of legs){l.hip.rotation.x=-wave*.72*l.s;l.knee.rotation.x=.15+Math.max(0,wave*l.s)*.8;}}
 if(st==='idle')rig.position.y+=.028*Math.sin(t*3);
 if(st==='swim'){root.position.y-=.8;rig.rotation.x=.28;rig.position.y+=.08*Math.sin(t*5);for(const a of arms){a.a.rotation.x=Math.sin(t*6+a.s*Math.PI/2)*.75-.65;a.el.rotation.x=-.65;}for(const l of legs){l.hip.rotation.x=Math.sin(t*7+l.s*Math.PI/2)*.35;l.knee.rotation.x=.42;}}
 if(st==='air'){rig.rotation.x=clamp(-physics.v.y*.023,-.45,.55);for(const a of arms){aim(a,[a.s*.85,-.5,.28],[a.s*.5,-.75,.3]);}legs[0].hip.rotation.x=-.5;legs[0].knee.rotation.x=.8;legs[1].hip.rotation.x=.35;legs[1].knee.rotation.x=.65;if(physics.trick>0)rig.rotation.x=(1-physics.trick/.85)*Math.PI*2;}
 if(st==='swing'||st==='zip'){
  const w=physics.web,side=w.hand||1,arm=arms[side===1?1:0],other=arms[side===1?0:1],local=w.a.clone().sub(physics.p).applyAxisAngle(V(0,1,0),-root.rotation.y).normalize();
  let rise=clamp(physics.v.y/13,-1,1),speed=clamp(physics.v.length()/35,0,1),reach=clamp(w.age/.18,0,1);
  rig.rotation.x=clamp(.12-rise*.45,-.42,.48);rig.rotation.z=clamp(physics.bank*.65-side*.08,-.4,.4);
  head.position.set(-side*.105,1.06,-.025);head.rotation.z=-side*.065;head.rotation.x=-rig.rotation.x*.45;
  arm.a.position.set(side*.47,.27,.02);
  // The outward upper-arm reach is mandatory for the approved large head.
  // Forearm tracks the anchor within a head-safe cone; no cross-face pose.
  aim(arm,[side,-.22,.22+Math.max(0,local.z)*.23],[side*(.64+.12*(1-reach)),.73,clamp(local.z*.6,-.48,.48)]);
  aim(other,[-side*.72,-.62,.20-rise*.20],[-side*.32,-.9,.20-rise*.35]);
  let a=legs[side===1?0:1],b=legs[side===1?1:0];a.hip.rotation.x=-.35-.58*Math.max(0,rise)-.15*(1-speed);a.knee.rotation.x=.42+.75*Math.max(0,rise);b.hip.rotation.x=.30+.52*speed-.38*Math.max(0,rise);b.knee.rotation.x=.26+.48*(1-speed);a.hip.rotation.z=-side*.14;b.hip.rotation.z=side*.10;
  h.activeArm=arm;
 }
 if(st==='air'&&physics.phase==='transfer'){rig.rotation.x=clamp(-physics.v.y*.025,-.45,.4);rig.rotation.z=physics.bank*.45;let side=physics.nextHand;for(const a of arms)aim(a,[a.s*.9,-.26,.32],[a.s*.62,-.55,.45]);legs[0].hip.rotation.x=-.4;legs[0].knee.rotation.x=.8;legs[1].hip.rotation.x=.25;legs[1].knee.rotation.x=.46;}
 if(st==='hang'){root.position.y+=2.05;root.rotation.z=Math.PI;arms.forEach(a=>{a.a.rotation.z=a.s*.35;a.el.rotation.x=-.7});legs.forEach(l=>{l.hip.rotation.x=-.38;l.knee.rotation.x=.72});}
 if(st==='wall'&&physics.wall)crawlPose(h,physics.wall,physics.p);
 if(started&&!physics.wall&&!physics.web&&(physics.grounded||combat.action?.name==='aerial'))combatPose(h,combat);
 if(hadPose&&st!=='wall'&&st!=='hang'&&h.prevState!=='wall'&&h.prevState!=='hang'&&physics.trick<=0){
  let blend=1-Math.exp(-dt*(combat.action?48:st==='swing'?22:16));joints.forEach((j,i)=>{let target=j.quaternion.clone(),p=j.position.clone();j.quaternion.copy(prev[i].q).slerp(target,blend);j.position.copy(prev[i].p).lerp(p,blend);});
 }h.prevState=st;
 pony.rotation.z=.12*Math.sin(t*5)+(st==='swing'?.3:0);pony.rotation.x=.1*q;let blink=t%4.7>4.55;h.eyes.visible=!blink;h.closed.visible=blink;
}
const webGeom=new T.BufferGeometry();webGeom.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const web=new T.Line(webGeom,new T.LineBasicMaterial({color:0xfff6e9,transparent:true,opacity:.98,depthTest:true}));web.frustumCulled=false;scene.add(web);
const anchorMark=new T.Mesh(new T.SphereGeometry(.25,8,6),new T.MeshBasicMaterial({color:0xffe4a0}));scene.add(anchorMark);
// Separate reusable combat strand: never overwrites a traversal anchor.
const combatStrand=new T.Mesh(new T.CylinderGeometry(.032,.032,1,6),new T.MeshBasicMaterial({color:0xfff4df}));combatStrand.visible=false;scene.add(combatStrand);
function updateCombatWeb(h){
 const a=combat.action,e=a?.target,m=a?.name,valid=started&&e?.active&&!e.dead&&['webStrike','webYank','webBind','webThrow','aerial'].includes(m);
 combatStrand.visible=false;if(!valid||a.t>.69||a.t<.035)return;
 h.root.updateMatrixWorld(true);let wrist=(h.combatArm||h.arms[1]).hand.localToWorld(V(0,-.13,.04)),end=V(e.x,e.y+1.02,e.z);
 end.lerp(wrist,1-clamp(a.t/.13,0,1));let delta=end.clone().sub(wrist),len=delta.length();if(len<.03)return;
 combatStrand.position.copy(wrist).lerp(end,.5);combatStrand.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());combatStrand.scale.set(1,len,1);combatStrand.visible=true;
}
function updateWeb(h){web.visible=!!physics.web;anchorMark.visible=web.visible;if(!web.visible)return;h.root.updateMatrixWorld(true);let a=physics.state==='hang'?h.legs[0].foot.localToWorld(V(0,-.15,0)):(h.activeArm||h.arms[1]).hand.localToWorld(V(0,-.17,.035));let b=physics.web.a;webGeom.attributes.position.setXYZ(0,a.x,a.y,a.z);webGeom.attributes.position.setXYZ(1,b.x,b.y,b.z);webGeom.attributes.position.needsUpdate=true;anchorMark.position.copy(b);}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);resize();
function rebaseWorld(dx,dz){
 if(!dx&&!dz)return;
 city.rebase(dx,dz);physics.p.x-=dx;physics.p.z-=dz;
 if(physics.web){physics.web.a.x-=dx;physics.web.a.z-=dz;}
 if(physics.road)physics.road.line-=physics.road.cross==='x'?dx:dz;
 if(physics.wall?.corner){physics.wall.corner.x-=dx;physics.wall.corner.z-=dz;}
 if(physics.wall?.mantle){for(const k of ['start','end']){physics.wall.mantle[k].x-=dx;physics.wall.mantle[k].z-=dz;}}
 if(physics.turn)for(const k of ['intersection','start','end']){physics.turn[k].x-=dx;physics.turn[k].z-=dz;}
 for(const p of [camPos,camLook,camera.position,ground.position,sun.position,sun.target.position]){p.x-=dx;p.z-=dz;}
 for(const h of Object.values(heroes)){h.root.position.x-=dx;h.root.position.z-=dz;}
 traffic.rebase(dx,dz);combat.rebase(dx,dz);combatModels.rebase(dx,dz);
}
function resetWorld(){rebaseWorld(-city.originX,-city.originZ);physics.reset();combat.reset();city.update(physics.p,physics.v,null,true);}
function clear(){input.clear();acc=0;$('stick').style.transform='translate(-50%,-50%)';$('swing').classList.remove('held');$('counter').classList.remove('held');}
function pause(v){if(!started)return;paused=v;clear();$('pauseMenu').hidden=!v;}
function changeCamera(){mode=(mode+1)%modes.length;viewDrag=0;$('camera').title=modes[mode];$('camLabel').textContent=modes[mode];}
$('boy').onclick=()=>select('boy');$('girl').onclick=()=>select('girl');$('mask').onclick=()=>setMask(!mask);$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('camera').onclick=changeCamera;$('restart').onclick=()=>{resetWorld();yaw=0;pitch=.20;camPos.set(0,0,0);pause(false);};$('menu').onclick=()=>{paused=false;started=false;clear();$('pauseMenu').hidden=true;$('title').hidden=false;$('hud').hidden=true;resetWorld();yaw=0;mode=0;$('camLabel').textContent=modes[0];$('camera').title=modes[0];};$('play').onclick=()=>{started=true;paused=false;clear();resetWorld();camPos.set(0,0,0);$('title').hidden=true;$('hud').hidden=false;$('tutorial').hidden=false;audioStart();};$('dismiss').onclick=()=>$('tutorial').hidden=true;$('retry').onclick=()=>{resetWorld();camPos.set(0,0,0);clear();$('defeated').hidden=true;};
window.addEventListener('keydown',e=>{if(!started||paused&&e.code!=='Escape')return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;input.keyDown(e.code);if(e.code==='KeyC')changeCamera();if(e.code==='KeyM')setMask(!mask);if(e.code==='Escape')pause(!paused);});
window.addEventListener('keyup',e=>input.keyUp(e.code));window.addEventListener('blur',clear);window.addEventListener('pointerup',e=>{input.swingUp(e.pointerId);input.guardUp(e.pointerId);$('counter').classList.toggle('held',input.guards.size>0);looks.delete(e.pointerId);if(input.jid===e.pointerId){input.jid=null;touchMove.x=touchMove.y=0;$('stick').style.transform='translate(-50%,-50%)';}$('swing').classList.toggle('held',swings.size>0);});window.addEventListener('pointercancel',e=>{input.swingUp(e.pointerId);input.guardUp(e.pointerId);$('counter').classList.toggle('held',input.guards.size>0);looks.delete(e.pointerId);if(input.jid===e.pointerId){input.jid=null;touchMove.x=touchMove.y=0;$('stick').style.transform='translate(-50%,-50%)';}$('swing').classList.toggle('held',swings.size>0);});document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
function hold(el,fnUp,fnDown){el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!started||paused)return;fnDown(e);try{el.setPointerCapture(e.pointerId);}catch(err){}});for(const n of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>{fnUp(e);});}
hold($('swing'),e=>{input.swingUp(e.pointerId);$('swing').classList.toggle('held',swings.size>0);},e=>{input.swingDown(e.pointerId);$('swing').classList.add('held');});
hold($('attack'),()=>{},()=>input.action('attack'));hold($('counter'),e=>{input.guardUp(e.pointerId);$('counter').classList.toggle('held',input.guards.size>0);},e=>{input.guardDown(e.pointerId);$('counter').classList.add('held');});
const joy=$('joy');function joystick(e){const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.39),y=(e.clientY-r.top-r.height/2)/(r.height*.39),len=Math.max(1,Math.hypot(x,y));touchMove.x=x/len;touchMove.y=y/len;$('stick').style.transform='translate(calc(-50% + '+(touchMove.x*r.width*.29)+'px),calc(-50% + '+(touchMove.y*r.height*.29)+'px))';}
hold(joy,e=>{if(input.jid===e.pointerId){input.jid=null;touchMove.x=touchMove.y=0;$('stick').style.transform='translate(-50%,-50%)';}},e=>{if(input.jid===null){input.jid=e.pointerId;joystick(e);}});joy.addEventListener('pointermove',e=>{if(e.pointerId===input.jid)joystick(e);});
cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerdown',e=>{if(!started||paused)return;try{cv.setPointerCapture(e.pointerId);}catch(err){}if(e.pointerType==='mouse'&&e.button===0){input.swingDown(e.pointerId);}else looks.set(e.pointerId,[e.clientX,e.clientY]);});cv.addEventListener('pointermove',e=>{if(!started||paused)return;let p=looks.get(e.pointerId);if(p){horizontalLook(e.clientX-p[0],.006);pitch=clamp(pitch+(e.clientY-p[1])*.005,-.5,.9);looks.set(e.pointerId,[e.clientX,e.clientY]);viewDrag=1.3;}else if(e.pointerType==='mouse'&&(e.buttons===0||swings.has(e.pointerId))){if(Math.abs(e.movementX)+Math.abs(e.movementY)>0){horizontalLook(e.movementX,.0035);pitch=clamp(pitch+e.movementY*.0035,-.5,.9);viewDrag=.9;}}});for(const n of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{input.swingUp(e.pointerId);input.guardUp(e.pointerId);$('counter').classList.toggle('held',input.guards.size>0);looks.delete(e.pointerId);});
let audio,osc,gain,filter;function audioStart(){try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();const b=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;osc=audio.createBufferSource();osc.buffer=b;osc.loop=true;filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350;gain=audio.createGain();gain.gain.value=0;osc.connect(filter).connect(gain).connect(audio.destination);osc.start();}audio.resume();}catch(e){}}
let muted=false;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Sound: off':'Sound: on';};
function updateCamera(dt){
 let speed=physics.v.length(),focus=physics.p.clone().add(V(0,1.35,0)),heading=Math.atan2(physics.heading.x,physics.heading.z);
 viewDrag=Math.max(0,viewDrag-dt);
 // Automatic heading follow with temporary manual orbit; movement input is independent.
 if(started&&viewDrag===0){yaw+=wrap(heading-yaw)*(1-Math.exp(-dt*3.8));pitch+=(.18-pitch)*(1-Math.exp(-dt*1.7));}
 let fwd=V(Math.sin(yaw),0,Math.cos(yaw)),right=V(-fwd.z,0,fwd.x),desired,look,vertical=clamp(physics.v.y/25,-.65,.65);
 if(!started){desired=focus.clone().add(V(5.5,3.3,-8.5));look=focus.clone().add(V(0,.7,4));}
 else if(mode===3){desired=focus.clone().add(V(0,.56,0)).addScaledVector(fwd,.30);look=desired.clone().addScaledVector(fwd,15).add(V(0,-pitch*9+vertical*4,0));}
 else{
  let dist=(mode===4?17:mode===2?10:mode===1?8:6.8)+Math.min(5,speed*.11),height=1.6+Math.sin(pitch)*dist+(mode===4?6:0);
  if(mode===1){desired=focus.clone().addScaledVector(fwd,dist).addScaledVector(right,2.0).add(V(0,height,0));look=focus.clone().add(V(0,.15,0));}
  else if(mode===2){let side=Math.sin(clock*.32)*.48+.95;desired=focus.clone().addScaledVector(fwd,-dist*.40).addScaledVector(right,dist*side).add(V(0,height,0));look=focus.clone().addScaledVector(fwd,1.6);}
  else {desired=focus.clone().addScaledVector(fwd,-dist*Math.cos(pitch)).add(V(0,height-vertical*2.4,0));look=focus.clone().addScaledVector(fwd,Math.min(4.3,speed*.095)).add(V(0,vertical*1.9,0));}
  let start=focus.clone().add(V(0,.3,0)),closest=1;for(const b of city.nearby(start,32)){let hit=segmentBox(start,desired,b,.32);if(hit!==null&&hit>.015)closest=Math.min(closest,Math.max(.07,hit-.035));}if(closest<1)desired.copy(start).lerp(desired,closest);
 }
 if(camPos.lengthSq()===0){camPos.copy(desired);camLook.copy(look);}let smooth=1-Math.exp(-dt*(mode===3?24:8));camPos.lerp(desired,smooth);camLook.lerp(look,smooth);
 // Recheck the interpolated camera so smoothing cannot carry it through a facade.
 if(started&&mode!==3){let closest=1;for(const b of city.nearby(focus,32)){let hit=segmentBox(focus,camPos,b,.23);if(hit!==null&&hit>.015)closest=Math.min(closest,Math.max(.07,hit-.035));}if(closest<1)camPos.copy(focus.clone().lerp(camPos,closest));}
 camera.position.copy(camPos);camBank+=(clamp(physics.bank*.30,-.12,.12)-camBank)*(1-Math.exp(-dt*4));camera.up.set(0,1,0);camera.lookAt(camLook);if(started&&mode!==4)camera.rotateZ(camBank);
 camera.fov+=((mode===3?74:65)+Math.min(19,speed*.47)-camera.fov)*smooth;camera.updateProjectionMatrix();
}
select('boy');$('version').textContent='v'+BUILD;
function refreshInvert(){$('invertX').textContent='Horizontal inversion: '+(invertHorizontal?'on':'off');}
$('invertX').onclick=()=>{invertHorizontal=!invertHorizontal;try{localStorage.setItem('voxel-invert-x',String(invertHorizontal));}catch(e){}refreshInvert();};refreshInvert();
$('loading').hidden=true;
let count=0,qualityTimer=0,fastWindows=0,slowWindows=0;function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;fps=fps*.96+(.04/Math.max(.001,dt));if(started&&!paused){let x=touchMove.x+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),z=-touchMove.y+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);let held=swings.size>0||keys.has('KeyF'),controlYaw=held||mode===1?Math.atan2(physics.heading.x,physics.heading.z):yaw;
 let move=V(-Math.cos(controlYaw)*x+Math.sin(controlYaw)*z,0,Math.sin(controlYaw)*x+Math.cos(controlYaw)*z);if(move.length()>1)move.normalize();let inp={move,steer:clamp(x,-1,1),forward:clamp(z,-1,1),boost:keys.has('ShiftLeft')||keys.has('ShiftRight')};acc+=dt;while(acc>=1/60){const raw={...inp,...input.next()},cmd=combat.prepare(physics,raw,1/60);physics.step(1/60,cmd);combat.post(physics,1/60);acc-=1/60;}if(Math.max(Math.abs(physics.p.x),Math.abs(physics.p.z))>2048){rebaseWorld(Math.round(physics.p.x/64)*64,Math.round(physics.p.z/64)*64);}city.update(physics.p,physics.v,physics.web?.b,false,physics.wall?.b);traffic.update(dt,clock,physics.p);if(++count%6===0){$('healthFill').style.width=combat.health+'%';$('combo').textContent=combat.combo>1?'×'+combat.combo:'';$('counter').classList.toggle('ready',combat.enemies.some(e=>e.active&&!e.dead&&e.state==='windup'&&Math.hypot(e.x-physics.p.x,e.z-physics.p.z)<2.8&&Math.abs(e.y-physics.p.y)<1.1));$('defeated').hidden=combat.health>0;$('speed').textContent=Math.round(physics.v.length()*3.6)+' km/h';$('state').textContent=physics.state==='swim'?'Swimming':physics.state==='air'?'Free fall':physics.state==='wall'?'Wall climb':physics.state==='zip'?'Web zip':physics.state==='hang'?'Hanging':physics.state==='swing'?'Swinging':'';}}
 else if(!started){city.update(physics.p,physics.v,null);traffic.update(dt,clock,physics.p);}
 if(!paused)boats.update(dt,clock,physics.p,city.originX,city.originZ);const h=heroes[selected];animate(h,clock,dt);updateWeb(h);updateCombatWeb(h);if(!paused)updateCamera(dt);combatModels.update(paused?0:dt,clock,camera,started);ground.position.x=Math.round(physics.p.x/64)*64;ground.position.z=Math.round(physics.p.z/64)*64;sun.target.position.copy(physics.p);sun.position.copy(physics.p).add(V(-88,76,55));sun.target.updateMatrixWorld();if(gain){let speed=started&&!paused&&!muted?physics.v.length():0;gain.gain.setTargetAtTime(Math.min(.12,speed*.0024),audio.currentTime,.1);filter.frequency.setTargetAtTime(200+speed*35,audio.currentTime,.1);}qualityTimer+=dt;if(qualityTimer>4){qualityTimer=0;let pr=renderer.getPixelRatio();if(fps<30){slowWindows++;fastWindows=0;if(slowWindows>=2){renderer.setPixelRatio(Math.max(.75,pr-.15));city.setQuality(0);slowWindows=0;}}else if(fps>53){fastWindows++;slowWindows=0;if(fastWindows>=3){renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,pr+.1));city.setQuality(1);fastWindows=0;}}else{fastWindows=slowWindows=0;}}
 renderer.render(scene,camera);}
requestAnimationFrame(frame);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('loading').hidden=false;$('loading').textContent='Graphics context lost. Reload to retry.'});
