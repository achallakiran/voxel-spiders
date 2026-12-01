import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),down=V(0,-1,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Two-bone analytic IK in rig-local coordinates. End effector orientation is
// independent of limb bending, so palms and soles face the facade.
function limb(upper,lower,end,target,pole,l1,l2,contact){
 const origin=upper.position.clone(),delta=target.clone().sub(origin),d=clamp(delta.length(),Math.abs(l1-l2)+.002,l1+l2-.002),axis=delta.normalize();
 let bend=pole.clone().sub(axis.clone().multiplyScalar(pole.dot(axis))).normalize();
 const k=(l1*l1-l2*l2+d*d)/(2*d),side=Math.sqrt(Math.max(0,l1*l1-k*k));
 const u=axis.clone().multiplyScalar(k).addScaledVector(bend,side),v=axis.clone().multiplyScalar(d).sub(u);
 upper.quaternion.setFromUnitVectors(down,u.normalize());
 lower.quaternion.setFromUnitVectors(down,v.normalize().applyQuaternion(upper.quaternion.clone().invert()));
 const desired=new T.Quaternion().setFromUnitVectors(down,contact);
 end.quaternion.copy(upper.quaternion).multiply(lower.quaternion).invert().multiply(desired);
}
export function crawlPose(hero,wall,position){
 const {root,rig,head,arms,legs}=hero,n=wall.normal,scale=root.scale.x,cycle=.43,phase=wall.distance/cycle;
 const mantle=wall.mantle,mt=mantle?.t||0;
 root.rotation.set(0,Math.atan2(-n.x,-n.z),0,'YXZ');
 // Physics clearance is .89m; bring the model's torso closer to the facade,
 // leaving room for the oversized voxel head. Palm targets use the same plane.
 const pull=mantle?(.89-.48)*(1-clamp((mt-.55)/.45,0,1)):.89-.48;
 root.position.copy(position).addScaledVector(n,-pull);
 rig.position.set(0,.86,0);rig.rotation.set(0,0,0);
 head.position.set(0,.72,-.37);head.rotation.set(-.22,0,0);
 let x=wall.dx||0,y=wall.dy||0,mag=Math.hypot(x,y);
 if(mag>.05){wall.poseX=x/mag;wall.poseY=y/mag;}let sx=wall.poseX||0,sy=wall.poseY??1;
 const plane=.48/scale, palm=plane-.16, sole=plane-.19;
 // During stance a contact point moves opposite the body; during swing
 // it advances smoothly while lifting away from the surface.
 function stride(offset,amp){let p=((phase+offset)%1+1)%1;let travel,lift;
  if(p<.62){travel=amp*(.5-p/.62);lift=0;}
  else{let t=(p-.62)/.38,sm=t*t*(3-2*t);travel=amp*(-.5+sm);lift=Math.sin(t*Math.PI)*.14;}
  return {travel,lift};
 }
 for(const a of arms){let s=a.s,st=stride(s>0?.5:0,cycle*.62/scale);
  a.a.position.set(s*.47,.36,.14);
  const target=V(s*.69-sx*st.travel,.48-sy*st.travel,palm-st.lift);
  if(mantle){target.y=.57+.14*Math.sin(mt*Math.PI);target.z=palm*(1-mt*.45);}
  limb(a.a,a.el,a.hand,target,V(s*.75,-.26,-.6),.31,.30,V(0,0,1));
 }
 for(const l of legs){let s=l.s,st=stride(s>0?0:.5,cycle*.62/scale);
  const target=V(s*.46-sx*st.travel,-.71-sy*st.travel,sole-st.lift);
  if(mantle){target.y+=mt*.38;target.z-=mt*.18;}
  limb(l.hip,l.knee,l.foot,target,V(s*.85,.08,-.7),.43,.38,V(0,0,1));
 }
 if(mantle){rig.position.y+=mt*.30;head.position.z=-.37+mt*.15;rig.rotation.x=-Math.sin(mt*Math.PI)*.16;}
}
