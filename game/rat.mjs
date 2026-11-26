import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
import {sweptArmor,armorEdge} from './retention-model-geometry.mjs';
export function createRat(){
 const k=enemyKit('RAT_RemoteAccessTrojan',0xe93d30),{root,body,parts,m,mesh,box,cyl,pipe,bolt,fit}=k,legs=[];
 const shellY=(x,z)=>.76-.18*z-.10*Math.abs(x),outline=[[.035,-.94],[.51,-.89],[.69,-.51],[.70,-.12],[.52,.45],[.14,1.05],[.035,.99]];
 const plate=(name,points,y,thickness,mat=m.armor,parent=body)=>{const o=mesh(name,sweptArmor(points,{thickness,bevel:.025,height:y}),mat,parent);if(mat===m.armor)armorEdge(o);return o;};
 plate('NarrowDarkInnerChassis',[[-.42,-.79],[.42,-.79],[.48,-.12],[.27,.65],[0,.93],[-.27,.65],[-.48,-.12]],()=>.32,.20,m.dark);
 box('DeepElytraSeam',.055,.12,1.72,[0,.75,-.09],m.dark);
 for(const s of [-1,1]){
  const wing=outline.map(([x,z])=>[x*s,z]);if(s<0)wing.reverse();
  plate('WingShellReturn'+s,wing,(x,z)=>shellY(x,z)-.045,.09,m.rim);plate('SweptWingCarapace'+s,wing,shellY,.105);
  cyl('WingHinge'+s,.09,.23,[s*.49,.80,-.72],m.dark).rotation.z=Math.PI/2;
  plate('RearHazardStripe'+s,[[s*.43,-.77],[s*.54,-.69],[s*.60,-.48],[s*.51,-.53]],(x,z)=>shellY(x,z)+.108,.003,m.orange);
  for(let i=0;i<3;i++)plate('WingWarningBar'+s+i,[[s*(.34+i*.08),.19],[s*(.39+i*.08),.16],[s*(.35+i*.08),.34],[s*(.30+i*.08),.37]],(x,z)=>shellY(x,z)+.11,.003,m.orange);
  for(const [x,z]of [[.16,.75],[.52,-.55]]){bolt('WingSocket'+s+z,s*x,shellY(s*x,z)+.12,z);parts['WingSocket'+s+z].rotation.x=-Math.PI/2;}
  box('RearCoolingBank'+s,.22,.25,.23,[s*.52,.48,-.68],m.rim);for(let i=0;i<4;i++)box('RearCoolingSlot'+s+i,.025,.16,.025,[s*.52+(i-1.5)*.048,.50,-.807],m.dark);
  const antenna=box('SweptAntenna'+s,.09,.32,.15,[s*.34,1.03,-.74]);antenna.rotation.x=-.50;box('AntennaAmberTip'+s,.095,.065,.15,[0,.135,0],m.orange,antenna);
 }
 plate('PointedFrontBrow',[[-.32,.68],[-.15,1.08],[0,1.17],[.15,1.08],[.32,.68]],(x,z)=>.69-.18*(z-.65),.105);
 const visor=mesh('RedRecessedScanner',new THREE.CylinderGeometry(.30,.30,.085,24,1,true,-Math.PI*.46,Math.PI*.92),m.glow,body,[0,.44,.69]);
 plate('ScannerLowerJaw',[[-.31,.68],[-.23,.96],[0,1.055],[.23,.96],[.31,.68],[.20,.75],[0,.89],[-.20,.75]],()=>.31,.075);box('UnderBrowShadow',.36,.07,.08,[0,.52,.96],m.dark);
 // Short articulated legs let the long swept shell dominate the silhouette.
 for(const s of [-1,1])for(const row of [-1,1]){
  const name=(s<0?'Left':'Right')+(row>0?'Front':'Rear'),hip=new THREE.Group();hip.name=name+'Hip';hip.position.set(s*(row>0?.40:.55),.38,row>0?.40:-.55);root.add(hip);
  cyl(name+'HipBearing',.105,.14,[0,0,0],m.dark,hip).rotation.z=Math.PI/2;cyl(name+'HipPin',.07,.17,[s*.02,0,0],m.metal,hip).rotation.z=Math.PI/2;
  const upper=box(name+'UpperStrut',.10,1,.10,[0,0,0],m.dark,hip);fit(upper,[0,0,0],[s*.26,-.10,row*.07]);
  const knee=new THREE.Group();knee.name=name+'Knee';knee.position.set(s*.28,-.09,row*.08);hip.add(knee);cyl(name+'KneePivot',.095,.15,[0,0,0],m.metal,knee).rotation.z=Math.PI/2;
  const shin=new THREE.Group();shin.name=name+'LowerLeg';knee.add(shin);shin.rotation.z=s*.43;const legArmor=box(name+'SlimLegArmor',.13,.27,.15,[0,-.12,.02],m.armor,shin);legArmor.rotation.z=s*.12;
  box(name+'LegMark',.135,.044,.018,[0,-.16,.103],m.orange,shin);const rod=cyl(name+'Piston',.024,1,[0,0,0],m.metal,shin);fit(rod,[s*.07,-.03,-.035],[s*.07,-.23,-.035]);
  const foot=new THREE.Group();foot.name=name+'Ankle';foot.position.y=-.255;shin.add(foot);plate(name+'SmallToe',[[-.09,-.10],[.09,-.10],[.11,.14],[.055,.22],[-.07,.18]],()=>0,.065,m.armor,foot);box(name+'Sole',.20,.03,.25,[0,-.025,.04],m.dark,foot);
  legs.push({hip,knee,shin,foot,sign:s,rest:hip.position.clone(),phase:s*row>0?0:Math.PI});
 }
 const tail=new THREE.Group();tail.name='NetworkTail';body.add(tail);const cablePoints=[[0,.67,-.83],[.05,1.1,-1.10],[.35,1.54,-1.11],[.66,1.73,-.73],[.79,1.62,-.30],[.79,1.43,.08]];pipe('RemoteAccessCable',cablePoints,.060,m.dark,tail);
 const path=new THREE.CatmullRomCurve3(cablePoints.map(p=>new THREE.Vector3(...p)));for(let i=0;i<21;i++){const t=i/22,p=path.getPoint(t),ring=mesh('CableSegment'+i,new THREE.TorusGeometry(.061,.009,5,9),i===6||i===15?m.orange:m.rim,tail,p.toArray());ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),path.getTangent(t).normalize());}
 const plug=new THREE.Group();plug.name='NetworkPlug';plug.position.set(.79,1.43,.08);plug.rotation.x=.25;tail.add(plug);box('RJ45PlugHousing',.24,.19,.32,[0,0,0],m.armor,plug);box('PlugBlackCollar',.25,.16,.10,[0,0,-.19],m.dark,plug);box('PlugLatch',.08,.035,.20,[0,.112,-.02],m.metal,plug);
 const clear=new THREE.MeshStandardMaterial({color:0xa4bdc0,metalness:.30,roughness:.27,transparent:true,opacity:.73});box('ClearConnectorTip',.20,.14,.18,[0,0,.22],clear,plug);for(let i=0;i<8;i++)box('NetworkContact'+i,.012,.015,.13,[(i-3.5)*.022,.077,.225],m.orange,plug);box('PlugRedStatus',.07,.028,.075,[0,.112,.045],m.glow,plug);
 root.userData.kind='rat';root.userData.reference='RAT narrow beetle / wing armor';
 return {root,body,parts,legs,materials:m,update(e,time=0){const dead=e.state==='dead'||e.hp===0,moving=['chase','strike'].includes(e.state),t=e.phase||0,leap=e.state==='strike'&&e.attackKind==='rat-leap'?Math.sin(Math.min(1,(e.timer||0)/.5)*Math.PI):0;root.scale.setScalar(1);root.position.y=dead?0:leap*.7;body.position.y=dead?-.07:moving?Math.sin(t*2)*.012:0;body.rotation.set(dead?.09:-leap*.12,0,dead?.04:0);tail.rotation.y=dead?-.10:Math.sin(time*2+t)*.10;for(const leg of legs){const step=moving&&!dead?Math.sin(t+leg.phase):0;leg.hip.position.copy(leg.rest);leg.hip.position.y+=Math.max(0,step)*.045;leg.hip.rotation.y=dead?leg.sign*.16:step*.18;leg.shin.rotation.z=leg.sign*(dead?.73:.43+Math.max(0,-step)*.12);leg.foot.rotation.z=-leg.shin.rotation.z;}m.glow.color.setHex(dead?0x35120d:e.flash>0?0xffddd2:e.state==='windup'?0xff6754:0xe93426);m.armor.emissive.setHex(e.flash>0?0xff7650:0);m.armor.emissiveIntensity=e.flash>0?.4:0;},dispose(){clear.dispose();}};
}
