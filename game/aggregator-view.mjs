import {cyberHeight} from './cyber-data.mjs';
import {aggregatorStats} from './aggregator-upgrades.mjs';
import {ivoryPanelFinish,fastenerDecal} from './enemy-surface-detail.mjs';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
export function createAggregatorView(scene){
 const root=new THREE.Group();root.name='Aggregator_CollectionCompanion';scene.add(root);
 const white=new THREE.MeshStandardMaterial({color:0xe2e5de,metalness:.48,roughness:.32}),dark=new THREE.MeshStandardMaterial({color:0x27333f,metalness:.68,roughness:.38}),rubber=new THREE.MeshStandardMaterial({color:0x111b23,roughness:.88}),steel=new THREE.MeshStandardMaterial({color:0x8295a3,metalness:.85,roughness:.27}),glass=new THREE.MeshStandardMaterial({color:0x0c1d30,metalness:.62,roughness:.14}),blue=new THREE.MeshStandardMaterial({color:0x39dbef,emissive:0x19c9df,emissiveIntensity:1.3,roughness:.24});
 ivoryPanelFinish(white);ivoryPanelFinish(dark);
 function add(name,g,m,x=0,y=0,z=0){const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
 const bevel=(x,y,z,r=.025)=>new RoundedBoxGeometry(x,y,z,3,r);
 add('ArmoredBumper',new THREE.CylinderGeometry(.405,.43,.16,48),dark,0,.19);
 add('Undercarriage',new THREE.CylinderGeometry(.37,.35,.08,40),rubber,0,.09);
 const profile=[[.235,.33],[.25,.39],[.30,.395],[.37,.32],[.385,.27]].map(([x,y])=>new THREE.Vector2(x,y));
 for(let i=0;i<8;i++){const shell=add('IvoryArmorPetal_'+i,new THREE.LatheGeometry(profile,12,i*Math.PI/4+.012,Math.PI/4-.024),white);shell.userData.armorPanel=true;}
 add('SensorDome',new THREE.SphereGeometry(.255,40,24,0,Math.PI*2,0,Math.PI*.52),glass,0,.36);
 for(const side of [-1,1]){
  const bracket=add('RetainingBracket_'+side,bevel(.135,.205,.30),dark,side*.285,.405,-.015);bracket.rotation.z=side*.10;
  add('BracketInset_'+side,bevel(.085,.012,.20,.006),steel,side*.285,.515,-.015);
  add('StatusDiode_'+side,new THREE.SphereGeometry(.014,12,8),blue,side*.285,.526,.04);
  add('CyanOptic_'+side,new THREE.SphereGeometry(.032,16,12),blue,side*.10,.445,.216);
  const wheel=add('DriveWheel_'+side,new THREE.CylinderGeometry(.105,.105,.08,20),rubber,side*.30,.105,0);wheel.rotation.z=Math.PI/2;
  const hub=add('WheelHub_'+side,new THREE.CylinderGeometry(.052,.052,.087,20),steel,side*.30,.105,0);hub.rotation.z=Math.PI/2;
  const screw=fastenerDecal('BracketFastener_'+side,[side*.285,.525,-.09],'y',.028);if(screw)root.add(screw);
 }
 add('RecessedIntake',bevel(.29,.085,.04,.016),rubber,0,.19,.407);
 for(let i=0;i<3;i++)add('IntakeLouver_'+i,bevel(.235,.009,.024,.004),steel,0,.166+i*.022,.431);
 const light=add('ContinuousCollectionTrim',new THREE.TorusGeometry(.406,.009,8,64),blue,0,.115);light.rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const angle=i/12*Math.PI*2;const seam=add('BumperEdgeHardware_'+i,bevel(.018,.026,.012,.004),steel,Math.sin(angle)*.412,.20,Math.cos(angle)*.412);seam.rotation.y=angle;}
 const healthMaterial=new THREE.MeshBasicMaterial({color:0x46dbea,transparent:true,opacity:.20,depthWrite:false}),health=add('IntegrityFootprint',new THREE.RingGeometry(.45,.458,48),healthMaterial,0,.025);health.rotation.x=-Math.PI/2;
 let last=null;
 return {root,update(agent,prefs,time){root.visible=agent.visible;if(!agent.visible){last=null;return;}const x=agent.x,z=agent.z;if(last&&Math.hypot(x-last.x,z-last.z)>.001){const yaw=Math.atan2(x-last.x,z-last.z),delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));root.rotation.y+=delta*.18;}last={x,z};root.position.set(x,(agent.home?0:cyberHeight(x,z))+.006*Math.sin(time*4),z);healthMaterial.opacity=.12+.18*Math.max(0,prefs.aggregator.hp/aggregatorStats(prefs.aggregator).maxHP);},dispose(){root.traverse(o=>o.geometry?.dispose());for(const m of [white,dark,rubber,steel,glass,blue,healthMaterial])m.dispose();scene.remove(root);}};
}
