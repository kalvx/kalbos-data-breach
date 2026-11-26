import * as THREE from 'three';
import {addPart} from './portrait-geometry.mjs';
import {rearCollarOuterCurve} from './portrait-chest-finish.mjs';

// Rigid armor sits over the existing moving neck. The chest collar stays on
// the torso, with a thick return and a dark inner well around the mechanism.
export function installNeckArmor(rig,collarSurface,innerCurve){
 const {neck,torso}=rig.bones;
 const frontMaterial=new THREE.MeshPhysicalMaterial({color:0x222b3a,metalness:.25,roughness:.46,clearcoat:.04,clearcoatRoughness:.36,envMapIntensity:.5});
 const sideMaterial=new THREE.MeshPhysicalMaterial({color:0x111925,metalness:.32,roughness:.42,clearcoat:.06,envMapIntensity:.5});
 const railMaterial=new THREE.MeshStandardMaterial({color:0x232c39,metalness:.38,roughness:.43});
 const collarMaterial=new THREE.MeshPhysicalMaterial({color:0x151a22,metalness:.58,roughness:.42,clearcoat:.10,envMapIntensity:.6});
 const recessMaterial=new THREE.MeshStandardMaterial({color:0x06090e,metalness:.15,roughness:.52});
 const root=new THREE.Group();root.name='NeckArmorAssembly';neck.add(root);
 function radius(y){
  const profile=[[-.132,.050],[-.108,.055],[-.078,.061],[-.040,.071],[0,.081],[.040,.089],[.083,.096]];
  for(let i=1;i<profile.length;i++)if(y<=profile[i][0]){const [a,ra]=profile[i-1],[b,rb]=profile[i],r=THREE.MathUtils.lerp(ra,rb,THREE.MathUtils.clamp((y-a)/(b-a),0,1));return {x:r,z:r};}
  return {x:.096,z:.096};
 }
 function plate(name,low,high,a0,a1,material,front=false,inset=0){
  const rows=12,cols=32,stride=cols+1,layerCount=(rows+1)*stride,positions=[],indices=[],uv=[];
  for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
   const v=row/rows,u=col/cols,a=THREE.MathUtils.lerp(a0,a1,u),y=THREE.MathUtils.lerp(low,high,v)-.011*Math.exp(-((a/.60)**2)),r=radius(y);
   const bevel=.0012*(1-Math.min(1,Math.min(v,1-v,u,1-u)*12)),wall=layer?.004:bevel;
   const x=(r.x+.002-wall*.5-inset)*Math.sin(a);
   const z=front?r.z*(.84+.16*Math.cos(a/.56*Math.PI/2))+.006-wall-inset:(r.z+.003-wall-inset)*Math.cos(a);
   positions.push(x,y,z);uv.push(u*2,v*2);
  }
  for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const a=layer*layerCount+row*stride+col,b=a+stride;indices.push(...(layer?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
  }
  for(const row of [0,rows])for(let col=0;col<cols;col++){const a=row*stride+col,b=a+layerCount;indices.push(...(row?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}
  for(const col of [0,cols])for(let row=0;row<rows;row++){const a=row*stride+col,b=a+stride,c=a+layerCount,d=b+layerCount;indices.push(...(col?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return addPart(name,geometry,material,root);
 }
 const plates=[];
 for(const [i,[low,high]]of [[-.139,-.081],[-.078,-.047],[-.044,-.013],[-.010,.022],[.025,.083]].entries()){
  plates.push(plate('NeckFrontPlate_'+i,low,high,-.56,.56,frontMaterial,true));
  plate('NeckLeftCheek_'+i,low,high,-2.48,-.595,sideMaterial);
  plate('NeckRightCheek_'+i,low,high,.595,2.48,sideMaterial);
 }
 const gasketMaterial=new THREE.MeshStandardMaterial({color:0x080c12,metalness:.08,roughness:.75});
 // Continuous matching backing closes the curved seam edges. The old round
 // core sat too far inward, revealing pale background between panel tips.
 const backing=[plate('NeckContinuousFrontBacking',-.149,.086,-.56,.56,gasketMaterial,true,.0007),plate('NeckContinuousLeftBacking',-.149,.086,-Math.PI,-.56,gasketMaterial,false,.0007),plate('NeckContinuousRightBacking',-.149,.086,.56,Math.PI,gasketMaterial,false,.0007)];
 for(const sign of [-1,1]){
  const points=Array.from({length:32},(_,i)=>{const y=THREE.MathUtils.lerp(-.140,.081,i/31),r=radius(y);return new THREE.Vector3(sign*(r.x+.003)*Math.sin(.578),y-.004,r.z*.84+.006);});
  addPart(sign<0?'NeckLeftStructuralRail':'NeckRightStructuralRail',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,.0018,8,false),railMaterial,root);
 }
 // Turn the existing reference-shaped collar into a closed solid band, rather
 // than adding a taller ring that would change the approved chest silhouette.
 const original=collarSurface.geometry,p=original.attributes.position,positions=[...p.array],frontIndices=[...original.index.array],count=p.count,indices=[...frontIndices];
 // The front photo was slightly asymmetric. Center the actual socket on the
 // neck axis, pairing the two sides rather than offsetting the tracking pose.
 for(let row=0;row<8;row++)for(let col=0;col<=48;col++){
  const a=(row*97+col)*3,b=(row*97+96-col)*3,x=(positions[b]-positions[a])*.5,y=(positions[a+1]+positions[b+1])*.5,z=(positions[a+2]+positions[b+2])*.5;
  positions[a]=-x;positions[b]=x;positions[a+1]=positions[b+1]=y;positions[a+2]=positions[b+2]=z;
 }
 for(let i=0;i<count;i++)positions[i*3+2]-=.010*Math.sin(Math.floor(i/97)/7*Math.PI);
 // Cosine spacing and a small elliptical edge roll give the collar an actual
 // molded perimeter. Its front outline stays in place in x/z; only the last
 // 2.5 mm of the lip turns downward instead of meeting a square slab wall.
 const collarThickness=.012,edgeRoll=.0025,unrounded=positions.slice();
 for(let row=0;row<8;row++)for(let col=0;col<=96;col++){
  const r=row/7,radial=(.5-.5*Math.cos(Math.PI*r))*7,low=Math.floor(radial),high=Math.min(7,low+1),f=radial-low,i=(row*97+col)*3;
  for(let axis=0;axis<3;axis++)positions[i+axis]=THREE.MathUtils.lerp(unrounded[(low*97+col)*3+axis],unrounded[(high*97+col)*3+axis],f);
  positions[i+1]-=edgeRoll*(1-Math.sin(Math.PI*r))+.0015*(1-r)**4;
 }
 // Fit after centering, recessing and rolling: each operation changes where
 // the collar meets the asymmetric breastplate. Keep the opening centered
 // by using the farther of the paired white-surface samples. Fit every row
 // that actually overlaps the white cutout, including the rolled outer lip.
 const breastplate=rig.root.getObjectByName('PortraitChestArmor');
 const chestBoundary=breastplate?Array.from({length:512},(_,i)=>breastplate.userData.curve.getPoint(i/512)):[];
 const insideChest=(x,y)=>{let inside=false;for(let i=0,j=chestBoundary.length-1;i<chestBoundary.length;j=i++){const a=chestBoundary[i],b=chestBoundary[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;};
 if(breastplate?.userData.depthAt)for(let row=0;row<8;row++)for(let col=0;col<=96;col++){
  const i=(row*97+col)*3,x=positions[i],y=positions[i+1],z=positions[i+2];
  if(row>1&&!insideChest(x,y)&&!insideChest(-x,y))continue;
  const fitted=Math.max(breastplate.userData.depthAt(x,y),breastplate.userData.depthAt(-x,y))+.008;
  positions[i+2]=Math.max(z,fitted);
 }
 for(let row=0;row<8;row++)for(let col=0;col<=96;col++){
  const i=(row*97+col)*3,r=row/7;
  // Both halves use the same extrusion, so the rear continuation has no
  // displaced underside showing through the side seam.
  positions.push(positions[i],positions[i+1]-collarThickness+2*edgeRoll*(1-Math.sin(Math.PI*r)),positions[i+2]);
 }
 for(let i=0;i<frontIndices.length;i+=3)indices.push(frontIndices[i]+count,frontIndices[i+2]+count,frontIndices[i+1]+count);
 const rows=8,cols=96,stride=cols+1,edge=[];
 for(let col=0;col<=cols;col++)edge.push(col);
 for(let row=1;row<rows;row++)edge.push(row*stride+cols);
 for(let col=cols-1;col>=0;col--)edge.push((rows-1)*stride+col);
 for(let row=rows-2;row>0;row--)edge.push(row*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];indices.push(a,a+count,b,b,a+count,b+count);}
 const solid=new THREE.BufferGeometry();solid.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));solid.setIndex(indices);solid.computeVertexNormals();
 collarSurface.geometry=solid;collarSurface.material=collarMaterial;collarSurface.userData.referenceSurface=false;
 // Complete the collar behind the moving neck. A front-only U leaves two
 // exposed cut ends, which makes the neck look mounted between separate tabs.
 const opening=Array.from({length:97},(_,col)=>new THREE.Vector3().fromBufferAttribute(solid.attributes.position,7*97+col));
 const centeredInner=new THREE.CatmullRomCurve3(opening);
 const outerLeft=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,0),outerRight=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,96),innerLeft=opening[0],innerRight=opening[96];
 const backOuter=rearCollarOuterCurve(outerLeft,outerRight);
 const backInner=new THREE.CatmullRomCurve3([innerLeft,new THREE.Vector3(-.112,1.621,-.020),new THREE.Vector3(-.078,1.618,-.088),new THREE.Vector3(0,1.618,-.110),new THREE.Vector3(.078,1.618,-.088),new THREE.Vector3(.112,1.621,-.020),innerRight]);
 const backPositions=[],backIndices=[],backCount=8*97;
 for(let layer=0;layer<2;layer++)for(let row=0;row<8;row++)for(let col=0;col<=96;col++){
  const r=row/7,across=.5-.5*Math.cos(Math.PI*r),t=col/96;
  const q=backOuter.getPoint(t).lerp(backInner.getPoint(t),across),roll=edgeRoll*(1-Math.sin(Math.PI*r));
  q.y-=layer?collarThickness-roll:roll;
  // Copy the entire joining section, not just its two corner points. The
  // front fitted surface is curved across its width and must meet the rear
  // continuation on the same curve on both the top and underside.
  for(const [endpoint,weight,column]of [[0,(1-t)**8,0],[1,t**8,96]]){
   const generated=backOuter.getPoint(endpoint).lerp(backInner.getPoint(endpoint),across);generated.y-=layer?collarThickness-roll:roll;
   const target=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,layer*count+row*97+column);
   q.addScaledVector(target.sub(generated),weight);
  }
  backPositions.push(q.x,q.y,q.z);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<7;row++)for(let col=0;col<96;col++){const a=layer*backCount+row*97+col,b=a+97;backIndices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];backIndices.push(a,b,a+backCount,b,b+backCount,a+backCount);}
 const backGeometry=new THREE.BufferGeometry();backGeometry.setAttribute('position',new THREE.Float32BufferAttribute(backPositions,3));backGeometry.setIndex(backIndices);backGeometry.computeVertexNormals();
 // Share the shading at the two exact joins; each closed half otherwise
 // averages its hidden end wall into a visible hard line on the upper lip.
 for(let layer=0;layer<2;layer++)for(let row=0;row<8;row++)for(const col of [0,96]){
  const i=layer*count+row*97+col,n=new THREE.Vector3().fromBufferAttribute(solid.attributes.normal,i).add(new THREE.Vector3().fromBufferAttribute(backGeometry.attributes.normal,i));
  if(n.lengthSq()>1e-12){n.normalize();solid.attributes.normal.setXYZ(i,n.x,n.y,n.z);backGeometry.attributes.normal.setXYZ(i,n.x,n.y,n.z);}
 }
 const rear=addPart('SolidBlackCollarRearBridge',backGeometry,collarMaterial,torso);
 const rearOpening=new THREE.CatmullRomCurve3(Array.from({length:97},(_,col)=>new THREE.Vector3().fromBufferAttribute(backGeometry.attributes.position,7*97+col)));
 const wellPositions=[],wellIndices=[];
 for(let row=0;row<=8;row++)for(let col=0;col<=96;col++){const p=centeredInner.getPoint(col/96);wellPositions.push(p.x,p.y-row/8*.095,p.z);}
 for(let row=0;row<8;row++)for(let col=0;col<96;col++){const a=row*97+col,b=a+97;wellIndices.push(a,b,a+1,a+1,b,b+1);}
 const wellGeometry=new THREE.BufferGeometry();wellGeometry.setAttribute('position',new THREE.Float32BufferAttribute(wellPositions,3));wellGeometry.setIndex(wellIndices);wellGeometry.computeVertexNormals();
 const well=addPart('SolidBlackCollarInnerWell',wellGeometry,recessMaterial,torso);well.material.side=THREE.DoubleSide;
 const rearWallPositions=[];
 for(let row=0;row<=8;row++)for(let col=0;col<=96;col++){const p=rearOpening.getPoint(col/96);rearWallPositions.push(p.x,p.y-row/8*.125,p.z);}
 const rearWallGeometry=new THREE.BufferGeometry();rearWallGeometry.setAttribute('position',new THREE.Float32BufferAttribute(rearWallPositions,3));rearWallGeometry.setIndex(wellIndices);rearWallGeometry.computeVertexNormals();
 const rearWall=addPart('SolidBlackCollarRearWell',rearWallGeometry,recessMaterial,torso);
 for(const row of [1,5]){
  const points=Array.from({length:97},(_,col)=>{const p=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,row*97+col);p.z+=.0005;return p;});
  addPart('CollarMachinedChannel_'+row,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),96,.00045,6,false),recessMaterial,torso);
 }
 const lipPoints=[...opening,...Array.from({length:95},(_,i)=>rearOpening.getPoint((95-i)/96))].map(p=>p.clone().add(new THREE.Vector3(0,-.001,.0005)));
 addPart('CollarInnerBeadedRim',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPoints,true),192,.0018,8,true),railMaterial,torso);
 // A closed flexible boot joins the centered fixed socket to the lower neck
 // ring. It fills the side gaps while the original neck movement stays intact.
 const boundary=[...opening,...Array.from({length:95},(_,i)=>rearOpening.getPoint((95-i)/96))],segments=boundary.length,sealRows=16,sealStride=segments+1,sealLayerCount=(sealRows+1)*sealStride;
 const sealPositions=new Float32Array(sealLayerCount*2*3),sealIndices=[],innerRing=new Float32Array((segments+1)*3),relative=new THREE.Matrix4(),previous=new THREE.Matrix4().makeScale(0,0,0),scratch=new THREE.Vector3();
 for(let layer=0;layer<2;layer++)for(let row=0;row<sealRows;row++)for(let col=0;col<segments;col++){const a=layer*sealLayerCount+row*sealStride+col,b=a+sealStride;sealIndices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}
 for(const row of [0,sealRows])for(let col=0;col<segments;col++){const a=row*sealStride+col,b=a+sealLayerCount;sealIndices.push(...(row?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));}
 const sealGeometry=new THREE.BufferGeometry();sealGeometry.setAttribute('position',new THREE.BufferAttribute(sealPositions,3));sealGeometry.setIndex(sealIndices);
 // Fine molded rubber grain and shallow circumferential ribs give the inner
 // boot its own surface, rather than an unlit black patch. Generated in memory.
 const grainSize=64,grainData=new Uint8Array(grainSize*grainSize*4);let seed=2389;
 for(let i=0;i<grainSize*grainSize;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%15-7;seed=(Math.imul(seed,1664525)+1013904223)>>>0;grainData.set([128+x,128+seed%15-7,254,255],i*4);}
 const grain=new THREE.DataTexture(grainData,grainSize,grainSize);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearFilter;grain.needsUpdate=true;
 for(const geometry of [solid,backGeometry,wellGeometry,rearWallGeometry]){const p=geometry.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)*35,(p.getY(i)+p.getZ(i))*35);geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
 for(const material of [collarMaterial,recessMaterial,frontMaterial,sideMaterial]){material.normalMap=grain;material.normalScale=new THREE.Vector2(.22,.22);material.needsUpdate=true;}
 collarMaterial.normalScale.set(.08,.08);
 // Recessed guide ribs give the socket a visible mechanical inner wall.
 const guideMaterial=new THREE.MeshStandardMaterial({color:0x252e3a,metalness:.34,roughness:.53});
 for(const index of [12,30,66,84,110,135,160]){const p=boundary[index],guide=addPart('CollarRecessedGuide_'+index,new THREE.BoxGeometry(.009,.030,.009),guideMaterial,torso,[p.x,p.y-.022,p.z]);guide.rotation.y=Math.atan2(p.x,p.z);}
 const sealUV=[];for(let layer=0;layer<2;layer++)for(let row=0;row<=sealRows;row++)for(let col=0;col<=segments;col++)sealUV.push(col/segments*10,row/sealRows*2);
 sealGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sealUV,2));
 const sealMaterial=new THREE.MeshStandardMaterial({color:0x151c26,metalness:.08,roughness:.66,normalMap:grain,normalScale:new THREE.Vector2(.4,.4),side:THREE.DoubleSide});
 const seal=addPart('BlackNeckFlexSeal',sealGeometry,sealMaterial,torso);seal.frustumCulled=false;
 function update(){
  // The common graphite finish is installed after this assembly. Retain its
  // texture but keep the collar's finer machined grain at close viewing range.
  collarMaterial.normalScale.set(.08,.08);
  torso.updateWorldMatrix(true,false);neck.updateWorldMatrix(true,false);relative.copy(torso.matrixWorld).invert().multiply(neck.matrixWorld);
  if(relative.elements.every((v,i)=>Math.abs(v-previous.elements[i])<1e-7))return;previous.copy(relative);
  for(let col=0;col<=segments;col++){const outer=boundary[col%segments],a=Math.atan2(outer.x/.112,outer.z/.09);scratch.set(.049*Math.sin(a),-.145,.050*Math.cos(a)).applyMatrix4(relative);innerRing.set([scratch.x,scratch.y,scratch.z],col*3);}
  for(let layer=0;layer<2;layer++)for(let row=0;row<=sealRows;row++)for(let col=0;col<=segments;col++){
   const r=row/sealRows,outer=boundary[col%segments],i=col*3,index=(layer*sealLayerCount+row*sealStride+col)*3;
   sealPositions[index]=THREE.MathUtils.lerp(outer.x,innerRing[i],r);sealPositions[index+1]=THREE.MathUtils.lerp(outer.y,innerRing[i+1],r)+.0025*Math.sin(r*Math.PI*8)*Math.sin(r*Math.PI)-layer*.009;sealPositions[index+2]=THREE.MathUtils.lerp(outer.z,innerRing[i+2],r);
  }
  sealGeometry.attributes.position.needsUpdate=true;sealGeometry.computeVertexNormals();
 }
 update();
 for(const t of [.20,.50,.80]){
  const column=Math.round(t*96),outside=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,column),inside=new THREE.Vector3().fromBufferAttribute(solid.attributes.position,7*97+column);
  const points=Array.from({length:12},(_,i)=>{const p=outside.clone().lerp(inside,i/11);p.z+=.0005;return p;});
  addPart('FixedCollarAssemblySeam',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.0007,6,false),recessMaterial,torso);
 }
 const core=rig.root.getObjectByName('PortraitTaperedSegmentedNeck');core.userData.referenceSurface=false;core.scale.set(.95,1,.95);
 const obsoleteReturn=rig.root.getObjectByName('PortraitCollarRecessReturn');if(obsoleteReturn)obsoleteReturn.visible=false;
 // Telescope the armor from its fixed lower connection; the helmet itself is
 // translated separately so changing the neck length never squashes its face.
 function setHeight(height){
  const bottom=-.145,span=.083-bottom,scale=(span+height)/span;
  for(const part of [root,core]){part.scale.y=scale;part.position.y=bottom*(1-scale);}
 }
 return {root,plates,backing,collar:collarSurface,well,rear,rearWall,seal,update,setHeight};
}
