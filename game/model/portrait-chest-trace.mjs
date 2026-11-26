import * as THREE from 'three';
import {addPart} from './portrait-geometry.mjs';

// Pixel nodes from the user's 912 x 198 junction close-up. Keep the shallow
// middle arc separate from the straight, folded corner blocks.
export const CHEST_JUNCTION_TRACE={
 width:912,height:198,
 top:[[154,55],[215,48],[319,40],[456,35],[621,42],[715,49],[777,55]],
 bottom:[[194,109],[220,86],[319,71],[456,64],[622,72],[710,88],[737,109]],
 left:[[89,103],[154,55],[194,109],[120,147]],
 right:[[777,55],[833,102],[799,144],[737,109]],
};

export function registerChestJunction(abdominalOutline){
 const xs=abdominalOutline.map(p=>p[0]),ys=abdominalOutline.map(p=>p[1]),scale=(Math.max(...xs)-Math.min(...xs))/500/(737-194),originY=2.21-Math.min(...ys)/500;
 const point=([x,y])=>new THREE.Vector3((x-465.5)*scale,originY+(64-y)*scale,0);
 const pixels=p=>{const v=point(p);return [512+v.x*500,(2.21-v.y)*500];};
 return {scale,originY,point,pixels,top:CHEST_JUNCTION_TRACE.top.map(pixels),leftTip:pixels([89,103]),rightTip:pixels([833,102])};
}

export function installTracedChestJunction(parent,chest,abdomen,trace){
 const material=new THREE.MeshPhysicalMaterial({color:0x354256,metalness:.32,roughness:.37,clearcoat:.15,clearcoatRoughness:.30});
 const cornerMaterial=material.clone();cornerMaterial.color.setHex(0x303740);
 const upper=new THREE.CatmullRomCurve3(CHEST_JUNCTION_TRACE.top.map(trace.point),false,'centripetal'),lower=new THREE.CatmullRomCurve3(CHEST_JUNCTION_TRACE.bottom.map(trace.point),false,'centripetal');
 const rows=10,columns=128,stride=columns+1,count=(rows+1)*stride,positions=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
  const r=row/rows,a=upper.getPoint(col/columns),b=lower.getPoint(col/columns),p=a.clone().lerp(b,r);
  // Tuck the lower return behind the white plate so its bevel cannot intersect
  // the trim and produce a broken highlight around the right corner.
  const front=chest.userData.depthAt(a.x,a.y)-.0015,back=abdomen.userData.depthAt(b.x,b.y)-.0015;
  positions.push(p.x,p.y,THREE.MathUtils.lerp(front,back,r)-layer*.028);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const a=layer*count+row*stride+col,b=a+stride;indices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
 }
 const boundary=[];for(let col=0;col<=columns;col++)boundary.push(col);for(let row=1;row<=rows;row++)boundary.push(row*stride+columns);for(let col=columns-1;col>=0;col--)boundary.push(rows*stride+col);for(let row=rows-1;row>0;row--)boundary.push(row*stride);
 for(let i=0;i<boundary.length;i++){const a=boundary[i],b=boundary[(i+1)%boundary.length];indices.push(a,a+count,b,b,a+count,b+count);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const band=addPart('ChestLowerTracedBand',geometry,material,parent);band.userData.referenceSurface=false;
 // A concealed return follows the real, slightly asymmetric stomach edge.
 // It closes the right join without changing the approved visible trace.
 const boundaryPoints=Array.from({length:512},(_,i)=>abdomen.userData.curve.getPoint(i/512));
 const topAt=x=>{let high=-Infinity;for(let i=0,j=boundaryPoints.length-1;i<boundaryPoints.length;j=i++){const a=boundaryPoints[j],b=boundaryPoints[i];if((a.x>x)===(b.x>x))continue;high=Math.max(high,THREE.MathUtils.lerp(a.y,b.y,(x-a.x)/(b.x-a.x)));}return high;};
 const gp=[],gi=[],gc=2*stride;
 for(let layer=0;layer<2;layer++)for(let row=0;row<2;row++)for(let col=0;col<=columns;col++){
  const p=lower.getPoint(col/columns),topY=topAt(p.x);p.y=row&&Number.isFinite(topY)?Math.min(p.y,topY)-.005:p.y+.001;
  gp.push(p.x,p.y,abdomen.userData.depthAt(p.x,p.y)-.003-layer*.020);
 }
 for(let col=0;col<columns;col++){const a=col,b=a+stride;gi.push(a,b,a+1,a+1,b,b+1,a+gc,a+1+gc,b+gc,a+1+gc,b+1+gc,b+gc);}
 const perimeter=[...Array.from({length:stride},(_,i)=>i),...Array.from({length:stride},(_,i)=>gc-1-i)];
 for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];gi.push(a,a+gc,b,b,a+gc,b+gc);}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gg.setIndex(gi);gg.computeVertexNormals();
 const gasket=addPart('ChestJunctionLowerReturn',gg,material,parent);gasket.userData.referenceSurface=false;gasket.castShadow=false;
 const corners=[];
 for(const [side,nodes]of [['Left',CHEST_JUNCTION_TRACE.left],['Right',CHEST_JUNCTION_TRACE.right]]){
  const points=nodes.map(trace.point),roundedCorners=points.map((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length],r=.003;return {p,entry:p.clone().lerp(a,r/p.distanceTo(a)),exit:p.clone().lerp(b,r/p.distanceTo(b))};}),shape=new THREE.Shape();
  shape.moveTo(roundedCorners.at(-1).exit.x,roundedCorners.at(-1).exit.y);for(const c of roundedCorners){shape.lineTo(c.entry.x,c.entry.y);shape.quadraticCurveTo(c.p.x,c.p.y,c.exit.x,c.exit.y);}shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.024,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.0008,bevelThickness:.0010,curveSegments:8}),p=g.attributes.position;
  const high=Math.max(...points.map(p=>p.y)),low=Math.min(...points.map(p=>p.y));
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),r=THREE.MathUtils.smoothstep(high-y,0,high-low),front=THREE.MathUtils.lerp(chest.userData.depthAt(x,y),abdomen.userData.depthAt(x,y),r)-.002;
   p.setZ(i,front-(.024-p.getZ(i)));
  }
  g.computeVertexNormals();const corner=addPart(side+'TracedChestCorner',g,cornerMaterial,parent);corner.userData.referenceSurface=false;corners.push(corner);
 }
 const seamMaterial=new THREE.MeshStandardMaterial({color:0x05080e,roughness:.65});
 for(const t of [.27,.74]){
  const a=upper.getPoint(t),b=lower.getPoint(t),points=Array.from({length:12},(_,i)=>{const r=i/11,p=a.clone().lerp(b,r);p.z=THREE.MathUtils.lerp(chest.userData.depthAt(a.x,a.y)-.001,abdomen.userData.depthAt(b.x,b.y)+.0015,r);return p;});
  addPart('ChestBandAssemblySeam',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,.0006,6,false),seamMaterial,parent);
 }
 return {band,corners,trace,gasket};
}
