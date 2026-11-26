import * as THREE from 'three';
import {createRobot3D} from './portrait-rig-base.mjs';
import {createFurnitureField} from './furniture-collision.mjs';
import {createArmorStops} from './armor-stops.mjs';
import {installBlueprintHead} from './portrait-head-v2.mjs';
import {installNeckArmor} from './portrait-neck.mjs';
import {installInsetWrist} from './portrait-wrist.mjs';
import {createArmSmoother} from './portrait-motion.mjs';
import {installConnectedWaist} from './portrait-waist.mjs';
import {registerChestJunction,installTracedChestJunction} from './portrait-chest-trace.mjs';
import {finishGraphiteTrims} from './portrait-trim-finish.mjs';
import {installReferenceUpperArm} from './portrait-upper-arm.mjs';
import {formShoulderGuard} from './portrait-shoulder-cap.mjs';
import {installTorsoSidewalls} from './portrait-torso-sidewall.mjs';
import {installWaistWrap} from './portrait-waist-wrap.mjs';
import {installPelvicShell} from './portrait-pelvic-shell.mjs';
import {createTracedBreastplate} from './portrait-chest-front.mjs';
import {settleChestReturn,makeShoulderBridge,alignRearShoulderTrim,makeShoulderSupport,closeAbdominalSeam,softPanelCurve,fitCollarRim} from './portrait-chest-finish.mjs';
import {FRONT,BONES,mirror} from './portrait-blueprint.mjs';
import {addPart,sculptedVolume,blueprintPoint,blueprintLine,surfaceLine,thinCurvedArmor,armorSleeve,portraitFoot,ring,silhouetteDistance} from './portrait-geometry.mjs';

export function createSculpted3D(faceTexture){
 const rig=createRobot3D(faceTexture),{torso,neck,head,arms,legs}=rig.bones,{white,dark,light}=rig.materials;
 rig.root.name='Kalbo_PortraitBlueprint';rig.root.userData.character='sculpted';rig.root.userData.reference='portrait-fullbody-reference.png';
 const trim=new THREE.MeshPhysicalMaterial({color:0x1c2533,metalness:.68,roughness:.26,clearcoat:.4});
 const blackRubber=new THREE.MeshStandardMaterial({color:0x080c13,metalness:.12,roughness:.43});
 const blackJoint=new THREE.MeshPhysicalMaterial({color:0x090c12,metalness:.24,roughness:.46,clearcoat:.12});
 blackJoint.userData.referenceSurface=false;
 const seam=new THREE.MeshStandardMaterial({color:0x64738a,roughness:.45,metalness:.25});
 const silver=new THREE.MeshPhysicalMaterial({color:0xbfc6d2,metalness:.40,roughness:.26,clearcoat:.25,envMapIntensity:1.2});
 function innerLink(name,parent,end,radius,material=dark){const vector=new THREE.Vector3(...end),mesh=addPart(name,new THREE.CylinderGeometry(radius,radius,vector.length(),48),material,parent,vector.clone().multiplyScalar(.5).toArray());mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());return mesh;}
 for(const part of torso.children)if(part.isMesh)part.visible=false;
 for(const part of neck.children)if(part.isMesh)part.visible=false;
 for(const socket of Object.values(rig.joints.shoulderSockets))socket.visible=false;rig.joints.collar.visible=false;
 neck.position.set(...BONES.neck);head.position.set(0,BONES.head[1]-BONES.neck[1],0);head.scale.setScalar(1);
 const helmet=rig.root.getObjectByName('OvalHelmet');helmet.scale.set(1,1,1);
 const referenceArms={};
 for(const [side,arm]of Object.entries(arms)){
  const s=arm.sign;arm.shoulder.position.set(s*BONES.shoulderX,BONES.shoulderY,0);arm.elbow.position.set(0,-BONES.upperLength,0);arm.hand.position.y=-BONES.forearmLength;
  for(const parent of [arm.shoulder,arm.elbow,arm.forearmTwist])for(const part of parent.children)if(part.isMesh)part.visible=false;
  // Keep the illuminated forearm cuff; the inherited hand-mounted ring made
  // a second thin band that moved separately with the palm.
  rig.root.getObjectByName(side+'WristFrame').visible=false;
  const upper=new THREE.Vector3(s*.3775,-.926,0).normalize(),lower=new THREE.Vector3(s*.2737,-.9618,0).normalize();
  arm.shoulder.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),upper);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),lower);arm.elbow.quaternion.copy(arm.shoulder.quaternion).invert().multiply(q);
  referenceArms[side]={shoulder:arm.shoulder.quaternion.clone(),elbow:arm.elbow.quaternion.clone()};
  const leg=legs[side];leg.hip.position.set(s*BONES.hipX,BONES.hipY,0);leg.knee.position.set(s*BONES.kneeX,BONES.kneeY,0);leg.ankle.position.set(s*BONES.ankleX,BONES.ankleY,0);
  for(const parent of [leg.hip,leg.knee,leg.ankle]){parent.quaternion.identity();for(const part of parent.children)if(part.isMesh)part.visible=false;}
 }
 rig.root.updateMatrixWorld(true);
 const portraitHead=installBlueprintHead(rig);
 // The breastplate and lateral returns have different surface directions.
 // A supporting shell reaches the plate from the side, closing the old gap.
 const rearOutline=[[512,329],[552,330],[589,333],[619,344],[647,382],[654,422],[644,463],[619,497],[568,513],[512,517],[456,513],[405,497],[380,463],[370,422],[377,382],[405,344],[435,333],[472,330]];
 const rear=sculptedVolume('PortraitChestRearReturn',rearOutline,torso,white,{front:.03,back:-.13,bulge:.02,backBulge:.02,bevel:.055,rows:64,columns:160});
 // Roll the dorsal shell into a shared perimeter instead of extruding a box.
 // The upper front retreats behind the black neck well.
 {
  const p=rear.geometry.attributes.position,count=rear.userData.volumeCount,stride=161;
  for(let i=0;i<count;i++){
   const r=i===0?0:(1+Math.floor((i-1)/stride))/64,dome=Math.sqrt(Math.max(0,1-r*r));
   const x=p.getX(i),y=p.getY(i),top=THREE.MathUtils.smoothstep(y,1.46,1.58),roll=-.025-.085*top;
   const crown=.206-.052*(x/.285)**2-.026*((y-1.36)/.25)**2;
   const socket=top*(1-THREE.MathUtils.smoothstep(Math.abs(x),.12,.215));
   p.setZ(i,THREE.MathUtils.lerp(crown-.25*socket,roll,THREE.MathUtils.smoothstep(r,.92,1)));
   p.setZ(i+count,-.025-.125*Math.sqrt(dome*dome+(.68*top*r)**2));
  }
  rear.geometry.computeVertexNormals();rear.geometry.computeBoundingSphere();rear.userData.referenceSurface=false;
 }
 const abdominalOutline=FRONT.abdomen.map(([x,y])=>[512+(x-512)*1.22,y+24]),chestTrace=registerChestJunction(abdominalOutline);
 const tracedChest=createTracedBreastplate(torso,white,chestTrace),chest=tracedChest.chest,breastplate=tracedChest.outline;
 const chestSide=tracedChest.leftSide;
 const rightChestSide=chestSide.map(([x,y])=>[1024-x,y]).reverse();
 const sideReturns=[];
 for(const [name,p]of [['LeftChestSideArmor',chestSide],['RightChestSideArmor',rightChestSide]]){
  const panel=sculptedVolume(name,p,torso,white,{front:.12,back:-.05,bulge:.035,bevel:.018,outlineCurve:softPanelCurve(p,torso)});
  thinCurvedArmor(panel,{peak:.160,curveX:.034,curveY:.022,thickness:.014});
  settleChestReturn(panel,chest,.006,true);
  panel.userData.referenceSurface=true;
  panel.userData.referencePixel=chest.userData.referencePixel;
  sideReturns.push(panel);
 }
 {
  const p=rear.geometry.attributes.position;
  const outlines=sideReturns.map(panel=>Array.from({length:128},(_,i)=>panel.userData.curve.getPoint(i/128)));
  const contains=(points,x,y)=>{let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;};
  for(let i=0;i<rear.userData.volumeCount;i++){
   const x=p.getX(i),y=p.getY(i);let z=Math.min(p.getZ(i),chest.userData.depthAt(x,y)-.025);
   // The dorsal shell also needs a real recessed neck well. Its front face
   // must not continue upward through the front collar's open neckline.
   const neckWell=THREE.MathUtils.smoothstep(y,1.445,1.495)*(1-THREE.MathUtils.smoothstep(Math.abs(x),.11,.19));
   z=Math.min(z,THREE.MathUtils.lerp(z,-.055,neckWell));
   sideReturns.forEach((panel,k)=>{if(contains(outlines[k],x,y))z=Math.min(z,panel.userData.depthAt(x,y)-.012);});
   p.setZ(i,z);
  }
  rear.geometry.computeVertexNormals();
  const n=rear.geometry.attributes.normal,count=rear.userData.volumeCount;
  for(let k=0;k<=160;k++){const a=1+63*161+k,b=a+count,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
  rear.geometry.computeBoundingSphere();
 }
 rig.torsoSidewalls=installTorsoSidewalls(torso,chest,sideReturns,rear,white,seam);
 const abdomen=sculptedVolume('PortraitAbdominalArmor',abdominalOutline,torso,white,{front:.128,back:.065,bulge:.025,rows:64,columns:256});thinCurvedArmor(abdomen,{peak:.15,curveX:.017,curveY:.004,thickness:.035});abdomen.userData.referenceSurface=false;
 rig.chestJunction=installTracedChestJunction(torso,chest,abdomen,chestTrace);rig.chestLowerTrim=rig.chestJunction.band;
 rig.abdominalSeam=closeAbdominalSeam(abdomen,rig.chestJunction.band.material);
 const waistOutline=[[420,514],[474,507],[512,505],[550,508],[604,514],[615,580],[603,615],[590,638],[550,655],[482,655],[440,641],[420,615],[409,580]];
 sculptedVolume('PortraitSegmentedWaist',waistOutline,torso,dark,{front:.070,back:-.13,bulge:.025,bevel:.025,hardSurface:true});
 for(const points of [[[460,601],[563,601],[553,630],[471,630]],[[471,635],[552,635],[547,653],[481,654]]])sculptedVolume('PortraitWaistFlexPlate',points,torso,trim,{front:.108,back:.073,bulge:.006});
 const pelvicOutline=[[450,677],[479,690],[512,695],[545,690],[574,677],[569,711],[550,750],[537,786],[489,788],[471,749],[454,711]];
 const pelvis=sculptedVolume('PortraitPelvicArmor',pelvicOutline,torso,white,{front:.105,back:-.128,bulge:.040,bevel:.025,hardSurface:true});pelvis.userData.referenceSurface=false;
 rig.pelvicShell=installPelvicShell(rig,pelvis,white);
 // Keep a solid return to the hip sockets instead of a floating front plate.
 for(const [i,p]of [[[431,558],[424,585],[436,620],[452,637]],mirror([[431,558],[424,585],[436,620],[452,637]])].entries())sculptedVolume('PortraitWaistSideRail'+i,p,torso,trim,{front:.105,back:.075,bulge:.006,bevel:.012,hardSurface:true});
 // The collar is a genuine open U-shaped band with a recessed inner return.
 const outside=[[426,300],[432,322],[451,344],[478,357],[512,362],[547,355],[577,339],[596,313]],inside=[[456,292],[462,312],[477,328],[493,335],[512,337],[533,333],[551,319],[565,291]];
 const oc=new THREE.CatmullRomCurve3(outside.map(p=>blueprintPoint(p))),ic=new THREE.CatmullRomCurve3(inside.map(p=>blueprintPoint(p))),positions=[],indices=[],cols=96;
 for(let row=0;row<8;row++)for(let k=0;k<=cols;k++){const r=row/7,p=oc.getPoint(k/cols).lerp(ic.getPoint(k/cols),r);positions.push(p.x,p.y,.134-.076*r+.010*Math.sin(Math.PI*r));}
 for(let row=0;row<7;row++)for(let k=0;k<cols;k++){const a=row*(cols+1)+k,b=a+cols+1;indices.push(a,a+1,b,a+1,b+1,b);}
 const collarGeometry=new THREE.BufferGeometry();collarGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));collarGeometry.setIndex(indices);fitCollarRim(collarGeometry,chest);
 const solidCollar=addPart('PortraitRecessedCollar',collarGeometry,trim,torso);
 for(const side of ['Left','Right']){
  const support=addPart(side+'MoldedShoulderSupport',makeShoulderSupport(side,chest),white,torso);support.userData.referenceSurface=false;
  const patch=addPart(side+'PortraitClavicle',makeShoulderBridge(side,chest),silver,torso);patch.userData.referenceSurface=false;
  alignRearShoulderTrim(patch.geometry,rear);
 }
 // The two shoulder strips now finish as one rear wrap. Their matching end
 // sections share normals so the center reads as a continuous molded frame.
 {
  const a=rig.root.getObjectByName('LeftPortraitClavicle').geometry.attributes.normal,b=rig.root.getObjectByName('RightPortraitClavicle').geometry.attributes.normal;
  for(let layer=0;layer<2;layer++)for(let col=0;col<=12;col++){
   const i=layer*845+64*13+col,n=new THREE.Vector3().fromBufferAttribute(a,i).add(new THREE.Vector3().fromBufferAttribute(b,i)).normalize();a.setXYZ(i,n.x,n.y,n.z);b.setXYZ(i,n.x,n.y,n.z);
  }
 }
 const returnPositions=[],returnIndices=[];
 for(let row=0;row<5;row++)for(let k=0;k<=cols;k++){const p=oc.getPoint(k/cols),r=row/4;returnPositions.push(p.x,p.y,.134*(1-r));}
 for(let row=0;row<4;row++)for(let k=0;k<cols;k++){const a=row*(cols+1)+k,b=a+cols+1;returnIndices.push(a,b,a+1,a+1,b,b+1);}
 const collarReturn=new THREE.BufferGeometry();collarReturn.setAttribute('position',new THREE.Float32BufferAttribute(returnPositions,3));collarReturn.setIndex(returnIndices);collarReturn.computeVertexNormals();addPart('PortraitCollarRecessReturn',collarReturn,trim,torso);
 const neckProfile=[[-.108,.055],[-.078,.061],[-.040,.071],[0,.081],[.040,.089],[.072,.094]].map(([y,r])=>new THREE.Vector2(r,y));
 addPart('PortraitTaperedSegmentedNeck',new THREE.LatheGeometry(neckProfile,64),dark,neck);
 for(const [y,r]of [[-.075,.062],[-.038,.072],[.002,.082],[.040,.090]])ring('PortraitNeckPanelJoint',r,.002,neck,trim,[0,y,0]);
 rig.neckArmor=installNeckArmor(rig,solidCollar,ic);
 // Shoulder covers have a carrier on the same axle, independent of the
 // humerus. All exposed hinge bearings remain part of the connected chain.
 const armor={},legShapes=[];
 for(const [side,arm]of Object.entries(arms)){
  const s=arm.sign,left=side==='left',points=key=>left?FRONT[key]:mirror(FRONT[key]);
  const carrier=new THREE.Group();carrier.name=side+'PortraitShoulderCarrier';carrier.position.copy(arm.shoulder.position);carrier.quaternion.identity().slerp(arm.shoulder.quaternion,.25);torso.add(carrier);arm.armorCapHinge=carrier;
  const cap=sculptedVolume(side+'PortraitShoulderCap',points('leftCap'),carrier,white,{front:.071,back:-.075,bulge:.046,bevel:.066});
  cap.position.x=-s*.018;cap.userData.referenceSurface=false;
  formShoulderGuard(cap);
  const upper=installReferenceUpperArm(arm.shoulder,white,s);
  upper.userData.referenceSurface=false;
  const lower=armorSleeve(side+'PortraitForearm',arm.forearmTwist,white,[[-.080,.085,.088,0],[-.12,.096,.100,.004],[-.17,.096,.100,.003],[-.23,.089,.094,.001],[-.29,.080,.084,0],[-.337,.073,.077,0]],{sign:s,topTilt:0,bottomTilt:.002,elbowSaddle:.072});
  lower.userData.referenceSurface=false;
  innerLink(side+'ConnectedHumerusFrame',arm.shoulder,arm.elbow.position.toArray(),.047,blackJoint);
  const shoulderSocket=addPart(side+'ContinuousBlackShoulderSocket',new THREE.SphereGeometry(.078,48,32),blackJoint,arm.shoulder,[0,-.006,0]);shoulderSocket.scale.set(1,.95,.92);
  innerLink(side+'ConnectedForearmFrame',arm.forearmTwist,arm.hand.position.toArray(),.045,blackJoint);
  const shoulderPoints=[[363,340],[379,350],[389,380],[379,418],[363,463],[352,450],[341,425],[316,420],[328,393],[351,379],[358,361]];
  const shoulderArmor=sculptedVolume(side+'PortraitShoulderMechanism',left?shoulderPoints:mirror(shoulderPoints),arm.shoulder,blackJoint,{front:.065,back:-.073,bulge:.018,bevel:.025,hardSurface:true});
  shoulderArmor.scale.setScalar(.94);
  shoulderArmor.userData.referenceSurface=false;
  for(const p of [[[366,356],[360,377],[342,397],[342,417]],[[374,382],[361,396],[359,419],[366,439]]])surfaceLine(side+'ShoulderMechanismPanelJoint',left?p:mirror(p),shoulderArmor,blackJoint,.0006);
  const axle=addPart(side+'ShoulderAxle',new THREE.CylinderGeometry(.044,.044,.090,48),blackJoint,torso,[s*.262,BONES.shoulderY+.050,0]);axle.rotation.z=Math.PI/2;
  const mountA=new THREE.Vector3(s*.262,BONES.shoulderY+.050,0),mountB=arm.shoulder.position.clone(),mountDirection=mountB.clone().sub(mountA),mount=addPart(side+'UpperShoulderChestConnector',new THREE.CylinderGeometry(.030,.030,mountDirection.length(),40),blackJoint,torso,mountA.clone().lerp(mountB,.5).toArray());mount.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),mountDirection.normalize());
  const elbowCore=addPart(side+'PortraitElbowCore',new THREE.CylinderGeometry(.066,.066,.124,64),blackJoint,arm.elbow);elbowCore.rotation.z=Math.PI/2;
  for(const x of [-.044,0,.044])ring(side+'ElbowBearingGroove',.066,.0018,arm.elbow,blackJoint,[x,0,0],'x');
  for(const sign of [-1,1]){
   const pin=addPart(side+'PortraitElbowBearing',new THREE.CylinderGeometry(.051,.051,.012,48),blackJoint,arm.elbow,[sign*.059,0,0]);pin.rotation.z=Math.PI/2;
   ring(side+'ElbowFlexRib',.062,.0018,arm.elbow,blackJoint,[sign*.024,0,0],'x');
  }
  const wristY=-BONES.forearmLength;
  addPart(side+'PortraitWristCore',new THREE.SphereGeometry(.055,48,32),blackJoint,arm.forearmTwist,[0,wristY,0]);
  arm.insetWrist=installInsetWrist(arm.forearmTwist,s,light,blackRubber);
  arm.armorUpperRadius=.104;arm.armorLowerRadius=.102;arm.armorUpperStart=upper.userData.upperArmBounds.start;arm.armorUpperEnd=upper.userData.upperArmBounds.end;
  armor[side]={cap,upper,lower};
  for(const part of arm.palm.children)if(part.isMesh&&part.material===white)part.visible=false;
  const palmPoints=[[222,764],[245,768],[254,789],[252,815],[235,836],[206,841],[182,838],[185,811],[193,787],[207,772]];
  const palmArmor=sculptedVolume(side+'PortraitPalmArmor',left?palmPoints:mirror(palmPoints),arm.palm,white,{front:.018,back:-.015,bulge:.012,backBulge:.004,bevel:.020});thinCurvedArmor(palmArmor,{peak:.050,curveX:.009,curveY:.004,thickness:.010});
  // Fine source-design panel joins run along the shells, without changing
  // their depth or simulating seams with broad painted black stripes.
  const upperSeam=left?[[298,438],[284,473],[270,513],[265,532]]:mirror([[298,438],[284,473],[270,513],[265,532]]);
  surfaceLine(side+'UpperShellPanelJoin',upperSeam,upper,seam,.00055);
  const foreSeam=left?[[260,596],[248,639],[237,683],[226,728]]:mirror([[260,596],[248,639],[237,683],[226,728]]);
  surfaceLine(side+'ForearmShellPanelJoin',foreSeam,lower,seam,.00055);
  const leg=legs[side];
  innerLink(side+'ConnectedThighFrame',leg.hip,leg.knee.position.toArray(),.071);
  innerLink(side+'ConnectedShinFrame',leg.knee,leg.ankle.position.toArray(),.062);
  const hipPoints=[[402,676],[429,678],[455,695],[468,722],[448,748],[420,728],[393,714],[376,706],[384,688]];
  const hipMechanism=sculptedVolume(side+'PortraitHipMechanism',left?hipPoints:mirror(hipPoints),leg.hip,dark,{front:.081,back:-.091,bulge:.022,bevel:.025,hardSurface:true});hipMechanism.userData.referenceSurface=false;
  ring(side+'HipBearingReturn',.101,.006,leg.hip,trim,[0,0,.009],'z');
  const thigh=sculptedVolume(side+'PortraitThigh',points('leftThigh'),leg.hip,white,{front:.078,back:-.108,bulge:.062,bevel:.139,curveX:.018,curveY:.012});
  const kneeCore=addPart(side+'PortraitKneeMechanism',new THREE.CylinderGeometry(.111,.111,.194,64),dark,leg.knee);kneeCore.rotation.z=Math.PI/2;
  kneeCore.userData.referenceSurface=false;
  for(const sign of [-1,1]){const hub=addPart(side+'KneeBearing',new THREE.CylinderGeometry(.084,.084,.019,48),trim,leg.knee,[sign*.094,0,0]);hub.rotation.z=Math.PI/2;}
  sculptedVolume(side+'PortraitKneecap',points('leftKnee'),leg.knee,white,{front:.105,back:.076,bulge:.036});
  const shin=sculptedVolume(side+'PortraitShin',points('leftShin'),leg.knee,white,{front:.067,back:-.107,bulge:.065,bevel:.112,curveX:.012,curveY:.008});
  const ankleCore=addPart(side+'PortraitAnkleMechanism',new THREE.CylinderGeometry(.092,.092,.162,48),dark,leg.ankle);ankleCore.rotation.z=Math.PI/2;
  ankleCore.userData.referenceSurface=false;
  const boot=portraitFoot(side+'PortraitBoot',leg.ankle,white,s);
  boot.scale.set(.86,1,.82);
  surfaceLine(side+'ThighPanelJoint',left?[[403,722],[397,792],[394,864],[398,945]]:mirror([[403,722],[397,792],[394,864],[398,945]]),thigh,seam,.0006);
  surfaceLine(side+'ShinPanelJoint',left?[[387,1099],[385,1160],[381,1229],[376,1306]]:mirror([[387,1099],[385,1160],[381,1229],[376,1306]]),shin,seam,.0006);
  portraitFoot(side+'PortraitBootSole',leg.ankle,blackRubber,s,true).scale.copy(boot.scale);
  leg.portraitThigh=thigh;
  legShapes.push({type:'capsule',node:leg.hip,a:new THREE.Vector3(s*.03,-.10,0),b:new THREE.Vector3(s*.03,-.51,0),radius:.151},{type:'capsule',node:leg.knee,a:new THREE.Vector3(),b:new THREE.Vector3(),radius:.114},{type:'capsule',node:leg.knee,a:new THREE.Vector3(s*.01,-.16,0),b:new THREE.Vector3(s*.035,-.53,0),radius:.135},{type:'box',node:leg.ankle,center:new THREE.Vector3(0,-.16,.082),half:new THREE.Vector3(.142,.16,.172),radius:.039});
 }
 const waistFrame=installConnectedWaist(rig);rig.waistFrame=waistFrame;rig.waistWrap=installWaistWrap(torso,blackJoint);
 if(rig.pelvicShell)waistFrame.bridge.visible=false;
 for(const part of torso.children)if(part.isMesh&&/^Portrait(SegmentedWaist|WaistFlexPlate|WaistSideRail)/.test(part.name))part.visible=false;
 // Keep the connected pelvic core inside the new midriff plates, rather
 // than letting its old broad rear cover hide their articulated seams.
 {
  const p=waistFrame.bridge.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),blend=THREE.MathUtils.smoothstep(y,.88,.93);if(!blend)continue;
   const r=rig.waistWrap.radiusAt(y),x=p.getX(i),z=p.getZ(i),q=Math.hypot(x/(r.x-.009),z/(r.z-.009));
   if(q>1){const scale=THREE.MathUtils.lerp(1,1/q,blend);p.setX(i,x*scale);p.setZ(i,z*scale);}
  }
  waistFrame.bridge.geometry.computeVertexNormals();waistFrame.bridge.geometry.computeBoundingSphere();
 }
 finishGraphiteTrims(rig.root,new Set([trim,blackJoint,rig.chestJunction.band.material,...rig.chestJunction.corners.map(p=>p.material),rig.neckArmor.collar.material,waistFrame.bridge.material]));
 blackJoint.color.setHex(0x06080c);Object.assign(blackJoint,{roughness:.34,metalness:.28,clearcoat:.25,envMapIntensity:.6});blackJoint.normalScale.set(.10,.10);
 silver.normalMap=blackJoint.normalMap;silver.normalScale=new THREE.Vector2(.08,.08);silver.needsUpdate=true;
 if(!rig.pelvicShell)surfaceLine('PelvisPanelJoin',[[463,700],[480,731],[493,758],[501,780]],pelvis,seam,.00045);
 const bodyFields=[silhouetteDistance(FRONT.chest.map(p=>blueprintPoint(p)),.215,-.16),silhouetteDistance(breastplate.map(p=>blueprintPoint(p)),.268,-.16),silhouetteDistance(waistOutline.map(p=>blueprintPoint(p)),.13,-.14),silhouetteDistance(waistFrame.outline.map(p=>blueprintPoint(p)),.14,-.14)];
 const distanceScratch={};
 rig.armorBodyDistance=(p,out={})=>{out.distance=Infinity;for(const field of bodyFields){field(p,distanceScratch);if(distanceScratch.distance<out.distance)Object.assign(out,distanceScratch);}return out;};
 rig.helmetCollision={radii:[.255,.267,.223],offset:[0,0,.012]};
 rig.legBarrier=createFurnitureField(legShapes,torso,{kind:'legs',clearance:.002});
 rig.armorRecoveryDirections=[[[.55,-.72,.42],[.12,.05,.99]],[[.75,-.4,.5],[.35,.2,.9]],[[.9,.05,.4],[.7,.3,.6]],[[.3775,-.926,0],[.2737,-.9618,0]]];
 const stops=createArmorStops(rig,armor),armSmoother=createArmSmoother(arms),baseUpdate=rig.update,fallback={left:0,right:0};let movementTime=0;rig.armSmoother=armSmoother;
 rig.legBarrier.prepare(torso,true);stops.update({collisions:true,legCollisions:true});
 const oldControllerFit=rig.controllerRig.fit;if(oldControllerFit)Object.assign(oldControllerFit,{minimumDepth:.72,minimumHeight:1,maxYaw:.08,maxRoll:.08,bendX:1.1,bendY:.8,bendZ:0});
 Object.assign(rig.phoneRig.fit,{y:1.40,z:.65,bendX:1.2,bendY:1.4,bendZ:0,twist:-.7});
 rig.update=(state={},motion=1,mode='3d',animation,obstacles=[])=>{
  const portraitStyle=state.faceStyle==='portrait'||!state.faceStyle;
  baseUpdate({...state,faceStyle:portraitStyle?'led':state.faceStyle,collisions:false,legCollisions:false,solidArmShells:true},motion,mode,animation,obstacles);
  movementTime+=animation?.dt||0;
  for(const [side,arm]of Object.entries(arms)){
   const wanted=state.tracking&&state[side+'Depth']<.2&&!(state[side+'HandTracked']>.5)&&!state.actionBody&&!state.companionMode&&!state.mouseEnabled?1:0;
   fallback[side]+=(wanted-fallback[side])*(1-Math.exp(-(animation?.dt||0)*2.5));
   if(fallback[side]>.001){const phase=side==='left'?.7:3.1,weight=fallback[side]*motion;arm.shoulder.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.009*Math.sin(movementTime*.61+phase)*weight,0,.006*Math.sin(movementTime*.43+phase)*weight)));}
  }
  const size=THREE.MathUtils.clamp(state.headSize??1,.8,1.25),neckHeight=THREE.MathUtils.clamp(Number.isFinite(state.neckHeight)?state.neckHeight:0,-.05,.03);
  neck.position.set(...BONES.neck);head.position.set(0,BONES.head[1]-BONES.neck[1]+.248*(size-1)+neckHeight,0);head.scale.setScalar(size);rig.neckArmor.setHeight(neckHeight);
  if(!state.headShape||state.headShape==='reference')helmet.scale.set(1,1,1);
  portraitHead.enabled.value=portraitStyle?1:0;
  for(const ear of portraitHead.ears)ear.part.position.x=ear.sign*ear.x*helmet.scale.x;
  if(state.bodyFinish==='gloss'||!state.bodyFinish){white.color.setHex(0xdedee3);Object.assign(white,{metalness:.13,roughness:.23,clearcoat:.90,clearcoatRoughness:.13,envMapIntensity:.9});dark.color.setHex(0x10141a);Object.assign(dark,{metalness:.54,roughness:.30,clearcoat:.25});}
  for(const leg of Object.values(legs))if(!state.actionBody)leg.hip.rotation.z=0;
  if(rig.controllerRig.weight<.001)for(const [side,arm]of Object.entries(arms))if(!(state[side+'HandTracked']>.1)&&!state.actionBody){for(const [finger,digit]of Object.entries(arm.fingerBones))for(let i=0;i<3;i++)digit.segments[i].rotation.x=(finger==='Thumb'?[.28,.32,.14]:[.14,.27,.16])[i]+(finger==='Pinky'?.07:0);}
  pelvis.scale.y=rig.pelvicShell||mode==='3d-full'||state.actionStand>.8?1:.82;pelvis.position.y=BONES.hipY*(1-pelvis.scale.y);
  armSmoother.update(animation?.dt,animation?.amount??.65,!state.actionBody&&!state.companionMode&&!(state.padHolding&&state.padConnected)&&!state.phoneEnabled);
  torso.updateWorldMatrix(true,true);rig.legBarrier.prepare(torso,state.legCollisions!==false);stops.update(state.active&&state.tracking&&animation?{...state,armorRecoveryStep:animation.dt*1.5}:state,obstacles);armSmoother.commit();
  // Commit held-prop contact after the armor sweep, using the clear extended grip.
  if(rig.controllerRig.weight>.99&&!state.phoneEnabled&&!state.actionBody)rig.controllerRig.update(state,0);
  rig.phoneRig.enforce();
  rig.referenceSurfaces?.update();
  rig.neckArmor.update();
 };
 rig.armor={...armor,chest,pelvis};rig.armorStops=stops;rig.portraitHelmet=portraitHead;rig.referenceArms=referenceArms;rig.materials.armorTrim=trim;rig.materials.armorSeam=seam;rig.blueprint=FRONT;
 rig.update({bodyFinish:'gloss',headShape:'reference',headSize:1,faceStyle:'portrait',collisions:true,legCollisions:true},1,'3d-full');
 return rig;
}
