// Stone Lotus-inspired fixed-step combat: chamber, active hit, recovery,
// buffered combo input, telegraphed attacks and a limited defensive window.
export const MOVES={
 jab:{duration:.31,hit:.13,reach:2.25,damage:14,stun:.34,knock:1.6},
 cross:{duration:.39,hit:.17,reach:2.30,damage:18,stun:.40,knock:2.2},
 kick:{duration:.55,hit:.25,reach:2.65,damage:24,stun:.58,knock:3.5},
 counter:{duration:.67,hit:.24,reach:2.85,damage:30,stun:.8,knock:4}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const types=[{name:'Street thug',hp:60,wind:.70,damage:9,speed:2.9},{name:'Agile fighter',hp:48,wind:.48,damage:7,speed:3.6},{name:'Heavy fighter',hp:88,wind:.95,damage:15,speed:2.1}];
export class Combat{
 constructor(city){this.city=city;this.enemies=Array.from({length:6},(_,id)=>({id,active:false}));this.reset();}
 reset(){this.health=100;this.action=null;this.buffer=0;this.counterBuffer=0;this.combo=0;this.chain=0;this.lastHit=10;this.inv=0;this.guard=false;this.stagger=0;this.time=0;this.hitstop=0;this.events=[];this.encounter=null;this.visited=new Set();this.spawnDelay=0;for(const e of this.enemies)e.active=false;}
 rebase(dx,dz){for(const e of this.enemies)if(e.active){e.x-=dx;e.z-=dz;}if(this.encounter){this.encounter.x-=dx;this.encounter.z-=dz;}for(const e of this.events){e.x-=dx;e.z-=dz;}}
 safe(x,z,y){if(y<.6&&this.city.isWater?.({x,y,z}))return false;
  let bs=this.city.nearby({x,y,z},4),support=y<.6;
  for(const b of bs){let within=Math.abs(x-b.x)<b.w/2+.4&&Math.abs(z-b.z)<b.d/2+.4;if(!within)continue;if(y<b.h+.42&&y+1.8>(b.y0??0))return false;if(Math.abs(y-(b.h+.53))<.20&&Math.abs(x-b.x)<b.w/2-.55&&Math.abs(z-b.z)<b.d/2-.55)support=true;}
  return support;
 }
 spawn(p,count=3){let y=p.y,slots=[];for(let rad of [6,8,10])for(let k=0;k<12;k++){let a=k*Math.PI/6+rad*.13,x=p.x+Math.cos(a)*rad,z=p.z+Math.sin(a)*rad;if(this.safe(x,z,y)&&slots.every(s=>dist(s,{x,z})>3.2))slots.push({x,z});}
  if(slots.length<2)return false;this.encounter={x:p.x,z:p.z,y};let n=Math.min(count,slots.length);
  for(let i=0;i<this.enemies.length;i++){let e=this.enemies[i];e.active=i<n;if(!e.active)continue;let t=types[i%3],s=slots[i];Object.assign(e,{x:s.x,z:s.z,y,type:i%3,hp:t.hp,maxHp:t.hp,state:'approach',timer:0,cool:.7+i*.45,yaw:Math.atan2(p.x-s.x,p.z-s.z),vx:0,vz:0,dead:false,attackHit:false});}return true;
 }
 prepare(p,input,dt){
  this.time+=dt;this.inv=Math.max(0,this.inv-dt);this.stagger=Math.max(0,this.stagger-dt);this.buffer=Math.max(0,this.buffer-dt);this.counterBuffer=Math.max(0,this.counterBuffer-dt);this.lastHit+=dt;if(this.lastHit>1.5)this.combo=0;if(this.lastHit>1.0&&!this.action)this.chain=0;
  let onGround=p.grounded&&!p.wall&&!p.web&&!p.swimming&&p.p.y>=0;
  this.guard=!!input.guard&&onGround&&this.health>0;
  if(input.attack&&onGround)this.buffer=.28;if(input.counter&&onGround)this.counterBuffer=.17;
  if(input.swing||!onGround){this.action=null;this.buffer=0;this.counterBuffer=0;this.guard=false;}
  if(this.health<=0)return {...input,move:input.move.clone().multiplyScalar(0),swing:false,guard:false};
  if(this.hitstop>0){this.hitstop=Math.max(0,this.hitstop-dt);return {...input,move:input.move.clone().multiplyScalar(0)};}
  if(onGround&&this.stagger<=0&&!input.swing){
   let threat=this.enemies.filter(e=>e.active&&!e.dead&&e.state==='windup'&&Math.abs(e.y-p.p.y)<1&&dist(e,p.p)<2.8&&e.timer/types[e.type].wind<.78).sort((a,b)=>dist(a,p.p)-dist(b,p.p))[0];
   if(this.counterBuffer>0&&threat&&!this.action){this.start('counter',threat,p);threat.state='stagger';threat.timer=.72;this.counterBuffer=0;this.buffer=0;}
   else if(this.buffer>0&&!this.action){let target=this.target(p);let name=['jab','cross','kick'][this.chain%3];this.start(name,target,p);this.chain++;this.buffer=0;}
  }
  let scale=this.stagger>0?0:this.action?.name==='counter'?0:this.action? .18:this.guard?.35:1;
  return scale===1?input:{...input,move:input.move.clone().multiplyScalar(scale)};
 }
 target(p){return this.enemies.filter(e=>e.active&&!e.dead&&Math.abs(e.y-p.p.y)<1.1&&dist(e,p.p)<3.6).sort((a,b)=>dist(a,p.p)-dist(b,p.p))[0]||null;}
 start(name,target,p){this.action={name,t:0,target,hit:false,side:this.chain%2===0?1:-1};if(target)this.face(p,target);}
 face(p,e){let x=e.x-p.p.x,z=e.z-p.p.z,d=Math.hypot(x,z);if(d>.01)p.heading.set(x/d,0,z/d);}
 hit(e,p,a){const m=MOVES[a.name];e.hp=Math.max(0,e.hp-m.damage);e.dead=e.hp===0;e.state=e.dead?'down':'stagger';e.timer=e.dead?0:m.stun;e.cool=.5;let dx=e.x-p.p.x,dz=e.z-p.p.z,d=Math.hypot(dx,dz)||1;e.vx=dx/d*m.knock;e.vz=dz/d*m.knock;this.combo++;this.lastHit=0;this.hitstop=.045;this.events.push({kind:'hit',x:e.x,y:e.y+1.05,z:e.z});}
 post(p,dt){
  const h=p.p,onGround=p.grounded&&!p.wall&&!p.web&&!p.swimming;
  let live=this.enemies.some(e=>e.active&&!e.dead);
  if(this.encounter&&(dist(h,this.encounter)>47||Math.abs(h.y-this.encounter.y)>20)){for(const e of this.enemies)e.active=false;this.encounter=null;this.action=null;live=false;this.spawnDelay=1.5;}
  this.spawnDelay=Math.max(0,this.spawnDelay-dt);
  if(onGround&&!live&&!this.encounter&&this.spawnDelay===0&&this.health>0){let key=Math.round((h.x+this.city.originX)/64)+','+Math.round((h.z+this.city.originZ)/64)+','+Math.round(h.y/4);if(!this.visited.has(key)&&this.spawn(h,h.y>5?3:4)){this.visited.add(key);if(this.visited.size>128)this.visited.delete(this.visited.values().next().value);}else this.spawnDelay=1.5;}
  if(this.hitstop>0)return;
  if(this.action){let a=this.action,m=MOVES[a.name];if(a.target&&!a.target.dead){
    this.face(p,a.target);let d=dist(a.target,h);
    // Short, collision-checked step into striking distance rather than a teleport.
    if(a.t<m.hit&&d>1.15&&d<m.reach+.35){let step=Math.min(d-1.15,4.2*dt),nx=h.x+(a.target.x-h.x)/d*step,nz=h.z+(a.target.z-h.z)/d*step;if(this.safe(nx,nz,h.y)&&!this.enemies.some(e=>e!==a.target&&e.active&&!e.dead&&Math.hypot(nx-e.x,nz-e.z)<.90)){h.x=nx;h.z=nz;}}
   }let prev=a.t;a.t+=dt;
   if(!a.hit&&prev<m.hit&&a.t>=m.hit){a.hit=true;let targets=a.target?[a.target]:[];if(a.name==='kick')targets=this.enemies.filter(e=>e.active&&!e.dead&&dist(e,h)<m.reach&&Math.abs(e.y-h.y)<1);
    for(const e of targets){if(!e.active||e.dead||dist(e,h)>m.reach||Math.abs(e.y-h.y)>1.1)continue;let dx=e.x-h.x,dz=e.z-h.z,d=Math.hypot(dx,dz)||1;if((dx*p.heading.x+dz*p.heading.z)/d<.15)continue;this.hit(e,p,a);}
   }
   if(a.t>=m.duration)this.action=null;
  }
  let attacking=this.enemies.some(e=>e.active&&!e.dead&&e.state==='windup');
  for(const e of this.enemies){if(!e.active)continue;let t=types[e.type],d=dist(e,h),dx=(h.x-e.x)/(d||1),dz=(h.z-e.z)/(d||1);
   if(e.dead){e.timer+=dt;continue;}
   e.cool=Math.max(0,e.cool-dt);
   if(e.state==='stagger'){e.timer-=dt;let nx=e.x+e.vx*dt,nz=e.z+e.vz*dt;if(this.safe(nx,nz,e.y)){e.x=nx;e.z=nz;}e.vx*=Math.exp(-8*dt);e.vz*=Math.exp(-8*dt);if(e.timer<=0)e.state='approach';continue;}
   if(!onGround||Math.abs(e.y-h.y)>1.15||this.health<=0){e.state='approach';continue;}
   e.yaw=Math.atan2(dx,dz);
   if(e.state==='windup'){e.timer+=dt;if(e.timer>=t.wind){e.state='recover';e.timer=.6+e.type*.15;if(d<2.15&&this.inv<=0){let facing=p.heading.x*(-dx)+p.heading.z*(-dz),blocked=this.guard&&facing>-.05;this.health=Math.max(0,this.health-(blocked?Math.ceil(t.damage*.22):t.damage));this.inv=blocked?.20:.65;this.stagger=blocked?.10:.32;this.action=null;if(!blocked){this.combo=0;this.chain=0;}this.events.push({kind:blocked?'block':'hurt',x:h.x,y:h.y+1.1,z:h.z});} }continue;}
   if(e.state==='recover'){e.timer-=dt;if(e.timer<=0){e.state='approach';e.cool=.8+e.type*.22;}continue;}
   if(d<1.80&&e.cool<=0&&!attacking){e.state='windup';e.timer=0;attacking=true;continue;}
   let vx=0,vz=0;if(d>1.62){vx=dx*t.speed;vz=dz*t.speed;}else if(d<1.25){vx=-dx*1.5;vz=-dz*1.5;}
   for(const q of this.enemies){if(q===e||!q.active||q.dead)continue;let dd=dist(e,q);if(dd<1.35&&dd>.001){vx+=(e.x-q.x)/dd*(1.35-dd)*3;vz+=(e.z-q.z)/dd*(1.35-dd)*3;}}
   let nx=e.x+vx*dt,nz=e.z+vz*dt;if(this.safe(nx,nz,e.y)&&Math.hypot(nx-h.x,nz-h.z)>.95){e.x=nx;e.z=nz;}
  }
  if(this.encounter&&!this.enemies.some(e=>e.active&&!e.dead)){if(this.enemies.every(e=>!e.active||e.timer>3)){for(const e of this.enemies)e.active=false;this.encounter=null;this.health=Math.min(100,this.health+15);this.spawnDelay=4;}}
  if(this.events.length>24)this.events.splice(0,this.events.length-24);
 }
}
