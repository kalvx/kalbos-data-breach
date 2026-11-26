import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
import {sweptArmor,armorEdge,coilLoop,wornPaint} from './retention-model-geometry.mjs';
export function createMagnatron(){
 const k=enemyKit('Magnatron_RetentionBoss',0x64e3cf),{root,body,parts,m,mesh,box,plate,cyl,pipe,bolt,fit}=k,extra=[],legs=[];
 const teal=wornPaint(finishEnemyArmor(new THREE.MeshStandardMaterial({color:0x298c88,metalness:.64,roughness:.43}))),ivory=wornPaint(finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xbebba5,metalness:.52,roughness:.47})),731),copper=finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xba703c,metalness:.87,roughness:.31}));extra.push(teal,ivory,copper);
 const armor=(name,points,thickness,pos,mat=m.armor,parent=body)=>{const o=plate(name,points,thickness,pos,mat,parent);return o;};
 box('ArmoredRearGenerator',1.48,1.12,.84,[0,1.42,-1.09],m.dark);
 armor('GeneratorTopBevel',[[-.74,-.40],[-.74,.30],[-.52,.54],[.52,.54],[.74,.30],[.74,-.40]],.14,[0,1.59,-1.56]);
 for(const s of [-1,1]){
  const shoulder=armor('LayeredGeneratorShoulder'+s,[[-.29,-.46],[-.37,.12],[-.22,.46],[.20,.42],[.33,-.29],[.15,-.49]],.48,[s*.77,1.48,-.81]);shoulder.rotation.y=s*.18;
  for(let i=0;i<4;i++)box('GeneratorVent'+s+i,.28,.055,.06,[s*.62,1.27+i*.135,-1.555],m.dark);
  armor('RearIvoryCorner'+s,[[-.23,-.12],[-.17,.15],[.20,.16],[.25,-.12]],.08,[s*.55,1.92,-.66],ivory);
  for(const y of [1.11,1.66])bolt('GeneratorSocket'+s+y,s*.68,y,-.52);
 }
 // One thick, square-section U with a fully open center, not a torus and blocks.
 const u=[[-1.10,1.05],[-1.10,-.12]];for(let i=1;i<=24;i++){const a=Math.PI+i/24*Math.PI;u.push([Math.cos(a)*1.10,-.12+Math.sin(a)*1.10]);}u.push([1.10,1.05],[.59,1.05],[.59,-.12]);for(let i=1;i<=24;i++){const a=-i/24*Math.PI;u.push([Math.cos(a)*.59,-.12+Math.sin(a)*.59]);}u.push([-.59,1.05]);
 const slope=(x,z)=>1.35-.12*z;
 const liner=mesh('MagnetDarkInnerReturn',sweptArmor(u,{thickness:.08,bevel:.035,height:(x,z)=>slope(x,z)-.055}),m.dark);armorEdge(liner,0x555c5c,.28);
 const magnet=mesh('TurquoiseHorseshoe',sweptArmor(u,{thickness:.36,bevel:.055,height:slope}),teal);armorEdge(magnet,0xc2b89d,.38);
 for(const s of [-1,1]){
  // Seven copper turns follow the rectangular pole profile with visible gaps.
  for(let i=0;i<7;i++){const z=.13+i*.125;const coil=mesh('CopperPoleWinding'+s+'_'+i,coilLoop(.60,.45,.08,.045),copper,body,[s*.845,slope(0,z)+.18,z]);coil.rotation.x=.12;}
  const cap=box('IvoryPoleCap'+s,.60,.54,.18,[s*.845,slope(0,1.065)+.18,1.065],ivory);cap.rotation.x=.12;armorEdge(cap,0xb6ac91,.4);
  box('DarkPoleFace'+s,.46,.40,.045,[s*.845,1.40,1.182],m.dark);box('PoleFaceInset'+s,.35,.29,.012,[s*.845,1.40,1.211],m.rim);
  for(const x of [-.23,.23])for(const y of [-.21,.21])bolt('PoleFastener'+s+x+y,s*.845+x,1.40+y,1.166);
  box('CoilRetainingBand'+s,.67,.06,.07,[s*.845,1.70,.02],m.dark);
  // Load-bearing hip, offset knee, silver actuator and broad armored foot.
  const leg=new THREE.Group();leg.name='MagnatronLeg'+s;leg.position.set(s*.97,.90,-.56);body.add(leg);legs.push(leg);
  cyl('HipBearing'+s,.25,.35,[0,0,0],m.dark,leg).rotation.z=Math.PI/2;cyl('HipPivotRing'+s,.19,.38,[s*.03,0,0],m.metal,leg).rotation.z=Math.PI/2;
  const upper=box('UpperLegFrame'+s,.20,1,.22,[0,0,0],m.dark,leg);fit(upper,[s*.03,-.03,0],[s*.23,-.30,.35]);
  const upperPlate=armor('SlopedIvoryThigh'+s,[[-.17,-.26],[-.22,.18],[.12,.27],[.20,-.18]],.20,[s*.17,-.14,.21],ivory,leg);upperPlate.rotation.z=s*.28;
  const kneePos=[s*.25,-.33,.36];cyl('KneeDarkBearing'+s,.205,.22,kneePos,m.dark,leg).rotation.x=Math.PI/2;cyl('KneeSteelHub'+s,.15,.24,[s*.25,-.33,.38],m.metal,leg).rotation.x=Math.PI/2;cyl('KneePin'+s,.065,.25,[s*.25,-.33,.40],m.dark,leg).rotation.x=Math.PI/2;
  const lower=box('ShinFrame'+s,.20,1,.20,[0,0,0],m.dark,leg);fit(lower,kneePos,[s*.42,-.70,.66]);
  const shin=armor('ShinIvoryOverplate'+s,[[-.18,.15],[-.16,-.20],[.18,-.17],[.22,.12]],.17,[s*.39,-.54,.61],ivory,leg);shin.rotation.x=-.36;
  box('LegWarningPatch'+s,.19,.075,.02,[s*.39,-.54,.724],m.orange,leg);
  const piston=cyl('ExposedSilverPiston'+s,.045,1,[0,0,0],m.metal,leg);fit(piston,[s*.09,-.06,.18],[s*.41,-.58,.55]);const sleeve=cyl('PistonSleeve'+s,.075,1,[0,0,0],m.dark,leg);fit(sleeve,[s*.09,-.06,.18],[s*.28,-.32,.38]);
  box('HeavyGroundFoot'+s,.85,.17,.99,[s*.43,-.80,.65],m.dark,leg);const toe=box('FootArmor'+s,.78,.14,.87,[s*.43,-.68,.65],m.armor,leg);armorEdge(toe);
  for(let i=0;i<4;i++)box('ToeSplit'+s+i,.025,.15,.08,[s*.43+(i-1.5)*.17,-.73,1.10],m.dark,leg);
  for(const dx of [-.27,.27])bolt('FootSocket'+s+dx,s*.43+dx,-.66,1.10,leg);
 }
 armor('IvoryOpticBrow',[[-.69,.01],[-.52,.30],[.49,.30],[.69,.01],[.48,-.08],[-.48,-.08]],.18,[0,2.07,-.60],ivory);
 box('RecessedOpticPanel',.92,.22,.12,[0,2.12,-.49],m.dark);
 for(const s of [-1,1]){const bezel=cyl('OpticMetalBezel'+s,.13,.055,[s*.27,2.13,-.40],m.metal);bezel.rotation.x=Math.PI/2;const eye=cyl('CyanEye'+s,.084,.060,[s*.27,2.13,-.36],m.glow);eye.rotation.x=Math.PI/2;bolt('BrowBolt'+s,s*.56,2.15,-.49);}
 pipe('TopCopperFeed',[[-.40,2.08,-1.05],[-.40,2.38,-.95],[-.15,2.43,-.88],[.09,2.18,-.76]],.074,copper);
 pipe('TopRibbedCable',[[.38,2.06,-1.12],[.45,2.38,-1.04],[.70,2.32,-.82],[.73,2.04,-.61]],.085,m.dark);
 pipe('CarryBar',[[-.70,2.10,-1.29],[-.70,2.47,-1.29],[.67,2.47,-1.29],[.70,2.10,-1.29]],.067,m.metal);
 box('GeneratorServicePlate',.42,.33,.08,[0,1.46,-1.56],m.rim);for(let i=0;i<3;i++)box('ServiceVent'+i,.28,.025,.015,[0,1.38+i*.07,-1.61],m.dark);
 root.userData.kind='magnatron';root.userData.reference='Turquoise horseshoe / copper coils / articulated bruiser';
 return {root,body,parts,materials:m,update(e,time=0){root.scale.setScalar(1);const dead=e.hp===0||e.state==='dead';body.position.y=dead?-.16:.018*Math.sin(time*2);body.rotation.set(dead?-.6:e.state==='windup'?-.07*Math.sin((e.timer||0)*5):0,0,dead?.25:0);for(let i=0;i<legs.length;i++)legs[i].rotation.x=dead?0:e.state==='chase'?Math.sin((e.phase||0)+i*Math.PI)*.035:0;m.glow.color.setHex(dead?0x163a34:e.flash>0?0xdffff5:e.state==='strike'?0x91e8d7:0x5ed5c1);m.armor.emissive.setHex(e.flash>0?0x73b7a7:0);m.armor.emissiveIntensity=e.flash>0?.25:0;},dispose(){for(const mat of extra){mat.map?.dispose();mat.dispose();}}};
}
