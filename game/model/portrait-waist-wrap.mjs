import * as THREE from 'three';
import {addPart} from './portrait-geometry.mjs';

// Four closed armor rings continue the midriff around the sides and back.
// Their front faces remain beneath the existing white abdominal armor.
export function installWaistWrap(torso,material){
 const root=new THREE.Group();root.name='PortraitContinuousWaistWrap';torso.add(root);
 const profile={top:1.186,bottom:.900,topRadiusX:.211,bottomRadiusX:.200,topRadiusZ:.124,bottomRadiusZ:.116,thickness:.012,seam:.002};
 const radiusAt=y=>{const t=THREE.MathUtils.clamp((y-profile.bottom)/(profile.top-profile.bottom),0,1);return {x:THREE.MathUtils.lerp(profile.bottomRadiusX,profile.topRadiusX,t),z:THREE.MathUtils.lerp(profile.bottomRadiusZ,profile.topRadiusZ,t)};};
 const plates=[],rows=12,cols=128,stride=cols+1,count=(rows+1)*stride,height=(profile.top-profile.bottom-profile.seam*3)/4;let backing;
 for(let plate=-1;plate<4;plate++){
  const recessed=plate<0,high=recessed?profile.top-.002:profile.top-plate*(height+profile.seam),low=recessed?profile.bottom+.002:high-height,positions=[],uv=[],indices=[];
  for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
   const v=.5-.5*Math.cos(Math.PI*row/rows),y=THREE.MathUtils.lerp(low,high,v),angle=col/cols*Math.PI*2,r=radiusAt(y),edge=Math.min(v,1-v),bevel=.003*(1-THREE.MathUtils.smoothstep(edge,0,.14)),offset=(layer?-profile.thickness+bevel:.0012*Math.sin(Math.PI*v)-bevel)-(recessed?.008:0);
   positions.push((r.x+offset)*Math.sin(angle),y,(r.z+offset)*Math.cos(angle));uv.push(col/cols*8,(y-profile.bottom)*28);
  }
  for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const a=layer*count+row*stride+col,b=a+stride;indices.push(...(layer?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
  }
  for(const row of [0,rows])for(let col=0;col<cols;col++){
   const a=row*stride+col,b=a+count;indices.push(...(row?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
  }
  // Close the angular seam explicitly so every plate is a watertight solid.
  for(let row=0;row<rows;row++)for(const col of [0,cols]){
   const a=row*stride+col,b=a+stride,c=a+count,d=b+count;indices.push(...(col?[a,c,b,b,c,d]:[a,b,c,b,d,c]));
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const n=geometry.attributes.normal;
  for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++){
   const a=layer*count+row*stride,b=a+cols,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
  }
  geometry.computeBoundingSphere();const mesh=addPart(recessed?'PortraitWaistWrapBacking':'PortraitWaistWrapPlate_'+plate,geometry,material,root);mesh.userData.referenceSurface=false;mesh.userData.waistInterval={low,high};if(recessed)backing=mesh;else plates.push(mesh);
 }
 root.userData.referenceSurface=false;return {root,plates,backing,profile,radiusAt};
}
