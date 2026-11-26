import * as THREE from 'three';

// The clean 1024 x 1536 front reference is the modelling blueprint. The
// conversion is shared by armor, skeleton and the orthographic inspection view.
export const PORTRAIT={width:1024,height:1536,pixelsPerMetre:500,top:2.21,bottom:-.862};
export const blueprintPoint=([x,y],z=0)=>new THREE.Vector3((x-512)/500,2.21-y/500,z);
export function addPart(name,geometry,material,parent,position=[0,0,0]){
 const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
export function contourCurve(pixels,parent){
 parent.updateWorldMatrix(true,false);
 let points=pixels.map(p=>parent.worldToLocal(blueprintPoint(p)));
 const area=points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-q.x*p.y;},0);
 if(area<0)points.reverse();
 return new THREE.CatmullRomCurve3(points,true,'centripetal');
}

// A closed sculpted volume, rather than an extruded flat plate: both faces
// curve across the contour and meet through a rolled, solid perimeter.
export function sculptedVolume(name,pixels,parent,material,{front=.06,back=-.07,bulge=.04,backBulge=.015,bevel=.045,hardSurface=false,curveX=0,curveY=0,bias=()=>0,rows=32,columns=80,outlineCurve}={}){
 const curve=outlineCurve||contourCurve(pixels,parent),centre=new THREE.Vector3();for(let i=0;i<columns;i++)centre.add(curve.getPoint(i/columns));centre.divideScalar(columns);
 const boundary=Array.from({length:columns},(_,i)=>curve.getPoint(i/columns));
 const rx=Math.max(...boundary.map(p=>Math.abs(p.x-centre.x))),ry=Math.max(...boundary.map(p=>Math.abs(p.y-centre.y)));
 function depthAt(x,y,frontFace=true){
  let best=Infinity;
  for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
   const a=boundary[j],b=boundary[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy))),px=x-a.x-dx*t,py=y-a.y-dy*t;best=Math.min(best,px*px+py*py);
  }
  const t=Math.min(1,Math.sqrt(best)/bevel),round=hardSurface&&frontFace?(t<.06?.2*Math.sqrt(t/.06):t<.9?.2+.75*(t-.06)/.84:1-.05*((1-t)/.1)**2):Math.sqrt(Math.max(0,t*(2-t)));
  const crown=frontFace?front+bulge-curveX*((x-centre.x)/rx)**2-curveY*((y-centre.y)/ry)**2:back-backBulge;
  return bias(x,y)+crown*round;
 }
 const positions=[],indices=[],samples=[],stride=columns+1,count=1+rows*stride;
 for(let layer=0;layer<2;layer++){
  const z=depthAt(centre.x,centre.y,layer===0);positions.push(centre.x,centre.y,z);
  for(let row=1;row<=rows;row++)for(let k=0;k<=columns;k++){
   const r=row/rows,p=curve.getPoint(k/columns),x=centre.x+(p.x-centre.x)*r,y=centre.y+(p.y-centre.y)*r;
   positions.push(x,y,row===rows?bias(x,y):depthAt(x,y,layer===0));
   if([4,12,20,28,32].includes(row)&&k%8===0&&k<columns)samples.push(layer*count+1+(row-1)*stride+k);
  }
  const offset=layer*count;
  for(let k=0;k<columns;k++)indices.push(...(layer?[offset,offset+2+k,offset+1+k]:[offset,offset+1+k,offset+2+k]));
  for(let row=1;row<rows;row++)for(let k=0;k<columns;k++){
   const a=offset+1+(row-1)*stride+k,b=a+stride;
   indices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
  }
 }
 for(let k=0;k<columns;k++){const a=1+(rows-1)*stride+k,b=a+count;indices.push(a,b,a+1,a+1,b,b+1);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const normals=geometry.attributes.normal;
 for(let k=0;k<=columns;k++){const a=1+(rows-1)*stride+k,b=a+count,n=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);}
 const mesh=addPart(name,geometry,material,parent);mesh.userData.armorSampleIndices=samples;mesh.userData.blueprint=pixels;mesh.userData.front=front;mesh.userData.bulge=bulge;mesh.userData.curve=curve;mesh.userData.centre=centre;mesh.userData.depthAt=depthAt;mesh.userData.volumeCount=count;
 return mesh;
}
export function detailLine(name,points,parent,material,radius=.00075){return addPart(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,radius,6,false),material,parent);}
export function blueprintLine(name,pixels,parent,material,z=.11,radius=.00075){parent.updateWorldMatrix(true,false);return detailLine(name,pixels.map(p=>parent.worldToLocal(blueprintPoint(p,z))),parent,material,radius);}
export function surfaceLine(name,pixels,mesh,material,radius=.00065){
 mesh.parent.updateWorldMatrix(true,false);
 const path=new THREE.CatmullRomCurve3(pixels.map(p=>mesh.parent.worldToLocal(blueprintPoint(p))));
 // Project every point after interpolation. Interpolating a few already
 // projected endpoints lets the seam disappear under a convex shell.
 const points=Array.from({length:129},(_,i)=>{const p=path.getPoint(i/128);p.z=mesh.userData.depthAt(p.x,p.y)+radius*.25;return p;});
 return detailLine(name,points,mesh.parent,material,radius);
}

// Open, hollow armor sleeves, with shaped cross sections and actual wall
// thickness. Their ends expose the hinge instead of closing like a cushion.
export function armorSleeve(name,parent,material,profile,{sign=1,thickness=.009,topTilt=.010,bottomTilt=.006,shoulderNotch=0,elbowSaddle=0}={}){
 const rail=new THREE.CatmullRomCurve3(profile.map(([y,rx,rz,cx=0])=>new THREE.Vector3(y,rx,rz)),false,'centripetal');
 const centreRail=new THREE.CatmullRomCurve3(profile.map(([y,rx,rz,cx=0])=>new THREE.Vector3(y,cx,0)),false,'centripetal');
 const rows=48,columns=96,stride=columns+1,layerCount=(rows+1)*stride,positions=[],indices=[],samples=[];
 function shape(t,a,inside=false){
  const r=rail.getPoint(t),c=centreRail.getPoint(t),sin=Math.sin(a),cos=Math.cos(a),wall=inside?thickness:0;
  const x=c.y*sign+(r.y-wall)*sin;
  const z=(r.z-wall)*Math.sign(cos)*Math.abs(cos)**.86;
  let y=r.x+topTilt*cos*(1-t)**5+bottomTilt*(.5*cos+.5*sin*sign)*t**5-shoulderNotch*(Math.max(0,sin*sign)**2+.4*Math.max(0,cos)**2)*(1-t)**4;
  if(elbowSaddle){const top=-.006-elbowSaddle*Math.sqrt(sin*sin+.012)/Math.sqrt(1.012);y+=(top-profile[0][0])*(1-t)**4;}
  return [x,y,z];
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let k=0;k<=columns;k++){
  positions.push(...shape(row/rows,k/columns*Math.PI*2,layer===1));
  if(layer===0&&row%8===0&&k%8===0&&k<columns)samples.push(row*stride+k);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let k=0;k<columns;k++){
  const a=layer*layerCount+row*stride+k,b=a+stride;
  indices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
 }
 for(const row of [0,rows])for(let k=0;k<columns;k++){
  const a=row*stride+k,b=a+layerCount;
  indices.push(...(row?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=addPart(name,geometry,material,parent);mesh.userData.armorSampleIndices=samples;
 // Retain a surface projection for narrow, continuous panel joins.
 mesh.userData.depthAt=(x,y)=>{
  let low=0,high=1;for(let i=0;i<16;i++){const t=(low+high)/2;if(rail.getPoint(t).x>y)low=t;else high=t;}
  const t=(low+high)/2,r=rail.getPoint(t),c=centreRail.getPoint(t),u=THREE.MathUtils.clamp((x-c.y*sign)/r.y,-.999,.999);
  return r.z*Math.sqrt(1-u*u)**.86;
 };
 return mesh;
}
export function thinCurvedArmor(mesh,{peak=.20,curveX=.04,curveY=.012,thickness=.016}={}){
 const p=mesh.geometry.attributes.position,count=mesh.userData.volumeCount,c=mesh.userData.centre,curve=mesh.userData.curve,points=Array.from({length:80},(_,i)=>curve.getPoint(i/80)),rx=Math.max(...points.map(p=>Math.abs(p.x-c.x))),ry=Math.max(...points.map(p=>Math.abs(p.y-c.y)));
 const oldDepth=mesh.userData.depthAt,oldPeak=mesh.userData.front+mesh.userData.bulge;
 const depthAt=(x,y)=>peak-curveX*((x-c.x)/rx)**2-curveY*((y-c.y)/ry)**2-.003*(1-Math.min(1,oldDepth(x,y)/oldPeak));
 for(let i=0;i<count;i++){const z=depthAt(p.getX(i),p.getY(i));p.setZ(i,z);p.setZ(i+count,z-thickness);}
 mesh.geometry.computeVertexNormals();mesh.userData.depthAt=depthAt;return mesh;
}
export function ring(name,radius,tube,parent,material,position,axis='y'){
 const mesh=addPart(name,new THREE.TorusGeometry(radius,tube,12,80),material,parent,position);if(axis==='y')mesh.rotation.x=Math.PI/2;if(axis==='x')mesh.rotation.y=Math.PI/2;return mesh;
}

export function armorEdgeBand(name,pixels,shell,material,{height=.026,inset=.002,thickness=.012}={}){
 const parent=shell.parent;parent.updateWorldMatrix(true,false);
 const curve=new THREE.CatmullRomCurve3(pixels.map(p=>parent.worldToLocal(blueprintPoint(p))),false,'centripetal'),rows=8,columns=128,stride=columns+1,count=(rows+1)*stride,positions=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
  const p=curve.getPoint(col/columns),r=row/rows;positions.push(p.x,p.y+.002-r*height,shell.userData.depthAt(p.x,p.y)-inset-r*.004-layer*thickness);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const a=layer*count+row*stride+col,b=a+stride;indices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
 }
 const boundary=[];for(let col=0;col<=columns;col++)boundary.push(col);for(let row=1;row<=rows;row++)boundary.push(row*stride+columns);for(let col=columns-1;col>=0;col--)boundary.push(rows*stride+col);for(let row=rows-1;row>0;row--)boundary.push(row*stride);
 for(let i=0;i<boundary.length;i++){const a=boundary[i],b=boundary[(i+1)%boundary.length];indices.push(a,a+count,b,b,a+count,b+count);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 return addPart(name,geometry,material,parent);
}

export function portraitFoot(name,parent,material,sign,sole=false){
 const outline=[[-.15,0,-.30],[-.125,.075,-.115],[-.085,.103,-.025],[0,.115,-.035],[.10,.145,-.115],[.23,.165,-.19],[.31,.153,-.245],[.355,.11,-.276],[.38,0,-.303]];
 const rail=new THREE.CatmullRomCurve3(outline.map(([z,width,top])=>new THREE.Vector3(z,width,top)),false,'centripetal');
 const rows=64,columns=80,positions=[],indices=[],stride=columns+1;
 for(let row=0;row<=rows;row++){
  const t=row/rows,r=rail.getPoint(t),bottom=sole?-.343:-.312,top=sole?-.305:r.z,cx=sign*.038*THREE.MathUtils.smoothstep(r.x,-.1,.20);
  for(let col=0;col<=columns;col++){const a=col/columns*Math.PI*2;positions.push(cx+Math.max(0,r.y)*Math.sin(a),bottom+(top-bottom)*(.5+.5*Math.cos(a)),r.x);}
 }
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){const a=row*stride+col,b=a+stride;indices.push(a,b,a+1,a+1,b,b+1);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 return addPart(name,geometry,material,parent);
}

// Signed distance to a rounded silhouette with real depth. The returned normal
// is used for palm clearance; all dimensions come from the new body, not Kalbo.
export function silhouetteDistance(points,front,back,rounding=.006){
 return (p,out={})=>{
  let inside=false,best=Infinity,vx=0,vy=0;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[j],b=points[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
   const x=p.x-a.x-dx*t,y=p.y-a.y-dy*t,d=x*x+y*y;if(d<best){best=d;vx=x;vy=y;}
   if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  const length=Math.sqrt(best),sign=inside?-1:1,xy=sign*length-rounding,z=Math.max(p.z-front,back-p.z),ax=Math.max(xy,0),az=Math.max(z,0),outside=Math.hypot(ax,az),nx=length>1e-8?sign*vx/length:1,ny=length>1e-8?sign*vy/length:0,nz=p.z-front>back-p.z?1:-1;
  out.distance=outside+Math.min(Math.max(xy,z),0);
  if(outside>1e-8){out.nx=nx*ax/outside;out.ny=ny*ax/outside;out.nz=nz*az/outside;}else if(xy>z){out.nx=nx;out.ny=ny;out.nz=0;}else{out.nx=out.ny=0;out.nz=nz;}
  return out;
 };
}
