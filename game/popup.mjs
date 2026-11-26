import {fastenerDecal} from './enemy-surface-detail.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {enemyMaterials} from './rootkit.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
let faceTexture;
function displayTexture(){if(faceTexture||typeof document==='undefined')return faceTexture;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');if(!g?.fillRect)return undefined;g.fillStyle='#140d20';g.fillRect(0,0,256,256);g.fillStyle='#ff2ed9';g.shadowColor='#ff15d1';g.shadowBlur=0;for(const s of [-1,1])for(let i=0;i<8;i++){const x=128+s*(25+i*8),y=91-i*5;g.fillRect(x-4,y,9,9);}for(let i=0;i<19;i++){const x=57+i*8,y=149+Math.round(Math.sin(i/18*Math.PI)*29/7)*7;g.fillRect(x,y,9,9);}g.shadowBlur=0;g.globalAlpha=.12;g.fillStyle='#000';for(let y=0;y<256;y+=4)g.fillRect(0,y,256,1);faceTexture=new THREE.CanvasTexture(c);faceTexture.colorSpace=THREE.SRGBColorSpace;return faceTexture;}
export function createPopup(){
 const base=enemyMaterials(),m={...base,armor:finishEnemyArmor(base.armor.clone()),glow:new THREE.MeshBasicMaterial({color:0xff3ddb,toneMapped:false})},root=new THREE.Group(),body=new THREE.Group(),parts={},wings=[];root.name='Popup_HoverIntruder';root.add(body);body.position.y=1.65;
 const yellow=new THREE.MeshBasicMaterial({color:0xffcc31,toneMapped:false}),faceMaterial=new THREE.MeshBasicMaterial({map:displayTexture()||null,color:0xffffff,toneMapped:false}),exhaustMaterial=new THREE.MeshBasicMaterial({color:0xc76eff,transparent:true,opacity:.35,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending});
 function mesh(name,g,mat=m.armor,parent=body,pos=[0,0,0]){const p=new THREE.Mesh(g,mat);p.name=name;p.position.set(...pos);p.castShadow=p.receiveShadow=!mat.isMeshBasicMaterial;parent.add(p);parts[name]=p;return p;}
 function box(name,w,h,d,pos,mat=m.armor,parent=body){return mesh(name,new RoundedBoxGeometry(w,h,d,3,Math.min(.045,w/4,h/4,d/4)),mat,parent,pos);}
 function plate(name,points,depth,pos,mat=m.armor,parent=body,hole=null){const shape=new THREE.Shape();points.forEach(([x,y],i)=>(i?shape.lineTo:shape.moveTo).call(shape,x,y));shape.closePath();if(hole){const inner=new THREE.Path();hole.forEach(([x,y],i)=>(i?inner.lineTo:inner.moveTo).call(inner,x,y));inner.closePath();shape.holes.push(inner);}const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:2,steps:1});g.translate(0,0,-depth/2);const p=mesh(name,g,mat,parent,pos);if(mat===m.armor)p.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,35),new THREE.LineBasicMaterial({color:0xb4a391,transparent:true,opacity:.28})));return p;}
 function pin(name,x,y,z,parent=body){const p=fastenerDecal(name,[x,y,z+.004]);parent.add(p);parts[name]=parts[name+'Socket']=p;}
 box('RearChassis',1.25,.94,.74,[0,.04,-.11],m.dark);
 const outline=[[-.79,.51],[.72,.51],[.84,.34],[.65,-.60],[-.55,-.60],[-.85,.30]];
 plate('CRTArmoredFrame',outline,.34,[0,0,.55],m.armor,body,[[-.60,-.37],[.60,-.37],[.65,.34],[-.65,.34]]);plate('InnerMonitorGasket',[[-.69,-.43],[.68,-.43],[.72,.41],[-.72,.41]],.065,[0,0,.65],m.dark,body,[[-.55,-.32],[.55,-.32],[.60,.30],[-.60,.30]]);plate('ScreenRecess',[[-.64,.34],[.63,.34],[.49,-.35],[-.49,-.35]],.08,[0,.04,.50],m.dark);
 const glass=new THREE.PlaneGeometry(1.10,.67,20,12),p=glass.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-.02*(p.getX(i)/.55)**2);glass.computeVertexNormals();mesh('AngryPixelDisplay',glass,faceMaterial,body,[0,.025,.61]);
 for(const s of [-1,1]){pin('FaceFastenerTop'+s,s*.68,.35,.765);pin('FaceFastenerBottom'+s,s*.53,-.44,.765);box('CheekMagentaStrip'+s,.06,.23,.035,[s*.67,-.20,.755],m.glow);box('AmberStatus'+s,.12,.065,.035,[s*.49,-.48,.755],yellow);}
 box('LowerVent',.34,.17,.05,[0,-.49,.755],m.dark);for(let i=0;i<3;i++)box('VentSlat'+i,.29-i*.045,.018,.018,[0,-.435-i*.045,.79],m.metal);
 for(let i=0;i<4;i++)box('TopAlertBar'+i,.06,.07,.025,[-.26+i*.085,.44,.765],m.glow);
 // Suspended yellow reactor, shielded by transverse steel retaining rings.
 const reactor=mesh('YellowCapacitor',new THREE.CylinderGeometry(.20,.20,.94,32),yellow,body,[0,.75,-.06]);reactor.rotation.z=Math.PI/2;
 for(const x of [-.31,.31]){const ring=mesh('ReactorClamp'+x,new THREE.TorusGeometry(.245,.065,8,28),m.dark,body,[x,.75,-.06]);ring.rotation.y=Math.PI/2;}
 for(const s of [-1,1]){plate('ReactorGuard'+s,[[s*.70,.36],[s*.67,.92],[s*.48,1.01],[s*.38,.79],[s*.43,.41]],.25,[0,0,-.06]);box('ReactorHazard'+s,.09,.16,.03,[s*.53,.78,.09],yellow).rotation.z=-s*.35;}
 box('ReactorBed',.65,.12,.57,[0,.49,-.08],m.dark);
 for(const s of [-1,1]){const pivot=new THREE.Group();pivot.name=(s<0?'Left':'Right')+'PopupHinge';pivot.position.set(s*.78,.07,.05);body.add(pivot);
  for(const y of [-.22,.04,.28]){const hinge=mesh('WingHinge'+s+'_'+y,new THREE.CylinderGeometry(.067,.067,.17,16),m.metal,pivot,[0,y,0]);hinge.position.z=.13;}
  box('WingMechanicalLink'+s,.23,.15,.17,[s*.11,.02,.13],m.dark,pivot);plate('WingArmor'+s,[[s*.08,.32],[s*.73,.27],[s*.76,-.29],[s*.09,-.34]],.13,[s*.12,0,.15],m.armor,pivot);
  box('PinkEmitterPanel'+s,.53,.39,.024,[s*.53,-.015,.276],m.glow,pivot);box('WingTrace'+s,.46,.025,.025,[s*.52,.255,.24],m.glow,pivot);
  for(let j=0;j<3;j++)box('WingLED'+s+'_'+j,.045,.055,.025,[s*(.34+j*.07),.255,.26],m.glow,pivot);
  for(const y of [-.22,.24])pin('WingFastener'+s+'_'+y,s*.78,y,.27,pivot);wings.push({pivot,s});
  const thruster=new THREE.Group();thruster.name='HoverThruster'+s;thruster.position.set(s*.46,-.63,-.03);body.add(thruster);const motor=mesh('ThrusterHousing'+s,new THREE.CylinderGeometry(.17,.13,.25,24),m.dark,thruster);motor.rotation.z=s*.18;
  mesh('ThrusterCollar'+s,new THREE.CylinderGeometry(.18,.18,.065,24),m.metal,thruster,[0,-.08,0]);mesh('ThrusterGlow'+s,new THREE.SphereGeometry(.115,20,12),m.glow,thruster,[0,-.16,0]).scale.y=.45;mesh('HoverExhaust'+s,new THREE.ConeGeometry(.10,.30,20),exhaustMaterial,thruster,[0,-.29,0]).rotation.z=Math.PI;
 }
 root.userData.kind='popup';root.userData.reference='popup-reference.png';
 function update(e={},time=0){const dead=e.state==='dead',warn=e.state==='windup',fire=e.state==='strike',charge=warn?Math.min(1,e.timer/(e.windup||1.05)):0;root.scale.setScalar(1);body.position.y=1.65+Math.sin(time*3+(e.id||0))*.09-charge*.05;body.rotation.set(warn?-.06:.015*Math.sin(time*2),0,e.state==='chase'?Math.sin(e.phase||0)*.045:0);
  for(const {pivot,s}of wings)pivot.rotation.y=s*(.08+charge*.18+(fire?-.13:Math.sin(time*2+s)*.025));m.armor.emissive.setHex(e.flash>0?0xffacff:0);m.armor.emissiveIntensity=e.flash>0?.5:0;m.glow.color.setHex(fire?0xf261dc:warn?0xe841cf:0xb824aa);yellow.color.setRGB(1,.60+charge*.24,.04);faceMaterial.color.setHex(fire?0xffffff:0xffdcff);exhaustMaterial.opacity=.28+Math.sin(time*16)*.07;
  if(dead){const t=Math.min(1,(e.deathTime||0)/.85);body.position.y=1.65-t*1.02;body.rotation.z=t*.12;body.rotation.x=t*.18;m.glow.color.setHex(t>.7?0x251025:0x6b235c);yellow.color.setHex(0x3e3016);faceMaterial.color.setScalar(Math.max(.06,1-t));exhaustMaterial.opacity=0;}
 }
 update();return {root,body,wings,parts,materials:m,update,dispose(){yellow.dispose();faceMaterial.dispose();exhaustMaterial.dispose();}};
}
