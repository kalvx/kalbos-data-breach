import {Vector3,Matrix4,Quaternion} from 'three';
import {bodyDistance,handContactRadius} from './collision.mjs';
import {segmentContact} from './arm-clearance.mjs';

const DOWN=new Vector3(0,-1,0);
// The renderer has already solved tracking and furniture contact. This final
// swept constraint accepts only the continuous, reachable part of that motion.
// It stops at first contact; it does not push an arm through a surface or warp
// its bones to reach an impossible tracked wrist.
export function createArmorStops(rig,armor){
 const {arms,torso,head}=rig.bones,sides=['left','right'],inverse=new Matrix4(),headInverse=new Matrix4(),sdf={},point=new Vector3(),local=new Vector3();
 const nodes=Object.fromEntries(sides.map(side=>[side,[arms[side].shoulder,arms[side].elbow,arms[side].forearmTwist,arms[side].hand]]));
 const capture=side=>nodes[side].map(node=>node.quaternion.clone());
 const apply=(side,pose)=>nodes[side].forEach((node,i)=>node.quaternion.copy(pose[i]));
 const previous={};let limited=false,reason='',fraction=1,obstacles=[];const obstacleSample={};
 const chest=rig.armorChestOutline;
 function distanceToBody(p,out){
  if(rig.armorBodyDistance)return rig.armorBodyDistance(p,out);
  bodyDistance(p,out);if(!chest)return out;
  const x=p.x,y=p.y-1.18;let inside=false,best=Infinity,vx=0,vy=0;
  for(let i=0,j=chest.length-1;i<chest.length;j=i++){
   const a=chest[j],b=chest[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
   const px=x-a[0]-dx*t,py=y-a[1]-dy*t,d=px*px+py*py;if(d<best){best=d;vx=px;vy=py;}
   if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  const length=Math.sqrt(best),sign=inside?-1:1,xy=sign*length-.012,front=p.z-.340,back=-.18-p.z,z=Math.max(front,back),ax=Math.max(0,xy),az=Math.max(0,z),outside=Math.hypot(ax,az),distance=outside+Math.min(Math.max(xy,z),0);
  if(distance<out.distance){const nx=length>1e-8?sign*vx/length:1,ny=length>1e-8?sign*vy/length:0,nz=front>back?1:-1;out.distance=distance;
   if(outside>1e-8){out.nx=nx*ax/outside;out.ny=ny*ax/outside;out.nz=nz*az/outside;}else if(xy>z){out.nx=nx;out.ny=ny;out.nz=0;}else{out.nx=out.ny=0;out.nz=nz;}
  }
  return out;
 }
 // Sample the actual outer surfaces, including the curved ends. Joint caps
 // intentionally occupy their open torso sockets and are excluded there.
 const surfaces=Object.fromEntries(sides.map(side=>[side,[armor[side].cap,armor[side].upper,armor[side].lower].flatMap(mesh=>{
  const p=mesh.geometry.attributes.position,out=[];
  if(mesh.userData.armorSampleIndices)return mesh.userData.armorSampleIndices.map(i=>({mesh,point:new Vector3().fromBufferAttribute(p,i)}));
  const lastRow=p.count/2/81-1;
  for(let row=0;row<=lastRow;row+=4)for(let col=0;col<80;col+=5)out.push({mesh,point:new Vector3().fromBufferAttribute(p,row*81+col)});
  return out;
 })]));
 const worldPosition=node=>node.getWorldPosition(new Vector3()).applyMatrix4(inverse);
 function refresh(){for(const arm of Object.values(arms))arm.armorCapHinge?.quaternion.identity().slerp(arm.shoulder.quaternion,.25);torso.updateWorldMatrix(true,true);inverse.copy(torso.matrixWorld).invert();headInverse.copy(head.matrixWorld).invert();}
 function headDistance(p){
  local.copy(p).applyMatrix4(torso.matrixWorld).applyMatrix4(headInverse);
  // A conservative rounded helmet volume, including visor and side housings.
  const fit=rig.helmetCollision,r=fit?.radii||[.34,.32,.28],o=fit?.offset||[0,0,.045];
  return (Math.sqrt(((local.x-o[0])/r[0])**2+((local.y-o[1])/r[1])**2+((local.z-o[2])/r[2])**2)-1)*Math.min(...r);
 }
 function segments(side){
  const arm=arms[side],s=arm.shoulder.position,e=worldPosition(arm.elbow),w=worldPosition(arm.hand);
  return [[s.clone().lerp(e,.32),s.clone().lerp(e,.84),arm.armorUpperRadius??.110],[e.clone().lerp(w,.16),e.clone().lerp(w,.87),arm.armorLowerRadius??.138]];
 }
 function contact(side,body=true){
  refresh();
  for(const sample of surfaces[side]){
   point.copy(sample.point).applyMatrix4(sample.mesh.matrixWorld).applyMatrix4(inverse);
   // The cap travels through the recessed shoulder well beside the narrower
   // torso core. The chest's broad front plate is not a full-depth block there.
   let distance=distanceToBody(point,sdf).distance;
   if(!rig.armorBodyDistance&&sample.mesh===armor[side].cap&&point.z<.18){
    const qx=Math.abs(point.x)-.19,qy=Math.abs(point.y-1.18)-.145,qz=Math.abs(point.z)-.05;
    distance=Math.hypot(Math.max(0,qx),Math.max(0,qy),Math.max(0,qz))+Math.min(Math.max(qx,qy,qz),0)-.1;
   }
   if(body&&distance<.002)return 'body';
   if(body&&headDistance(point)<.003)return 'head';
   for(const field of obstacles)if(field.distance(point,obstacleSample,.03).distance<(field.clearance??.002))return field.kind||'furniture';
  }
  const other=side==='left'?'right':'left',own=segments(side),opposite=segments(other);
  for(const [a,b,r]of own)for(const [c,d,s]of opposite)if(segmentContact(a,b,c,d,r,s).depth>0)return 'other arm';
  // Test the forearm surface against the upper casing in its own bone frame.
  // This catches shell-to-shell contact before the nominal hinge angle limit.
  const upperInverse=new Matrix4().copy(arms[side].shoulder.matrixWorld).invert();
  for(const sample of surfaces[side])if(sample.mesh===armor[side].lower){
   point.copy(sample.point).applyMatrix4(sample.mesh.matrixWorld).applyMatrix4(upperInverse);
   const arm=arms[side],y=point.y,a=Math.atan2(point.z,point.x),end=(arm.armorUpperEnd??-.366)+.012*Math.sin(a)+.05*Math.max(0,Math.sin(a))**2;
   if(y<(arm.armorUpperStart??-.14)&&y>end-.002){
    const t=Math.max(0,Math.min(1,(-y-.20)/.166)),radius=arm.armorUpperRadius??.105,rx=radius-.012*t,rz=radius+.004-.012*t;
    if((point.x/(rx+.002))**2+(point.z/(rz+.002))**2<1)return 'elbow armor';
   }
  }
  for(const sample of arms[side].handColliders){
   point.copy(sample.local).applyMatrix4(sample.node.matrixWorld).applyMatrix4(inverse);
   const radius=sample.fixedRadius??sample.radius*arms[side].hand.scale.x;
   if(body&&!sample.externalOnly){
    distanceToBody(point,sdf);sample.normal.set(0,0,1).transformDirection(sample.node.matrixWorld).transformDirection(inverse);
    if(sdf.distance<handContactRadius(sample,new Vector3(sdf.nx,sdf.ny,sdf.nz))+.001)return 'body';
   }
   for(const [a,b,r]of opposite)if(segmentContact(point,point,a,b,radius,r).depth>0)return 'other arm';
   if(body&&headDistance(point)<radius)return 'head';
   for(const field of obstacles)if(field.distance(point,obstacleSample,radius+.02).distance<radius+(field.clearance??.002))return field.kind||'furniture';
  }
  return '';
 }
 function clampJoints(side){
  const arm=arms[side],direction=DOWN.clone().applyQuaternion(arm.elbow.quaternion),bend=DOWN.angleTo(direction),maxBend=2.15;
  if(bend>maxBend){
   const swing=new Quaternion().setFromUnitVectors(DOWN,direction),twist=swing.clone().invert().multiply(arm.elbow.quaternion);
   swing.slerp(new Quaternion(),1-maxBend/bend);arm.elbow.quaternion.copy(swing.multiply(twist));limited=true;reason='elbow stop';
  }
  const wristAngle=arm.hand.quaternion.angleTo(new Quaternion());
  if(wristAngle>1.22){arm.hand.quaternion.slerp(new Quaternion(),1-1.22/wristAngle);limited=true;reason='wrist stop';}
 }
 function update(state={},fields=[]){
  limited=false;reason='';fraction=1;
  obstacles=[...fields,...(state.legCollisions!==false?[rig.legBarrier]:[])];
  for(const side of sides)clampJoints(side);
  const requested=Object.fromEntries(sides.map(side=>[side,capture(side)]));
  for(const side of sides){
   if(!previous[side]){previous[side]=capture(side);continue;}
   apply(side,previous[side]);
  }
  for(const side of sides){
   const start=previous[side],goal=requested[side];
   // If the body/head moved into a previously safe arm, let the existing
   // collision solver's newly safe pose release it instead of trapping it.
   const initialContact=contact(side,state.collisions!==false);
   if(initialContact){
    apply(side,goal);if(!contact(side,state.collisions!==false)){previous[side]=capture(side);continue;}apply(side,start);
    // A newly enabled/resized chair or a moving knee can invalidate the old
    // pose. Find a genuinely clear connected pose, then approach the contact
    // boundary from that clear side. Keeping an invalid cached pose forever
    // prevents even a reverse/release movement from escaping it.
    let safe=null,best=Infinity;
    for(const [upper,lower]of rig.armorRecoveryDirections||[]){
     const s=arms[side].sign,u=new Vector3(upper[0]*s,upper[1],upper[2]).normalize(),l=new Vector3(lower[0]*s,lower[1],lower[2]).normalize();
     const shoulder=new Quaternion().setFromUnitVectors(DOWN,u),elbow=shoulder.clone().invert().multiply(new Quaternion().setFromUnitVectors(DOWN,l));
     const candidate=[shoulder,elbow,new Quaternion(),new Quaternion().setFromAxisAngle(new Vector3(1,0,0),.08)];apply(side,candidate);
     const score=candidate.reduce((sum,q,i)=>sum+q.angleTo(start[i]),0);
     if(!contact(side,state.collisions!==false)&&score<best){safe=candidate;best=score;}
    }
    if(safe){
     let clear=1;
     for(let step=31;step>=0;step--){const t=step/32;apply(side,start.map((q,i)=>q.clone().slerp(safe[i],t)));if(contact(side,state.collisions!==false)){
       let low=t,high=clear;for(let k=0;k<10;k++){const mid=(low+high)/2;apply(side,start.map((q,i)=>q.clone().slerp(safe[i],mid)));if(contact(side,state.collisions!==false))low=mid;else high=mid;}clear=high;break;
      }clear=t;
     }
     const largest=Math.max(...start.map((q,i)=>q.angleTo(safe[i]))),step=state.armorRecoveryStep;
     // When the torso moves into an arm during live tracking, escape the
     // existing contact gradually instead of teleporting to a clear pose.
     if(Number.isFinite(step)&&largest>0)clear=Math.min(clear,step/largest);
     apply(side,start.map((q,i)=>q.clone().slerp(safe[i],clear)));limited=true;reason=initialContact;
    }else apply(side,start);
   }
   // A shoulder at its stop must not immobilize a clear elbow or wrist.
   // Resolve each joint independently, retaining first contact for that joint.
   for(let joint=0;joint<nodes[side].length;joint++){
    const node=nodes[side][joint],from=node.quaternion.clone(),angle=from.angleTo(goal[joint]),steps=Math.max(1,Math.ceil(angle/.045));let accepted=0;
    for(let step=1;step<=steps;step++){
     const t=step/steps;node.quaternion.copy(from).slerp(goal[joint],t);
     const hit=contact(side,state.collisions!==false);
     if(hit){
      let low=accepted,high=t;
      for(let n=0;n<9;n++){const mid=(low+high)/2;node.quaternion.copy(from).slerp(goal[joint],mid);if(contact(side,state.collisions!==false))high=mid;else low=mid;}
      accepted=low;node.quaternion.copy(from).slerp(goal[joint],accepted);
      limited=true;reason=hit;fraction=Math.min(fraction,accepted);break;
     }
     accepted=t;
    }
   }
   previous[side]=capture(side);
  }
  refresh();
 }
 return {update,diagnostics:()=>({limited,reason,fraction}),contact:(side,body=true)=>contact(side,body),reset(){for(const side of sides)delete previous[side];}};
}
