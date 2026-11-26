import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
import {batchPowerGeometry} from './power-batching.mjs';
const Y=new THREE.Vector3(0,1,0),smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
// Both reference forms share one rig: armor opens, coils splay and fist guards unfold.
export function createBroadcastStorm(){
 const k=enemyKit('BroadcastStorm_ResonanceTitan',0xd99aff),{root,body,box,cyl,mesh,plate,pipe,m,parts}=k;
 m.armor.color.setHex(0x7c7d79);const hazard=new THREE.MeshStandardMaterial({color:0xd7af4b,metalness:.58,roughness:.48}),optic=new THREE.MeshBasicMaterial({color:0xffa333,toneMapped:false});
 function stripe(name,parent,x,y,z,w=.11,h=.42){const p=box(name,w,h,.018,[x,y,z],hazard,parent);p.rotation.z=-.55;}
 function ring(name,r,tube,y,parent=body,mat=m.metal){const p=mesh(name,new THREE.TorusGeometry(r,tube,8,32),mat,parent,[0,y,0]);p.rotation.x=Math.PI/2;return p;}
 // Exposed central transmission shaft with stacked bearing rings and violet core.
 cyl('CentralSpindle',.14,1.55,[0,2.55,0],m.dark);cyl('VioletCapacitor',.24,.74,[0,2.9,0],m.glow);
 const coreCage=new THREE.Group();coreCage.name='CoreCage';body.add(coreCage);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl('CoreRail'+i,.032,.84,[Math.sin(a)*.32,2.88,Math.cos(a)*.32],m.metal,coreCage);}
 for(const y of [1.9,2.17,2.55,3.28]){cyl('Bearing_'+y,.48,.12,[0,y,0],m.dark);ring('BearingRim_'+y,.48,.035,y);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;cyl('BearingRivet_'+y+'_'+i,.026,.15,[Math.sin(a)*.41,y,Math.cos(a)*.41],hazard);}}
 const chestPanels=[];for(const s of [-1,1]){const panel=new THREE.Group();panel.name='ChestPlateHinge_'+s;panel.position.set(s*.18,3.18,.3);body.add(panel);chestPanels.push(panel);plate('BrokenChestArmor_'+s,[[s*.05,.2],[s*.64,.06],[s*.55,-.72],[s*.18,-.90],[s*.08,-.5]],.17,[0,0,0],m.armor,panel);for(let i=0;i<3;i++)stripe('ChestHazard_'+s+'_'+i,panel,s*(.2+i*.14),-.26,.12,.1,.4);pipe('CoreCable_'+s,[[s*.35,3.29,-.2],[s*.54,2.85,-.22],[s*.33,2.30,.07]],.045,m.dark);}
 cyl('ShoulderAxle',.18,2.25,[0,3.25,0],m.dark).rotation.z=Math.PI/2;
 const head=new THREE.Group();head.name='AngularVisorHead';head.position.set(0,3.77,.03);body.add(head);
 plate('SlopedHead',[[-.37,.10],[-.31,.33],[.17,.36],[.43,.13],[.31,-.06],[-.18,-.12]],.50,[0,0,0],m.armor,head);box('VisorRecess',.55,.12,.035,[.03,.08,.273],m.dark,head);box('AmberVisor',.43,.045,.025,[.04,.09,.30],optic,head);for(const s of [-1,1]){const ear=cyl('HeadHub_'+s,.13,.1,[s*.36,.10,0],m.metal,head);ear.rotation.z=Math.PI/2;}
 const legs=[];for(const s of [-1,1]){
  const leg=new THREE.Group();leg.name='LegAssembly_'+s;body.add(leg);legs.push(leg);
  const hip=new THREE.Vector3(s*.43,1.93,0),knee=new THREE.Vector3(s*1.0,1.03,.13),ankle=new THREE.Vector3(s*1.35,.23,.14);
  for(const [name,a,b,width]of [['Upper',hip,knee,.29],['Lower',knee,ankle,.22]]){const rail=cyl(name+'DriveRail_'+s,.08,1,[0,0,0],m.dark,leg);k.fit(rail,a.toArray(),b.toArray());const armor=box(name+'LegPlate_'+s,width,.65,.22,[0,0,0],m.armor,leg);k.fit(armor,a.clone().lerp(b,.18).toArray(),a.clone().lerp(b,.8).toArray());const rod=cyl(name+'Piston_'+s,.034,1,[0,0,0],m.metal,leg);k.fit(rod,a.clone().add(new THREE.Vector3(s*.12,0,.14)).toArray(),b.clone().add(new THREE.Vector3(s*.12,0,.14)).toArray());}
  for(const [name,p]of [['Hip',hip],['Knee',knee],['Ankle',ankle]]){const hub=cyl(name+'Motor_'+s,.21,.20,p.toArray(),m.metal,leg);hub.rotation.z=Math.PI/2;}
  box('PlantedFoot_'+s,.70,.13,.88,[s*1.35,.08,.35],m.dark,leg);for(let i=0;i<3;i++){const toe=box('ToeArmor_'+s+'_'+i,.14,.10,.51,[s*1.35+(i-1)*.20,.16,.61],m.armor,leg);stripe('ToeHazard_'+s+'_'+i,leg,s*1.35+(i-1)*.20,.2,.88,.055,.10);}
 }
 const coils=[];for(let i=0;i<4;i++){
  const coil=new THREE.Group();coil.name='DorsalCoil_'+i;coil.position.set((i-1.5)*.34,3.35,-.32);body.add(coil);coils.push(coil);
  cyl('CoilSupport_'+i,.08,.50,[0,.25,0],m.metal,coil);cyl('CoilVioletCore_'+i,.08,.52,[0,.75,0],m.glow,coil);for(let j=0;j<9;j++)cyl('CoilInsulator_'+i+'_'+j,.13,.025,[0,.52+j*.055,0],m.metal,coil);cyl('CoilCap_'+i,.17,.09,[0,1.07,0],m.dark,coil);
 }
 const blades=[];for(const s of [-1,1])for(let i=0;i<4;i++){const blade=plate('EvolvedShoulderBlade_'+s+'_'+i,[[0,0],[s*.62,.23],[s*.82,.12],[s*.22,-.15]],.10,[s*(.6+i*.12),3.53+i*.08,-.15-i*.05],m.armor);blade.visible=false;blades.push(blade);}
 const arms=[];for(const s of [-1,1]){
  const arm=new THREE.Group();arm.name='TelescopicArm_'+s;body.add(arm);const shoulder=new THREE.Vector3(s*1.05,3.24,0),wrist=new THREE.Group();wrist.name='FistAssembly_'+s;arm.add(wrist);
  const hub=cyl('ShoulderBearing_'+s,.31,.22,shoulder.toArray(),m.metal,arm);hub.rotation.z=Math.PI/2;
  const rails=[];for(let j=0;j<4;j++){const rod=cyl('TelescopicRail_'+s+'_'+j,.045,1,[0,0,0],j%2?m.metal:m.dark,arm);rails.push(rod);}
  const collars=[];for(let j=0;j<3;j++){const collar=new THREE.Group();collar.name='ExtensionCollar_'+s+'_'+j;arm.add(collar);box('CollarArmor_'+s+'_'+j,.39,.30,.42,[0,0,0],m.armor,collar);stripe('CollarHazard_'+s+'_'+j,collar,0,0,.22,.12,.27);collars.push(collar);}
  box('FistBlock_'+s,.72,.55,.72,[0,0,0],m.dark,wrist);box('FistBackArmor_'+s,.76,.17,.75,[0,.30,0],m.armor,wrist);
  for(let f=0;f<4;f++){const digit=new THREE.Group();digit.position.set((f-1.5)*.17,.02,.37);wrist.add(digit);for(let j=0;j<2;j++)box('FistKnuckle_'+s+'_'+f+'_'+j,.145,.17,.16,[0,-j*.15,0],m.metal,digit);}
  for(let f=0;f<4;f++){const hinge=cyl('FingerHinge_'+s+'_'+f,.052,.145,[(f-1.5)*.17,-.055,.47],m.dark,wrist);hinge.rotation.z=Math.PI/2;}for(const x of [-.32,.32])for(const z of [-.28,.28])cyl('FistArmorRivet_'+s+'_'+x+'_'+z,.027,.025,[x,.40,z],m.dark,wrist);
  for(let j=0;j<3;j++)stripe('FistHazard_'+s+'_'+j,wrist,-.23+j*.23,0,.385,.10,.41);
  const claws=[];for(const side of [-1,1]){const claw=plate('EvolvedFistGuard_'+s+'_'+side,[[0,0],[side*.4,.10],[side*.62,-.02],[side*.22,-.15]],.14,[side*.26,.32,.2],m.armor,wrist);claw.visible=false;claws.push(claw);}
  batchPowerGeometry(wrist,new Set(claws));arms.push({arm,shoulder,wrist,rails,collars,claws,s});
 }
 batchPowerGeometry(coreCage);batchPowerGeometry(head);for(const leg of legs)batchPowerGeometry(leg);
 function fit(mesh,a,b){const d=b.clone().sub(a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(Y,d.clone().normalize());mesh.scale.y=d.length();}
 function update(e,t=0){
  root.scale.setScalar(1);const dead=e.hp<=0,form=e.phaseTwo?1:e.state==='transform'?smooth((e.timer||0)/4.4):0;
  body.position.y=dead?-.4:Math.sin((e.phase||0)*.7)*.025;body.rotation.x=dead?1.1:0;body.rotation.z=dead?.15:0;
  for(const [i,c]of coils.entries()){c.rotation.z=(i-1.5)*(.12+form*.38);c.rotation.x=-form*.35;}
  for(const [i,p]of chestPanels.entries())p.rotation.y=(i?1:-1)*form*.65;
  for(const b of blades){b.visible=form>.12;b.scale.setScalar(.35+form*.65);}
  for(const a of arms){
   const spin=['whirlwind','whirlwind-windup'].includes(e.state),punch=e.state==='punch'||e.state==='punch-windup',u=e.state==='punch'?(e.timer<.12?smooth(e.timer/.12):e.timer<.24?1:1-smooth((e.timer-.24)/.18)):e.state==='punch-windup'?.14:0;
   let goal=new THREE.Vector3(a.s*1.7,2.45,.5);
   if(spin)goal.set(a.s*(e.phaseTwo?7.7:6.2),1.05,.12);
   else if(punch&&a.s===1)goal.set(.10,e.mini?2.8:1.05,.8+u*((e.reach||12)-.8));
   else if(e.state==='transform')goal.set(a.s*(1.8+form*2),3.4,0);
   if(dead)goal.set(a.s*1.65,.5,.5);
   const direction=goal.clone().sub(a.shoulder).normalize(),side=new THREE.Vector3().crossVectors(direction,Y).normalize();if(side.lengthSq()<.01)side.set(1,0,0);
   for(let j=0;j<4;j++){const offset=side.clone().multiplyScalar(j%2?.1:-.1);offset.y=(j<2?.10:-.10);fit(a.rails[j],a.shoulder.clone().add(offset),goal.clone().add(offset));}
   for(let j=0;j<3;j++){a.collars[j].position.copy(a.shoulder).lerp(goal,.14+j*.31);a.collars[j].quaternion.setFromUnitVectors(Y,direction);}
   a.wrist.position.copy(goal);a.wrist.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction);for(const claw of a.claws){claw.visible=form>.15;claw.scale.setScalar(.5+form*.5);}
  }
  for(const [i,l]of legs.entries())l.rotation.x=dead?.15:e.state==='chase'?Math.sin((e.phase||0)+i*Math.PI)*.055:0;
  m.armor.emissive.setHex(e.flash>0?0xbd83ff:0x251334);m.armor.emissiveIntensity=e.flash>0?.45:form*.20;head.rotation.y=Math.sin(t*.7)*.035;
 }
 update({hp:1,state:'recover',phase:0});return {root,body,parts,materials:m,update,dispose(){hazard.dispose();optic.dispose();}};
}

export function createMicroBroadcast(){const base=createBroadcastStorm();return {...base,update(e,t=0,p){const state=({'mini-spin':'whirlwind','mini-spin-windup':'whirlwind-windup','mini-punch':'punch','mini-punch-windup':'punch-windup'})[e.state]||e.state;base.update({...e,state,mini:true,phaseTwo:false,reach:(e.reach||5.3)/.36},t,p);}};}
