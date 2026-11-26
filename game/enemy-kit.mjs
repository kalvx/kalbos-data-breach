import {fastenerDecal} from './enemy-surface-detail.mjs';
import * as THREE from 'three';import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';import {enemyMaterials} from './rootkit.mjs';import {finishEnemyArmor} from './armor-wear.mjs';
export function enemyKit(name,color,{white=false}={}){
 const shared=enemyMaterials(),armor=white?finishEnemyArmor(new THREE.MeshStandardMaterial({color:0xcac8bb,metalness:.43,roughness:.43})):finishEnemyArmor(shared.armor.clone()),glow=new THREE.MeshBasicMaterial({color,toneMapped:false}),root=new THREE.Group(),body=new THREE.Group(),parts={};root.name=name;root.add(body);const m={...shared,armor,glow};
 function mesh(name,g,mat=armor,parent=body,pos=[0,0,0]){const p=new THREE.Mesh(g,mat);p.name=name;p.position.set(...pos);p.castShadow=p.receiveShadow=!mat.isMeshBasicMaterial;parent.add(p);parts[name]=p;return p;}
 function box(name,w,h,d,pos,mat=armor,parent=body){return mesh(name,new RoundedBoxGeometry(w,h,d,2,Math.min(.03,w/4,h/4,d/4)),mat,parent,pos);}
 function plate(name,points,depth,pos,mat=armor,parent=body){const shape=new THREE.Shape();points.forEach(([x,y],i)=>(i?shape.lineTo:shape.moveTo).call(shape,x,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:1,steps:1});g.translate(0,0,-depth/2);const p=mesh(name,g,mat,parent,pos);p.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,30),new THREE.LineBasicMaterial({color:0xc9b69e,transparent:true,opacity:.25})));return p;}
 function cyl(name,r,h,pos,mat=m.metal,parent=body,r2=r){return mesh(name,new THREE.CylinderGeometry(r,r2,h,20),mat,parent,pos);}
 function pipe(name,points,r=.035,mat=m.dark,parent=body){return mesh(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),16,r,8,false),mat,parent);}
 function bolt(name,x,y,z,parent=body){const p=fastenerDecal(name,[x,y,z+.006]);parent.add(p);parts[name]=parts[name+'Socket']=p;}
 function fit(p,a,b){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);p.position.copy(av).add(bv).multiplyScalar(.5);p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());p.scale.y=d.length();}
 return {root,body,parts,m,mesh,box,plate,cyl,pipe,bolt,fit};
}
