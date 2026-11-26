import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {solveTwoBoneIK} from './collision.mjs';

export function createAndroidPhone(){
  const root=new THREE.Group();root.name='AndroidPhone';
  const frame=new THREE.MeshPhysicalMaterial({color:0x28323d,metalness:.7,roughness:.28,clearcoat:.5});
  const glass=new THREE.MeshPhysicalMaterial({color:0x080d15,metalness:.1,roughness:.2,clearcoat:1});
  const screen=new THREE.MeshBasicMaterial({color:0x193e50,toneMapped:false});
  const mint=new THREE.MeshBasicMaterial({color:0x9cddb8,toneMapped:false});
  const add=(geometry,material,position,name)=>{const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.name=name;root.add(m);return m;};
  add(new RoundedBoxGeometry(.122,.234,.014,4,.013),frame,[0,0,0],'PhoneCase');
  add(new RoundedBoxGeometry(.112,.220,.002,3,.011),glass,[0,0,.008],'PhoneFrontGlass');
  add(new THREE.PlaneGeometry(.103,.200),screen,[0,-.002,.0092],'PhoneDisplay');
  // A small Android-style home screen, made from geometry: no remote content.
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)add(new RoundedBoxGeometry(.018,.018,.0005,2,.004),mint,[(col-1)*.029,.033-row*.035,.0098],'AppIcon');
  add(new RoundedBoxGeometry(.054,.003,.001,2,.001),mint,[0,-.092,.010],'GestureBar');
  add(new THREE.CircleGeometry(.003,16),glass,[0,.094,.010],'FrontCamera');
  // Rear camera island and three real lenses are visible to the audience.
  add(new RoundedBoxGeometry(.043,.066,.006,3,.009),glass,[-.027,.068,-.009],'RearCameraIsland');
  for(const [x,y]of [[-.036,.085],[-.018,.068],[-.036,.051]]){
    const lens=add(new THREE.CylinderGeometry(.007,.007,.003,24),glass,[x,y,-.014],'RearLens');lens.rotation.x=Math.PI/2;
  }
  add(new RoundedBoxGeometry(.002,.035,.004,2,.001),frame,[.062,.030,0],'SideKey');
  return {root};
}

export function createPhoneRig(torso,arms,neck){
  const phone=createAndroidPhone();torso.add(phone.root);phone.root.visible=false;
  const fit={x:.035,y:1.30,z:.64,bendX:.90,bendY:1.12,bendZ:.20,twist:0};
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(.30,Math.PI,0)),baseNeck=new THREE.Quaternion();
  let weight=0,time=0;
  function begin(){for(const arm of Object.values(arms))for(const [name,digit]of Object.entries(arm.fingerBones))if(name!=='Thumb'){digit.root.rotation.x=0;digit.root.rotation.y=0;}}
  function aimDigit(arm,name,target,tipLength){
    const digit=arm.fingerBones[name],tip=new THREE.Vector3(0,-tipLength,0);
    torso.updateWorldMatrix(true,true);const origin=digit.root.getWorldPosition(new THREE.Vector3()),worldTarget=torso.localToWorld(target.clone());
    const distance=origin.distanceTo(worldTarget);let lo=0,hi=1.55;
    for(let i=0;i<10;i++){
      const curl=(lo+hi)/2;digit.segments[0].rotation.x=0;digit.segments[1].rotation.x=curl;digit.segments[2].rotation.x=curl;
      torso.updateWorldMatrix(true,true);if(digit.segments[2].localToWorld(tip.clone()).distanceTo(origin)>distance)lo=curl;else hi=curl;
    }
    const from=digit.segments[2].localToWorld(tip.clone()).sub(origin),to=worldTarget.sub(origin);
    if(from.lengthSq()>1e-10&&to.lengthSq()>1e-10){const parent=digit.root.parent.getWorldQuaternion(new THREE.Quaternion()),turn=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());turn.premultiply(parent.clone().invert()).multiply(parent);digit.root.quaternion.premultiply(turn);}
  }
  function enforce(){
    if(weight<.001)return;
    phone.root.position.set(fit.x,fit.y,fit.z);phone.root.quaternion.copy(q);phone.root.updateMatrix();
    for(const [side,arm]of Object.entries(arms)){
      const oldShoulder=arm.shoulder.quaternion.clone(),oldElbow=arm.elbow.quaternion.clone(),oldHand=arm.hand.quaternion.clone();
      const orientation=q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12,-arm.sign*.50,arm.sign*.12)));
      const scale=1.45;arm.hand.scale.setScalar(THREE.MathUtils.lerp(arm.hand.scale.x,scale,weight));arm.palm.position.y=THREE.MathUtils.lerp(arm.palm.position.y,0,weight);
      const contact=new THREE.Vector3(-arm.sign*.073,-.035,-.008).applyMatrix4(phone.root.matrix);
      const offset=new THREE.Vector3(0,-.055,-.030).multiplyScalar(arm.hand.scale.x).applyQuaternion(orientation),wrist=contact.clone().sub(offset);
      solveTwoBoneIK(arm,wrist,new THREE.Vector3(arm.sign*fit.bendX,fit.bendY,fit.bendZ));
      arm.shoulder.quaternion.slerp(oldShoulder,1-weight);arm.elbow.quaternion.slerp(oldElbow,1-weight);arm.forearmTwist.rotation.set(0,arm.sign*fit.twist,0);
      const parent=arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion);arm.hand.quaternion.copy(parent.invert().multiply(orientation)).slerp(oldHand,1-weight);
      for(const [name,digit]of Object.entries(arm.fingerBones)){
        digit.root.rotation.set(0,name==='Thumb'?-arm.sign*.35:0,name==='Thumb'?-arm.sign*.75:0);
        for(let i=0;i<3;i++)digit.segments[i].rotation.x=[.65,1.0,.65][i];
      }
      for(const [index,name]of ['Middle','Ring','Pinky'].entries())aimDigit(arm,name,new THREE.Vector3(-arm.sign*.053,.015-index*.033,-.011).applyMatrix4(phone.root.matrix),.026*(name==='Pinky'?.8:name==='Ring'?.96:1));
      aimDigit(arm,'Thumb',new THREE.Vector3(-arm.sign*.025,-.052,.013).applyMatrix4(phone.root.matrix),.040);
      aimDigit(arm,'Index',new THREE.Vector3(-arm.sign*.025,.050,side==='right'?.014+.012*(.5+.5*Math.sin(time*2.4)):-.011).applyMatrix4(phone.root.matrix),.026*.95);
    }
    neck.quaternion.copy(baseNeck).slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(.55,.055,0)),weight);
    torso.updateWorldMatrix(true,true);
  }
  function update(state={},dt=1/60){
    baseNeck.copy(neck.quaternion);time+=Math.max(0,dt);
    const wanted=state.phoneEnabled&&!state.actionBody?1:0;
    weight=state.actionBody?0:THREE.MathUtils.lerp(weight,wanted,1-Math.exp(-Math.min(.1,Math.max(0,dt))*8));if(Math.abs(weight-wanted)<.001)weight=wanted;
    phone.root.visible=weight>.45;enforce();
  }
  return {phone,fit,begin,update,enforce,get weight(){return weight;}};
}
