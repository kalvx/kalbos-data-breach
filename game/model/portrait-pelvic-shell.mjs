import * as THREE from 'three';
import {addPart,sculptedVolume,blueprintPoint} from './portrait-geometry.mjs';
import {FRONT} from './portrait-blueprint.mjs';

function closedGrid(rows,cols,sample,frontFlip=false,angular=false){
 const stride=cols+1,count=(rows+1)*stride,positions=[],uv=[],indices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){positions.push(...sample(row/rows,col/cols,layer));uv.push(col/cols*6,row/rows*2);}
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const a=layer*count+row*stride+col,b=a+stride,flip=Boolean(layer)!==frontFlip;indices.push(...(flip?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 const edge=[];for(let col=0;col<=cols;col++)edge.push(col);for(let row=1;row<=rows;row++)edge.push(row*stride+cols);for(let col=cols-1;col>=0;col--)edge.push(rows*stride+col);for(let row=rows-1;row>0;row--)edge.push(row*stride);
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];indices.push(...(frontFlip?[a,b,a+count,b,b+count,a+count]:[a,a+count,b,b,a+count,b+count]));}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 if(angular){const n=geometry.attributes.normal;for(let layer=0;layer<2;layer++)for(let row=0;row<=rows;row++){const a=layer*count+row*stride,b=a+cols,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}}
 geometry.computeBoundingSphere();return geometry;
}

export function installPelvicShell(rig,pelvis,white){
 pelvis.visible=false;pelvis.userData.referenceSurface=false;
 const oldSeam=rig.root.getObjectByName('PelvisPanelJoin');if(oldSeam)oldSeam.visible=false;
 const root=new THREE.Group();root.name='PortraitOnePiecePelvicBrief';rig.bones.torso.add(root);
 const profile={thickness:.009,frontTop:.894,sideTop:.964,backTop:.918,frontHem:.634,rearHem:.760,crotchHalfWidth:.048,source:'FRONT.pelvis'};
 const depthAt=x=>.020+.125*Math.sqrt(Math.max(0,1-(x/.275)**2));
 const topTrace=FRONT.pelvis.slice(0,7).map(p=>blueprintPoint(p));
 const rimY=x=>{for(let i=1;i<topTrace.length;i++)if(x<=topTrace[i].x){const a=topTrace[i-1],b=topTrace[i];return THREE.MathUtils.lerp(a.y,b.y,THREE.MathUtils.clamp((x-a.x)/(b.x-a.x),0,1));}return topTrace.at(-1).y;};
 const seatRim=p=>{
  const w=1-THREE.MathUtils.smoothstep(rimY(p.x)-p.y,0,.025);if(w<=0)return p;
  const t=THREE.MathUtils.clamp((p.y-.900)/.286,0,1),rx=.200+.011*t+.004,rz=.116+.008*t+.004;
  const x=THREE.MathUtils.clamp(p.x,-rx,rx),z=Math.sign(p.z)*rz*Math.sqrt(Math.max(0,1-(x/rx)**2));
  p.x=THREE.MathUtils.lerp(p.x,x,w);p.z=THREE.MathUtils.lerp(p.z,z,w);return p;
 };
 const point=p=>{const v=blueprintPoint(p);v.z=depthAt(v.x);return v;};
 // Follow the actual twenty-node front trace. Small quadratic corner rolls
 // round the manufactured edge without Catmull-Rom overshoot at the crotch.
 const trace=FRONT.pelvis.map(p=>blueprintPoint(p));if(trace.reduce((sum,p,i)=>{const q=trace[(i+1)%trace.length];return sum+p.x*q.y-q.x*p.y;},0)<0)trace.reverse();
 const corners=trace.map((p,i)=>{const a=trace[(i+trace.length-1)%trace.length],b=trace[(i+1)%trace.length],r=Math.min(.0025,p.distanceTo(a)*.20,p.distanceTo(b)*.20);return {entry:p.clone().lerp(a,r/p.distanceTo(a)),p,exit:p.clone().lerp(b,r/p.distanceTo(b))};}),outline=new THREE.CurvePath();
 for(let i=0;i<corners.length;i++){const a=corners[(i+corners.length-1)%corners.length],b=corners[i];outline.add(new THREE.LineCurve3(a.exit,b.entry));outline.add(new THREE.QuadraticBezierCurve3(b.entry,b.p,b.exit));}
 const front=sculptedVolume('PortraitPelvicTracedFront',FRONT.pelvis,root,white,{front:.145,back:.136,bulge:0,backBulge:0,bevel:.0025,rows:32,columns:320,outlineCurve:outline}),fp=front.geometry.attributes.position,fc=front.userData.volumeCount;
 for(let i=0;i<fc;i++){const p=seatRim(new THREE.Vector3(fp.getX(i),fp.getY(i),depthAt(fp.getX(i))));fp.setXYZ(i,p.x,p.y,p.z);fp.setXYZ(i+fc,p.x,p.y,p.z-profile.thickness);}
 const fi=front.geometry.index;for(let i=0;i<fi.count;i++){const index=fi.getX(i),local=index%fc;if(local>0&&(local-1)%321===320)fi.setX(i,index-320);}
 front.geometry.computeVertexNormals();front.geometry.computeBoundingSphere();front.userData.depthAt=(x,y)=>depthAt(x);front.userData.referenceSurface=false;
 // The rear wrap begins on the traced front's outer side edges, rather than
 // replacing its leg cutouts with a sinusoidal hem or an enlarged ellipse.
 const leftEdge=new THREE.CatmullRomCurve3([[382,678],[383,653],[394,635],[409,625]].map(point)),rightEdge=new THREE.CatmullRomCurve3([[639,669],[631,643],[615,623]].map(point));
 const lowL=point([382,678]),topL=point([409,625]),lowR=point([639,669]),topR=point([615,623]);
 const upper=new THREE.CatmullRomCurve3([topL,new THREE.Vector3(-.249,.962,0),new THREE.Vector3(-.210,.948,-.100),new THREE.Vector3(-.100,.925,-.145),new THREE.Vector3(0,.918,-.148),new THREE.Vector3(.100,.925,-.145),new THREE.Vector3(.210,.948,-.100),new THREE.Vector3(.249,.962,0),topR]);
 const lower=new THREE.CatmullRomCurve3([lowL,new THREE.Vector3(-.257,.908,-.010),new THREE.Vector3(-.210,.875,-.105),new THREE.Vector3(-.065,.760,-.145),new THREE.Vector3(0,.760,-.145),new THREE.Vector3(.065,.760,-.145),new THREE.Vector3(.210,.875,-.105),new THREE.Vector3(.251,.908,-.010),lowR]);
 const girdleGeometry=closedGrid(24,160,(v,u,layer)=>{
  const a=lower.getPoint(u),b=upper.getPoint(u);a.y=Math.max(profile.rearHem,a.y);const p=a.lerp(b,v),left=1-THREE.MathUtils.smoothstep(u,0,.14),right=THREE.MathUtils.smoothstep(u,.86,1);
  p.addScaledVector(leftEdge.getPoint(v).sub(lowL.clone().lerp(topL,v)),left);p.addScaledVector(rightEdge.getPoint(v).sub(lowR.clone().lerp(topR,v)),right);
  seatRim(p);
  if(layer){const radial=new THREE.Vector3(p.x,0,p.z).normalize(),normal=radial.lerp(new THREE.Vector3(0,0,1),Math.max(left,right)).normalize();p.addScaledVector(normal,-profile.thickness);}
  return p.toArray();
 },true,false);
 const girdle=addPart('PortraitPelvicBriefGirdle',girdleGeometry,white,root);girdle.userData.referenceSurface=false;
 const bottomL=blueprintPoint([489,788]),bottomR=blueprintPoint([537,786]);
 const bridgeGeometry=closedGrid(32,32,(v,u,layer)=>{
  const frontPoint=bottomL.clone().lerp(bottomR,u),rearX=THREE.MathUtils.lerp(-.065,.065,u),x=THREE.MathUtils.lerp(rearX,frontPoint.x,v),z=THREE.MathUtils.lerp(-.141,depthAt(frontPoint.x)-.004,v),y=THREE.MathUtils.lerp(profile.rearHem,frontPoint.y,v)+(layer?0:profile.thickness)+.002*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
  return [x,y,z];
 },true,false);
 const bridge=addPart('PortraitPelvicBriefUnderbridge',bridgeGeometry,white,root);bridge.userData.referenceSurface=false;
 const lowerTrace=[[382,678],[416,685],[447,706],[470,744],[489,788],[537,786],[557,743],[578,707],[612,682],[639,669]].map(p=>blueprintPoint(p)).sort((a,b)=>a.x-b.x);
 const hemAt=angle=>{if(Math.cos(angle)<0)return profile.rearHem;const x=.260*Math.sin(angle);for(let i=1;i<lowerTrace.length;i++)if(x<=lowerTrace[i].x){const a=lowerTrace[i-1],b=lowerTrace[i];return THREE.MathUtils.lerp(a.y,b.y,THREE.MathUtils.clamp((x-a.x)/(b.x-a.x),0,1));}return lowerTrace.at(-1).y;};
 root.userData.referenceSurface=false;root.userData.frontTrace=FRONT.pelvis;root.userData.hipClearance={centres:[[-.190,.826,0],[.190,.826,0]],innerOpeningEdge:profile.crotchHalfWidth};
 return {root,girdle,bridge,frontGuard:front,frontPlate:front,legacyGuard:pelvis,profile,hemAt};
}
