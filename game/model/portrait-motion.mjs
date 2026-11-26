import {Quaternion,Vector3} from 'three';

// Transport the existing frame with the arm direction, avoiding the arbitrary
// axial half-turn produced by rebuilding a down-to-up rotation near its pole.
export function transportedArmRotation(previous,direction){
 const before=new Vector3(0,-1,0).applyQuaternion(previous);
 return new Quaternion().setFromUnitVectors(before,direction).multiply(previous).normalize();
}

export function stableForearmTwist(relative,previous){
 const length=Math.hypot(relative.y,relative.w);
 if(length<.20)return previous.clone();
 let angle=2*Math.atan2(relative.y,relative.w);angle=Math.atan2(Math.sin(angle),Math.cos(angle));
 angle=Math.max(-1.35,Math.min(1.35,angle));
 return new Quaternion().setFromAxisAngle(new Vector3(0,1,0),angle);
}

// Final connected-joint smoothing also covers IK, wrist recovery and contact
// corrections. Collision acceptance is fed back, so blocked motion cannot
// accumulate velocity and kick the arm when it releases.
export function createArmSmoother(arms){
 const entries=Object.entries(arms).flatMap(([side,arm])=>['shoulder','elbow','forearmTwist','hand'].map(name=>({side,name,node:arm[name],previous:arm[name].quaternion.clone(),velocity:new Vector3(),requested:arm[name].quaternion.clone()})));
 function commit(){for(const e of entries){if(e.node.quaternion.angleTo(e.requested)>.0003)e.velocity.set(0,0,0);e.previous.copy(e.node.quaternion);}}
 function update(dt,amount=.65,enabled=true){
  const seconds=Math.max(0,Math.min(.05,dt||0)),s=Math.max(0,Math.min(1,amount)),response=14-9*s,deadband=.003+.012*s;
  for(const e of entries){
   if(!enabled||!seconds){e.previous.copy(e.node.quaternion);e.requested.copy(e.node.quaternion);e.velocity.set(0,0,0);continue;}
   const delta=e.node.quaternion.clone().multiply(e.previous.clone().invert()).normalize();if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
   const angle=2*Math.acos(Math.max(-1,Math.min(1,delta.w))),axis=new Vector3(delta.x,delta.y,delta.z);if(axis.lengthSq()>1e-12)axis.normalize();
   const remaining=Math.max(0,angle-deadband),roll=e.name==='forearmTwist',speed=(4-2.7*s)*(roll?.7:1),acceleration=(20-14*s)*(roll?.65:1),wanted=axis.clone().multiplyScalar(Math.min(speed,remaining*response));
   e.velocity.add(wanted.sub(e.velocity).clampLength(0,acceleration*seconds));
   const step=e.velocity.clone().multiplyScalar(seconds);if(step.dot(axis)<0)step.multiplyScalar(.5);step.clampLength(0,remaining);
   if(step.lengthSq()>1e-12)e.node.quaternion.copy(new Quaternion().setFromAxisAngle(step.clone().normalize(),step.length()).multiply(e.previous));else e.node.quaternion.copy(e.previous);
   e.requested.copy(e.node.quaternion);
  }
 }
 return {update,commit,reset(){for(const e of entries){e.previous.copy(e.node.quaternion);e.requested.copy(e.node.quaternion);e.velocity.set(0,0,0);}}};
}
