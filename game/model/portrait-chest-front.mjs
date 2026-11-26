import * as THREE from 'three';
import {sculptedVolume,thinCurvedArmor} from './portrait-geometry.mjs';
import {softPanelCurve} from './portrait-chest-finish.mjs';

// The visible seam turns at the armpit, then runs diagonally into the hem.
// Nodes follow the original full-body reference, registered to the lower
// chest junction that the user already approved.
export function createTracedBreastplate(torso,white,junction){
 const oldOutline=[[402,340],[433,330],[451,347],[477,358],[509,363],[545,357],[574,342],[593,331],[617,344],[625,386],[624,431],[610,468],...junction.top.toReversed(),[406,466],[393,429],[394,382]];
 const baseline=sculptedVolume('ApprovedChestDepthTemplate',oldOutline,torso,white,{front:.145,back:.115,bulge:.055,bevel:.025});
 thinCurvedArmor(baseline,{peak:.230,curveX:.058,curveY:.027,thickness:.015});
 const approvedDepth=baseline.userData.depthAt;torso.remove(baseline);baseline.geometry.dispose();
 const end=junction.top[0],diagonal=[[375,430],[386,450],[398,470],[410,490],[422,510],[428,517]].map(([x,y])=>[375+(x-375)*(end[0]-375)/53,430+(y-430)*(end[1]-430)/87]);
 const outerTop=[[402,340],[398,350],[394,365],[391,380],[387,395],[382,410],[375,430]];
 const left=[...outerTop,...diagonal.slice(1,-1)];
 const right=left.map(([x,y])=>[1024-x,y]);
 // The white cutout ends under the rolled collar lip, rather than continuing
 // upward behind its inner surface and breaking through between collar rows.
 const neck=[[433,330],[451,352],[477,363],[509,368],[545,362],[574,347],[593,331]];
 const outline=[...neck,...right,...junction.top.toReversed(),...left.toReversed()];
 const chest=sculptedVolume('PortraitChestArmor',outline,torso,white,{front:.145,back:.115,bulge:.055,bevel:.025,rows:64,columns:256,outlineCurve:softPanelCurve(outline,torso,.004)});
 thinCurvedArmor(chest,{peak:.230,curveX:.058,curveY:.027,thickness:.015});
 // One curvature across the whole plate avoids a visible horizontal ridge
 // where two differently sized domes were previously blended together.
 // Spread fullness across the upper torso instead of concentrating it in a
 // projecting mid-chest bump. The neckline rolls back gently over that dome.
 const depthAt=(x,y)=>{
  const fullness=.034*THREE.MathUtils.smoothstep(y,1.18,1.30);
  const across=1-.12*THREE.MathUtils.smoothstep(Math.abs(x),.08,.28);
  const neckReturn=.035*THREE.MathUtils.smoothstep(y,1.36,1.58);
  const socketReturn=.065*THREE.MathUtils.smoothstep(y,1.36,1.54)*(1-THREE.MathUtils.smoothstep(Math.abs(x),.14,.23));
  const edgeRound=.010*THREE.MathUtils.smoothstep(Math.abs(x),.16,.28)*THREE.MathUtils.smoothstep(y,1.18,1.27)*(1-THREE.MathUtils.smoothstep(y,1.45,1.55));
  return approvedDepth(x,y)+fullness*across-neckReturn-socketReturn-edgeRound;
 };
 const p=chest.geometry.attributes.position,count=chest.userData.volumeCount;
 for(let i=0;i<count;i++){const z=depthAt(p.getX(i),p.getY(i));p.setZ(i,z);p.setZ(i+count,z-.015);}
 chest.geometry.computeVertexNormals();chest.geometry.computeBoundingSphere();chest.userData.depthAt=depthAt;
 chest.userData.referencePixel=([x,y])=>{
  if(y<=430)return [x,y];
  const t=(y-430)/(end[1]-430),sourceHalf=137-53*t,targetHalf=137-(end[0]-375)*t;
  return [512+(x-512)*sourceHalf/targetHalf,430+87*t];
 };
 const gap=.8,sidePixels=[...diagonal.map(([x,y])=>[x-gap,y]),junction.leftTip,[381,532],[371,487],[368,452]];
 return {chest,outline,leftSide:sidePixels,diagonal};
}
