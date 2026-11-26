import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
export function createBackdoor(){
 const k=enemyKit('Backdoor_WallPanel',0xf1c26b),{root,body,parts,m,mesh,box,cyl,pipe,bolt}=k;
 m.armor.color.setHex(0x864538);const interior=new THREE.Group();interior.position.set(0,1.47,.16);body.add(interior);
 box('CabinetRear',1.12,1.56,.47,[0,1.47,0],m.dark);for(const s of [-1,1]){box('CabinetFrameSide'+s,.12,1.71,.62,[s*.59,1.46,.08]);box('MountingTab'+s,.24,.27,.08,[s*.40,2.42,-.16]);cyl('MountingHole'+s,.055,.095,[s*.40,2.44,-.10],m.dark).rotation.x=Math.PI/2;}
 for(const y of [.60,2.31])box('CabinetFrameEdge'+y,1.28,.13,.62,[0,y,.08]);
 const door=new THREE.Group();door.name='CabinetDoorHinge';door.position.set(.64,1.46,.42);body.add(door);box('OpenCabinetDoor',1.17,1.63,.11,[-.58,0,0],m.armor,door);for(const y of [-.58,.58]){cyl('DoorHinge'+y,.075,.24,[0,y,0],m.metal,door);bolt('DoorBolt'+y,-1.02,y,.07,door);}box('DoorHandle',.065,.33,.10,[-1.02,0,.10],m.dark,door);
 for(let i=0;i<5;i++)box('SideCoolingSlot'+i,.035,.055,.29,[-.662,1.22+i*.15,.04],m.dark);
 box('OpticBrow',.57,.15,.27,[0,2.04,.34],m.armor);mesh('AmberEye',new THREE.SphereGeometry(.12,18,12),m.glow,body,[0,1.96,.40]);
 pipe('CabinetCable',[[-.37,.65,.26],[-.45,1,.26],[-.43,1.91,.20],[-.25,2.10,.24]],.035,m.dark);
 const fist=new THREE.Group();fist.name='SpringFist';fist.position.set(0,1.32,.25);body.add(fist);box('FistKnuckles',.66,.33,.30,[0,0,.54],m.metal,fist);for(let i=0;i<4;i++)box('FingerPlate'+i,.12,.29,.11,[-.225+i*.15,-.015,.73],m.armor,fist);
 const coil=new THREE.Group();coil.name='ExposedSpring';coil.position.set(0,1.32,.20);body.add(coil);for(let i=0;i<9;i++)mesh('SpringCoil'+i,new THREE.TorusGeometry(.20,.043,8,24),m.dark,coil,[0,0,i*.065]);
 const arms=[];for(const s of [-1,1]){const a=box('SpringLink'+s,.13,.73,.16,[s*.30,1.52,.37],m.armor);a.rotation.z=s*.45;arms.push(a);cyl('SpringLinkPivot'+s,.13,.08,[s*.42,1.80,.46],m.metal).rotation.x=Math.PI/2;}
 const feet=[];for(const s of [-1,1]){const leg=new THREE.Group();leg.position.set(s*.36,.64,.08);body.add(leg);box('LegUpper'+s,.19,.36,.22,[0,-.15,0],m.dark,leg);box('AngularShin'+s,.25,.33,.25,[s*.09,-.38,.08],m.armor,leg).rotation.z=-s*.30;box('BroadFoot'+s,.45,.13,.61,[s*.13,-.56,.20],m.armor,leg);cyl('LegPivot'+s,.13,.12,[s*.13,-.26,.10],m.metal,leg).rotation.x=Math.PI/2;feet.push(leg);}
 root.userData.kind='backdoor';
 function update(e={},time=0){root.scale.setScalar(1);const dead=e.hp===0||e.state==='dead',charge=e.state==='windup'?Math.min(1,e.timer/(e.windup||1)):0,strike=e.state==='strike'&&e.attackKind==='spring-punch',extension=strike?Math.sin(Math.min(1,e.timer/.35)*Math.PI)*1.9:0;door.rotation.y=e.mounted?-.85:-1.65;fist.position.z=.25+extension;coil.scale.z=1+extension/.55;body.position.y=dead?-.35: e.state==='detach'?Math.sin(Math.min(1,e.timer/.8)*Math.PI)*.12:0;body.rotation.x=dead?.65:charge*.06;for(let i=0;i<feet.length;i++)feet[i].rotation.x=e.mounted?-.75: e.state==='chase'?Math.sin(time*10+i*Math.PI)*.25:0;m.glow.color.setHex(dead?0x28251c:e.mounted?0xe5b35a:0xff864b);m.armor.emissive.setHex(e.flash>0?0xee9944:0);m.armor.emissiveIntensity=e.flash>0?.3:0;}
 update();return {root,body,parts,materials:m,update};
}
