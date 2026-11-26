import {fastenerDecal,vaultStripeTexture} from './enemy-surface-detail.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {enemyMaterials} from './rootkit.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';

// Articulated mesh study from the supplied single-view reference, facing +Z.
export function createLockout(){
 const base=enemyMaterials(),m={...base,armor:finishEnemyArmor(base.armor.clone()),glow:new THREE.MeshBasicMaterial({color:0xffab18,toneMapped:false})};
 const paint=finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xc29328,metalness:.62,roughness:.46})),green=new THREE.MeshBasicMaterial({color:0x76ef32,toneMapped:false});
 const chrome=new THREE.MeshStandardMaterial({color:0xb8c5c8,metalness:.88,roughness:.23}),stripeMaterial=new THREE.MeshStandardMaterial({map:vaultStripeTexture(),color:0xffffff,transparent:true,alphaTest:.03,depthWrite:false,roughness:.58,metalness:.3,polygonOffset:true,polygonOffsetFactor:-1});
 const root=new THREE.Group(),body=new THREE.Group(),parts={},legs=[];root.name='Lockout_VaultGuardian';root.add(body);
 function mesh(name,g,mat=m.armor,parent=body,pos=[0,0,0]){const p=new THREE.Mesh(g,mat);p.name=name;p.position.set(...pos);p.castShadow=p.receiveShadow=!mat.isMeshBasicMaterial;parent.add(p);parts[name]=p;return p;}
 function box(name,w,h,d,pos,mat=m.armor,parent=body){return mesh(name,new RoundedBoxGeometry(w,h,d,2,Math.min(.04,w/4,h/4,d/4)),mat,parent,pos);}
 function cyl(name,r,h,pos,mat=m.metal,parent=body){return mesh(name,new THREE.CylinderGeometry(r,r,h,16),mat,parent,pos);}
 function plate(name,w,h,d,pos,mat=m.armor,parent=body){const c=Math.min(w,h)*.13,shape=new THREE.Shape(),points=[[-w/2+c,-h/2],[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+c]];points.forEach(([x,y],i)=>(i?shape.lineTo:shape.moveTo).call(shape,x,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:1,steps:1});g.translate(0,0,-d/2);const p=mesh(name,g,mat,parent,pos),edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),new THREE.LineBasicMaterial({color:0xc5b79e,transparent:true,opacity:.28}));p.add(edge);return p;}
 function bolt(name,x,y,z,parent=body){const p=fastenerDecal(name,[x,y,z+.005]);parent.add(p);parts[name]=parts[name+'Socket']=p;}
 function pipe(name,points,r,mat=m.metal,parent=body){return mesh(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,r,8,false),mat,parent);}
 box('WaistMechanism',.82,.32,.65,[0,1.33,0],m.dark);
 plate('AbdominalArmor',1.08,.47,.70,[0,1.55,.10]);plate('ChestArmor',1.40,.87,.81,[0,2.15,.01]);
 plate('ChestServiceCover',.77,.46,.14,[0,2.10,.48]);box('ChestVent',.35,.11,.04,[0,2.12,.57],m.dark);
 for(let i=0;i<3;i++)box('AbdominalVent'+i,.29,.045,.025,[0,1.65-i*.09,.47],m.dark);
 for(const s of [-1,1]){pipe('YellowGrabHandle'+s,[[s*.43,2.38,.51],[s*.48,2.29,.61],[s*.47,1.99,.61],[s*.32,1.94,.56]],.045,paint);for(const y of [2.47,1.82])bolt('ChestBolt'+s+y,s*.57,y,.44);pipe('ShoulderLiftHandle'+s,[[s*.45,2.58,-.05],[s*.46,2.97,-.07],[s*.78,2.97,-.07],[s*.81,2.58,-.07]],.052);}
 cyl('NeckBearing',.27,.20,[0,2.66,0],m.dark);plate('Helmet',.79,.40,.73,[0,2.92,.03]);plate('HelmetBrow',.82,.12,.77,[0,3.08,.07]);
 box('OpticRecess',.62,.13,.06,[0,2.89,.42],m.dark);box('AmberVisor',.56,.072,.03,[0,2.90,.463],m.glow);
 for(let i=0;i<9;i++)box('OpticSegment'+i,.016,.079,.035,[-.25+i*.062,2.90,.481],m.metal);
 plate('JawGuard',.52,.17,.19,[0,2.72,.37]);for(const s of [-1,1]){box('HelmetCheek'+s,.13,.24,.20,[s*.36,2.80,.27]);bolt('HelmetScrew'+s,s*.26,3.09,.465);}
 // Rear and side power packs remain visible when the player flanks the shield.
 box('RearReactor',.74,.64,.25,[0,2.13,-.54],m.dark);box('RearWeakpoint',.42,.35,.03,[0,2.14,-.68],green);
 plate('PowerModuleHousing',.28,.49,.34,[.67,1.57,.04]);box('GreenPowerModule',.23,.32,.035,[.69,1.62,.23],green);box('PowerLatch',.13,.23,.08,[.72,1.48,.28],m.metal);
 for(const s of [-1,1]){const hip=new THREE.Group();hip.name='Hip'+s;hip.position.set(s*.59,1.36,0);body.add(hip);legs.push({hip,s});
  cyl('HipJoint'+s,.21,.29,[0,-.02,0],m.dark,hip).rotation.z=Math.PI/2;
  plate('ThighPlate'+s,.54,.47,.57,[s*.05,-.23,.04],m.armor,hip);box('ThighHazard'+s,.42,.11,.025,[s*.05,-.18,.34],paint,hip);
  cyl('KneeBearing'+s,.18,.40,[s*.13,-.54,.06],m.metal,hip).rotation.z=Math.PI/2;
  const shin=new THREE.Group();shin.position.set(s*.13,-.55,.04);hip.add(shin);parts['Shin'+s]=shin;
  plate('ShinArmor'+s,.49,.53,.54,[0,-.28,.02],m.armor,shin);box('ShinHazard'+s,.38,.09,.025,[0,-.05,.31],paint,shin);
  for(const t of [-1,1]){cyl('LegPistonSleeve'+s+t,.07,.35,[t*.17,-.18,.32],m.dark,shin);cyl('LegPistonRod'+s+t,.038,.35,[t*.17,-.37,.32],m.metal,shin);}
  plate('BroadFoot'+s,.72,.32,.97,[s*.03,-1.19,.23],m.armor,hip);for(const t of [-1,1])box('FootHazard'+s+t,.11,.24,.04,[t*.24,-1.19,.72],paint,hip);
  for(const t of [-1,1])bolt('KneeBolt'+s+t,t*.17,-.20,.34,shin);
 }
 const shieldArm=new THREE.Group();shieldArm.name='ShieldShoulder';shieldArm.position.set(-.88,2.38,.02);body.add(shieldArm);cyl('ShieldShoulderJoint',.30,.40,[0,0,0],m.metal,shieldArm).rotation.z=Math.PI/2;
 box('ShieldUpperArm',.40,.60,.47,[-.09,-.30,.02],m.armor,shieldArm);box('ShieldForearm',.42,.45,.46,[-.15,-.70,.19],m.dark,shieldArm);
 const shield=new THREE.Group();shield.name='VaultDoorShield';shield.position.set(-.23,-.81,.50);shieldArm.add(shield);
 plate('VaultShieldSlab',1.12,2.98,.22,[0,0,0],m.armor,shield);plate('ShieldInset',.88,2.65,.055,[0,0,.15],m.armor,shield);
 for(const s of [-1,1]){plate('ShieldFrame'+s,.17,2.92,.24,[s*.51,0,.23],m.armor,shield);for(const y of [-1.13,-.43,.43,1.13]){plate('ShieldHinge'+s+y,.21,.24,.21,[s*.55,y,.21],m.armor,shield);bolt('ShieldBolt'+s+y,s*.55,y,.385,shield);}}
 for(const y of [-1.38,1.38]){plate('ShieldEndCap'+y,.93,.14,.18,[0,y,.20],m.armor,shield);box('ShieldEndPaint'+y,.62,.07,.035,[0,y,.31],paint,shield);}
 mesh('ShieldHazardStripe',new THREE.PlaneGeometry(.88,2.65),stripeMaterial,shield,[0,0,.204]);
 const wheel=mesh('VaultWheel',new THREE.TorusGeometry(.34,.052,8,40),m.metal,shield,[0,-.07,.43]);cyl('WheelHub',.115,.14,[0,-.07,.44],m.metal,shield).rotation.x=Math.PI/2;
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;pipe('WheelSpoke'+i,[[0,-.07,.44],[Math.sin(a)*.32,-.07+Math.cos(a)*.32,.44]],.036,m.metal,shield);}
 for(const y of [-.91,.83]){box('VaultCrossbar'+y,.83,.065,.06,[0,y,.22],m.metal,shield);}
 const pistonArm=new THREE.Group();pistonArm.name='PistonShoulder';pistonArm.position.set(.94,2.38,0);body.add(pistonArm);
 cyl('PistonShoulderJoint',.29,.40,[0,0,0],m.dark,pistonArm).rotation.z=Math.PI/2;plate('PistonShoulderCap',.55,.24,.63,[.05,.17,.02],m.armor,pistonArm);box('ShoulderYellowBand',.14,.25,.66,[.15,.12,.02],paint,pistonArm);
 box('PistonUpperArm',.43,.46,.43,[.20,-.26,.04],m.armor,pistonArm);cyl('ElbowBearing',.19,.42,[.23,-.40,.06],m.metal,pistonArm).rotation.z=Math.PI/2;
 const piston=new THREE.Group();piston.name='HydraulicRam';piston.position.set(.26,-.46,.20);pistonArm.add(piston);
 cyl('RamSleeve',.17,.50,[0,0,.20],m.dark,piston).rotation.x=Math.PI/2;cyl('RamCollar',.20,.14,[0,0,.43],paint,piston).rotation.x=Math.PI/2;
 const rod=cyl('RamPolishedRod',.13,.66,[0,0,.70],chrome,piston);rod.rotation.x=Math.PI/2;
 const hammer=cyl('RamHammer',.28,.30,[0,0,1.05],m.armor,piston);hammer.rotation.x=Math.PI/2;cyl('RamHammerPaint',.285,.09,[0,0,1.05],paint,piston).rotation.x=Math.PI/2;cyl('RamImpactFace',.235,.025,[0,.16,0],m.dark,hammer);const ramAssembly=new THREE.Group();ramAssembly.name='RamHardwareAssembly';for(const child of [...piston.children])ramAssembly.add(child);piston.add(ramAssembly);ramAssembly.rotation.y=.65;
 root.userData.kind='lockout';root.userData.reference='lockout-reference.png';
 function update(e={},time=0){const warn=e.state==='windup',strike=e.state==='strike',recover=e.state==='recover',dead=e.state==='dead',charge=warn?Math.min(1,(e.timer||0)/(e.windup||1.2)):0;
  root.scale.setScalar(1);body.position.y=Math.sin(time*2)*.012;body.rotation.set(0,0,0);shieldArm.rotation.set(0,0,0);pistonArm.rotation.set(.12,0,-.18);piston.position.z=.20;rod.scale.y=1;hammer.position.z=1.05;parts.RamHammerPaint.position.z=1.05;
  for(const {hip,s}of legs){hip.rotation.x=e.state==='chase'?Math.sin((e.phase||0)+s*Math.PI/2)*.20:0;hip.rotation.z=s*.10;parts['Shin'+s].rotation.x=-.08;}
  if(warn){body.rotation.x=-charge*.07;shieldArm.rotation.y=-charge*.12;pistonArm.rotation.x=-charge*.45;piston.position.z=.20-charge*.12;}
  if(strike){const p=Math.sin(Math.min(1,(e.timer||0)/.5)*Math.PI);piston.position.z=.20+p*.30;rod.scale.y=1+p*.35;hammer.position.z=1.05+p*.15;parts.RamHammerPaint.position.z=hammer.position.z;shieldArm.rotation.y=e.attackKind==='shield-rush'?.08:-.5;}
  if(recover){shieldArm.rotation.y=-.80;shieldArm.rotation.z=.26;pistonArm.rotation.x=.45;body.rotation.x=.10;}
  m.armor.emissive.setHex(e.flash>0?0xffbf69:0);m.armor.emissiveIntensity=e.flash>0?.45:0;m.glow.color.setHex(warn?0xffe575:0xffac18);green.color.setHex(recover?0xa8ff64:0x63cb24);
  if(dead){const t=Math.min(1,(e.deathTime||0)/1.5);body.position.y=-t*.79;body.rotation.x=-t*.37;body.rotation.z=t*.22;shieldArm.rotation.y=-t*.7;pistonArm.rotation.x=t*.6;for(const {hip,s}of legs)hip.rotation.x=t*s*.6;m.glow.color.setHex(0x3a2814);green.color.setHex(0x203716);}
 }
 update();return {root,body,parts,shield,piston,materials:m,update,dispose(){paint.dispose();green.dispose();chrome.dispose();stripeMaterial.dispose();}};
}
