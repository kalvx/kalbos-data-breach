import * as THREE from 'three';
import {enemyKit} from './enemy-kit.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
let hazard;
function stripes(){if(hazard||typeof document==='undefined')return hazard;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');if(!g)return;g.fillStyle='#c6b7a0';g.fillRect(0,0,256,256);g.fillStyle='#753c39';for(let x=-256;x<512;x+=90){g.beginPath();g.moveTo(x,0);g.lineTo(x+42,0);g.lineTo(x-214,256);g.lineTo(x-256,256);g.fill();}g.fillStyle='#17202b88';for(let i=0;i<85;i++)g.fillRect((i*37)%256,(i*71)%256,2+i%4,1);hazard=new THREE.CanvasTexture(c);hazard.colorSpace=THREE.SRGBColorSpace;return hazard;}
export function createPayload(){
 const k=enemyKit('Payload_ExplosiveIntrusion',0xff9a20),{root,body,m,parts,mesh,box,plate,cyl,pipe,bolt}=k;
 m.armor.color.setHex(0x833c3c);m.armor.roughness=.46;const cream=finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xc8bc9e,metalness:.55,roughness:.48})),stripe=new THREE.MeshStandardMaterial({map:stripes()||null,color:0xffffff,roughness:.55,metalness:.4}),rubber=new THREE.MeshStandardMaterial({color:0x172029,roughness:.77,metalness:.18}),orange=new THREE.MeshStandardMaterial({color:0xbf5310,emissive:0xff7310,emissiveIntensity:.65,metalness:.3,roughness:.3});
 const wheel=new THREE.Group();wheel.name='PayloadMainWheel';wheel.position.set(0,.99,.10);root.add(wheel);cyl('WheelCarcass',.91,.92,[0,0,0],rubber,wheel).rotation.z=Math.PI/2;
 for(const s of [-1,1]){mesh('WheelRim'+s,new THREE.TorusGeometry(.73,.075,10,40),m.metal,wheel,[s*.48,0,0]).rotation.y=Math.PI/2;cyl('WheelHub'+s,.52,.09,[s*.53,0,0],m.armor,wheel).rotation.z=Math.PI/2;cyl('Axle'+s,.20,.14,[s*.58,0,0],m.dark,wheel).rotation.z=Math.PI/2;}
 for(let i=0;i<28;i++){const a=i/28*Math.PI*2,p=box('BroadTread'+i,1.04,.09,.20,[0,Math.cos(a)*.96,Math.sin(a)*.96],rubber,wheel);p.rotation.x=-a;box('TreadCenterGroove'+i,.035,.008,.19,[0,.055,0],m.dark,p);}
 cyl('InnerReactor',.63,1.25,[0,2.37,-.04],m.dark);cyl('ReactorGlow',.66,.41,[0,2.83,-.04],orange);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;box('ReactorCage'+i,.065,.53,.075,[Math.sin(a)*.69,2.83,-.04+Math.cos(a)*.69],m.dark);}
 for(const y of [2.57,3.07]){cyl('CageArmorRing'+y,.76,.14,[0,y,-.04]);mesh('CageSilverBand'+y,new THREE.TorusGeometry(.77,.025,6,48),m.metal,body,[0,y+.02,-.04]).rotation.x=Math.PI/2;}
 cyl('TopVent',.57,.12,[0,3.20,-.04],m.dark);for(let i=0;i<8;i++)box('VentFin'+i,.045,.055,.70,[-.30+i*.085,3.28,-.04],m.metal);
 box('AxleBackbone',1.12,.86,.52,[0,1.9,-.2],m.dark);for(const s of [-1,1]){plate('WheelSideCowl'+s,[[-.3,-.6],[.3,-.65],[.58,-.05],[.38,.60],[-.23,.70],[-.45,.15]],.24,[s*.63,1.55,.10]).rotation.y=s*Math.PI/2;
  pipe('TopHandle'+s,[[s*.32,3.12,-.42],[s*.50,3.55,-.39],[s*.68,3.40,.16],[s*.61,3.12,.28]],.055,m.dark);
  plate('HazardShoulder'+s,[[-.40,-.23],[.39,-.22],[.45,.14],[.23,.37],[-.29,.33]],.16,[s*.70,2.40,.46],stripe);
 }
 plate('FrontCreamPlate',[[-.36,-.40],[.35,-.40],[.43,.28],[.25,.43],[-.28,.43],[-.44,.25]],.14,[0,2.38,.72],cream);for(const s of [-1,1])for(const y of [2.1,2.66])bolt('FrontBolt'+s+y,s*.29,y,.81);
 plate('WarningTriangleFrame',[[-.24,.13],[.24,.13],[0,-.23]],.09,[0,2.35,.85],m.dark);plate('WarningTriangle',[[-.16,.08],[.16,.08],[0,-.15]],.03,[0,2.35,.92],m.glow);for(let i=0;i<3;i++)box('FrontVent'+i,.22,.025,.025,[0,2.72+i*.065,.83],m.dark);
 const pods=[];for(const s of [-1,1]){const rack=new THREE.Group();rack.position.set(s*1.05,2.1,.05);body.add(rack);box('PodRackBack'+s,.64,1.50,.48,[0,0,0],m.dark,rack);for(const x of [-.33,.33])box('PodFrame'+s+x,.09,1.68,.64,[x,0,.05],m.armor,rack);for(const y of [-.82,.82])box('PodEndCap'+s+y,.68,.14,.68,[0,y,.04],cream,rack);
  for(let j=0;j<3;j++){const pod=new THREE.Group();pod.position.set(0,.54-j*.54,.18);rack.add(pod);box('ChargeHousing'+s+j,.49,.43,.51,[0,0,0],orange,pod);for(const x of [-.22,.22])for(const y of [-.18,.18])box('ChargeCorner'+s+j+x+y,.10,.10,.54,[x,y,0],m.dark,pod);box('ChargeStripe'+s+j,.29,.18,.018,[0,0,.27],stripe,pod);pods.push(pod);}
  box('SideRamShoulder'+s,.45,.36,.46,[s*1.15,1.1,-.09]);pipe('SilverOutrigger'+s,[[s*.62,.83,-.18],[s*1.15,.59,-.23],[s*1.60,.22,.10]],.095,m.metal);box('StabilizerFoot'+s,.84,.15,.61,[s*1.65,.12,.08],m.dark);plate('FootHazard'+s,[[-.35,-.07],[.35,-.07],[.26,.16],[-.17,.29]],.36,[s*1.58,.20,.20],stripe);cyl('OutriggerPivot'+s,.17,.16,[s*1.04,.61,-.15],m.metal).rotation.z=Math.PI/2;
 }
 function update(e={},time=0){const moving=e.state==='chase'||e.state==='strike'&&e.attackKind==='bash',wind=e.state==='windup',dead=e.state==='dead';root.scale.setScalar(1);root.rotation.x=0;root.rotation.z=0;body.position.y=moving?Math.sin(e.phase||0)*.025:Math.sin(time*1.4)*.008;body.rotation.x=wind?-.055:e.state==='recover'?.06:0;body.rotation.z=moving?Math.sin((e.phase||0)*.4)*.035:0;if(moving)wheel.rotation.x=-(e.phase||0)*.6;for(let i=0;i<pods.length;i++)pods[i].position.z=.18+(wind&&e.attackKind==='fragments'&&((e.timer/e.windup>.2&&e.timer/e.windup<.35)||(e.timer/e.windup>.6&&e.timer/e.windup<.75))?.14:0);orange.emissiveIntensity=e.state==='recover'?.95:wind?.55+.25*Math.sin(time*10):.5;m.armor.emissive.setHex(e.flash>0?0xffb56a:0);m.armor.emissiveIntensity=e.flash>0?.45:0;if(dead){const t=Math.min(1,(e.deathTime||0)/1.3);root.rotation.z=t*.64;root.position.y=-t*.38;orange.emissiveIntensity=.08;}}
 update();return {root,body,parts,materials:m,update,dispose(){cream.dispose();stripe.dispose();rubber.dispose();orange.dispose();}};
}
