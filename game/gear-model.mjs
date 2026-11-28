import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {gearStyle} from './gear-style.mjs';

// One real mesh assembly for both the floor pickup and its inventory portrait.
export function createGearModel(item){
 const root=new THREE.Group();root.name='RecoveredGear_'+item.id;root.userData.itemId=item.id;
 const style=gearStyle(item),shell=new THREE.MeshStandardMaterial({color:style.shell,metalness:.65,roughness:.31}),dark=new THREE.MeshStandardMaterial({color:0x18252e,metalness:.65,roughness:.4}),metal=new THREE.MeshStandardMaterial({color:0xaebcc5,metalness:.8,roughness:.25}),light=new THREE.MeshStandardMaterial({color:style.color,emissive:style.color,emissiveIntensity:.8,metalness:.3,roughness:.25});
 const materials=[shell,dark,metal,light];
 function part(name,g,m,pos=[0,0,0],parent=root){const n=new THREE.Mesh(g,m);n.name=name;n.position.set(...pos);parent.add(n);return n;}
 const box=(name,w,h,d,m,p,parent)=>part(name,new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.13),m,p,parent);
 const ring=(name,r,t,m,p,parent)=>part(name,new THREE.TorusGeometry(r,t,8,24),m,p,parent);
 const cylinder=(name,r,h,m,p,parent)=>part(name,new THREE.CylinderGeometry(r,r,h,16),m,p,parent);
 const variant=[...item.id].reduce((a,c)=>a+c.charCodeAt(0),0)%4;
 if(item.slot==='weapon'){
  const length=1.2*(item.length||1);cylinder('ConductorShaft',.041,length,metal,[0,0,0]);cylinder('InsulatedGrip',.063,.34,dark,[0,-.19,0]);
  for(let i=0;i<6;i++)ring('GripRing',.065,.009,metal,[0,-.34+i*.055,0]).rotation.x=Math.PI/2;
  for(const side of [-1,1]){cylinder('EmitterCollar',.07,.09,shell,[0,side*length*.43,0]);cylinder('EnergyTip',.049,.18,light,[0,side*(length*.5-.09),0]);}
  for(let i=0;i<variant+1;i++)ring('ConductorCoil',.071,.016,light,[0,.13+i*.09,0]).rotation.x=Math.PI/2;
  if(item.twoHanded)cylinder('SecondGrip',.065,.28,dark,[0,.32,0]);
 }else if(item.slot==='armor'){
  const shape=new THREE.Shape();[[-.25,.48],[-.46,.31],[-.36,.05],[-.31,-.37],[0,-.48],[.31,-.37],[.36,.05],[.46,.31],[.25,.48],[.16,.34],[-.16,.34]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const chest=part('SculptedBreastplate',new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2}),shell);chest.position.z=-.08;
  for(const side of [-1,1]){const plate=box('ShoulderPlate',.24,.16,.29,metal,[side*.36,.37,.015]);plate.rotation.z=-side*.25;box('ChestLight',.17,.033,.035,light,[side*.14,.13,.135]);for(let i=0;i<3;i++)box('Vent',.1,.018,.025,dark,[side*.24,-.09-i*.07,.135]);}
  box('CoreBus',.065,.19,.045,light,[0,.035,.145]);for(let i=0;i<variant+1;i++)box('AbdominalPlate',.44-i*.025,.05,.05,metal,[0,-.16-i*.08,.14]);
 }else if(item.slot==='hands'){
  for(const side of [-1,1]){const hand=new THREE.Group();hand.position.x=side*.23;hand.rotation.z=-side*.1;root.add(hand);box('Gauntlet',.23,.26,.17,shell,[0,.13,0],hand);ring('WristEmitter',.105,.018,light,[0,-.025,0],hand).rotation.x=Math.PI/2;box('Palm',.2,.17,.13,dark,[0,-.13,0],hand);box('Backplate',.19,.15,.055,metal,[0,-.11,.075],hand);
   for(let i=0;i<4;i++){const x=-.075+i*.05;cylinder('FingerJoint',.023,.1,metal,[x,-.25,0],hand);box('FingerTip',.041,.08,.05,shell,[x,-.34+(i===0||i===3?.02:0),.005],hand);}
   const thumb=box('Thumb',.06,.13,.06,shell,[-side*.13,-.18,.015],hand);thumb.rotation.z=-side*.5;box('GauntletTrace',.13,.025,.02,light,[0,.16,.1],hand);
  }
 }else if(item.slot==='legs'){
  for(const side of [-1,1]){const x=side*.21;box('ThighArmor',.27,.39,.25,shell,[x,.27,0]);const knee=part('KneeJoint',new THREE.SphereGeometry(.13,16,10),dark,[x,0,0]);knee.scale.z=.8;box('KneeGuard',.2,.13,.065,metal,[x,0,.13]);box('ShinPlate',.23,.37,.2,shell,[x,-.28,0]);for(const s of [-1,1])cylinder('ExposedPiston',.022,.44,metal,[x+s*.125,-.16,-.02]);box('GreaveTrace',.045,.24,.024,light,[x,-.27,.115]);}
 }else{
  for(const side of [-1,1]){const x=side*.22;box('BootSole',.32,.08,.58,dark,[x,-.2,.09]);box('ToeArmor',.31,.17,.31,shell,[x,-.08,.24]);box('AnkleAssembly',.27,.32,.27,shell,[x,.075,-.025]);box('ToeCap',.28,.055,.1,metal,[x,-.015,.38]);box('HeelStabilizer',.23,.15,.08,dark,[x,-.07,-.19]);box('BootEnergyStrip',.27,.026,.027,light,[x,-.17,.39]);ring('AnkleRing',.115,.016,light,[x,.19,-.025]).rotation.x=Math.PI/2;}
 }
 root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root),center=bounds.getCenter(new THREE.Vector3());root.children.forEach(n=>n.position.sub(center));root.userData.gearStyle=style;
 return {root,dispose(){root.traverse(n=>n.geometry?.dispose());materials.forEach(m=>m.dispose());}};
}

export function groundGearPose(item,id=0,age=1){
 const t=Math.min(1,Math.max(0,age)/.55),seed=Number(id)||0;
 return {x:(item.slot==='feet'?0:-Math.PI/2)+.35*(1-t),y:(seed*2.399963)% (Math.PI*2),z:0,height:.6*(1-t)*(1-t),scale:item.slot==='weapon'?.85:1.05};
}

export function placeGroundGear(root,item,id,age){
 const p=groundGearPose(item,id,age);root.position.set(0,0,0);root.scale.setScalar(p.scale);root.rotation.set(p.x,p.y,p.z,'YXZ');root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root);root.position.y=.025-box.min.y+p.height;return root;
}
