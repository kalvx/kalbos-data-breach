import {ivoryPanelFinish} from './enemy-surface-detail.mjs';
import * as THREE from 'three';import {enemyKit} from './enemy-kit.mjs';
export function createInjector(){
 const k=enemyKit('Injector_PlasmaTripod',0xcc60ff,{white:true}),{root,body,parts,m,mesh,box,plate,cyl,pipe,bolt,fit}=k,legs=[];
 ivoryPanelFinish(m.armor);
 const glass=new THREE.MeshStandardMaterial({color:0xb849e9,emissive:0x9a24db,emissiveIntensity:.55,transparent:true,opacity:.34,metalness:.15,roughness:.17}),coreMat=new THREE.MeshBasicMaterial({color:0xcc72ff,toneMapped:false});
 box('InternalSpine',.35,1.42,.36,[0,2.19,-.09],m.dark);
 plate('InnerFrameBulkhead',[[-.28,-.72],[.28,-.72],[.38,.46],[.18,.83],[-.25,.70],[-.40,.25]],.36,[0,2.26,.02],m.dark);
 plate('LongIvoryShell',[[-.30,-.66],[.08,-.66],[.10,-.25],[-.02,-.04],[-.02,.45],[-.21,.68],[-.34,.21]],.12,[-.02,2.26,.25]);
 plate('OffsetRightIvoryPanel',[[.10,-.30],[.29,-.38],[.36,.10],[.30,.50],[.10,.56]],.10,[.02,2.29,.22]);box('LowerIvoryServiceCap',.29,.24,.12,[.08,1.61,.24]);
 box('ExposedTorsoRail',.055,.82,.11,[.045,2.20,.24],m.dark);
 plate('HoodBacking',[[-.44,-.11],[-.36,.48],[.05,.74],[.41,.53],[.40,-.05],[.26,-.26],[-.25,-.26]],.50,[-.01,2.95,.03],m.dark);plate('HoodArmor',[[-.42,-.09],[-.34,.46],[.05,.72],[.39,.51],[.38,-.03],[.24,-.24],[-.23,-.24]],.17,[-.01,2.95,.29]);
 box('OpticRecess',.32,.38,.08,[-.05,2.88,.39],m.dark);cyl('OpticBarrel',.135,.12,[-.05,2.89,.40],m.dark).rotation.x=Math.PI/2;
 mesh('SingleVioletOptic',new THREE.SphereGeometry(.082,20,12),m.glow,body,[-.05,2.89,.48]).scale.z=.35;
 mesh('OpticRim',new THREE.TorusGeometry(.105,.014,6,32),m.metal,body,[-.05,2.89,.48]);
 for(let i=0;i<3;i++)box('ChestPlasmaTrace'+i,.035,.19,.025,[-.04+i*.075,2.11+i*.09,.26],m.glow).rotation.z=-.38;
 box('LowerStatusLight',.14,.038,.03,[0,1.59,.25],m.glow);for(const s of [-1,1]){pipe('SideServicePipe'+s,[[s*.30,2.52,.14],[s*.42,2.38,.25],[s*.42,1.88,.25],[s*.29,1.71,.19]],.038,m.metal);for(const y of [1.75,2.45])bolt('ShellBolt'+s+y,s*.22,y,.33);}
 plate('PerforatedShoulder',[[.15,-.2],[.46,-.13],[.42,.30],[.22,.35]],.12,[0,2.43,.22]);for(let r=0;r<4;r++)for(let c=0;c<3;c++)cyl('VentHole'+r+c,.015,.016,[.24+c*.052,2.32+r*.073,.30],m.dark).rotation.x=Math.PI/2;
 // High caged plasma reservoir is a separate volume behind the ivory head.
 const tank=new THREE.Group();tank.name='PlasmaReservoir';tank.position.set(.44,2.90,-.22);body.add(tank);
 cyl('ReservoirGlass',.25,1.15,[0,0,0],glass,tank);cyl('PlasmaColumn',.14,1.10,[0,0,0],coreMat,tank);
 for(const y of [-.63,-.53,.48,.59])cyl('TankCollar'+y,.29,.09,[0,y,0],m.dark,tank);
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const x=Math.sin(a)*.32,z=Math.cos(a)*.32;pipe('TankCage'+a,[[x*.75,-.67,z*.75],[x,-.42,z],[x,.53,z],[x*.7,.72,z*.7]],.050,m.dark,tank);}
 for(let i=0;i<3;i++)mesh('ReservoirEnergyRing'+i,new THREE.TorusGeometry(.23,.012,6,32),m.glow,tank,[0,-.36+i*.34,0]).rotation.x=Math.PI/2;
 pipe('TankCarryHandle',[[.14,3.34,-.18],[.08,3.82,-.18],[.45,3.88,-.18],[.76,3.60,-.18],[.76,3.14,-.18]],.045,m.dark);box('HandleGlow',.26,.027,.03,[.29,3.85,-.13],m.glow);
 pipe('ReservoirFeedHose',[[.44,2.3,-.32],[.53,1.93,-.40],[.20,1.79,-.40],[-.18,1.98,-.15]],.045,m.dark);
 const arms=[];for(const s of [-1,1]){const arm=new THREE.Group();arm.position.set(s*.30,2.27,.03);body.add(arm);arms.push({arm,s});
  cyl('ArmShoulder'+s,.11,.16,[0,0,0],m.metal,arm).rotation.x=Math.PI/2;
  const upper=box('ArmUpper'+s,.12,1,.13,[0,0,0],m.dark,arm);fit(upper,[0,0,0],[s*.43,-.27,.16]);
  cyl('ElbowJoint'+s,.095,.12,[s*.43,-.27,.16],m.metal,arm).rotation.x=Math.PI/2;
  const fore=box('ArmForearm'+s,.13,1,.14,[0,0,0],m.armor,arm);fit(fore,[s*.43,-.27,.16],[s*.77,.02,.37]);pipe('ArmCable'+s,[[s*.05,.04,-.03],[s*.4,-.16,.03],[s*.72,.10,.26]],.025,m.dark,arm);
  if(s<0){const nozzle=new THREE.Group();nozzle.name='PlasmaNozzle';nozzle.position.set(s*.77,.02,.37);arm.add(nozzle);cyl('InjectorSleeve',.12,.29,[0,-.05,0],m.dark,nozzle);box('NozzleChargeStrip',.035,.17,.025,[0,-.05,.095],m.glow,nozzle);pipe('NeedleEmitter',[[0,-.16,.03],[0,-.34,.09],[0,-.40,.29],[0,-.52,.31]],.04,m.metal,nozzle);mesh('PlasmaEmitterTip',new THREE.SphereGeometry(.05,12,8),m.glow,nozzle,[0,-.52,.31]);}
  else{box('GrabberPalm',.22,.16,.18,[.77,-.01,.37],m.dark,arm);cyl('ClawWrist',.09,.16,[s*.77,.02,.37],m.dark,arm);for(const t of [-1,1]){pipe('ClawFinger'+t,[[.77+t*.06,.02,.37],[.77+t*.22,-.12,.46],[.77+t*.12,-.36,.55]],.065,m.armor,arm);box('ClawGlow'+t,.025,.09,.025,[.77+t*.12,-.17,.48],m.glow,arm).rotation.z=t*.4;}}
 }
 for(let i=0;i<3;i++){const a=i===0?-.98:i===1?.98:Math.PI,fx=Math.sin(a)*1.34,fz=Math.cos(a)*1.34,upper=cyl('LegUpperFrame'+i,.055,1,[0,0,0],m.dark,root),shin=cyl('LegLowerFrame'+i,.045,1,[0,0,0],m.dark,root),upperArmor=box('LegUpperIvory'+i,.14,1,.12,[0,0,0],m.armor,root),shinArmor=box('LegShinIvory'+i,.13,1,.10,[0,0,0],m.armor,root),joint=cyl('LegKneeJoint'+i,.145,.15,[0,0,0],m.dark,root),foot=cyl('MagneticFoot'+i,.115,.07,[0,0,0],m.dark,root),glow=mesh('FootGlow'+i,new THREE.TorusGeometry(.085,.012,6,24),m.glow,root);joint.rotation.x=Math.PI/2;const kneeRim=new THREE.Mesh(new THREE.TorusGeometry(.115,.016,6,24),m.metal);kneeRim.rotation.x=Math.PI/2;kneeRim.position.y=.083;joint.add(kneeRim);glow.rotation.x=Math.PI/2;legs.push({i,a,fx,fz,upper,shin,upperArmor,shinArmor,joint,foot,glow});}
 root.userData.kind='injector';root.userData.reference='injector-reference.png';
 function update(e={},time=0){const dead=e.state==='dead',warn=e.state==='windup',fire=e.state==='strike',moving=e.state==='chase',death=dead?Math.min(1,(e.deathTime||0)/1.2):0,bob=dead?-death*.85:Math.sin(time*4)*.025;
  root.scale.setScalar(1);body.position.y=bob;body.rotation.set(warn?-.06:fire?.07:0,0,death*.35);for(const {arm,s}of arms)arm.rotation.set(fire&&s<0?-.40:warn&&s<0?-.25:Math.sin(time*3+s)*.04,0,death*s*.3);
  for(const l of legs){const stride=moving?Math.sin((e.phase||0)+l.i*2.1):0,lift=moving?Math.max(0,Math.cos((e.phase||0)+l.i*2.1))*.15:0,hip=[Math.sin(l.a)*.18,1.52+bob,Math.cos(l.a)*.18],knee=[l.fx*.67,death?.48:.96+lift*.2,l.fz*.67+stride*.07],foot=[l.fx+stride*.06,.065+lift,l.fz+stride*.10];fit(l.upper,hip,knee);fit(l.shin,knee,foot);fit(l.upperArmor,hip,knee);l.upperArmor.scale.y*=.73;fit(l.shinArmor,knee,foot);l.shinArmor.scale.y*=.77;l.joint.position.set(...knee);l.foot.position.set(...foot);l.glow.position.set(foot[0],foot[1]+.035,foot[2]);}
  m.armor.emissive.setHex(e.flash>0?0x9a51cc:0);m.armor.emissiveIntensity=e.flash>0?.4:0;m.glow.color.setHex(dead?0x301236:fire?0xcd73ee:warn?0xc267e1:0xa241d2);glass.emissiveIntensity=dead?.04:fire?.85:.55;coreMat.color.setHex(dead?0x301236:0xa849d9);tank.rotation.y=Math.sin(time*2)*.025;
 }
 update();return {root,body,parts,legs,materials:m,update,dispose(){glass.dispose();coreMat.dispose();}};
}
