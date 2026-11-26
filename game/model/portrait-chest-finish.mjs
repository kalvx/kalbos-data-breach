import * as THREE from 'three';

export function softPanelCurve(pixels,parent,radius=.006){
 parent.updateWorldMatrix(true,false);
 let points=pixels.map(([x,y])=>parent.worldToLocal(new THREE.Vector3((x-512)/500,2.21-y/500,0)));
 if(points.reduce((s,p,i)=>{const q=points[(i+1)%points.length];return s+p.x*q.y-q.x*p.y;},0)<0)points.reverse();
 const corners=points.map((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length],r=Math.min(radius,p.distanceTo(a)*.25,p.distanceTo(b)*.25);return {p,entry:p.clone().lerp(a,r/p.distanceTo(a)),exit:p.clone().lerp(b,r/p.distanceTo(b))};}),curve=new THREE.CurvePath();
 for(let i=0;i<corners.length;i++){const a=corners[(i+corners.length-1)%corners.length],b=corners[i];curve.add(new THREE.LineCurve3(a.exit,b.entry));curve.add(new THREE.QuadraticBezierCurve3(b.entry,b.p,b.exit));}
 return curve;
}
export function fitCollarRim(geometry,chest){
 const p=geometry.attributes.position;
 for(let row=0;row<8;row++)for(let col=0;col<=96;col++){
  const i=row*97+col,r=row/7,x=p.getX(i),y=p.getY(i)-.006*(1-r)**2;
  p.setY(i,y);
  // Fit every radial row to its own chest sample. Sampling only the outside
  // row lifted the shoulder ends into little unsupported shelves.
  p.setZ(i,THREE.MathUtils.lerp(chest.userData.depthAt(x,y)+.0005,.058,r)+.003*Math.sin(Math.PI*r));
 }
 geometry.computeVertexNormals();
}

// One continuous chest curvature is shared by the breastplate and its side
// returns. A second white surface must never rise through the front plate.
export function settleChestReturn(mesh,chest,clearance=.018,continuous=false){
 const original=mesh.userData.depthAt,p=mesh.geometry.attributes.position,count=mesh.userData.volumeCount;
 const c=chest.userData.centre,points=Array.from({length:80},(_,i)=>chest.userData.curve.getPoint(i/80)),rx=Math.max(...points.map(p=>Math.abs(p.x-c.x))),ry=Math.max(...points.map(p=>Math.abs(p.y-c.y)));
 const crown=(x,y)=>.230-.058*((x-c.x)/rx)**2-.027*((y-c.y)/ry)**2-.003;
 const depthAt=(x,y)=>continuous?chest.userData.depthAt(x,y)-.0015:Math.min(original(x,y),chest.userData.depthAt(x,y)-clearance);
 for(let i=0;i<count;i++){
  const oldZ=p.getZ(i),z=depthAt(p.getX(i),p.getY(i));p.setZ(i,z);p.setZ(i+count,p.getZ(i+count)+z-oldZ);
 }
 mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();mesh.userData.depthAt=depthAt;mesh.userData.referenceSurface=false;
 if(continuous){const n=mesh.geometry.attributes.normal,e=.0005;for(let i=0;i<count;i++){const x=p.getX(i),y=p.getY(i),v=new THREE.Vector3(-(depthAt(x+e,y)-depthAt(x-e,y))/(2*e),-(depthAt(x,y+e)-depthAt(x,y-e))/(2*e),1).normalize();n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i+count,-v.x,-v.y,-v.z);}}
}
// Shared edge: the black rear collar and gray wrap meet along these nodes.
const rearCollarJoin=[[.184,1.612,.025],[.174,1.601,-.040],[.141,1.577,-.086],[.100,1.550,-.100],[.055,1.548,-.111],[0,1.547,-.115]];
export function rearCollarOuterCurve(left,right){
 const leftHalf=rearCollarJoin.map(([x,y,z])=>new THREE.Vector3(-x,y,z));
 const rightHalf=rearCollarJoin.slice(0,-1).toReversed().map(([x,y,z])=>new THREE.Vector3(x,y,z));
 return new THREE.CatmullRomCurve3([left,...leftHalf,...rightHalf,right]);
}
function shoulderRails(side,chest,wrapBack=true){
 const sign=side==='Left'?-1:1,front=(x,y)=>chest.userData.depthAt(x*sign,y)-.004;
 // The collar turns inward around the neck in plan. Follow that return as
 // well as its crown: constant-x rails made a separate straight shoulder hoop.
 const outerPoints=[[.218,1.526,front(.218,1.526)],[.231,1.576,.110],[.241,1.602,.040],[.230,1.590,-.035],[.198,1.565,-.104],[.155,1.515,-.102]];
 if(wrapBack)outerPoints.push([.080,1.496,-.122],[0,1.490,-.127]);
 const innerPoints=[[.158,1.550,front(.158,1.550)],[.174,1.596,.096],...rearCollarJoin.slice(0,wrapBack?undefined:4)];
 const rail=points=>{
  if(!wrapBack)return new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x*sign,y,z)));
  const full=new THREE.CatmullRomCurve3([...points,...points.slice(0,-1).toReversed().map(([x,y,z])=>[-x,y,z])].map(([x,y,z])=>new THREE.Vector3(x*sign,y,z)));
  // Continue past the center before trimming: both halves then share the
  // same tangent, so the rear center cannot form a pointed crease.
  const half=new THREE.Curve();half.getPoint=(t,target)=>full.getPoint(t*.5,target);half.getTangent=(t,target)=>full.getTangent(t*.5,target);return half;
 };
 const outer=rail(outerPoints),inner=rail(innerPoints);
 return {sign,outer,inner};
}
export function makeShoulderBridge(side,chest){
 const {sign,outer,inner}=shoulderRails(side,chest);
 const rows=64,cols=12,stride=cols+1,count=(rows+1)*stride,positions=[],uv=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
  const t=row/rows,u=col/cols,a=outer.getPoint(t),b=inner.getPoint(t),width=b.clone().sub(a),tangent=outer.getTangent(t).add(inner.getTangent(t)).normalize(),normal=width.clone().cross(tangent).normalize().multiplyScalar(-sign);
  // A flattened oval section rolls the silver continuously down each edge.
  // Cosine spacing gives the narrow edge roll real polygons, rather than
  // relying on averaged normals to disguise the old sharp sheet perimeter.
  const across=.5-.5*Math.cos(Math.PI*u),half=.001+.005*Math.sin(Math.PI*u),p=a.lerp(b,across);
  p.addScaledVector(normal,-.004+(layer?-half:half));
  const join=THREE.MathUtils.smoothstep(t,.25,.4)*across**6;
  const edgeOffset=layer?-.005:-.003;
  p.addScaledVector(normal,-edgeOffset*join);p.y-=(layer?.0095:.0025)*join;
  positions.push(p.x,p.y,p.z);uv.push(u,t*5);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const a=layer*count+row*stride+col,b=a+stride,flip=(sign>0)!==Boolean(layer);indices.push(...(flip?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 const edge=[];for(let k=0;k<=cols;k++)edge.push(k);for(let j=1;j<=rows;j++)edge.push(j*stride+cols);for(let k=cols-1;k>=0;k--)edge.push(rows*stride+k);for(let j=rows-1;j>0;j--)edge.push(j*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];indices.push(...(sign>0?[a,b,a+count,b,b+count,a+count]:[a,a+count,b,b,a+count,b+count]));}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 // Both halves meet on the same tiny sidewall. Share its normal so the roll
 // reads as one molded band even under a sharp studio reflection.
 const n=g.attributes.normal;
 for(let row=1;row<rows;row++)for(const col of [0,cols]){
  const a=row*stride+col,b=a+count,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
 }
 g.computeBoundingSphere();return g;
}
// Seat the rear gray outer lip on the actual white dorsal surface. Its inner
// edge stays shared with the black collar, so neither join floats independently.
export function alignRearShoulderTrim(geometry,rear){
 const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),probe=new THREE.Mesh(rear.geometry,material),ray=new THREE.Raycaster();
 probe.updateMatrixWorld(true);
 const p=geometry.attributes.position,count=65*13;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=(i%13)/12;
  const blend=(1-u)**3*THREE.MathUtils.smoothstep(-z,.085,.115)*(1-THREE.MathUtils.smoothstep(y,1.52,1.57));
  if(blend<.0001)continue;
  ray.set(new THREE.Vector3(x,y,-1),new THREE.Vector3(0,0,1));
  const hit=ray.intersectObject(probe)[0];if(hit)p.setZ(i,THREE.MathUtils.lerp(z,hit.point.z+(i<count?-.0015:.003),blend));
 }
 material.dispose();geometry.computeVertexNormals();geometry.computeBoundingSphere();
}
// Molded chest structure fills the space beneath the silver shoulder crown.
// The shallow oval crown meets the silver underside; a deeper oval underside
// blends into the rear return without a flat slab or vertical cut sidewalls.
export function makeShoulderSupport(side,chest){
 const {sign,outer,inner}=shoulderRails(side,chest,false),rows=64,cols=12,stride=cols+1,count=(rows+1)*stride,positions=[],uv=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
  const t=row/rows,u=col/cols,a=outer.getPoint(t),b=inner.getPoint(t),width=b.clone().sub(a),tangent=outer.getTangent(t).add(inner.getTangent(t)).normalize(),normal=width.clone().cross(tangent).normalize().multiplyScalar(-sign),rearBlend=THREE.MathUtils.smoothstep(t,.75,1),radius=(width.length()*.5+.001)*(1-.85*rearBlend),across=width.normalize(),p=a.lerp(b,.5).addScaledVector(across,-.003*(1-rearBlend)-radius*Math.cos(Math.PI*u));
  // Shift the rounded body outward so its inner rim stays beneath the gray
  // strip, clear of the black collar. Only the outside gets a white reveal.
  const depth=layer?-(.030+.055*Math.sin(Math.PI*t)):.004;
  p.addScaledVector(normal,-.012+depth*Math.sin(Math.PI*u));
  // The return disappears into the dorsal shell before its buried end. A
  // full-width high rim here made a triangular white point in side views.
  p.y-=.008*rearBlend;
  positions.push(p.x,p.y,p.z);uv.push(u,t*5);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const a=layer*count+row*stride+col,b=a+stride,flip=(sign>0)!==Boolean(layer);indices.push(...(flip?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 const edge=[];for(let col=0;col<=cols;col++)edge.push(col);for(let row=1;row<=rows;row++)edge.push(row*stride+cols);for(let col=cols-1;col>=0;col--)edge.push(rows*stride+col);for(let row=rows-1;row>0;row--)edge.push(row*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];indices.push(...(sign>0?[a,b,a+count,b,b+count,a+count]:[a,a+count,b,b,a+count,b+count]));}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const n=geometry.attributes.normal;
 for(let row=1;row<rows;row++)for(const col of [0,cols]){const a=row*stride+col,b=a+count,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
 geometry.computeBoundingSphere();return geometry;
}
export function closeAbdominalSeam(abdomen,material){
 const curve=abdomen.userData.curve,c=abdomen.userData.centre,positions=[],indices=[],cols=256,stride=cols+1;
 for(let layer=0;layer<2;layer++)for(let row=0;row<2;row++)for(let k=0;k<=cols;k++){
  const p=curve.getPoint(k/cols),v=p.clone().sub(c).normalize(),offset=row?-.006:.006;
  p.addScaledVector(v,offset);positions.push(p.x,p.y,abdomen.userData.depthAt(p.x,p.y)-.003-layer*.040);
 }
 const count=2*stride;
 for(let k=0;k<cols;k++){
  const a=k,b=a+stride;
  indices.push(a,b,a+1,a+1,b,b+1,a+count,a+1+count,b+count,a+1+count,b+1+count,b+count);
  for(const row of [0,1]){const n=row*stride+k;indices.push(n,n+count,n+1,n+1,n+count,n+count+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 const seam=new THREE.Mesh(g,material);seam.name='AbdominalSeamBacking';seam.castShadow=false;seam.receiveShadow=true;seam.userData.referenceSurface=false;abdomen.parent.add(seam);return seam;
}
