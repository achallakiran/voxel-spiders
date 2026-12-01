import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const GRID=64,RAD=.85,HEIGHT=2.25,OFFSET=1.25,GRAVITY=16,SWING_FLOOR=9;
const flat=v=>V(v.x,0,v.z),right=v=>V(-v.z,0,v.x),mix=(a,b,t)=>a+(b-a)*t;
const nearestLine=x=>Math.round((x-32)/GRID)*GRID+32;
function bounds(b,pad=0){return [b.x-b.w/2-pad,b.x+b.w/2+pad,b.z-b.d/2-pad,b.z+b.d/2+pad];}
export function segmentBox(a,b,building,pad=0){const [x0,x1,z0,z1]=bounds(building,pad);let t0=0,t1=1;for(const [s,e,lo,hi] of [[a.x,b.x,x0,x1],[a.y,b.y,(building.y0??0)-pad-.04,building.h+.53+pad],[a.z,b.z,z0,z1]]){let d=e-s;if(Math.abs(d)<1e-8){if(s<lo||s>hi)return null;continue;}let x=(lo-s)/d,y=(hi-s)/d;if(x>y)[x,y]=[y,x];t0=Math.max(t0,x);t1=Math.min(t1,y);if(t0>t1)return null;}return t0;}
function direction(axis,sign){return axis==='z'?V(0,0,sign):V(sign,0,0);}
function roadAxis(dir){return Math.abs(dir.z)>=Math.abs(dir.x)?'z':'x';}
function inside(b,p,pad=RAD){const [x0,x1,z0,z1]=bounds(b,pad);return p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1&&p.y<b.h+.53&&p.y+HEIGHT>(b.y0??0);}
function rope(p,v,a,len){let n=p.clone().add(V(0,OFFSET,0)).sub(a),d=n.length();if(d>len&&d>1e-6){n.multiplyScalar(1/d);p.addScaledVector(n,-(d-len));let radial=v.dot(n);if(radial>0)v.addScaledVector(n,-radial);}}
export class Traversal{
 constructor(city){this.city=city;this.p=V();this.v=V();this.heading=V(0,0,1);this.reset();}
 reset(){let b=this.city.spawn;this.p.set(b.x,b.h+.54,b.z+b.d*.20);this.v.set(0,0,0);this.heading.set(0,0,1);this.grounded=true;this.web=null;this.wall=null;this.hang=false;this.state='idle';this.trick=0;this.held=false;this.gap=0;this.search=0;this.nextHand=-1;this.lastHand=1;this.lastAnchor=null;this.road=null;this.turn=null;this.intent=0;this.bank=0;this.phase='idle';this.shots=0;this.collisions=0;this.releaseCount=0;this.releaseAngle=0;this.planned=null;this.upBuffer=0;this.upCooldown=0;this.upCount=0;this.feedback='';this.feedbackTime=0;this.swimming=false;this.wallLock=0;}
 initRoad(dir){let axis=roadAxis(dir),cross=axis==='z'?'x':'z',sign=dir[axis]<0?-1:1;let line=nearestLine(this.p[cross]);if(!this.city.infinite&&Math.abs(line)>160)line=clamp(line,-160,160);this.road={axis,cross,sign,line};this.turn=null;}
 guide(dt,input){if(!this.road)this.initRoad(flat(this.v).length()>3?flat(this.v):this.heading);let r=this.road,d=direction(r.axis,r.sign),side=right(d),steer=clamp(input.steer??input.move.dot(side),-1,1);this.intent=mix(this.intent,steer,Math.min(1,dt*7));
 let along=this.p[r.axis],cross=this.p[r.cross],next=nearestLine(along+ r.sign*16),dist=(next-along)*r.sign;
 // Only a real joystick/keyboard left-right cue may change the street direction.
 // The last intersection is a deliberate stopping point in the finite test city.
 let requested=Math.abs(steer)>.34?Math.sign(steer):0;
 let terminal=r.sign*160,edgeAhead=this.city.infinite?Infinity:(terminal-along)*r.sign;
 if(edgeAhead<22){next=terminal;dist=edgeAhead;}
 if(requested&&edgeAhead<22&&Math.abs(r.line+side[r.cross]*requested*16)>160)requested=0;
 if(!this.turn&&requested&&dist>=-4&&dist<22&&Math.abs(cross-r.line)<23){
  let nd=side.clone().multiplyScalar(requested),radius=16,intersection=V();intersection[r.axis]=next;intersection[r.cross]=r.line;
  let start=intersection.clone().addScaledVector(d,-radius),end=intersection.clone().addScaledVector(nd,radius);
  this.turn={d,nd,intersection,start,end,radius,side:requested,t:clamp((radius-dist)/radius,0,.25)};
 }
 let desired=d.clone(),target=V(this.p.x,0,this.p.z);
 if(this.turn){let t=this.turn;const progress=clamp(t.t,0,1),a=progress*Math.PI/2,center=t.intersection.clone().addScaledVector(t.d,-t.radius).addScaledVector(t.nd,t.radius);
  target.copy(center).addScaledVector(t.nd,-t.radius*Math.cos(a)).addScaledVector(t.d,t.radius*Math.sin(a));
  desired.copy(t.d).multiplyScalar(Math.cos(a)).addScaledVector(t.nd,Math.sin(a)).normalize();
  // Advance the curve only as the character actually approaches each part of it.
  let tangentError=target.clone().sub(flat(this.p)).dot(desired);
  let speed=Math.max(7,flat(this.v).dot(desired));t.t=clamp(t.t+dt*clamp((speed-tangentError*2)/(t.radius*Math.PI/2),.08,1.7),0,1);
  if(t.t>=1&&this.p.clone().sub(t.intersection).dot(t.nd)>t.radius*.50){let axis=roadAxis(t.nd),crossAxis=axis==='z'?'x':'z';this.road={axis,cross:crossAxis,sign:Math.sign(t.nd[axis]),line:t.intersection[crossAxis]};this.turn=null;}
 }else{target[r.cross]=r.line+side[r.cross]*this.intent*3.5;let err=target[r.cross]-this.p[r.cross];desired.addScaledVector(V(r.cross==='x'?1:0,0,r.cross==='z'?1:0),clamp(err*.055,-.8,.8)).normalize();}
 let correction=target.sub(flat(this.p));if(!this.turn)correction[r.axis]=0;return {dir:desired,roadDir:d,correction,steer:this.turn?this.turn.side:this.intent,terminal,edgeAhead,stopping:!this.turn&&edgeAhead<38,blocked:!this.turn&&edgeAhead<=1.2};
 }
 candidateClear(origin,a,b,near){for(const q of near){let hit=segmentBox(origin,a,q,0);if(hit===null)continue;if(q===b){if(hit<.975)return false;}else if(hit>.001&&hit<.995)return false;else if(hit===0&&inside(q,origin,0))return false;}return true;}
 predict(c,origin,guide,near,zip){if(zip)return 0;let p=this.p.clone(),v=this.v.clone(),len=origin.distanceTo(c.a),score=0;if(this.grounded){v.y=Math.max(v.y,9);v.addScaledVector(guide.dir,11);}const step=.085;
  for(let i=0;i<12;i++){let h=flat(v),target=guide.dir.clone().multiplyScalar(29),acc=target.sub(h).multiplyScalar(1.8);if(acc.length()>24)acc.setLength(24);v.addScaledVector(acc,step);v.y-=GRAVITY*step;p.addScaledVector(v,step);rope(p,v,c.a,len);if(p.y<SWING_FLOOR)score-=14+(SWING_FLOOR-p.y)*3;if(near.some(b=>inside(b,p,1.1)))score-=60;}
  score+=flat(p.clone().sub(this.p)).dot(guide.dir)*.7;score-=Math.abs(p.clone().sub(this.p).dot(right(guide.dir)))*.75;return score;
 }
 chooseAnchor(guide,zip=false,from=null,relaxed=false){let origin=from||this.p.clone().add(V(0,OFFSET,0)),dir=guide.dir,sideVec=right(guide.roadDir||dir),prefer=Math.abs(guide.steer)>.35?Math.sign(guide.steer):this.nextHand,near=this.city.nearby(origin,115),candidates=[];
  for(const b of near){if(this.city.anchorReady&&!this.city.anchorReady(b))continue;if(['hvac','tank','access','bridgeDeck','bank'].includes(b.role)||Math.min(b.w,b.d)<2.5)continue;let [x0,x1,z0,z1]=bounds(b);let top=b.h+.30;let levels=zip?[top]:[Math.min(top,origin.y+22),Math.min(top,origin.y+38),top];let facePoints=[];
   for(let f of [.18,.5,.82]){facePoints.push([x0-.035,mix(z0,z1,f)],[x1+.035,mix(z0,z1,f)],[mix(x0,x1,f),z0-.035],[mix(x0,x1,f),z1+.035]);}
   for(const y of new Set(levels)){if(y<(b.y0??0)+.28||!zip&&y<origin.y+(relaxed?1.2:4)||zip&&y<origin.y-12)continue;
    for(const [x,z] of facePoints){let a=V(x,y,z),delta=a.clone().sub(origin),d=delta.length(),h=flat(delta),forward=h.dot(dir),lateral=h.dot(sideVec);if(d<(relaxed?3:7)||d>110||forward<(zip?-4:relaxed?-14:2)||h.length()<(relaxed?2:5))continue;let s=lateral<0?-1:1;
     if(!this.candidateClear(origin,a,b,near))continue;
     let score=forward*.70-Math.abs(forward-28)*.48-Math.abs(d-38)*.36-Math.abs(delta.y-24)*.30+Math.min(27,Math.abs(lateral))*.30;
     if(s===prefer)score+=Math.abs(guide.steer)>.35?36:23;else score-=8;if(this.lastAnchor===b.id)score-=22;
     if(this.road&&!this.turn){let r=this.road,dist=Math.abs(a[r.cross]-r.line);score-=Math.abs(dist-16)*.48;}
     candidates.push({b,a,side:s,score});
    }
   }
  }
  candidates.sort((a,b)=>b.score-a.score);let best=null,bestScore=-Infinity;for(const c of candidates.slice(0,14)){let score=c.score+this.predict(c,origin,guide,near,zip);if(score>bestScore){bestScore=score;best=c;}}
  return best||(!relaxed?this.chooseAnchor(guide,zip,from,true):null);
 }
 attach(guide,zip=false){let c=this.chooseAnchor(guide,zip);if(!c)return false;const len=this.p.clone().add(V(0,OFFSET,0)).distanceTo(c.a);let hand=zip?c.side:this.nextHand;
  // In straight travel prefer alternating sides; keep hand alternation even if only one safe facade exists.
  this.web={...c,hand,len:Math.max(7,len),targetLen:Math.max(7,Math.min(len,c.a.y-SWING_FLOOR-OFFSET)),age:0,zip,descended:false,peak:0,phase:'reach'};this.lastHand=hand;if(!zip){this.nextHand=-hand;this.lastAnchor=c.b.id;this.shots++;}
  if(this.grounded||this.swimming){this.swimming=false;this.v.y=Math.max(this.v.y,9.5);this.v.addScaledVector(guide.dir,Math.max(0,12-flat(this.v).length()));}
  if(this.wall)this.v.addScaledVector(this.wall.normal,4);
  this.wall=null;this.grounded=false;this.hang=false;this.trick=0;this.gap=0;this.planned=null;this.phase='reach';return true;
 }
 release(auto=false){if(this.web&&!this.web.zip){this.releaseCount++;let n=this.p.clone().add(V(0,OFFSET,0)).sub(this.web.a);this.releaseAngle=Math.atan2(flat(n).length(),Math.max(.01,-n.y))*180/Math.PI;}this.web=null;this.hang=false;this.gap=auto?.17:0;this.search=0;this.phase=auto?'transfer':'free';}
 climbable(b){return !['bank','bridgeDeck','pier','hvac','tank','access','bridgeBeam','bridgeCrown'].includes(b.role)&&Math.min(b.w,b.d)>=2.5;}
 grabWall(b,n){if(this.web)this.release();this.wall={b,normal:n.clone(),distance:0,dx:0,dy:0,corner:null,mantle:null};this.heading.copy(n).multiplyScalar(-1);this.v.set(0,0,0);this.road=null;this.turn=null;this.grounded=false;this.swimming=false;this.state='wall';this.phase='climb';}
 wallStep(dt,input){
  const w=this.wall,b=w.b,n=w.normal,offset=RAD+.04;
  let x=clamp(input.steer??0,-1,1),y=clamp(input.forward??0,-1,1),len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;w.dx=x;w.dy=y;
  if(w.mantle){
   let m=w.mantle;m.t=Math.min(1,m.t+dt/.48);let t=m.t,e=t*t*(3-2*t);
   let rise=clamp(t/.55,0,1),across=clamp((t-.55)/.45,0,1);this.p.copy(m.start).lerp(m.end,across*across*(3-2*across));this.p.y=m.start.y+(m.end.y-m.start.y)*rise;
   this.v.set(0,0,0);this.state='wall';this.phase='mantle';
   if(t>=1){this.p.copy(m.end);this.wall=null;this.grounded=true;this.state='idle';this.phase='ground';this.wallLock=.25;}
   return;
  }
  if(w.corner){
   let c=w.corner;c.t=clamp(c.t+x*c.sign*dt*2.7,0,1);let a=c.t*Math.PI/2;
   n.copy(c.from).multiplyScalar(Math.cos(a)).addScaledVector(c.to,Math.sin(a)).normalize();
   this.p.x=c.x+n.x*offset;this.p.z=c.z+n.z*offset;
   let prev=this.p.y;this.p.y=clamp(this.p.y+y*2.65*dt,Math.max(this.city.isWater?.(this.p)?this.city.waterLevel():0,b.y0??0),b.h-.72);w.distance+=Math.hypot(x*offset*2.7*dt,this.p.y-prev);
   if(c.t===0||c.t===1){n.copy(c.t===1?c.to:c.from);w.corner=null;}
   this.heading.copy(n).multiplyScalar(-1);this.v.set(0,y*2.65,0);this.state='wall';return;
  }
  let tangent=V(n.z,0,-n.x),old=this.p.clone(),along=n.x!==0?'z':'x',cross=n.x!==0?'x':'z',half=along==='x'?b.w/2:b.d/2,sign=n[cross],face=b[cross]+sign*(cross==='x'?b.w/2:b.d/2);
  this.p[cross]=face+sign*offset;this.p[along]+=tangent[along]*x*2.65*dt;this.p.y+=y*2.65*dt;
  if(Math.abs(this.p[along]-b[along])>half){
   let edgeSign=Math.sign(this.p[along]-b[along]),to=V();to[along]=edgeSign;
   const corner=V();corner[along]=b[along]+edgeSign*half;corner[cross]=face;
   w.corner={from:n.clone(),to,x:corner.x,z:corner.z,t:0,sign:Math.sign(x)||1};this.p[along]=corner[along];
  }
  const bottom=Math.max(this.city.isWater?.(this.p)?this.city.waterLevel():0,b.y0??0);
  if(y<-.1&&this.p.y<=bottom+.01){this.p.y=bottom;this.wall=null;this.grounded=bottom>=0;this.v.set(0,0,0);this.state=this.grounded?'idle':'air';this.wallLock=.35;return;}
  this.p.y=Math.max(bottom,this.p.y);
  if(y>.1&&this.p.y>=b.h-.72){
   this.p.y=b.h-.72;
   const end=this.p.clone().addScaledVector(n,-(offset+1.10));end.y=b.h+.53;
   // A higher tier can occupy the roof; only mantle onto a genuinely open patch.
   let obstructed=this.city.nearby(end,4).some(q=>q!==b&&inside(q,end,.65));
   if(!obstructed){w.corner=null;w.mantle={start:this.p.clone(),end,t:0};this.phase='mantle';}
  }else this.p.y=Math.min(this.p.y,b.h-.72);
  w.distance+=this.p.distanceTo(old);this.v.copy(this.p.clone().sub(old)).multiplyScalar(1/dt);this.heading.copy(n).multiplyScalar(-1);this.state='wall';this.phase=w.mantle?'mantle':'climb';
 }
 notify(message){this.feedback=message;this.feedbackTime=.85;}
 step(dt,input){let move=input.move,pressed=input.swing&&!this.held,released=!input.swing&&this.held;this.held=input.swing;this.trick=Math.max(0,this.trick-dt);this.gap=Math.max(0,this.gap-dt);this.search=Math.max(0,this.search-dt);this.upCooldown=Math.max(0,this.upCooldown-dt);this.upBuffer=Math.max(0,this.upBuffer-dt);this.feedbackTime=Math.max(0,this.feedbackTime-dt);if(input.jump)this.upBuffer=.30;this.wallLock=Math.max(0,this.wallLock-dt);
  if(released){if(this.web)this.release();this.road=null;this.turn=null;this.planned=null;}
  if(this.wall&&pressed){const n=this.wall.normal.clone();this.wall=null;this.wallLock=.65;this.grounded=false;this.v.copy(n).multiplyScalar(8);this.v.y=10;this.heading.copy(n);this.road=null;this.turn=null;}
  if(pressed){this.gap=0;this.search=0;if(this.web?.zip)this.release();if(!this.road)this.initRoad(flat(this.v).length()>3?flat(this.v):this.heading);}
  let guide=input.swing||this.web&&!this.web.zip?this.guide(dt,input):{dir:move.lengthSq()>.02?move.clone().normalize():this.heading.clone(),roadDir:this.heading.clone(),steer:0,correction:V()};
  if(input.trick){if(this.web&&!this.web.zip){this.hang=!this.hang;if(this.hang)this.v.multiplyScalar(.12);else this.v.addScaledVector(guide.dir,4);}else this.trick=.85;}
  if(this.upBuffer>0&&this.upCooldown<=0){
   let handled=true;
   if(this.wall){this.v.copy(this.wall.normal).multiplyScalar(10);this.v.y=12;this.wall=null;this.wallLock=.65;this.grounded=false;this.notify('Wall jump');}
   else if(this.swimming){this.swimming=false;this.grounded=false;this.v.y=11;this.notify('Water exit');if(!input.swing)this.attach(guide,true);}
   else if(this.grounded){this.v.y=12;this.grounded=false;this.notify('Jump');}
   else if(this.hang&&this.web){this.web.len=Math.max(7,this.web.len-3);this.web.targetLen=Math.min(this.web.len,this.web.targetLen);this.v.y=Math.max(this.v.y,7);this.notify('Web pull');}
   else if(input.swing||this.web&&!this.web.zip){if(this.web)this.release(false);this.v.y=clamp(Math.max(10,this.v.y+9),10,22);this.gap=.10;this.notify('Swing boost');}
   else if(this.web?.zip){this.v.y=Math.max(9,this.v.y+5);this.notify('Web boost');}
   else if(this.attach(guide,true)){this.notify('Web zip');}
   else {handled=false;if(this.upBuffer<=dt*2)this.notify('No reachable structure');}
   if(handled){this.upCount++;this.upBuffer=0;this.upCooldown=.28;}
  }
  if(input.swing&&!this.wall&&!this.web&&!guide.blocked&&this.gap<=0&&(pressed||this.search<=0)){if(!this.attach(guide)){this.search=.11;this.notify('Searching for web anchor');}else if(pressed)this.notify('Web attached');}else if(pressed&&guide.blocked)this.notify('City edge — steer left or right');
  if(this.wall&&!this.web){this.wallStep(dt,input);return;}
  if(this.swimming&&!this.web&&!input.swing){let target=move.clone().multiplyScalar(4.2);this.v.x=mix(this.v.x,target.x,Math.min(1,dt*5));this.v.z=mix(this.v.z,target.z,Math.min(1,dt*5));this.v.y=0;}else if(this.grounded&&!this.web&&!input.swing){let target=move.clone().multiplyScalar(input.boost?11:7);this.v.x=mix(this.v.x,target.x,Math.min(1,dt*12));this.v.z=mix(this.v.z,target.z,Math.min(1,dt*12));this.v.y=0;}else{this.v.y-=GRAVITY*dt;if(input.boost&&!this.web)this.v.y-=12*dt;if(!input.swing&&!this.web)this.v.addScaledVector(move,dt*4);}
  if(input.swing&&!this.hang&&!this.web?.zip&&(this.web||this.gap>0||!this.grounded)){
   let h=flat(this.v),speed=h.length(),desiredSpeed=clamp(Math.max(24,speed)+Math.max(0,input.forward||0)*5-Math.max(0,-(input.forward||0))*8,16,42);
   if(guide.stopping)desiredSpeed=Math.min(desiredSpeed,Math.sqrt(Math.max(0,guide.edgeAhead-1)*2*10));
   let target=guide.dir.clone().multiplyScalar(desiredSpeed),acc=target.sub(h).multiplyScalar(this.turn?2.7:1.55).addScaledVector(guide.correction,this.turn?1.6:.65);
   if(acc.length()>32)acc.setLength(32);
   if(this.web){let n=this.p.clone().add(V(0,OFFSET,0)).sub(this.web.a).normalize();let radial=acc.dot(n);acc.addScaledVector(n,-radial);}
   // Bounded assistance acts on velocity, never teleports to a centerline.
   this.v.addScaledVector(acc,dt);
   if(this.web&&this.p.y<SWING_FLOOR+4)this.v.y+=dt*clamp((SWING_FLOOR+4-this.p.y)*3.5-this.v.y*1.9,0,38);
   // Predict a nearby collision and favor an open side before contact.
   let look=this.p.clone().addScaledVector(this.v,.36).add(V(0,.7,0));
   for(const b of this.city.nearby(this.p,22)){if(this.p.y>b.h+.6||Math.max(this.p.y,look.y)+HEIGHT<(b.y0??0))continue;let hit=segmentBox(this.p.clone().add(V(0,.7,0)),look,b,1.5);if(hit!==null){let away=flat(this.p.clone().sub(V(b.x,0,b.z))).normalize();this.v.addScaledVector(away,dt*26);}}
  }
  if(guide.blocked&&this.web&&!this.web.zip)this.release();
  if(this.web){let w=this.web;w.age+=dt;let center=this.p.clone().add(V(0,OFFSET,0)),delta=w.a.clone().sub(center),dist=delta.length();
   if(w.zip){this.v.lerp(delta.normalize().multiplyScalar(29),Math.min(1,dt*7));if(dist<4||w.age>3){this.release();this.v.y=3;}}
   else if(this.hang){this.v.multiplyScalar(Math.exp(-dt*5));w.len=clamp(w.len-(input.forward||0)*dt*5,7,100);this.phase='hang';}
   else{
    // Shorten a long web gradually, using a bounded reel speed to maintain street clearance.
    let reel=clamp((w.len-w.targetLen)*1.25,0,12);w.len=Math.max(w.targetLen,w.len-reel*dt);
    let speed=this.v.length(),forward=delta.dot(guide.dir);w.peak=Math.max(w.peak,speed);if(this.v.y<-.8||forward>4)w.descended=true;
    let angle=Math.atan2(-forward,Math.max(.1,delta.y))*180/Math.PI;
    this.phase=w.age<.16?'reach':this.v.y< -2?'descend':this.v.y>2?'rise':'bottom';
    if(w.age>.60&&w.descended&&this.v.y>1&&angle>12&&angle<55||w.age>1.4&&forward< -5||w.age>2.65||w.age>.80&&speed<8){
     // Preview the next anchor before releasing; do not cling to an unproductive pendulum.
     let next=this.chooseAnchor(guide,false,center.clone().addScaledVector(this.v,.17));this.planned=next?.b.id||null;
     if(next||w.age>2.65||speed<8){if(this.p.y<16&&this.v.y<5)this.v.y=Math.min(9,Math.max(this.v.y,5.5));this.release(true);}
    }
   }
  }
  if(input.swing&&this.road&&!this.turn){
   const r=this.road,err=Math.abs(this.p[r.cross]-r.line),limit=err>12?18:Math.max(2.5,Math.abs(this.v[r.axis])*.30);
   // Keep incidental anchor pull from rotating a straight traversal into another street.
   if(Math.abs(input.steer||0)<.34)this.v[r.cross]=clamp(this.v[r.cross],-limit,limit);
   if(guide.stopping)this.v[r.axis]=r.sign*clamp(this.v[r.axis]*r.sign,0,Math.sqrt(Math.max(0,guide.edgeAhead-1)*2*12));
  }
  if(this.v.length()>55)this.v.setLength(55);
  let old=this.p.clone();this.p.addScaledVector(this.v,dt);if(this.web&&!this.web.zip)rope(this.p,this.v,this.web.a,this.web.len);
  this.grounded=false;let landed=false;for(const b of this.city.nearby(this.p,7)){let [x0,x1,z0,z1]=bounds(b,RAD),top=b.h+.53;if(this.p.x<x0||this.p.x>x1||this.p.z<z0||this.p.z>z1)continue;if(old.y>=top-.13&&this.p.y<=top&&this.v.y<=0){this.p.y=top;this.v.y=0;this.grounded=true;landed=true;continue;}if(this.p.y>=top||this.p.y+HEIGHT<(b.y0??0))continue;let gaps=[{d:this.p.x-x0,n:V(-1,0,0),axis:'x',value:x0},{d:x1-this.p.x,n:V(1,0,0),axis:'x',value:x1},{d:this.p.z-z0,n:V(0,0,-1),axis:'z',value:z0},{d:z1-this.p.z,n:V(0,0,1),axis:'z',value:z1}];gaps.sort((a,b)=>a.d-b.d);let g=gaps[0];this.p[g.axis]=g.value+g.n[g.axis]*.04;let inward=this.v.dot(g.n),intent=move.lengthSq()>.09&&move.clone().normalize().dot(g.n)<-.58,airImpact=old.y>1.2&&inward< -1.5&&(!input.swing||intent);if(inward<0)this.v.addScaledVector(g.n,-inward);this.collisions++;if(this.wallLock<=0&&this.climbable(b)&&(intent&&(!input.swing||!this.web)||airImpact)){this.grabWall(b,g.n);return;}if(input.swing){if(this.web)this.release(true);this.v.addScaledVector(g.n,2.5);this.v.y=Math.max(this.v.y,3);}}
  let water=this.city.isWater?.(this.p)||false,level=water?this.city.waterLevel():0;this.swimming=false;
  if(this.p.y<=level){this.p.y=level;this.v.y=Math.max(0,this.v.y);if(water){this.swimming=true;this.grounded=false;this.v.x*=.90;this.v.z*=.90;}else{this.grounded=true;landed=true;}}
  if(landed&&this.web){if(input.swing&&!this.hang){this.v.y=5;this.grounded=false;}else this.release();}
  if(input.swing&&this.road&&!this.turn&&guide.stopping&&(this.p[this.road.axis]-guide.terminal)*this.road.sign>0){this.p[this.road.axis]=guide.terminal;this.v[this.road.axis]=0;if(this.web)this.release();}
  const edge=this.city.bounds-3;for(const axis of ['x','z'])if(Math.abs(this.p[axis])>edge){this.p[axis]=clamp(this.p[axis],-edge,edge);this.v[axis]=0;this.release();if(!input.swing){this.road=null;this.turn=null;}}
  if(this.p.y>170){this.p.y=170;this.v.y=Math.min(0,this.v.y);}
  let h=flat(this.v),face=input.swing&&this.road&&!this.turn?guide.dir.clone():h.length()>1.2?h.normalize():move.lengthSq()>.02?move.clone().normalize():this.heading.clone();let turnRate=this.heading.x*face.z-this.heading.z*face.x;this.bank=mix(this.bank,clamp(turnRate*1.5,-.6,.6),Math.min(1,dt*5));this.heading.lerp(face,Math.min(1,dt*7)).normalize();
  this.state=this.hang?'hang':this.web?(this.web.zip?'zip':'swing'):this.wall?'wall':this.swimming?'swim':this.grounded?(Math.hypot(this.v.x,this.v.z)>.6?'run':'idle'):'air';
  if(!this.web&&this.gap<=0)this.phase=this.grounded?'ground':'free';
 }
}
