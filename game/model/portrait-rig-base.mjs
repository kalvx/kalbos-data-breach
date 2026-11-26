import {createPhoneRig} from './phone-rig.mjs';
import {createBodyFinish} from './body-materials.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {FINGERS,JOINTS} from './hands.mjs';
import {easeJoint,armSmoothingAmount,smoothingSettings} from './smoothing.mjs';
import {CHEST_OUTLINE,createCollisionGuard,solveTwoBoneIK} from './collision.mjs';
import {createVisorMaterial} from './face-display.mjs';
import {createSolidEyes} from './eyes3d.mjs';
import {headDimensions} from './head-shape.mjs';
import {createFurnitureField} from './furniture-collision.mjs';
import {createControllerRig} from './portrait-controller-rig.mjs';
import {HandRest} from './hand-rest.mjs';
import {transportedArmRotation,stableForearmTwist} from './portrait-motion.mjs';
import {DeskUsePose} from './desktop-follow.mjs';
// Complete connected mechanical character. Dimensions are in metres, with the
// approved front/side/back references controlling the white shells and joints.
export function createRobot3D(faceTexture){
  const root=new THREE.Group();root.name='RobotLive_FullBody';
  const torso=new THREE.Group();root.add(torso);torso.name='TorsoRig';
  const white=new THREE.MeshPhysicalMaterial({color:0xd9dcda,metalness:.08,roughness:.30,clearcoat:.85,clearcoatRoughness:.16,envMapIntensity:.75});
  const dark=new THREE.MeshPhysicalMaterial({color:0x111822,metalness:.62,roughness:.32,clearcoat:.4,envMapIntensity:1});
  const edge=new THREE.MeshStandardMaterial({color:0x313a43,metalness:.7,roughness:.36});
  const glass=new THREE.MeshPhysicalMaterial({color:0x02070b,metalness:.12,roughness:.17,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.40});
  const light=new THREE.MeshBasicMaterial({color:0x28dfff,toneMapped:false});
  const socketMetal=new THREE.MeshStandardMaterial({color:0x18222b,metalness:.65,roughness:.42,envMapIntensity:.55});
  const innerGlow=new THREE.MeshStandardMaterial({color:0x07303b,emissive:0x16c8ed,emissiveIntensity:.65,metalness:.2,roughness:.4});
  const bodyFinish=createBodyFinish({white,dark,edge,socketMetal});
  const socketLights=[],shoulderSockets={};
  function mesh(geometry,material,parent,position=[0,0,0]){const object=new THREE.Mesh(geometry,material);object.position.set(...position);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;}
  function box(w,h,d,r,material,parent,position){return mesh(new RoundedBoxGeometry(w,h,d,4,r),material,parent,position);}
  function ball(radius,material,parent,position,scale=[1,1,1]){const object=mesh(new THREE.SphereGeometry(radius,48,32),material,parent,position);object.scale.set(...scale);return object;}
  function cylinder(r1,r2,h,material,parent,position){return mesh(new THREE.CylinderGeometry(r1,r2,h,48),material,parent,position);}
  function ring(radius,tube,material,parent,position,axis='y'){const object=mesh(new THREE.TorusGeometry(radius,tube,12,64),material,parent,position);if(axis==='y')object.rotation.x=Math.PI/2;if(axis==='x')object.rotation.y=Math.PI/2;return object;}
  function shell(points,depth,material,parent,position,bevel=.018){const shape=new THREE.Shape();points.forEach(([x,y],i)=>(i?shape.lineTo:shape.moveTo).call(shape,x,y));shape.closePath();return mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:32}),material,parent,position);}
  // Broader pectoral armor, with a lower, wider collar cutout. Avoid the tall
  // white tabs that crowded the neck and exposed a thin slab from the side.
  box(.58,.49,.30,.10,dark,torso,[0,1.18,0]);
  const chest=CHEST_OUTLINE;
  const chestFrame=shell(chest,.078,edge,torso,[0,1.18,.102],.019);chestFrame.name='BroadChestFrame';
  shell(chest.map(([x,y])=>[x*.971,y*.97]),.067,white,torso,[0,1.183,.153],.020);
  // A convex front surface catches moving highlights instead of looking like a
  // flat polygon. Concentric contour rings preserve the approved plate outline.
  const surfacePositions=[0,0,.088],surfaceIndices=[],contour=chest.map(([x,y])=>[x*.971,y*.97]);
  for(let row=1;row<=12;row++){const r=row/12;for(const [x,y] of contour)surfacePositions.push(x*r,y*r,.088*(1-r*r));}
  const n=contour.length;for(let i=0;i<n;i++)surfaceIndices.push(0,1+(i+1)%n,1+i);
  for(let row=1;row<12;row++)for(let i=0;i<n;i++){const a=1+(row-1)*n+i,b=1+(row-1)*n+(i+1)%n,c=a+n,d=b+n;surfaceIndices.push(a,b,c,b,d,c);}
  const surface=new THREE.BufferGeometry();surface.setAttribute('position',new THREE.Float32BufferAttribute(surfacePositions,3));surface.setIndex(surfaceIndices);surface.computeVertexNormals();const pectoral=mesh(surface,white,torso,[0,1.183,.240]);pectoral.name='ConvexPectoralArmor';
  shell([[-.285,.205],[-.165,.222],[-.120,.142],[.120,.142],[.165,.222],[.285,.205],[.335,.09],[.308,-.12],[.215,-.245],[-.215,-.245],[-.308,-.12],[-.335,.09]],.070,white,torso,[0,1.18,-.205],.021);
  for(const sign of [-1,1]){box(.043,.20,.28,.017,edge,torso,[sign*.303,1.08,-.008]);}
  // These are actual open wells: inner and outer walls plus an annular lip,
  // with a recessed floor. There is no filled cylinder cap across the opening.
  function jointWell(name,parent,outer,inner,depth){
    const group=new THREE.Group();group.name=name;parent.add(group);
    const profile=[[inner,-depth],[inner,-.012],[inner+.004,0],[outer-.006,0],[outer,-.018],[outer-.003,-.035],[outer-.006,-depth],[inner,-depth]].map(([r,y])=>new THREE.Vector2(r,y));
    const wall=mesh(new THREE.LatheGeometry(profile.reverse(),64),socketMetal,group);wall.name=name+'InnerWall';
    const floor=cylinder(inner,inner,.010,dark,group,[0,-depth-.005,0]);floor.name=name+'RecessedFloor';
    ring(outer-.006,.010,white,group,[0,-.008,0]);
    const glow=ring(inner-.002,.004,innerGlow,group,[0,-.044,0]);glow.name=name+'InsetLight';
    return group;
  }
  for(const [side,sign] of [['left',-1],['right',1]]){
    const well=jointWell(side+'ShoulderSocket',torso,.155,.120,.125);
    well.position.set(sign*.395,1.305,0);well.rotation.z=-sign*Math.PI/2;shoulderSockets[side]=well;
    const lamp=new THREE.PointLight(0x22cfff,.07,.30,2);lamp.position.set(0,-.058,.025);well.add(lamp);socketLights.push(lamp);
  }
  const collar=jointWell('RecessedNeckCollar',torso,.157,.117,.064);collar.position.set(0,1.455,0);
  // Segmented waist. The small plain abdominal plate matches the reference.
  for(let i=0;i<3;i++){const width=.35-i*.035;box(width,.084,.225,.026,dark,torso,[0,.914-i*.073,-.005]);}
  shell([[-.173,.077],[.173,.077],[.138,-.065],[-.138,-.065]],.043,white,torso,[0,.855,.124],.014);
  for(const sign of [-1,1])for(let i=0;i<3;i++)box(.040,.063,.14,.012,edge,torso,[sign*(.185-i*.012),.903-i*.075,-.022]);
  box(.38,.18,.26,.07,dark,torso,[0,.66,-.005]);
  const pelvisGuard=shell([[-.19,.116],[-.08,.137],[.08,.137],[.19,.116],[.13,-.06],[.075,-.166],[-.075,-.166],[-.13,-.06]],.065,white,torso,[0,.668,.112],.021);pelvisGuard.name='FrontPelvisGuard';
  box(.31,.15,.07,.045,white,torso,[0,.667,-.157]);
  // A true neck bone rooted inside the collar, with overlapping ring sections.
  const neck=new THREE.Group();neck.name='NeckBone';neck.position.set(0,1.44,0);torso.add(neck);
  ball(.105,dark,neck,[0,.02,0],[1,.8,1]);
  for(let i=0;i<5;i++){const radius=.086-i*.002;cylinder(radius,radius+.002,.047,dark,neck,[0,.047+i*.036,0]);ring(radius,.0035,edge,neck,[0,.030+i*.036,0]);}
  const head=new THREE.Group();head.name='Head';head.position.set(0,.432,0);neck.add(head);
  // A shallow horizontal oval, with the whole helmet lowered enough to keep
  // the visible neck slightly shorter despite reducing the helmet's height.
  const helmet=new THREE.Group();helmet.name='OvalHelmet';helmet.scale.set(1.04,.91,1);head.add(helmet);
  ball(.275,white,helmet,[0,0,0],[1,1.06,.9]);
  const visorMaterial=createVisorMaterial(faceTexture);
  const facePlate=ball(.242,visorMaterial,helmet,[0,0,.143],[1,1.05,.5]);facePlate.name='GlossyBlackFaceplate';
  // Preserve the earlier smooth and raised concepts as selectable styles.
  const positions=[],uv=[],indices=[],sx=40,sy=40;
  for(let iy=0;iy<=sy;iy++)for(let ix=0;ix<=sx;ix++){
    const u=ix/sx,v=iy/sy,x=(u-.5)*.402,y=(v-.5)*.428;
    const z=.143+.121*Math.sqrt(Math.max(.015,1-(x/.242)**2-(y/.2541)**2))+.0014;
    positions.push(x,y,z);uv.push(u,v);
  }
  for(let iy=0;iy<sy;iy++)for(let ix=0;ix<sx;ix++){const a=iy*(sx+1)+ix,b=a+sx+1;indices.push(a,a+1,b,a+1,b+1,b);}
  const screenGeometry=new THREE.BufferGeometry();screenGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));screenGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));screenGeometry.setIndex(indices);screenGeometry.computeVertexNormals();
  const faceDecal=mesh(screenGeometry,new THREE.MeshBasicMaterial({map:faceTexture,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}),helmet);faceDecal.name='LegacySmoothFaceDisplay';
  const solidEyes=createSolidEyes(helmet);
  const earParts=[];
  for(const sign of [-1,1]){
    const housing=cylinder(.108,.108,.072,white,head,[sign*.284,0,-.012]);housing.rotation.z=Math.PI/2;
    const disk=cylinder(.090,.090,.077,dark,head,[sign*.302,0,-.012]);disk.rotation.z=Math.PI/2;
    const earRing=ring(.077,.008,light,head,[sign*.345,0,-.012],'x');earRing.name=sign<0?'leftEarRing':'rightEarRing';disk.name=sign<0?'leftEarDisk':'rightEarDisk';
    const center=cylinder(.067,.067,.079,glass,head,[sign*.304,0,-.012]);center.rotation.z=Math.PI/2;
    for(const part of [housing,disk,earRing,center])earParts.push({part,sign,offset:Math.abs(part.position.x)-.275*1.04});
  }
  // Small shell seams on the back remain visible during a model turn.
  // Omit full-circle shell seams: they crossed the front face display.
  const arms={},legs={},legCollisionShapes=[];
  function buildHand(parent,side){
    const hand=new THREE.Group();hand.name=side+'Hand';parent.add(hand);hand.position.y=-.455;
    const handColliders=[];
    const sample=(node,x,y,z,radius)=>{const value={node,local:new THREE.Vector3(x,y,z),radius,world:new THREE.Vector3(),worldRadius:radius};handColliders.push(value);return value;};
    for(const x of [-.026,0,.026])for(const y of [-.025,-.058,-.091])sample(hand,x,y,.006,.039);
    hand.scale.setScalar(1.45);
    cylinder(.048,.048,.057,dark,parent,[0,-.425,0]);
    ball(.059,dark,parent,[0,-.448,0]).name=side+'WristBall';
    ring(.047,.0045,edge,hand,[0,0,0]).name=side+'WristFrame';
    box(.105,.116,.059,.029,dark,hand,[0,-.057,0]);box(.106,.091,.026,.023,white,hand,[0,-.047,.030]);
    // Palm and fingers sit beyond the wrist ball; the wrist bone itself stays attached.
    const palm=new THREE.Group();palm.name=side+'PalmMount';hand.add(palm);
    for(const part of [...hand.children])if(part!==palm)palm.add(part);
    for(const collider of handColliders)if(collider.node===hand)collider.node=palm;
    const digits=[],fingerBones={};const thumbSign=side==='left'?1:-1;
    for(let finger=0;finger<4;finger++){
      const fingerName=FINGERS[finger];
      const fingerRoot=new THREE.Group();fingerRoot.position.set((1.5-finger)*.028*thumbSign,-.107,0);palm.add(fingerRoot);let joint=fingerRoot;const segments=[];
      for(let segment=0;segment<3;segment++){
        const fingerLength=[.95,1,.96,.80][finger];
        const length=[.040,.033,.026][segment]*fingerLength;const bone=new THREE.Group();bone.name=side+fingerName+JOINTS[segment];joint.add(bone);if(segment)bone.position.y=-[.040,.033][segment-1]*fingerLength;
        ball(.014,dark,bone,[0,0,0],[1,1,.9]);box(.024,length-.006,.026,.009,white,bone,[0,-length/2,.006]);bone.rotation.x=.14+segment*.13;segments.push(bone);joint=bone;
        const steps=Math.ceil(length/.015);for(let i=0;i<=steps;i++)sample(bone,0,-length*i/steps,.003,.021);
      }digits.push(segments);fingerBones[fingerName]={root:fingerRoot,segments};
    }
    const thumb=new THREE.Group();const inward=side==='left'?1:-1;thumb.position.set(inward*.058,-.025,.006);thumb.rotation.z=inward*.75;thumb.rotation.y=-inward*.35;palm.add(thumb);
    const thumbMount=ring(.019,.0035,white,palm,[inward*.058,-.026,.008],'x');thumbMount.name=side+'ThumbSwivelMount';
    let joint=thumb;const thumbSegments=[];
    for(let i=0;i<3;i++){
      const bone=new THREE.Group();bone.name=side+'Thumb'+JOINTS[i];if(i)bone.position.y=-.035;joint.add(bone);
      const knuckle=ball(.017,dark,bone,[0,0,0]);knuckle.name=side+'ThumbHinge'+i;
      if(i===0){
        // Arched metacarpal casing links the palm swivel to the first bend.
        // Both endpoints remain at their hinge centers as the thumb opposes.
        const arc=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.004,0),new THREE.Vector3(0,-.024,.010),new THREE.Vector3(0,-.044,0)]);
        const link=mesh(new THREE.TubeGeometry(arc,16,.011,12,false),white,bone);link.name=side+'ThumbBaseLink';link.scale.y=.035/.048;
      }else box(.028,.031,.029,.011,white,bone,[0,-.020,.005]);
      bone.rotation.x=.18;thumbSegments.push(bone);joint=bone;
      for(let k=0;k<=3;k++)sample(bone,0,-.04*k/3,.003,.024);
    }
    fingerBones.Thumb={root:thumb,segments:thumbSegments};
    const wristGuard=sample(hand,0,0,0,.05);wristGuard.fixedRadius=.068;wristGuard.externalOnly=true;
    sample(palm,0,0,0,.054).externalOnly=true;
    return {hand,palm,digits,fingerBones,handColliders};
  }
  for(const [side,sign] of [['left',-1],['right',1]]){
    // Fixed torso socket, exposed ball and closed upper-arm armor. The former
    // open hemisphere rotated into the chest and showed white crescent edges.
    const shoulder=new THREE.Group();shoulder.name=side+'ShoulderBone';shoulder.position.set(sign*.433,1.305,0);torso.add(shoulder);
    const axle=cylinder(.047,.047,.14,dark,torso,[sign*.349,1.305,0]);axle.rotation.z=Math.PI/2;
    ball(.105,dark,shoulder,[0,0,0]);
    ball(.106,white,shoulder,[0,-.128,0],[1,.69,1.10]);
    const hub=cylinder(.062,.062,.021,edge,shoulder,[sign*.101,0,0]);hub.rotation.z=Math.PI/2;
    cylinder(.063,.063,.377,dark,shoulder,[0,-.228,0]);
    box(.181,.320,.198,.055,white,shoulder,[0,-.250,.002]);
    const elbow=new THREE.Group();elbow.name=side+'ElbowBone';elbow.position.set(0,-.43,0);shoulder.add(elbow);ball(.079,dark,elbow,[0,0,0]);
    for(const s of [-1,1]){const pin=cylinder(.049,.049,.017,edge,elbow,[s*.071,0,0]);pin.rotation.z=Math.PI/2;}
    const forearmTwist=new THREE.Group();forearmTwist.name=side+'ForearmTwist';elbow.add(forearmTwist);
    const forearmProfile=[[.078,-.31],[.088,-.30],[.109,-.08],[.100,-.04],[.066,0]].map(([r,y])=>new THREE.Vector2(r,y*1.18));
    mesh(new THREE.LatheGeometry(forearmProfile,48),white,forearmTwist,[0,-.009,0]);
    cylinder(.067,.069,.3776,dark,forearmTwist,[0,-.1888,0]);
    cylinder(.088,.084,.033,white,forearmTwist,[0,-.3658,0]);ring(.084,.008,light,forearmTwist,[0,-.39176,0]);cylinder(.067,.067,.025,dark,forearmTwist,[0,-.40356,0]);
    const fingers=buildHand(forearmTwist,side);arms[side]={shoulder,elbow,forearmTwist,...fingers,sign};
    // Outboard thigh carrier: armor sits beside the hip ball, clear of the
    // pelvis. The knee and ankle inherit that offset as a connected chain.
    const hip=new THREE.Group();hip.name=side+'HipBone';hip.position.set(sign*.225,.75,-.006);torso.add(hip);
    const hipBall=ball(.105,dark,hip,[0,0,0]);hipBall.name=side+'HipBall';
    const hipHub=cylinder(.064,.064,.12,edge,hip,[sign*.08,0,0]);hipHub.rotation.z=Math.PI/2;hipHub.name=side+'HipSideAxle';
    const carrier=box(.080,.15,.115,.025,dark,hip,[sign*.12,-.105,0]);carrier.name=side+'ThighCarrier';
    const thigh=box(.270,.60,.275,.07,white,hip,[sign*.12,-.415,0]);thigh.name=side+'ThighArmor';
    const knee=new THREE.Group();knee.name=side+'KneeBone';knee.position.set(sign*.12,-.80,0);hip.add(knee);ball(.110,dark,knee,[0,0,0]);
    ball(.092,white,knee,[0,-.005,.102],[1,1.08,.45]);
    for(const s of [-1,1]){const pin=cylinder(.063,.063,.019,edge,knee,[s*.100,0,0]);pin.rotation.z=Math.PI/2;}
    const shinProfile=[[.076,-.48],[.082,-.455],[.092,-.19],[.111,-.08],[.085,-.035]].map(([r,y])=>new THREE.Vector2(r*1.15,y*1.13));
    mesh(new THREE.LatheGeometry(shinProfile,48),white,knee);cylinder(.067,.071,.54,dark,knee,[0,-.288,0]);
    const ankle=new THREE.Group();ankle.position.y=-.590;knee.add(ankle);ball(.085,dark,ankle,[0,0,0]);
    box(.215,.106,.327,.047,dark,ankle,[0,-.080,.070]);box(.203,.118,.310,.056,white,ankle,[0,-.027,.075]);
    legCollisionShapes.push(
      {type:'box',node:thigh,center:new THREE.Vector3(),half:new THREE.Vector3(.135,.30,.1375),radius:.070},
      {type:'capsule',node:knee,a:new THREE.Vector3(),b:new THREE.Vector3(),radius:.110},
      {type:'box',node:knee,center:new THREE.Vector3(0,-.005,.102),half:new THREE.Vector3(.092,.100,.042),radius:.035},
      {type:'capsule',node:knee,a:new THREE.Vector3(0,-.09,0),b:new THREE.Vector3(0,-.30,0),radius:.128},
      {type:'capsule',node:knee,a:new THREE.Vector3(0,-.30,0),b:new THREE.Vector3(0,-.53,0),radius:.110}
    );
    legs[side]={hip,hipBall,thigh,knee,ankle};
  }
  const down=new THREE.Vector3(0,-1,0),direction=new THREE.Vector3(),upperRotation=new THREE.Quaternion(),lowerRotation=new THREE.Quaternion(),inverseUpper=new THREE.Quaternion(),wristRotation=new THREE.Quaternion(),parentRotation=new THREE.Quaternion(),twistRotation=new THREE.Quaternion(),identity=new THREE.Quaternion();
  const deskRotations={};for(const side of ['left','right']){const sign=arms[side].sign;deskRotations[side]={shoulder:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.85,0,sign*.06)),elbow:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.75,0,sign*.06))};}
  const previousTorso=new THREE.Quaternion(),previousNeck=new THREE.Quaternion(),previousShoulder=new THREE.Quaternion(),previousElbow=new THREE.Quaternion(),previousTwist=new THREE.Quaternion(),previousHand=new THREE.Quaternion();
  // A thin, attached leg barrier shares the existing arm/hand solver.
  // It adds no spring forces or independent chair correction loop.
  const legBarrier=createFurnitureField(legCollisionShapes,torso,{kind:'legs',clearance:.002});
  const collisionGuard=createCollisionGuard(torso,arms,[legBarrier]);
  const controllerRig=createControllerRig(torso,arms);
  const phoneRig=createPhoneRig(torso,arms,neck);
  const handRest=new HandRest(),deskUse=new DeskUsePose(),heldWristOrientations={};
  let previousArmIntent=null,deliberateMoveTime=.4;
  function update(state,motion=1,mode='3d',animation,obstacles=[]){
    phoneRig.begin();
    bodyFinish.set(state.bodyFinish);
    const standing=mode==='3d-full',standAmount=Number.isFinite(state.actionStand)?THREE.MathUtils.clamp(state.actionStand,0,1):standing?1:0;
    // The pointed front plate retracts above the cushion when seated.
    pelvisGuard.scale.y=THREE.MathUtils.lerp(.64,1,standAmount);pelvisGuard.position.y=THREE.MathUtils.lerp(.725,.668,standAmount);
    const dimensions=headDimensions(state);helmet.scale.set(...dimensions.shape);head.scale.setScalar(dimensions.size);head.position.y=dimensions.center;
    for(const {part,sign,offset} of earParts)part.position.x=sign*(.275*dimensions.shape[0]+offset);
    const faceStyle=state.faceStyle||'led';facePlate.material=faceStyle==='led'?visorMaterial:glass;faceDecal.visible=faceStyle!=='led';solidEyes.root.visible=faceStyle==='raised';
    if(solidEyes.root.visible)solidEyes.update(state);
    const recoveringHand=state.leftHandRecovering>.5||state.rightHandRecovering>.5;
    const together=recoveringHand?0:Math.max(state.clapIntent||0,state.handTogether||0),readableClap=recoveringHand?0:(state.clapIntent||0)*Math.min(state.leftHandTracked||0,state.rightHandTracked||0),armAmount=armSmoothingAmount(animation?.amount,readableClap);
    previousTorso.copy(torso.quaternion);previousNeck.copy(neck.quaternion);
    torso.rotation.z=(state.bodyRoll||0)*motion;
    neck.rotation.set((state.pitch||0)*motion*1.8,(state.yaw||0)*motion*2.2,(state.roll||0)*motion);
    if(animation){easeJoint(torso.quaternion,previousTorso,animation.dt,animation.amount);easeJoint(neck.quaternion,previousNeck,animation.dt,animation.amount);}
    for(const field of obstacles)field.prepare(torso,true);
    let untrackedSettling=0;const restWeights={},deskUsage=deskUse.update(state,animation?.dt??1/60);
    for(const side of ['left','right']){
      const arm=arms[side];let syntheticCrossWeight=0,syntheticIK=false;previousShoulder.copy(arm.shoulder.quaternion);previousElbow.copy(arm.elbow.quaternion);previousTwist.copy(arm.forearmTwist.quaternion);previousHand.copy(arm.hand.quaternion);
      torso.updateWorldMatrix(true,true);const previousWrist=torso.worldToLocal(arm.hand.getWorldPosition(new THREE.Vector3()));
      arm.shoulder.rotation.set(-.10+(state.actionWalk||0)*Math.sin((state.actionPhase||0)+(side==='left'?0:Math.PI))*(state.actionBody?.10:.22),0,arm.sign*(state.actionBody?.08:.42)+(state[side+'Upper']||0)*motion);
      arm.elbow.rotation.set(-.23,0,arm.sign*.10+(state[side+'Lower']||0)*motion);
      const depth=THREE.MathUtils.clamp((state[side+'Depth']||0)*motion,0,1);
      if(depth>0){
        direction.set(state[side+'UpperX']||0,state[side+'UpperY']??-1,state[side+'UpperZ']||0).normalize();upperRotation.copy(animation?transportedArmRotation(previousShoulder,direction):new THREE.Quaternion().setFromUnitVectors(down,direction));
        direction.set(state[side+'LowerX']||0,state[side+'LowerY']??-1,state[side+'LowerZ']||0).normalize();lowerRotation.copy(animation?transportedArmRotation(previousShoulder.clone().multiply(previousElbow),direction):new THREE.Quaternion().setFromUnitVectors(down,direction));
        arm.shoulder.quaternion.slerp(upperRotation,depth);
        inverseUpper.copy(arm.shoulder.quaternion).invert();lowerRotation.premultiply(inverseUpper);
        arm.elbow.quaternion.slerp(lowerRotation,depth);
      }
      const recovering=state[side+'HandRecovering']>.5;
      const restControl=handRest.update(state,side,animation?.dt??1/60,standAmount);
      restWeights[side+'RestWeight']=restControl.rest;
      const handWeight=state.handsEnabled===false?0:animation?restControl.wrist:recovering?0:THREE.MathUtils.clamp(state[side+'HandTracked']||0,0,1);
      if(state.deskPose&&!standing&&!state.actionBody){
        const resting=animation&&!state.companionMode?restControl.rest:1-THREE.MathUtils.clamp(Math.max(state[side+'ObservedRaised']??state[side+'HandRaised']??0,together*(state[side+'TargetWeight']||0)),0,1);
        arm.shoulder.quaternion.slerp(deskRotations[side].shoulder,resting);
        arm.elbow.quaternion.slerp(deskRotations[side].elbow,resting);
      }
      const targetWeight=recovering?0:THREE.MathUtils.clamp((state.handTogether||0)*(state[side+'TargetWeight']||0)*(motion>0?1:0),0,1);
      if(targetWeight>0){
        // Human wrists can meet even when copying the same arm directions onto
        // this wider torso leaves the robot hands apart. Retarget position only
        // near hand contact, retaining the ordinary wave outside that region.
        const hint=arm.elbow.position.clone().applyQuaternion(arm.shoulder.quaternion).add(arm.shoulder.position);
        hint.lerp(new THREE.Vector3(arm.sign*.60,.30,.20),targetWeight);
        const wrist=arm.hand.position.clone().applyQuaternion(arm.elbow.quaternion).add(arm.elbow.position).applyQuaternion(arm.shoulder.quaternion).add(arm.shoulder.position);
        let target=new THREE.Vector3(state[side+'TargetX'],state[side+'TargetY'],state[side+'TargetZ']);
        if(target.toArray().every(Number.isFinite)){
          const goal=wrist.lerp(target,targetWeight);
          if(animation)goal.copy(previousWrist.lerp(goal,1-Math.exp(-animation.dt*18)));
          solveTwoBoneIK(arm,goal,hint);
        }
      }
      // Independent gestures have their own connected IK path; camera loss
      // and the desk-rest blend cannot erase them.
      if(state.companionMode){
        const cross=THREE.MathUtils.clamp(state.companionCross||0,0,1),wave=side==='left'?THREE.MathUtils.clamp(state.companionWave||0,0,1):0;
        if(cross>0||wave>0){
          const weight=Math.max(cross,wave)*THREE.MathUtils.clamp(motion,0,1),fromShoulder=arm.shoulder.quaternion.clone(),fromElbow=arm.elbow.quaternion.clone();
          if(cross>0){
            // Bring the front arm forward first, then fold the rear arm behind
            // it. Reverse the same path when unfolding. Wrist-space easing
            // avoids cutting diagonally through a knee or the opposite arm.
            syntheticCrossWeight=THREE.MathUtils.smoothstep(cross,side==='left'?.58:0,side==='left'?1:.55);
            const restWrist=arm.hand.position.clone().applyQuaternion(arm.elbow.quaternion).add(arm.elbow.position).applyQuaternion(arm.shoulder.quaternion).add(arm.shoulder.position);
            const goal=side==='left'?new THREE.Vector3(.07,1.34,.45):new THREE.Vector3(THREE.MathUtils.lerp(.43,-.07,THREE.MathUtils.smoothstep(cross,.20,.58)),1.06,.68);
            restWrist.lerp(goal,syntheticCrossWeight*THREE.MathUtils.clamp(motion,0,1));
            const step=restWrist.sub(previousWrist);step.clampLength(0,(animation?.dt||1/60)*.70);const next=previousWrist.clone().add(step);
            const oldElbow=arm.elbow.position.clone().applyQuaternion(previousShoulder).add(arm.shoulder.position),hint=oldElbow.lerp(new THREE.Vector3(arm.sign*.72,1.02,.32),.12);
            solveTwoBoneIK(arm,next,hint);syntheticIK=true;
          }else{
            solveTwoBoneIK(arm,new THREE.Vector3(-.62,1.72,.43),new THREE.Vector3(arm.sign*.72,1.25,.32));
            arm.shoulder.quaternion.slerp(fromShoulder,1-weight);arm.elbow.quaternion.slerp(fromElbow,1-weight);
          }
        }
      }
      const chairGrip=state.actionBody?(state.actionChairGrip||0):0,doorGrip=state.actionBody&&side===(state.actionReachSide||'right')?(state.actionReach||0):0;
      const contactWeight=Math.max(chairGrip,doorGrip),contactTarget=chairGrip>doorGrip?state.actionChairTargets?.[side]:[state.actionHandleX,state.actionHandleY,state.actionHandleZ];
      if(contactWeight>0&&contactTarget?.every(Number.isFinite)){const fromS=arm.shoulder.quaternion.clone(),fromE=arm.elbow.quaternion.clone(),world=new THREE.Vector3(...contactTarget);torso.updateWorldMatrix(true,true);solveTwoBoneIK(arm,torso.worldToLocal(world),new THREE.Vector3(arm.sign*.7,1.15,.3));arm.shoulder.quaternion.slerp(fromS,1-contactWeight);arm.elbow.quaternion.slerp(fromE,1-contactWeight);syntheticIK=true;}
      const deskAllowed=state.mouseEnabled&&!state.actionBody&&!state.companionMode&&standAmount===0&&controllerRig.weight<.001;
      const onMouseSide=side===(state.mouseSide||'left'),deskRest=restControl.rest*(state.mouseReady??1);
      const keyboardWeight=deskAllowed&&state.keyboardTargets?.[side]?deskRest*(onMouseSide?deskUsage.both:deskUsage.keyboard):0;
      const mouseWeight=onMouseSide&&deskAllowed&&state.mouseTarget?deskRest*(1-deskUsage.both):0,deskWeight=mouseWeight+keyboardWeight;
      if(deskWeight>0){
        torso.updateWorldMatrix(true,true);const worldGoal=new THREE.Vector3(...(mouseWeight>0?state.mouseTarget:state.keyboardTargets[side]));
        if(mouseWeight>0&&keyboardWeight>0)worldGoal.lerp(new THREE.Vector3(...state.keyboardTargets[side]),keyboardWeight/deskWeight);
        const goal=torso.worldToLocal(worldGoal);
        const liveWrist=arm.hand.position.clone().applyQuaternion(arm.elbow.quaternion).add(arm.elbow.position).applyQuaternion(arm.shoulder.quaternion).add(arm.shoulder.position);
        goal.lerp(liveWrist,1-deskWeight);const step=goal.sub(previousWrist).clampLength(0,(animation?.dt??1/60)*.65);
        const hint=arm.elbow.position.clone().applyQuaternion(previousShoulder).add(arm.shoulder.position).lerp(new THREE.Vector3(arm.sign*.65,.95,.18),.08);
        solveTwoBoneIK(arm,previousWrist.clone().add(step),hint);syntheticIK=true;untrackedSettling=Math.max(untrackedSettling,step.length());
      }
      if(animation&&!syntheticIK){const goalShoulder=arm.shoulder.quaternion.clone(),goalElbow=arm.elbow.quaternion.clone();easeJoint(arm.shoulder.quaternion,previousShoulder,animation.dt,armAmount);easeJoint(arm.elbow.quaternion,previousElbow,animation.dt,armAmount);if(handWeight<.1)untrackedSettling=Math.max(untrackedSettling,goalShoulder.angleTo(arm.shoulder.quaternion)+goalElbow.angleTo(arm.elbow.quaternion));}
      arm.hand.scale.setScalar(THREE.MathUtils.clamp(state.handSize??1.45,1,2));
      arm.forearmTwist.quaternion.copy(previousTwist);
      if(animation&&handWeight<.01&&restControl.rest>.9)arm.forearmTwist.quaternion.slerp(identity,1-Math.exp(-animation.dt*.9));
      arm.hand.rotation.set(.08,0,0);if(doorGrip>0)arm.hand.rotation.z=-(state.actionKnobTurn||0)*.65*doorGrip;
      if(handWeight>0){
        wristRotation.set(state[side+'WristX']||0,state[side+'WristY']||0,state[side+'WristZ']||0,state[side+'WristW']??1);
        if(wristRotation.lengthSq()>.01){
          // Share axial roll with the forearm instead of dumping all pronation
          // into a bending wrist. Keep flexion within the mechanical ball joint.
          parentRotation.copy(torso.quaternion).multiply(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).invert();
          wristRotation.normalize().premultiply(parentRotation);
          twistRotation.copy(stableForearmTwist(wristRotation,previousTwist));
          arm.forearmTwist.quaternion.slerp(twistRotation,handWeight);
          if(animation)easeJoint(arm.forearmTwist.quaternion,previousTwist,animation.dt,armAmount);
          wristRotation.premultiply(twistRotation.copy(arm.forearmTwist.quaternion).invert());
          const bend=wristRotation.angleTo(identity),maxBend=(state.clapIntent||0)>.2?1.48:1.22;
          if(bend>maxBend)wristRotation.slerp(identity,1-maxBend/bend);
          arm.hand.quaternion.slerp(wristRotation,handWeight);
        }
      }
      if(state.companionMode&&(state.companionCross||0)>0){
        const desiredHand=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.65,0,-arm.sign*1.5));
        parentRotation.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion).invert();
        arm.hand.quaternion.slerp(desiredHand.premultiply(parentRotation),THREE.MathUtils.clamp(syntheticCrossWeight*motion,0,1));
      }
      if(restControl.holdWrist&&heldWristOrientations[side]&&!state.actionBody&&!state.companionMode){
        parentRotation.copy(torso.quaternion).multiply(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion).invert();
        arm.hand.quaternion.copy(parentRotation.multiply(heldWristOrientations[side]));
      }
      if(deskWeight>0){
        const worldQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,THREE.MathUtils.degToRad(state.mouseAngle??12)*mouseWeight/deskWeight,0,'YXZ'));
        const torsoWorld=torso.getWorldQuaternion(new THREE.Quaternion());parentRotation.copy(torsoWorld).multiply(arm.shoulder.quaternion).multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion).invert();
        arm.hand.quaternion.slerp(parentRotation.multiply(worldQ),deskWeight);
      }
      if(animation){if(handWeight<=0)easeJoint(arm.forearmTwist.quaternion,previousTwist,animation.dt,armAmount);easeJoint(arm.hand.quaternion,previousHand,animation.dt,armAmount);}
      for(const finger of FINGERS){
        const digit=arm.fingerBones[finger];
        for(let i=0;i<3;i++){
          const rest=finger==='Thumb'?.18:[.08,.12,.08][i];
          const angle=THREE.MathUtils.clamp(state[side+finger+JOINTS[i]]||0,0,1.65);
          digit.segments[i].rotation.x=THREE.MathUtils.lerp(rest,angle,handWeight);
          if(mouseWeight>0)digit.segments[i].rotation.x=THREE.MathUtils.lerp(digit.segments[i].rotation.x,finger==='Thumb'?.30:[.12,.28,.18][i],mouseWeight);
          if(mouseWeight>0&&finger==='Index')digit.segments[i].rotation.x+=mouseWeight*deskUsage.click*[.10,.28,.12][i];
          if(keyboardWeight>0){const phase=Date.now()*.012+FINGERS.indexOf(finger)*1.7+(side==='left'?0:2),tap=finger==='Thumb'?.04:Math.max(0,Math.sin(phase))*.13;digit.segments[i].rotation.x=THREE.MathUtils.lerp(digit.segments[i].rotation.x,[.12,.30,.20][i]+tap,keyboardWeight);}
          if(contactWeight>0)digit.segments[i].rotation.x=THREE.MathUtils.lerp(digit.segments[i].rotation.x,finger==='Thumb'?.5:.65,contactWeight);
        }
        const thumbSign=side==='left'?1:-1;
        if(finger==='Thumb')digit.root.rotation.z=thumbSign*THREE.MathUtils.lerp(.75,state[side+'ThumbSpread']??.75,handWeight);
        else digit.root.rotation.z=(state[side+finger+'Spread']||0)*handWeight;
      }
      const step=Math.sin((state.actionPhase||0)+(side==='left'?0:Math.PI)),walk=state.actionWalk||0;legs[side].hip.rotation.x=-1.52*(1-standAmount)+step*.35*walk;legs[side].hip.rotation.z=arm.sign*.045;
      legs[side].knee.rotation.x=1.52*(1-standAmount)+Math.max(0,-step)*.65*walk;legs[side].ankle.rotation.x=-(legs[side].hip.rotation.x+legs[side].knee.rotation.x);
      const foot=state.actionBody&&state.actionFeet?.[side];
      if(foot&&standAmount>.97){
        torso.updateWorldMatrix(true,true);const {hip,knee,ankle}=legs[side],goal=torso.worldToLocal(new THREE.Vector3(foot.x,foot.y,foot.z));
        if(goal.toArray().every(Number.isFinite)){
          const oldH=hip.quaternion.clone(),oldK=knee.quaternion.clone(),oldA=ankle.quaternion.clone(),start=hip.position.clone(),upper=knee.position.length(),lower=ankle.position.length(),dir=goal.clone().sub(start),distance=THREE.MathUtils.clamp(dir.length(),.1,upper+lower-.001);dir.normalize();
          const along=(upper*upper-lower*lower+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along)),bend=new THREE.Vector3(0,0,1);bend.addScaledVector(dir,-bend.dot(dir)).normalize();
          const middle=start.clone().addScaledVector(dir,along).addScaledVector(bend,height),end=start.clone().addScaledVector(dir,distance);
          hip.quaternion.setFromUnitVectors(knee.position.clone().normalize(),middle.clone().sub(start).normalize());
          const lowerQ=new THREE.Quaternion().setFromUnitVectors(ankle.position.clone().normalize(),end.sub(middle).normalize());knee.quaternion.copy(hip.quaternion).invert().multiply(lowerQ);
          const worldFlat=new THREE.Quaternion().setFromEuler(new THREE.Euler(foot.pitch||0,foot.yaw||0,foot.roll||0,'YXZ')),torsoWorld=torso.getWorldQuaternion(new THREE.Quaternion());ankle.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(torsoWorld.invert().multiply(worldFlat));
          const weight=THREE.MathUtils.smoothstep(standAmount,.97,1);hip.quaternion.slerp(oldH,1-weight);knee.quaternion.slerp(oldK,1-weight);ankle.quaternion.slerp(oldA,1-weight);
        }
      }
    }
    const contactOrientations={};
    controllerRig.update(state,animation?.dt??1/60);
    if(together>.2)for(const side of ['left','right'])if(state[side+'HandTracked']>.5){const q=new THREE.Quaternion(...['X','Y','Z','W'].map(a=>state[side+'Wrist'+a]??(a==='W'?1:0)));if(q.lengthSq()>.01)contactOrientations[side]=q.normalize().premultiply(torso.quaternion.clone().invert());}
    // Contact corrections stay slow at rest. A substantial, readable arm
    // movement briefly permits the normal tracking response; lost hands and
    // recovery never receive that faster allowance.
    const armIntent=Object.fromEntries(Object.entries(state).filter(([key,value])=>/^(left|right)(Depth|Upper|Lower|HandRaised)/.test(key)&&Number.isFinite(value)));
    const readable=!recoveringHand&&(state.leftHandTracked>.5||state.rightHandTracked>.5);
    if(readable&&previousArmIntent&&Object.entries(armIntent).some(([key,value])=>Math.abs(value-(previousArmIntent[key]??value))>.22))deliberateMoveTime=.35;
    previousArmIntent=armIntent;deliberateMoveTime=Math.max(0,deliberateMoveTime-(animation?.dt||0));
    const contactIntent={motion,mode,...restWeights,...Object.fromEntries(Object.entries(state).filter(([key])=>/^(left|right|pad|controller|companion|hand|deskPose|collisions)/.test(key)))};
    collisionGuard.update({continuous:!!state.actionBody,intent:state.mouseEnabled||state.actionBody||controllerRig.weight>0||untrackedSettling>.002||state.companionMode&&Math.max(state.companionCross||0,state.companionWave||0)>.001?undefined:contactIntent,clapIntent:recoveringHand?0:state.clapIntent||0,orientations:contactOrientations,bodyEnabled:state.collisions!==false,bodyObstacleEnabled:state.legCollisions!==false,obstacles,solidArms:state.solidArmShells===true||state.companionMode&&(state.companionCross||0)>.02});
    collisionGuard.smoothOutput(state.actionBody&&animation?Math.min(.1,animation.dt)*2.8:animation&&(state.companionMode||obstacles.length)&&controllerRig.weight<.001&&together<.1?Math.min(.1,animation.dt)*(state.companionMode?Math.max(5,smoothingSettings(armAmount).maxAngularSpeed):readable&&deliberateMoveTime>0?12:5):Infinity,!!state.actionBody);
    for(const side of ['left','right'])if(state[side+'HandTracked']>.5&&!state[side+'HandRecovering']){const a=arms[side];heldWristOrientations[side]=torso.quaternion.clone().multiply(a.shoulder.quaternion).multiply(a.elbow.quaternion).multiply(a.forearmTwist.quaternion).multiply(a.hand.quaternion);}
    phoneRig.update(state,animation?.dt??1/60);
    const angry=state.emotion==='angry';light.color.set(angry?0xff3139:0x28dfff);innerGlow.emissive.set(angry?0xff202b:0x16c8ed);for(const lamp of socketLights)lamp.color.set(angry?0xff3039:0x22cfff);
  }
  update({});
  return {root,update,materials:{white,dark,glass,light,innerGlow,visor:visorMaterial},bones:{torso,neck,head,arms,legs},joints:{shoulderSockets,collar},collisionGuard,legBarrier,controllerRig,phoneRig,bodyFinish,faceVisuals:{facePlate,faceDecal,solidEyes}};
}




