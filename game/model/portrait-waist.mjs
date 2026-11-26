import * as THREE from 'three';
import {addPart,sculptedVolume} from './portrait-geometry.mjs';

export function installConnectedWaist(rig){
 const {torso,legs}=rig.bones,root=new THREE.Group();root.name='ConnectedWaistAndHipFrame';torso.add(root);
 const material=new THREE.MeshStandardMaterial({color:0x131a24,metalness:.32,roughness:.47}),detail=new THREE.MeshStandardMaterial({color:0x27313e,metalness:.45,roughness:.42});
 const outline=[[432,591],[592,591],[613,628],[623,669],[610,701],[580,722],[545,741],[479,741],[444,722],[414,701],[401,669],[411,628]];
 const bridge=sculptedVolume('ConnectedWaistPelvicCore',outline,root,material,{front:.083,back:-.120,bulge:.020,backBulge:.012,bevel:.035});bridge.userData.referenceSurface=false;
 const grain=rig.neckArmor.seal.material.normalMap;material.normalMap=grain;material.normalScale=new THREE.Vector2(.25,.25);
 function link(name,a,b,radius,mat=material){const direction=b.clone().sub(a),part=addPart(name,new THREE.CylinderGeometry(radius,radius,direction.length(),40),mat,root,a.clone().lerp(b,.5).toArray());part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return part;}
 const hubs={};
 for(const [side,leg]of Object.entries(legs)){
  const sign=side==='left'?-1:1,hip=leg.hip.position.clone();
  link(side+'WaistToHipRail',new THREE.Vector3(sign*.125,.99,-.018),hip,.032,detail);
  const hub=addPart(side+'FixedPelvicHipSocket',new THREE.CylinderGeometry(.096,.096,.076,56),material,root,hip.toArray());hub.rotation.z=Math.PI/2;hubs[side]=hub;
 }
 link('PelvicCrossAxle',legs.left.hip.position.clone(),legs.right.hip.position.clone(),.060);
 for(const mesh of torso.children)if(mesh.isMesh&&/^Portrait(SegmentedWaist|WaistFlexPlate|WaistSideRail)/.test(mesh.name)){mesh.material=mesh.name==='PortraitWaistFlexPlate'?detail:material;mesh.userData.referenceSurface=false;}
 for(const [y,width]of [[.950,.125],[.910,.140],[.870,.155]]){
  const points=Array.from({length:25},(_,i)=>{const t=i/12-1;return new THREE.Vector3(t*width,y+.006*t*t,.110-.021*t*t);});
  addPart('WaistFlexibleSegmentSeam',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.0022,8,false),detail,root);
 }
 for(const mesh of [bridge,...torso.children.filter(mesh=>mesh.isMesh&&(mesh.material===material||mesh.material===detail))]){const p=mesh.geometry.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)*25,p.getY(i)*25);mesh.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
 return {root,bridge,hubs,outline};
}
