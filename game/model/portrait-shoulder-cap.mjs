import * as THREE from 'three';

// A thin hood facing outward along the shoulder's x axis. The traced front
// outline defines each horizontal slice; the skin wraps from front to side
// to back and leaves its torso-facing opening hollow.
export function formShoulderGuard(cap, {
  thickness=.008,
  peak=.100,
  rows=64,
  columns=96,
  rimSegments=8,
  rimRoll=.002,
  hardware=[],
}={}) {
  const curve=cap.userData.curve,centre=cap.userData.centre.clone();
  const sign=centre.x<0?-1:1,stride=columns+1;
  const boundary=Array.from({length:768},(_,i)=>curve.getPoint(i/768));
  const top=boundary.reduce((a,b)=>b.y>a.y?b:a),bottom=boundary.reduce((a,b)=>b.y<a.y?b:a);
  function section(y){
    const hits=[];
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i],b=boundary[(i+1)%boundary.length];
      if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))hits.push(sign*THREE.MathUtils.lerp(a.x,b.x,(y-a.y)/(b.y-a.y)));
    }
    if(!hits.length){const p=Math.abs(y-top.y)<Math.abs(y-bottom.y)?top:bottom;return {inner:sign*p.x,outer:sign*p.x};}
    return {inner:Math.min(...hits),outer:Math.max(...hits)};
  }
  const positions=[top.x,top.y,0,bottom.x,bottom.y,0],frontIndices=[];
  const rowIndex=(row,col)=>2+(row-1)*stride+col;
  for(let row=1;row<rows;row++){
    const v=row/rows,y=THREE.MathUtils.lerp(top.y,bottom.y,v),s=section(y);
    const depth=peak*Math.sqrt(4*v*(1-v));
    for(let col=0;col<=columns;col++){
      const angle=-Math.PI/2+Math.PI*col/columns;
      positions.push(sign*(s.inner+(s.outer-s.inner)*Math.cos(angle)),y,depth*Math.sin(angle));
    }
  }
  const count=positions.length/3;
  for(let col=0;col<columns;col++)frontIndices.push(0,rowIndex(1,col),rowIndex(1,col+1));
  for(let row=1;row<rows-1;row++)for(let col=0;col<columns;col++){
    const a=rowIndex(row,col),b=rowIndex(row+1,col);
    frontIndices.push(a,b,a+1,a+1,b,b+1);
  }
  for(let col=0;col<columns;col++)frontIndices.push(rowIndex(rows-1,col),1,rowIndex(rows-1,col+1));
  // Reflecting the traced contour changes winding; set the outward side from
  // a center polygon instead of assuming either source outline order.
  const probe=rowIndex(Math.floor(rows/2),Math.floor(columns/2)),a=new THREE.Vector3(...positions.slice(probe*3,probe*3+3)),b=new THREE.Vector3(...positions.slice((probe+stride)*3,(probe+stride)*3+3)),c=new THREE.Vector3(...positions.slice((probe+1)*3,(probe+1)*3+3));
  if(b.sub(a).cross(c.sub(a)).x*sign<0)for(let i=0;i<frontIndices.length;i+=3)[frontIndices[i+1],frontIndices[i+2]]=[frontIndices[i+2],frontIndices[i+1]];
  const front=new THREE.BufferGeometry();front.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));front.setIndex(frontIndices);front.computeVertexNormals();
  const skinNormals=front.attributes.normal;
  for(let i=0;i<count;i++)positions.push(positions[i*3]-thickness*skinNormals.getX(i),positions[i*3+1]-thickness*skinNormals.getY(i),positions[i*3+2]-thickness*skinNormals.getZ(i));
  const indices=[...frontIndices];
  for(let i=0;i<frontIndices.length;i+=3)indices.push(frontIndices[i]+count,frontIndices[i+2]+count,frontIndices[i+1]+count);
  const edge=[0];for(let row=1;row<rows;row++)edge.push(rowIndex(row,0));edge.push(1);for(let row=rows-1;row>0;row--)edge.push(rowIndex(row,columns));
  const rings=[edge];
  for(let ring=1;ring<rimSegments;ring++){
    const angle=ring/rimSegments*Math.PI,offset=thickness*.5*(1-Math.cos(angle)),ringIndices=[];
    for(const i of edge){
      const normal=new THREE.Vector3().fromBufferAttribute(skinNormals,i),roll=new THREE.Vector3(-sign,0,0).addScaledVector(normal,sign*normal.x).normalize();
      ringIndices.push(positions.length/3);
      positions.push(positions[i*3]-normal.x*offset+roll.x*rimRoll*Math.sin(angle),positions[i*3+1]-normal.y*offset+roll.y*rimRoll*Math.sin(angle),positions[i*3+2]-normal.z*offset+roll.z*rimRoll*Math.sin(angle));
    }
    rings.push(ringIndices);
  }
  rings.push(edge.map(i=>i+count));
  // Determine the edge orientation from the outer patch, so the rounded
  // return joins it with opposite directed edges and a closed material wall.
  const directed=new Set();for(let i=0;i<frontIndices.length;i+=3)for(let k=0;k<3;k++)directed.add(frontIndices[i+k]+','+frontIndices[i+(k+1)%3]);
  const reverse=directed.has(edge[0]+','+edge[1]);
  for(let ring=0;ring<rings.length-1;ring++)for(let col=0;col<edge.length;col++){
    const next=(col+1)%edge.length,a=rings[ring][col],b=rings[ring+1][col],c=rings[ring][next],d=rings[ring+1][next];
    indices.push(...(reverse?[a,b,c,c,b,d]:[a,c,b,c,d,b]));
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  cap.geometry=geometry;
  const samples=[];
  for(let layer=0;layer<2;layer++){samples.push(layer*count,layer*count+1);for(let row=4;row<rows;row+=8)for(let col=0;col<=columns;col+=8)samples.push(layer*count+rowIndex(row,col));}
  Object.assign(cap.userData,{referenceSurface:false,formedGuard:true,openUnderside:true,wallThickness:thickness,guardRows:rows,guardColumns:columns,guardRimSegments:rimSegments,guardRimRoll:rimRoll,guardAxis:'x',volumeCount:count,armorSampleIndices:samples,front:peak,bulge:0});
  cap.userData.depthAt=(x,y,frontFace=true)=>{
    const s=section(y),v=THREE.MathUtils.clamp((top.y-y)/(top.y-bottom.y),0,1),u=THREE.MathUtils.clamp((x*sign-s.inner)/Math.max(1e-6,s.outer-s.inner),0,1);
    return (frontFace?1:-1)*peak*Math.sqrt(4*v*(1-v))*Math.sqrt(Math.max(0,1-u*u));
  };
  if(hardware.length){
    cap.updateWorldMatrix(true,false);for(const mesh of hardware)mesh.updateWorldMatrix(true,false);
    const raycaster=new THREE.Raycaster(),direction=new THREE.Vector3(-sign,0,0).transformDirection(cap.matrixWorld),origin=new THREE.Vector3();let minimum=Infinity,tested=0;
    function audit(i){const p=new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,i);origin.set(sign*1,p.y,p.z).applyMatrix4(cap.matrixWorld);raycaster.set(origin,direction);const hit=raycaster.intersectObjects(hardware,false)[0];if(hit){minimum=Math.min(minimum,sign*(p.x-cap.worldToLocal(hit.point.clone()).x));tested++;}}
    for(let row=2;row<rows;row+=2)for(let col=0;col<=columns;col+=4)audit(count+rowIndex(row,col));
    for(const ring of rings.slice(1,-1))for(let col=0;col<edge.length;col+=4)audit(ring[col]);
    cap.userData.guardHardwareClearance={minimum,tested};
  }
  front.dispose();return cap;
}
