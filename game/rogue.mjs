import {fastenerDecal} from './enemy-surface-detail.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {enemyMaterials} from './rootkit.mjs';
export function createRogue(){
 const base=enemyMaterials(),m={...base,armor:base.armor.clone(),glow:base.glow.clone()};m.armor.color.setHex(0x8b98ad);m.armor.roughness=.38;m.armor.metalness=.82;finishEnemyArmor(m.armor);m.glow.color.setHex(0xff3024);
 const eyeCore=new THREE.MeshBasicMaterial({color:0xff7158,toneMapped:false});
 const root=new THREE.Group(),body=new THREE.Group(),parts={},arms=[],legs=[];root.name='Rogue_MaliciousProcess';root.add(body);body.position.y=1.48;
 function mesh(name,g,mat=m.armor,parent=body,pos=[0,0,0]){const p=new THREE.Mesh(g,mat);p.name=name;p.position.set(...pos);p.castShadow=p.receiveShadow=true;parent.add(p);parts[name]=p;return p;}
 function box(name,w,h,d,pos,mat=m.armor,parent=body){return mesh(name,new RoundedBoxGeometry(w,h,d,2,Math.min(.035,w/4,h/4,d/4)),mat,parent,pos);}
 function plate(name,points,depth,pos,mat=m.armor,parent=body){const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:1});g.translate(0,0,-depth/2);const p=mesh(name,g,mat,parent,pos);if(mat===m.armor){const line=new THREE.LineSegments(new THREE.EdgesGeometry(g,38),new THREE.LineBasicMaterial({color:0xad9a88,transparent:true,opacity:.32}));p.add(line);}return p;}
 function sidePlate(name,points,width,pos,mat=m.armor,parent=body){const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,steps:1});g.rotateY(Math.PI/2);g.translate(-width/2,0,0);const p=mesh(name,g,mat,parent,pos);if(mat===m.armor)p.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,40),new THREE.LineBasicMaterial({color:0x9f968a,transparent:true,opacity:.33})));return p;}
 function bearing(name,r,w,pos,parent=body){const p=mesh(name,new THREE.CylinderGeometry(r,r,w,20),m.dark,parent,pos);p.rotation.z=Math.PI/2;const cap=mesh(name+'Ring',new THREE.CylinderGeometry(r*.73,r*.73,w+.025,20),m.metal,parent,pos);cap.rotation.z=Math.PI/2;const hub=mesh(name+'Hub',new THREE.CylinderGeometry(r*.43,r*.43,w+.04,16),m.dark,parent,pos);hub.rotation.z=Math.PI/2;return p;}
 function rod(name,a,b,r=.035,mat=m.metal,parent=body){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),p=mesh(name,new THREE.CylinderGeometry(r,r,delta.length(),10),mat,parent,av.clone().add(bv).multiplyScalar(.5).toArray());p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return p;}
 box('PelvicDrive',.56,.35,.44,[0,0,0],m.dark);
 plate('WaistArmor',[[-.43,.13],[-.33,-.27],[0,-.4],[.33,-.27],[.43,.13]],.25,[0,-.02,.19]);
 box('SpinalActuator',.31,.83,.30,[0,.55,-.10],m.dark);
 for(let i=0;i<4;i++){bearing('SpineVertebra'+i,.17,.42,[0,.22+i*.18,-.20]);box('SpineInlay'+i,.12,.035,.03,[0,.22+i*.18,-.365],m.glow);}
 for(const s of [-1,1]){
  plate((s<0?'Left':'Right')+'ChestPlate',[[s*.03,.94],[s*.43,.89],[s*.66,.63],[s*.49,.34],[s*.10,.22]],.22,[0,0,.12]);
  for(let i=0;i<3;i++){const rib=box('Rib'+s+'_'+i,.40,.10,.12,[s*.26,.23+i*.13,.29]);rib.rotation.z=s*.16;}
  box('ChestRedTrace'+s,.035,.35,.025,[s*.46,.58,.27],m.glow).rotation.z=s*.35;
 }
 const neck=new THREE.Group();neck.position.set(0,1.02,.03);body.add(neck);bearing('NeckMechanism',.20,.40,[0,0,0],neck);
 for(let i=0;i<4;i++){const ring=mesh('NeckRing'+i,new THREE.TorusGeometry(.19,.025,6,20),m.metal,neck,[0,.04+i*.065,.02]);ring.rotation.x=Math.PI/2;}
 const head=new THREE.Group();head.name='RoguePredatorHead';head.position.set(0,.31,.05);neck.add(head);
 const helmet=[[-.64,.10],[-.34,.35],[.03,.33],[.60,.08],[.80,-.10],[.27,-.13],[-.03,-.27],[-.49,-.21]];
 sidePlate('PredatorHelmet',helmet,.64,[0,0,0],m.armor,head);
 for(const s of [-1,1]){
  sidePlate('LayeredTemple'+s,[[-.55,.10],[-.28,.25],[.22,.12],[.47,-.03],[.04,-.03],[-.15,-.19],[-.47,-.15]],.065,[s*.37,0,-.015],m.armor,head);
  bearing('TempleBearing'+s,.16,.055,[s*.40,-.06,-.30],head);
  sidePlate('CheekJaw'+s,[[-.21,-.20],[.24,-.23],[.61,-.12],[.50,-.38],[.13,-.43],[-.20,-.34]],.08,[s*.28,0,.04],m.armor,head);
  if(s<0){box('EyeSocket'+s,.42,.37,.18,[0,-.22,.64],m.dark,head);const eye=mesh('RedOptic'+s,new THREE.CylinderGeometry(.145,.145,.032,32),m.glow,head,[0,-.22,.744]);eye.rotation.x=Math.PI/2;mesh('OpticSocketRim',new THREE.TorusGeometry(.18,.027,8,32),m.dark,head,[0,-.22,.78]);mesh('OpticRing'+s,new THREE.TorusGeometry(.15,.012,6,32),m.metal,head,[0,-.22,.77]);mesh('OpticCore'+s,new THREE.SphereGeometry(.052,16,10),eyeCore,head,[0,-.22,.765]).scale.z=.35;}
  sidePlate('RearHeadBlade'+s,[[-.9,.37],[-.40,.32],[-.20,.17],[-.56,.17]],.11,[s*.25,0,0],m.armor,head);
 }
 sidePlate('ForwardBrow',[[-.05,.14],[.45,.10],[.82,-.07],[.62,-.10],[.20,-.02]],.82,[0,.05,.04],m.armor,head);
 box('JawIntake',.28,.12,.15,[0,-.32,.48],m.dark,head);for(let i=0;i<4;i++)box('JawGrille'+i,.018,.11,.02,[-.09+i*.06,-.32,.565],m.metal,head);
 for(let i=0;i<4;i++)sidePlate('DorsalBlade'+i,[[-.15,-.04],[-.59-i*.08,.31],[-.19,.25],[.16,.03]],.18,[0,.36+i*.22,-.29-i*.045],m.armor,body);
 for(const s of [-1,1]){
  const side=s<0?'Left':'Right',shoulder=new THREE.Group();shoulder.name=side+'Shoulder';shoulder.position.set(s*.64,.76,-.02);body.add(shoulder);
  bearing(side+'ShoulderDrive',.23,.30,[0,0,0],shoulder);
  for(let i=0;i<3;i++){const pad=plate(side+'LayeredPauldron'+i,[[-.28,.16],[.06,.31],[.34,.08],[.28,-.17],[-.20,-.15]],.43,[s*(.06+i*.045),-i*.145,-.03+i*.025],m.armor,shoulder);pad.rotation.z=s*-.25;}
  const elbow=new THREE.Group();elbow.name=side+'Elbow';elbow.position.set(s*.18,-.55,.15);shoulder.add(elbow);
  rod(side+'UpperArmCore',[0,0,0],[s*.18,-.55,.15],.10,m.dark,shoulder);for(const dx of [-.09,.09])rod(side+'BicepsRod'+dx,[dx,-.13,.1],[s*.18+dx,-.48,.19],.035,m.metal,shoulder);
  bearing(side+'ElbowBearing',.18,.30,[0,0,0],elbow);
  const wrist=new THREE.Group();wrist.name=side+'Wrist';wrist.position.set(s*.10,-.32,.58);elbow.add(wrist);
  rod(side+'ForearmSpine',[0,0,0],[s*.10,-.32,.58],.115,m.dark,elbow);
  for(let i=0;i<2;i++)sidePlate(side+'ForearmOverlap'+i,[[-.05,.12],[.15,.20],[.38,.02],[.29,-.13],[-.06,-.09]],.43,[s*.02,-.04-i*.11,.10+i*.24],m.armor,elbow);sidePlate(side+'ForearmBlade',[[-.17,.11],[.25,.13],[.70,-.14],[.56,-.33],[.03,-.26]],.37,[s*.02,-.08,.01],m.armor,elbow);
  const trace=box(side+'ForearmRedChannel',.025,.065,.44,[s*.215,-.19,.27],m.glow,elbow);trace.rotation.x=.24;
  bearing(side+'WristDrive',.16,.22,[0,0,0],wrist);
  for(const [finger,offset] of [[0,-.17],[1,.17]]){
   const digit=new THREE.Group();digit.name=side+'ScytheDigit'+finger;digit.position.set(offset,-.02,.07);wrist.add(digit);
   // Tapered hooked steel talons, with knuckle rings and panel breaks.
   const jaw=[[0,-.02],[.15,.25],[.44,.48],[.82,.52],[1.18,.43],[1.40,.18],[1.12,.27],[.79,.27],[.47,.24],[.24,.07],[.12,-.10]];sidePlate(side+'HookedClaw'+finger,(finger?jaw.map(([z,y])=>[z,-y-.20]).reverse():jaw).map(([z,y])=>[z*(s<0?.72:1),y*(s<0?.72:1)]),.18,[-offset,0,0],m.armor,digit);
   for(let j=0;j<3;j++)box(side+'ClawSegment'+finger+'_'+j,.19,.018,.025,[-offset,(finger?-1:1)*(.16+j*.06)-(finger?.20:0),.28+j*.24],m.dark,digit);
   bearing(side+'DigitJoint'+finger,.075,.13,[0,0,.04],digit);
  }
  sidePlate(side+'OpposingTalon',[[0,-.02],[.16,-.14],[.30,-.10],[.20,.03]],.30,[0,-.04,.06],m.armor,wrist);
  for(let j=0;j<3;j++){
   box(side+'ForearmVent'+j,.025,.06,.08,[s*.21,-.11-j*.045,.18+j*.12],m.dark,elbow);
   const screw=fastenerDecal(side+'GauntletFastener'+j,[s*.223,-.09-j*.055,.16+j*.16],'x',.045);if(s<0)screw.rotation.y=-Math.PI/2;elbow.add(screw);parts[screw.name]=screw;
  }
  arms.push({s,shoulder,elbow,wrist});
  const hip=new THREE.Group();hip.name=side+'Hip';hip.position.set(s*.30,1.41,0);root.add(hip);bearing(side+'HipBearing',.20,.26,[0,0,0],hip);
  const knee=new THREE.Group();knee.name=side+'Knee';knee.position.set(s*.19,-.59,.23);hip.add(knee);
  rod(side+'ThighServo',[0,0,0],[s*.19,-.59,.23],.11,m.dark,hip);
  plate(side+'ThighArmor',[[-.17,.12],[.18,.12],[.21,-.32],[.04,-.49],[-.20,-.36]],.27,[s*.09,-.08,.18],m.armor,hip);
  bearing(side+'KneeBearing',.17,.31,[0,0,0],knee);
  for(const dx of [-.115,.115])rod(side+'ShinPiston'+dx,[dx,-.04,-.04],[dx,-.61,-.19],.043,m.metal,knee);
  rod(side+'ShinCore',[0,0,0],[s*.03,-.61,-.15],.105,m.dark,knee);
  plate(side+'ShinArmor',[[-.19,-.08],[.12,-.04],[.22,-.42],[.07,-.63],[-.15,-.47]],.25,[0,0,.06],m.armor,knee);
  box(side+'ShinRedInlay',.040,.29,.025,[s*.08,-.32,.206],m.glow,knee).rotation.z=s*.18;
  const ankle=new THREE.Group();ankle.name=side+'Ankle';ankle.position.set(s*.03,-.64,-.15);knee.add(ankle);bearing(side+'AnkleBearing',.10,.25,[0,0,0],ankle);
  for(const dx of [-.11,.11]){
   sidePlate(side+'SplitArmoredToe'+dx,[[-.23,-.01],[.11,.13],[.48,.04],[.61,-.11],[-.25,-.11]],.18,[dx,-.01,.13],m.armor,ankle);
   box(side+'ToeGrip'+dx,.16,.035,.59,[dx,-.13,.22],m.dark,ankle);
  }
  legs.push({s,hip,knee,ankle});
 }
 // Fine scored seams and exposed rivets break up large armor planes.
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){const fastener=fastenerDecal('ChestFastener'+s+'_'+i,[s*(.19+i*.12),.77-i*.07,.265],'z',.05);body.add(fastener);parts[fastener.name]=fastener;}
  const scar=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s*.20,.80,.251),new THREE.Vector3(s*.28,.65,.255),new THREE.Vector3(s*.23,.55,.258),new THREE.Vector3(s*.38,.41,.261)]);const line=new THREE.Line(scar,new THREE.LineBasicMaterial({color:0x9e8d7b,transparent:true,opacity:.65}));body.add(line);
 }
 // Layered collar vents and exposed drive hoses retain the reference's machinery.
 for(const s of [-1,1]){for(let j=0;j<5;j++)box('CollarHeatFin'+s+'_'+j,.04,.15,.18,[s*(.18+j*.055),.88,-.20],m.metal,body);const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(s*.26,.55,-.18),new THREE.Vector3(s*.45,.32,-.32),new THREE.Vector3(s*.36,.05,-.21)]);mesh('DorsalDriveHose'+s,new THREE.TubeGeometry(cable,12,.026,8,false),m.dark,body);for(let j=0;j<3;j++)box('ChestInsetTrace'+s+'_'+j,.10,.018,.018,[s*(.16+j*.12),.70-j*.045,.278],m.glow,body);}
 root.userData.kind='rogue';root.userData.reference='rogue-reference.png';
 function update(e={},time=0){const moving=e.state==='chase'||e.state==='strike'&&e.attackKind==='lunge',warning=e.state==='windup',dead=e.state==='dead',phase=e.phase||0,wind=warning?Math.min(1,e.timer/(e.windup||1)):0,strike=e.state==='strike'?Math.sin(Math.min(1,e.timer/(e.attackKind==='sweep'?.42:.55))*Math.PI):0;
  root.scale.setScalar(1);root.rotation.x=0;root.rotation.z=0;body.position.y=1.48+(moving?Math.sin(phase*2)*.035:Math.sin(time*1.8)*.012)-wind*.14;body.rotation.set(.19+wind*.10+(moving?Math.sin(phase*2)*.025:0),moving?Math.sin(phase)*.10:Math.sin(time*.7)*.025,strike*.04);head.rotation.y=Math.sin(time*.5)*.05;head.rotation.x=-wind*.12;
  for(const a of arms){a.shoulder.rotation.set((a.s>0?-.32:.05)-wind*.35,warning?(e.attackKind==='sweep'?a.s*-.85:a.s*.2):(a.s>0?-.18:.25)+strike*a.s*1.25,a.s*(.14+wind*.10));a.elbow.rotation.set(-.12-strike*.27,a.s*(.08+wind*.2),0);a.wrist.rotation.y=a.s*(-.15+strike*.55);a.shoulder.rotation.x+=(moving?Math.sin(phase+(a.s<0?Math.PI:0))*.22:0);for(let j=0;j<2;j++){const digit=root.getObjectByName((a.s<0?'Left':'Right')+'ScytheDigit'+j);digit.rotation.y=(j?1:-1)*(.08+wind*.22-strike*.18);}}
  for(const l of legs){const p=phase+(l.s<0?Math.PI:0),step=moving?Math.sin(p):0;l.hip.rotation.set(-.15+step*.38+wind*.10,0,l.s*-.15);l.knee.rotation.x=.27+Math.max(0,-step)*.46+wind*.22;l.ankle.rotation.x=-step*.12-l.knee.rotation.x*.35;}
  m.armor.emissive.setHex(e.flash>0?0xff8d56:0x000000);m.armor.emissiveIntensity=e.flash>0?.45:0;m.glow.color.setHex(e.enraged?0xff3020:warning?0xff2316:0xe4251a);
  if(dead){const t=Math.min(1,(e.deathTime||0)/1.3);body.position.y-=t*.65;body.rotation.x=.1+t*.67;for(const l of legs){l.hip.rotation.x=-t*.60;l.knee.rotation.x=t*1.05;l.ankle.rotation.x=-t*.45;}for(const a of arms){a.shoulder.rotation.set(.15,0,a.s*.35);a.elbow.rotation.x=.3;}m.glow.color.setHex(t>.8?0x240704:0x752014);}
 }
 update();return {root,body,head,arms,legs,parts,materials:m,update,dispose(){eyeCore.dispose();}};
}
