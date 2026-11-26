import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
export function createSpoof(){
 const k=enemyKit('Spoof_TriangularProjector',0x58daed),{root,body,parts,m,mesh,box,plate,cyl,pipe,bolt}=k,wings=[];body.position.y=2.25;m.armor.color.setHex(0x596372);
 const outline=[[-.92,.57],[.92,.57],[0,-.91]],inner=[[-.72,.42],[.72,.42],[0,-.70]];
 plate('TriangularHull',outline,.35,[0,0,0],m.armor);plate('RecessedProjectorBay',inner,.11,[0,0,.23],m.dark);
 const lens=mesh('ProjectorLens',new THREE.SphereGeometry(.31,28,18),new THREE.MeshPhysicalMaterial({color:0x5acfea,emissive:0x2395bb,emissiveIntensity:.6,metalness:.35,roughness:.12,transparent:true,opacity:.9}),body,[0,-.04,.35]);lens.scale.z=.38;
 for(let i=0;i<3;i++){const ring=mesh('LensConcentricRing'+i,new THREE.TorusGeometry(.19+i*.075,.018,8,32),i===1?m.glow:m.metal,body,[0,-.04,.38+i*.018]);ring.rotation.z=i*.3;}
 cyl('RearProjectorMotor',.30,.40,[0,0,-.2],m.dark).rotation.x=Math.PI/2;
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3,pivot=new THREE.Group();pivot.name='WingHinge'+i;pivot.position.set(Math.sin(a)*.67,Math.cos(a)*.67,0);pivot.rotation.z=-a;body.add(pivot);
  const hinge=cyl('HingeBarrel'+i,.14,.34,[0,0,0],m.metal,pivot);hinge.rotation.z=Math.PI/2;
  box('HingeClamp'+i,.38,.21,.28,[0,.12,.04],m.armor,pivot);
  plate('BroadWing'+i,[[-.19,.13],[.19,.13],[.28,1.25],[.10,1.58],[-.22,1.46]],.12,[0,.12,0],m.armor,pivot);
  box('WingLight'+i,.065,.39,.025,[.02,.87,.09],m.glow,pivot);for(const y of [.28,1.37])bolt('WingFastener'+i+'_'+y,-.12,y,.11,pivot);
  pipe('WingInlay'+i,[[-.13,.3,.08],[-.08,.7,.08],[.12,1.22,.08]],.012,m.metal,pivot);wings.push(pivot);
 }
 box('CameraMount',.38,.22,.25,[0,.64,.12],m.dark);mesh('TopCamera',new THREE.SphereGeometry(.095,16,12),m.glow,body,[0,.65,.28]);
 for(const s of [-1,1]){box('TriangleTrace'+s,.06,.25,.025,[s*.48,.10,.29],m.glow).rotation.z=s*.55;bolt('HullRivet'+s,s*.62,.38,.24);}
 root.userData.kind='spoof';
 function update(e={},time=0){const dead=e.hp===0||e.state==='dead',charge=e.state==='windup'?Math.min(1,e.timer/(e.windup||1)):0;root.scale.setScalar(1);body.position.y=dead?Math.max(.45,2.25-(e.deathTime||0)*2.5):2.25+Math.sin(time*3+(e.id||0))*.11;body.rotation.set(dead?.7:-.42,0,dead?.4:Math.sin(time*2+(e.id||0))*.06);for(let i=0;i<wings.length;i++)wings[i].rotation.x=dead?-.3:Math.sin(time*2+i)*.08-charge*.24;m.glow.color.setHex(dead?0x17313b:e.state==='strike'?0xffb45f:0x58daed);m.armor.emissive.setHex(e.flash>0?0x70dce8:0);m.armor.emissiveIntensity=e.flash>0?.4:0;lens.material.emissiveIntensity=dead?.03:.45+charge*.45;}
 update();return {root,body,parts,wings,materials:m,update,dispose(){lens.material.dispose();}};
}
