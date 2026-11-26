import * as THREE from 'three';
import {solveTwoBoneIK} from './collision.mjs';
import {createController3D} from './controller3d.mjs';
export function createControllerRig(torso,arms){
  const fit={minimumDepth:.76,minimumHeight:1.08,maxYaw:.22,maxRoll:.25,bendX:.90,bendY:1.18,bendZ:.22};
  const controller=createController3D();torso.add(controller.root);controller.root.visible=false;
  let weight=0;const center=new THREE.Vector3(0,1.02,.72),rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.10,0,Math.PI));
  const thumbOrigins=Object.fromEntries(Object.entries(arms).map(([side,arm])=>[side,arm.fingerBones.Thumb.root.position.clone()]));
  const tips=Object.fromEntries(Object.entries(arms).map(([side,arm])=>{const tip=new THREE.Object3D();tip.position.y=-.040;arm.fingerBones.Thumb.segments[2].add(tip);return [side,tip];}));
  const fingerRest={Index:[.34,.52,.35],Middle:[.65,1.05,.70],Ring:[.72,1.10,.75],Pinky:[.78,1.12,.80],Thumb:[.35,.24,.16]};
  function update(state={},dt=1/60){
    const desired=state.controllerEnabled!==false&&!state.phoneEnabled&&!state.actionBody&&state.padHolding&&state.padConnected?1:0;
    const blend=1-Math.exp(-Math.min(.1,Math.max(0,dt))*9);weight=THREE.MathUtils.lerp(weight,desired,blend);
    if(Math.abs(weight-desired)<.001)weight=desired;
    const size=THREE.MathUtils.clamp(state.controllerSize??1,.8,1.35),turnRoom=Math.min(1,Math.max(.5,(size-.6)/.4));
    center.lerp(new THREE.Vector3(THREE.MathUtils.clamp(state.padX||0,-.12,.12),Math.max(fit.minimumHeight+.12*(size-1),THREE.MathUtils.clamp(state.padY??1.02,.88,1.20)),Math.max(fit.minimumDepth+.04*(size-1),THREE.MathUtils.clamp(state.padZ??.72,.68,.82))),blend);
    rotation.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.10+(state.padPitch||0),THREE.MathUtils.clamp(state.padYaw||0,-fit.maxYaw*turnRoom/size,fit.maxYaw*turnRoom/size),Math.PI+THREE.MathUtils.clamp(state.padRoll||0,-fit.maxRoll*turnRoom/size,fit.maxRoll*turnRoom/size))),blend);
    const gripWeight=Math.min(1,weight/.45);
    controller.root.position.copy(center);controller.root.position.y-=.28*(1-THREE.MathUtils.smoothstep(weight,.45,1));controller.root.quaternion.copy(rotation);controller.root.scale.setScalar(size);
    controller.root.visible=weight>.45&&!state.phoneEnabled;controller.root.updateMatrix();controller.update(state);
    for(const [side,arm] of Object.entries(arms)){arm.palm.position.y=-.035*gripWeight;const thumb=arm.fingerBones.Thumb;const baseLength=THREE.MathUtils.lerp(.035,.048,gripWeight);thumb.segments[1].position.y=-baseLength;thumb.segments[0].getObjectByName(side+'ThumbBaseLink').scale.y=baseLength/.048;thumb.root.position.copy(thumbOrigins[side]).lerp(new THREE.Vector3((side==='left'?1:-1)*.060,-.028,.010),weight);thumb.root.rotation.x*=weight;thumb.root.rotation.y=THREE.MathUtils.lerp(side==='left'?-.35:.35,thumb.root.rotation.y,weight);}
    if(weight<.001)return;
    for(const [side,arm] of Object.entries(arms)){
      const shoulder=arm.shoulder.quaternion.clone(),elbow=arm.elbow.quaternion.clone();
      // Stable grip anchors, outside the chest and in front of the chair rails.
      const wrist=new THREE.Vector3(-arm.sign*.250,-.165,.050).applyMatrix4(controller.root.matrix);
      solveTwoBoneIK(arm,wrist,new THREE.Vector3(arm.sign*fit.bendX,fit.bendY,fit.bendZ));
      arm.shoulder.quaternion.slerp(shoulder,1-gripWeight);arm.elbow.quaternion.slerp(elbow,1-gripWeight);
      const handScale=THREE.MathUtils.lerp(THREE.MathUtils.clamp(state.handSize??1.45,1,2),1.47*size,gripWeight);arm.hand.scale.setScalar(handScale);
      arm.forearmTwist.quaternion.slerp(new THREE.Quaternion(),gripWeight);
      const parent=arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion);
      const orientation=rotation.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.85,-arm.sign*.85,Math.PI-arm.sign*.18)));
      arm.hand.quaternion.slerp(parent.invert().multiply(orientation),gripWeight);
      const trigger=THREE.MathUtils.clamp(state['padButton'+(side==='left'?7:6)]||0,0,1);
      const bumper=THREE.MathUtils.clamp(state['padButton'+(side==='left'?5:4)]||0,0,1);
      for(const [finger,rest] of Object.entries(fingerRest)){
        const digit=arm.fingerBones[finger];digit.root.rotation.z=THREE.MathUtils.lerp(digit.root.rotation.z,finger==='Thumb'?(side==='left'?1:-1)*.86:0,weight);
        for(let i=0;i<3;i++){let angle=rest[i];if(finger==='Index')angle+=trigger*[.16,.30,.20][i]+bumper*[.12,.10,.08][i];digit.segments[i].rotation.x=THREE.MathUtils.lerp(digit.segments[i].rotation.x,angle,gripWeight);}
      }
      const thumb=arm.fingerBones.Thumb,stick=side==='left'?1:0;
      thumb.root.rotation.set(0,side==='left'?-.35:.35,(side==='left'?1:-1)*.80);
      let press=state['padButton'+(10+stick)]||0,thumbX=state['padAxis'+stick*2]||0,thumbY=state['padAxis'+(stick*2+1)]||0;
      const target=new THREE.Vector3(side==='left'?.052:-.103,side==='left'?-.047:.046,.084);
      if(side==='left'){
        const locations=[[0,.0,.40],[1,.40,.10],[2,-.40,.10],[3,0,-.30]];const active=locations.filter(([i])=>(state['padButton'+i]||0)>.1).sort((a,b)=>(state['padButton'+b[0]]||0)-(state['padButton'+a[0]]||0))[0];
        if(active){press=state['padButton'+active[0]];thumbX=active[1];thumbY=active[2];target.set([.117,.151,.083,.117][active[0]],[-.005,.029,.029,.063][active[0]],.069-.005*press);}
      }else{const dx=(state.padButton15||0)-(state.padButton14||0),dy=(state.padButton13||0)-(state.padButton12||0);thumbX+=dx;thumbY+=dy;if(dx||dy)target.set(-.057+dx*.020,-.046-dy*.020,.068);}
      thumb.root.rotation.y=THREE.MathUtils.lerp(thumb.root.rotation.y,(side==='left'?-.35:.35)+thumbX*.25,weight);
      thumb.root.rotation.z+=weight*thumbY*.20;thumb.segments[0].rotation.x+=weight*press*.20;
      target.x+=thumbX*.005;target.y-=thumbY*.005;target.applyMatrix4(controller.root.matrix);torso.updateWorldMatrix(true,true);target.applyMatrix4(torso.matrixWorld);
      // Solve curl from reach, then oppose the thumb toward the physical control.
      // This avoids a straight-finger CCD singularity at the lower A button.
      torso.updateWorldMatrix(true,true);const tip=tips[side],origin=thumb.root.getWorldPosition(new THREE.Vector3()),distance=origin.distanceTo(target);
      let low=0,high=1.65;
      for(let iteration=0;iteration<10;iteration++){
        const curl=(low+high)/2;thumb.segments[0].rotation.x=0;thumb.segments[1].rotation.x=curl;thumb.segments[2].rotation.x=curl;
        torso.updateWorldMatrix(true,true);if(tip.getWorldPosition(new THREE.Vector3()).distanceTo(origin)>distance)low=curl;else high=curl;
      }
      torso.updateWorldMatrix(true,true);const from=tip.getWorldPosition(new THREE.Vector3()).sub(origin),to=target.clone().sub(origin);
      if(from.lengthSq()>1e-10&&to.lengthSq()>1e-10){const parent=thumb.root.parent.getWorldQuaternion(new THREE.Quaternion()),q=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());q.premultiply(parent.clone().invert()).multiply(parent);thumb.root.quaternion.premultiply(q);}
      // Resolve axial roll as well as reach: the soft underside of the thumb
      // presses the face, rather than pointing an armored fingertip at it.
      thumb.root.updateWorldMatrix(true,true);
      const axis=target.clone().sub(origin).normalize(),back=new THREE.Vector3(0,0,1).applyQuaternion(thumb.segments[2].getWorldQuaternion(new THREE.Quaternion())),normal=new THREE.Vector3(0,0,1).applyQuaternion(controller.root.getWorldQuaternion(new THREE.Quaternion()));
      back.addScaledVector(axis,-back.dot(axis));normal.addScaledVector(axis,-normal.dot(axis));
      if(back.lengthSq()>1e-8&&normal.lengthSq()>1e-8){back.normalize();normal.normalize();const angle=Math.atan2(axis.dot(back.clone().cross(normal)),back.dot(normal)),parent=thumb.root.parent.getWorldQuaternion(new THREE.Quaternion()),q=new THREE.Quaternion().setFromAxisAngle(axis,angle);q.premultiply(parent.clone().invert()).multiply(parent);thumb.root.quaternion.premultiply(q);}

    }
  }
  return {controller,update,fit,get weight(){return weight;}};
}
