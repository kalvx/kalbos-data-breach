import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
import {createMagnatron} from './magnatron.mjs';
import {createBackdoor} from './backdoor.mjs';
import {sweptArmor,armorEdge,wornPaint} from './retention-model-geometry.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
function batchDirect(group){group.updateMatrixWorld(true);const groups=new Map();for(const o of [...group.children])if(o.isMesh&&!Array.isArray(o.material)&&!o.children.length){let g=o.geometry.clone();if(g.index){const plain=g.toNonIndexed();g.dispose();g=plain;}g.applyMatrix4(o.matrix);for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key);if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g);group.remove(o);}for(const [m,gs]of groups){const g=mergeGeometries(gs,false);for(const a of gs)a.dispose();if(g){const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;group.add(o);}}}
export function createCyberBackdoor(){
 const m=createBackdoor(),update=m.update;m.update({mounted:true,hp:100,state:'idle'},0);m.root.updateMatrixWorld(true);const proxy=new THREE.Group(),groups=new Map();
 m.body.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let g=o.geometry.clone();if(g.index){const plain=g.toNonIndexed();g.dispose();g=plain;}g.applyMatrix4(o.matrixWorld);for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key);if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g);});
 for(const [mat,gs]of groups){const g=mergeGeometries(gs,false);for(const a of gs)a.dispose();if(g){const o=new THREE.Mesh(g,mat);o.castShadow=o.receiveShadow=!mat.isMeshBasicMaterial;proxy.add(o);}}proxy.name='MountedCabinetBatch';m.root.add(proxy);
 m.update=(e,t)=>{if(!e.mounted){update(e,t);m.body.visible=true;proxy.visible=false;return;}m.root.scale.setScalar(1);m.body.visible=false;proxy.visible=true;const dead=e.hp===0||e.state==='dead';proxy.position.y=dead?-.35:0;proxy.rotation.x=dead?.65:e.state==='windup'?Math.min(1,e.timer/(e.windup||1))*.06:0;m.materials.glow.color.setHex(dead?0x28251c:0xe5b35a);m.materials.armor.emissive.setHex(e.flash>0?0xee9944:0);m.materials.armor.emissiveIntensity=e.flash>0?.3:0;};return m;
}
export function createMinitron(){const m=createMagnatron(),update=m.update;m.root.name='MiniTron';m.root.userData.kind='minitron';for(const c of m.body.children)if(c.name.startsWith('MagnatronLeg'))batchDirect(c);batchDirect(m.body);m.update=(e,t)=>{update(e,t);m.root.scale.setScalar(1);};return m;}
export function createShredder(){
 const k=enemyKit('DataShredder_TrackedRotor',0xffa13b),{root,body,parts,m,mesh,box,cyl,bolt}=k;
 const orange=wornPaint(finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xb24f15,metalness:.65,roughness:.46})),712),bladeMat=finishEnemyArmor(new THREE.MeshStandardMaterial({color:0x888d8f,metalness:.87,roughness:.38}));
 box('DarkDriveChassis',1.45,.43,1.65,[0,.30,0],m.dark);const skirt=cyl('ArmoredRotorSkirt',.89,.42,[0,.60,0],orange);armorEdge(skirt);
 for(const s of [-1,1]){for(const z of [-.58,.58]){const hub=cyl('TrackHub'+s+z,.28,.28,[s*.77,.29,z],m.metal);hub.rotation.z=Math.PI/2;const axle=cyl('TrackAxle'+s+z,.17,.30,[s*.78,.29,z],m.dark);axle.rotation.z=Math.PI/2;}
  for(let i=0;i<26;i++){const a=i/26*Math.PI*2,z=Math.cos(a)*.70,y=.30+Math.sin(a)*.28;const pad=box('BroadTreadPad'+s+i,.38,.13,.21,[s*.77,y,z],m.rim);pad.rotation.x=-a;}
  box('TrackBrace'+s,.10,.13,1.10,[s*.99,.29,0],orange);for(let i=0;i<4;i++)box('BodyVent'+s+i,.16,.035,.02,[s*.34,.59+i*.065,.81],m.dark);
 }
 const gear=cyl('ExposedGearRace',.70,.12,[0,.87,0],m.dark);for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const tooth=box('GearTooth'+i,.10,.12,.10,[Math.sin(a)*.69,.87,Math.cos(a)*.69],m.metal);tooth.rotation.y=a;}
 const rotor=new THREE.Group();rotor.name='SpinningBladeAssembly';rotor.position.y=1.01;body.add(rotor);cyl('OrangeRotorCap',.56,.16,[0,0,0],orange,rotor);cyl('SteelSpindle',.26,.19,[0,.08,0],m.metal,rotor);
 for(const s of [-1,1]){const outline=[[s*.42,-.22],[s*2.35,-.34],[s*2.65,-.08],[s*2.50,.22],[s*.42,.22]];const blade=mesh('CuttingBlade'+s,sweptArmor(outline,{thickness:.065,bevel:.025}),bladeMat,rotor,[0,.02,0]);armorEdge(blade,0xe4e4dc,.40);box('BladeClamp'+s,.47,.14,.48,[s*.57,.10,0],m.dark,rotor);for(const z of [-.13,.13]){const b=cyl('BladeClampBolt'+s+z,.055,.06,[s*.57,.205,z],m.metal,rotor);}for(let j=0;j<2;j++)box('BladeOrangeMark'+s+j,.14,.008,.24,[s*(1.85+j*.24),.115,0],orange,rotor);}
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;cyl('RotorBolt'+i,.04,.035,[Math.sin(a)*.44,.11,Math.cos(a)*.44],m.metal,rotor);}
 const hazard=box('FrontHazardPlate',.92,.20,.04,[0,.40,.85],m.orange);for(let i=0;i<5;i++){const stripe=box('DarkHazardStripe'+i,.11,.20,.012,[-.36+i*.18,.40,.878],m.dark);stripe.rotation.z=-.5;}
 batchDirect(body);batchDirect(rotor);root.userData.kind='shredder';
 return {root,body,parts,materials:m,update(e,t=0){root.scale.setScalar(1);const dead=e.hp===0||e.state==='dead';rotor.rotation.y=dead?.3:t*(e.state==='strike'?25:e.state==='windup'?17:8);body.rotation.x=dead?.12:Math.sin((e.phase||0)*2)*.012;body.position.y=dead?-.10:0;m.armor.emissive.setHex(e.flash>0?0xffbb76:0);m.armor.emissiveIntensity=e.flash>0?.4:0;},dispose(){orange.map?.dispose();orange.dispose();bladeMat.dispose();}};
}
