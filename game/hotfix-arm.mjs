import * as THREE from 'three';
import {batchPowerGeometry} from './power-batching.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
// Articulated, cosmetic reach. The combat grab cone, range and timings remain authoritative.
export function hotfixArmPose(e,target){
 const state=e.state,t=e.timer||0,dead=e.hp<=0,shoulder=new THREE.Vector3(.83,1.17,.10),rest=new THREE.Vector3(1.12,1.00,1.12),reach=new THREE.Vector3(.02,1.27,2.12),goal=rest.clone();let extension=0,jaw=.16;
 const yaw=e.yaw||0,c=Math.cos(yaw),s=Math.sin(yaw),dx=(target?.x??((e.x||0)+Math.sin(yaw)*3))-(e.x||0),dz=(target?.z??((e.z||0)+Math.cos(yaw)*3))-(e.z||0),local=new THREE.Vector3((dx*c-dz*s)/.76,1.27,(dx*s+dz*c)/.76);
 if(state==='windup'){extension=.25+.52*smooth(t/(e.windup||.70));jaw=.52;}
 if(state==='strike'){extension=.77+.23*smooth(t/.10);jaw=.52;}
 if(state==='holding'){goal.copy(local);const direction=local.clone().sub(shoulder).setY(0).normalize();goal.addScaledVector(direction,-.50);goal.y=1.23;extension=-1;jaw=-.10;}
 if(state==='recover'){extension=1-smooth(t/.48);jaw=-.10+.26*smooth(t/.38);}
 if(extension>=0)goal.lerp(reach,extension);
 if(dead){goal.set(1.14,.30,.79);jaw=.20;}
 const delta=goal.clone().sub(shoulder),distance=clamp(delta.length(),.48,2.65),dir=delta.normalize(),upper=1.04,lower=clamp(distance-.70,1.02,1.72),along=(upper*upper-lower*lower+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along)),pole=new THREE.Vector3(1,-.2,0);pole.addScaledVector(dir,-pole.dot(dir)).normalize();goal.copy(shoulder).addScaledVector(dir,distance);
 const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(pole,height),axis=new THREE.Vector3().crossVectors(dir,pole).normalize();
 return {shoulder,elbow,wrist:goal,axis,jaw,extension,gunYaw:clamp(Math.atan2(local.x+.91,local.z-.15),-.8,.8)};
}
export function createHotfixArm(kit){
 const {body,box,cyl,plate,m}=kit,root=new THREE.Group();root.name='Hotfix_ArticulatedGrabber';body.add(root);const upper=new THREE.Group(),barrel=new THREE.Group(),wrist=new THREE.Group();upper.name='GrabUpperLink';barrel.name='GrabHydraulicHousing';wrist.name='GrabWrist';root.add(upper,barrel,wrist);
 box('GrabUpperOrangeArmor',.30,1,.33,[0,0,0],m.orange,upper);for(const side of [-1,1])box('GrabUpperRail'+side,.055,.91,.37,[side*.17,0,0],m.dark,upper);
 box('GrabForearmArmor',.28,.65,.30,[0,0,0],m.orange,barrel);const sleeve=cyl('GrabPistonSleeve',.105,.73,[0,0,0],m.dark,barrel);
 const rod=cyl('GrabSilverPiston',.068,1,[0,0,0],m.metal,root),brace=cyl('GrabReturnHydraulic',.038,1,[0,0,0],m.dark,root),shoulderHub=cyl('GrabShoulderMotor',.23,.22,[0,0,0],m.dark,root),elbowHub=cyl('GrabElbowPivot',.23,.24,[0,0,0],m.metal,root);
 box('GrabWristArmor',.42,.27,.27,[0,0,0],m.orange,wrist);const collar=cyl('GrabWristCollar',.22,.19,[0,0,.16],m.metal,wrist);collar.rotation.x=Math.PI/2;
 const hinges=[];for(const side of [-1,1]){const hinge=new THREE.Group();hinge.name='GrabJawHinge'+side;hinge.position.set(side*.12,0,.21);wrist.add(hinge);hinges.push(hinge);const jaw=plate('GrabCurvedJaw'+side,[[0,0],[side*.25,-.18],[side*.40,-.52],[side*.29,-.87],[side*.14,-.94],[side*.10,-.79],[side*.23,-.48],[side*.13,-.29]],.18,[0,0,0],m.armor,hinge);jaw.rotation.x=-Math.PI/2;cyl('GrabFingerMotor'+side,.12,.23,[0,0,0],m.dark,hinge);box('GrabJawLight'+side,.07,.06,.14,[side*.15,.12,.27],m.glow,hinge);}
 batchPowerGeometry(upper);batchPowerGeometry(barrel);batchPowerGeometry(wrist);
 const fit=(o,a,b)=>{const d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y,d.clone().normalize());o.scale.y=d.length();};
 function update(e,target){const p=hotfixArmPose(e,target);fit(upper,p.shoulder,p.elbow);const lower=p.wrist.clone().sub(p.elbow).normalize();barrel.position.copy(p.elbow).addScaledVector(lower,.30);barrel.quaternion.setFromUnitVectors(Y,lower);fit(rod,p.elbow.clone().addScaledVector(lower,.30),p.wrist);fit(brace,p.elbow.clone().add(new THREE.Vector3(.11,.06,0)),p.wrist.clone().add(new THREE.Vector3(.11,.06,0)));shoulderHub.position.copy(p.shoulder);elbowHub.position.copy(p.elbow);shoulderHub.quaternion.setFromUnitVectors(Y,p.axis);elbowHub.quaternion.copy(shoulderHub.quaternion);wrist.position.copy(p.wrist);const forward=p.wrist.clone().sub(p.shoulder).setY(0).normalize();wrist.quaternion.setFromUnitVectors(Z,forward);for(let i=0;i<2;i++)hinges[i].rotation.y=(i===0?-1:1)*p.jaw;root.userData.reach=p.wrist.toArray();return p;}
 update({hp:1,state:'idle',x:0,z:0,yaw:0});return {root,update,wrist};
}
