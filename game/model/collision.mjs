import {segmentContact} from './arm-clearance.mjs';
import {Vector3,Quaternion,Matrix4} from 'three';

// Conservative armor volumes in the torso's coordinate system. The chest uses
// its actual outline, including the collar notch; the other shells are rounded
// boxes. Small clearance protects the visible white surfaces.
export const CHEST_OUTLINE=[[-.350,.205],[-.232,.236],[-.185,.215],[-.158,.164],[-.110,.126],[0,.104],[.110,.126],[.158,.164],[.185,.215],[.232,.236],[.350,.205],[.372,.120],[.357,-.015],[.314,-.135],[.245,-.239],[.12,-.275],[-.12,-.275],[-.245,-.239],[-.314,-.135],[-.357,-.015],[-.372,.120]];
const scratch={},down=new Vector3(0,-1,0);
function chestDistance(p,out){
  const x=p.x,y=p.y-1.18;let inside=false,best=Infinity,vx=0,vy=0;
  for(let i=0,j=CHEST_OUTLINE.length-1;i<CHEST_OUTLINE.length;j=i++){
    const a=CHEST_OUTLINE[j],b=CHEST_OUTLINE[i],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
    const px=x-a[0]-dx*t,py=y-a[1]-dy*t,d=px*px+py*py;
    if(d<best){best=d;vx=px;vy=py;}
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  const length=Math.sqrt(best),sign=inside?-1:1,xy=sign*length-.021;
  const front=p.z-.340,back=-.235-p.z,z=Math.max(front,back),nz=front>back?1:-1;
  const positiveXY=Math.max(xy,0),positiveZ=Math.max(z,0),outside=Math.hypot(positiveXY,positiveZ);
  out.distance=outside+Math.min(Math.max(xy,z),0);
  const nx=length>1e-8?sign*vx/length:1,ny=length>1e-8?sign*vy/length:0;
  if(outside>1e-8){out.nx=nx*positiveXY/outside;out.ny=ny*positiveXY/outside;out.nz=nz*positiveZ/outside;}
  else if(xy>z){out.nx=nx;out.ny=ny;out.nz=0;}
  else{out.nx=0;out.ny=0;out.nz=nz;}
  return out;
}
function roundedBox(p,center,half,r,out){
  const x=p.x-center[0],y=p.y-center[1],z=p.z-center[2];
  const qx=Math.abs(x)-half[0]+r,qy=Math.abs(y)-half[1]+r,qz=Math.abs(z)-half[2]+r;
  const ax=Math.max(qx,0),ay=Math.max(qy,0),az=Math.max(qz,0),length=Math.hypot(ax,ay,az);
  out.distance=length+Math.min(Math.max(qx,qy,qz),0)-r;
  if(length>1e-8){out.nx=Math.sign(x||1)*ax/length;out.ny=Math.sign(y||1)*ay/length;out.nz=Math.sign(z||1)*az/length;}
  else{const max=Math.max(qx,qy,qz);out.nx=max===qx?Math.sign(x||1):0;out.ny=max===qy?Math.sign(y||1):0;out.nz=max===qz?Math.sign(z||1):0;}
  return out;
}
export function bodyDistance(point,out={}){
  chestDistance(point,out);
  for(const [center,half,r] of [ [[0,.825,.025],[.205,.145,.170],.035], [[0,.635,.005],[.225,.170,.205],.055] ]){
    roundedBox(point,center,half,r,scratch);
    if(scratch.distance<out.distance)Object.assign(out,scratch);
  }
  return out;
}

export function solveTwoBoneIK(arm,target,bendHint,maxBend=1.22){
  const start=arm.shoulder.position.clone(),upper=arm.elbow.position.length(),lower=arm.hand.position.length();
  const direction=target.clone().sub(start),distance=Math.max(.05,Math.min(upper+lower-.001,direction.length()));
  if(direction.lengthSq()<1e-8)direction.set(arm.sign*.4,-.6,.7);direction.normalize();
  const endpoint=start.clone().addScaledVector(direction,distance);
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along));
  const bend=bendHint.clone().sub(start);bend.addScaledVector(direction,-bend.dot(direction));
  if(bend.lengthSq()<1e-7){bend.set(arm.sign,0,.5);bend.addScaledVector(direction,-bend.dot(direction));}
  if(bend.lengthSq()<1e-7){bend.set(0,0,1);bend.addScaledVector(direction,-bend.dot(direction));}
  const elbow=start.clone().addScaledVector(direction,along).addScaledVector(bend.normalize(),height);
  // Preserve the hand's current world orientation while the connected arm bends.
  const handOrientation=arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion).multiply(arm.hand.quaternion);
  arm.shoulder.quaternion.setFromUnitVectors(down,elbow.clone().sub(start).normalize());
  const lowerWorld=new Quaternion().setFromUnitVectors(down,endpoint.clone().sub(elbow).normalize());
  arm.elbow.quaternion.copy(arm.shoulder.quaternion).invert().multiply(lowerWorld);
  const parent=arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion);
  const local=parent.invert().multiply(handOrientation).normalize();
  const twist=new Quaternion(0,local.y,0,local.w);
  if(twist.lengthSq()>.0001)arm.forearmTwist.quaternion.copy(twist.normalize());
  arm.hand.quaternion.copy(arm.forearmTwist.quaternion).invert().multiply(local).normalize();
  const identity=new Quaternion(),wristBend=arm.hand.quaternion.angleTo(identity);
  if(wristBend>maxBend)arm.hand.quaternion.slerp(identity,1-maxBend/wristBend);
  return endpoint;
}

// Palm contact follows its flatter shell instead of the larger rounded padding
// used to protect the chest. The palm still has its full front/back thickness.
export function handContactRadius(sample,direction){
  const alignment=sample.normal?Math.min(1,Math.abs(sample.normal.dot(direction))):0;
  const xy=sample.contactXY??sample.worldRadius,z=sample.contactZ??xy;
  return Math.sqrt(xy*xy*(1-alignment*alignment)+z*z*alignment*alignment);
}

export function createCollisionGuard(torso,arms,bodyObstacles=[]){
  const inverse=new Matrix4(),sdf={},point=new Vector3();let lastFurnitureContacts=0,lastLegContacts=0,lastContacts=0,lastPenetration=0,limited=false,motionLimited=false,clapAxis=null,previousPalms=null;
  let continuousPose=false;let contactCache=null,contactCandidate=null;let contactOrientations={},obstacles=[],bodyEnabled=true,armContactEnabled=false;const obstacleSample={},furnitureSample={},previousObstacleSamples=new Map();
  const safeNodes=Object.values(arms).flatMap(arm=>[arm.shoulder,arm.elbow,arm.forearmTwist,arm.hand,...Object.values(arm.fingerBones).flatMap(f=>[f.root,...f.segments])]);
  const safe=safeNodes.map(node=>node.quaternion.clone());let hasSafe=false,shownPose=null;
  function spheres(arm){
    const scale=arm.hand.scale.x;
    for(const sample of arm.handColliders){
      sample.world.copy(sample.local).applyMatrix4(sample.node.matrixWorld).applyMatrix4(inverse);sample.worldRadius=sample.fixedRadius??sample.radius*scale;
      sample.normal??=new Vector3();sample.normal.set(0,0,1).transformDirection(sample.node.matrixWorld).transformDirection(inverse);
      sample.contactXY=sample.fixedRadius??(sample.radius>.03?.028:sample.radius<.022?.019:.022)*scale;
      sample.contactZ=sample.fixedRadius??(sample.radius>.03?.037:sample.radius<.022?.019:.022)*scale;
    }
    return arm.handColliders;
  }
  function furnitureDistance(point,out={}){
    out.distance=Infinity;out.nx=out.ny=out.nz=0;out.kind='furniture';
    for(const field of obstacles){field.distance(point,obstacleSample,.18);const clearance=field.clearance??.006;if(obstacleSample.distance-clearance<out.distance){Object.assign(out,obstacleSample);out.distance-=clearance;out.kind=field.kind||'furniture';}}
    return out;
  }
  function solidDistance(point,out={}){
    if(bodyEnabled){bodyDistance(point,out);out.kind='body';}else{out.distance=Infinity;out.nx=out.ny=out.nz=0;out.kind='furniture';}
    const furniture=furnitureDistance(point,furnitureSample);if(furniture.distance<out.distance)Object.assign(out,furniture);
    return out;
  }
  function bodyPush(samples){
    let deepest=0,kind='body';const push=new Vector3();
    for(const sample of samples){if(sample.externalOnly)furnitureDistance(sample.world,sdf);else solidDistance(sample.world,sdf);const overlap=sample.worldRadius+.006-sdf.distance;
      if(overlap>deepest){deepest=overlap;kind=sdf.kind;push.set(sdf.nx,sdf.ny,sdf.nz).multiplyScalar(overlap+.001);}}
    return {depth:deepest,push,kind};
  }
  function localPosition(node){return node.getWorldPosition(new Vector3()).applyMatrix4(inverse);}
  function refresh(){torso.updateWorldMatrix(true,true);inverse.copy(torso.matrixWorld).invert();for(const arm of Object.values(arms))spheres(arm);}
  function limbDistance(point,radius,out={},externalOnly=false){
    if(bodyEnabled&&!externalOnly){bodyDistance(point,out);out.distance-=radius;out.kind='body';}else{out.distance=Infinity;out.kind='furniture';}
    const furniture=furnitureDistance(point,furnitureSample);furniture.distance-=.112;
    if(furniture.distance<out.distance)Object.assign(out,furniture);return out;
  }
  function limbSamples(arm){
    const s=arm.shoulder.position,e=localPosition(arm.elbow),w=localPosition(arm.hand),samples=[];
    for(const [a,b,steps] of [[s,e,[.65,.8,1]],[e,w,[.15,.35,.55,.75,.9]]])for(const t of steps)samples.push({world:a.clone().lerp(b,t),worldRadius:.112});
    return samples;
  }
  function armPush(arm,externalOnly=false){
    const s=arm.shoulder.position,e=localPosition(arm.elbow),w=localPosition(arm.hand);let deepest=0,kind='body';const push=new Vector3();
    // The first upper-arm section is inside the open shoulder socket.
    for(const [a,b,steps,radius] of [[s,e,[.65,.8,1],.090],[e,w,[.15,.35,.55,.75,.9],.098]]){
      for(const t of steps){point.copy(a).lerp(b,t);limbDistance(point,radius,sdf,externalOnly);const overlap=.006-sdf.distance;
        if(overlap>deepest){deepest=overlap;kind=sdf.kind;push.set(sdf.nx,sdf.ny,sdf.nz).multiplyScalar(overlap+.001);}}
    }
    return {depth:deepest,push,kind};
  }
  function handPush(){
    if(!bodyEnabled)return null;
    const left=arms.left.handColliders,right=arms.right.handColliders;
    const a=localPosition(arms.left.hand),b=localPosition(arms.right.hand);
    if(a.distanceToSquared(b)>1.05)return null;
    let deepest=0;const push=new Vector3(),direction=new Vector3();
    for(const l of left)for(const r of right){
      if(l.externalOnly||r.externalOnly)continue;
      direction.copy(l.world).sub(r.world);const distance=direction.length();
      if(distance<1e-8)direction.copy(clapAxis||new Vector3(-1,0,0));else direction.divideScalar(distance);
      const minimum=handContactRadius(l,direction)+handContactRadius(r,direction)+.002;
      if(clapAxis){
        // Solve along the approach axis. Free sphere normals made the palms
        // slide around each other at contact and could exchange sides.
        const signed=l.world.clone().sub(r.world).dot(clapAxis);
        const lateralSq=Math.max(0,distance*distance-signed*signed);
        if(lateralSq<minimum*minimum){
          const overlap=Math.sqrt(minimum*minimum-lateralSq)-signed;
          if(overlap>deepest){deepest=overlap;push.copy(clapAxis).multiplyScalar(overlap+.001);}
        }
      }else{
        const overlap=minimum-distance;
        if(overlap>deepest){deepest=overlap;push.copy(direction).multiplyScalar(overlap+.001);}
      }
    }
    return deepest>0?{depth:deepest,push}:null;
  }
  function armPairPush(){
    if(!armContactEnabled)return null;
    const segments=Object.fromEntries(Object.entries(arms).map(([side,arm])=>{
      const shoulder=arm.shoulder.position,elbow=localPosition(arm.elbow),wrist=localPosition(arm.hand);
      return [side,[[shoulder.clone().lerp(elbow,.40),elbow,.103],[elbow,wrist,.104]]];
    }));
    let worst=null;
    const consider=contact=>{if(contact.depth>0&&(!worst||contact.depth>worst.depth))worst=contact;};
    for(const [a,b,ra] of segments.left)for(const [c,d,rb] of segments.right)consider(segmentContact(a,b,c,d,ra,rb));
    for(const [side,other] of [['left','right'],['right','left']])for(const sample of arms[side].handColliders)for(const [a,b,radius] of segments[other]){
      const contact=segmentContact(sample.world,sample.world,a,b,sample.worldRadius,radius);if(side==='right')contact.normal.negate();consider(contact);
    }
    if(!bodyEnabled)for(const left of arms.left.handColliders)for(const right of arms.right.handColliders)consider(segmentContact(left.world,left.world,right.world,right.world,left.worldRadius,right.worldRadius));
    return worst?{depth:worst.depth,push:worst.normal.multiplyScalar(worst.depth+.001)}:null;
  }
  function move(arm,delta,elbowDelta){
    const target=localPosition(arm.hand).add(delta),hint=localPosition(arm.elbow).add(elbowDelta||delta.clone().multiplyScalar(.6));
    if(clapAxis||armPush(arm,true).depth>.0005){
      // Search the elbow's reachable circle. Repeated surface-normal pushes
      // could lift the elbow above the wrist, forcing the wrist to its limit.
      const start=arm.shoulder.position,upper=arm.elbow.position.length(),lower=arm.hand.position.length();
      const axis=target.clone().sub(start),d=Math.max(.05,Math.min(upper+lower-.001,axis.length()));axis.normalize();
      const along=(upper*upper-lower*lower+d*d)/(2*d),height=Math.sqrt(Math.max(0,upper*upper-along*along));
      const endpoint=start.clone().addScaledVector(axis,d),center=start.clone().addScaledVector(axis,along);
      const u=new Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize(),v=new Vector3().crossVectors(axis,u).normalize();
      const orientation=contactOrientations[arm.sign<0?'left':'right'];
      const handDown=down.clone().applyQuaternion(orientation),old=localPosition(arm.elbow);let best=Infinity;
      for(let i=0;i<(continuousPose?64:32);i++){
        const angle=i*Math.PI/(continuousPose?32:16),e=center.clone().addScaledVector(u,Math.cos(angle)*height).addScaledVector(v,Math.sin(angle)*height);let overlap=0;
        for(const [a,b,steps,radius] of [[start,e,[.65,.8,1],.090],[e,endpoint,[.15,.35,.55,.75,.9],.098]])for(const t of steps){point.copy(a).lerp(b,t);overlap=Math.max(overlap,.006-limbDistance(point,radius,sdf).distance);}
        const bend=Math.acos(Math.max(-1,Math.min(1,endpoint.clone().sub(e).normalize().dot(handDown))));
        const score=overlap*100+Math.max(0,bend-(clapAxis?1.46:1.20))*2+e.distanceTo(old)*(continuousPose?10:.005);
        if(score<best){best=score;hint.copy(e);}
      }
    }
    if(clapAxis){const desired=contactOrientations[arm.sign<0?'left':'right'];const parent=arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion);arm.hand.quaternion.copy(parent.invert().multiply(desired));}
    solveTwoBoneIK(arm,target,hint,clapAxis?1.48:1.22);arm.shoulder.updateWorldMatrix(true,true);spheres(arm);
  }
  function penetration(){return Math.max(...Object.values(arms).flatMap(arm=>[bodyPush(arm.handColliders).depth,armPush(arm,true).depth]),handPush()?.depth||0,armPairPush()?.depth||0);}
  return {
    update({clapIntent=0,orientations,obstacles:nextObstacles=[],bodyEnabled:nextBodyEnabled=true,bodyObstacleEnabled=nextBodyEnabled,solidArms=false,continuous=false,intent}={}){
      continuousPose=continuous;armContactEnabled=solidArms;bodyEnabled=nextBodyEnabled;for(const field of bodyObstacles)field.prepare(torso,bodyObstacleEnabled);
      obstacles=[...nextObstacles,...(bodyObstacleEnabled?bodyObstacles:[])].filter(field=>field.active);
      lastContacts=0;lastFurnitureContacts=0;lastLegContacts=0;limited=false;motionLimited=false;refresh();
      // Reuse a resolved contact while the measured intent and attached
      // surfaces stay unchanged. Compare against the original intent anchor,
      // so slow deliberate motion still releases the contact normally.
      const surfaceKey=obstacles.map(field=>field.signature).join('|');
      const matches=stored=>stored&&intent&&Object.keys(intent).length===Object.keys(stored).length&&Object.entries(intent).every(([key,value])=>typeof value==='number'?Number.isFinite(stored[key])&&Math.abs(value-stored[key])<.003:value===stored[key]);
      const sameIntent=contactCache&&matches(contactCache.intent);
      if(contactCandidate&&matches(contactCandidate.intent)&&surfaceKey===contactCandidate.surfaceKey)contactCandidate.frames++;else contactCandidate=intent?{intent:{...intent},surfaceKey,frames:1}:null;
      if(contactCache&&sameIntent&&surfaceKey===contactCache.surfaceKey&&clapIntent<=.2){
        const incoming=safeNodes.map(node=>node.quaternion.clone());
        safeNodes.forEach((node,i)=>node.quaternion.copy(contactCache.pose[i]));refresh();
        lastPenetration=penetration();
        if(lastPenetration<=.003){lastContacts=contactCache.contacts;lastFurnitureContacts=contactCache.furniture;lastLegContacts=contactCache.legs;previousPalms=[arms.left.handColliders[4].world.clone(),arms.right.handColliders[4].world.clone()];return;}
        safeNodes.forEach((node,i)=>node.quaternion.copy(incoming[i]));refresh();
      }
      contactCache=null;
      const requestedPose=safeNodes.map(node=>node.quaternion.clone()),requestedWrists=Object.values(arms).map(arm=>localPosition(arm.hand));
      contactOrientations=Object.fromEntries(Object.entries(arms).map(([side,arm])=>[side,orientations?.[side]||arm.shoulder.quaternion.clone().multiply(arm.elbow.quaternion).multiply(arm.forearmTwist.quaternion).multiply(arm.hand.quaternion)]));
      if(clapIntent<=.2||!bodyEnabled)clapAxis=null;
      for(const field of obstacles){
        const previous=previousObstacleSamples.get(field);if(!previous)continue;
        for(const [side,arm] of Object.entries(arms)){
          let deepest=0,correction=null;
          for(const [samples,oldSamples] of [[arm.handColliders,previous[side]?.hands],[limbSamples(arm),previous[side]?.limbs]])for(let i=0;i<samples.length;i++){
            const sample=samples[i],old=oldSamples?.[i];if(!old)continue;
            const hit=field.sweep(field.fromRecorded(old),sample.world,sample.worldRadius+.012);if(!hit)continue;
            const depth=-sample.world.clone().sub(hit.point).dot(hit.normal);
            if(depth>deepest){deepest=depth;correction=hit.normal.multiplyScalar(depth+.001);}
          }
          if(correction){move(arm,correction);lastContacts++;if(field.kind==='legs')lastLegContacts++;else lastFurnitureContacts++;}
        }
      }
      if(clapIntent<=.2)for(const arm of Object.values(arms)){
        let handSupport=null,elbowSupport=null;
        for(const field of obstacles){
          if(field.kind==='legs'||!field.support)continue;
          for(const sample of arm.handColliders){const hit=field.support(sample.world,sample.worldRadius);if(hit&&(!handSupport||hit.depth>handSupport.depth))handSupport=hit;}
          const hit=field.support(localPosition(arm.elbow),.112);if(hit&&(!elbowSupport||hit.depth>elbowSupport.depth))elbowSupport=hit;
        }
        if(handSupport||elbowSupport){
          const delta=handSupport?handSupport.normal.multiplyScalar(handSupport.depth+.001):new Vector3();
          move(arm,delta,elbowSupport?elbowSupport.normal.multiplyScalar(elbowSupport.depth+.001):delta.clone());lastContacts++;lastFurnitureContacts++;
        }
      }
      if(clapIntent>.2&&bodyEnabled){
        clapAxis??=(previousPalms?previousPalms[0].clone().sub(previousPalms[1]):new Vector3(-1,0,0)).normalize();
        const l=arms.left.handColliders[4],r=arms.right.handColliders[4],delta=l.world.clone().sub(r.world),gap=delta.dot(clapAxis);
        const lateral=delta.addScaledVector(clapAxis,-gap).length();
        const minimum=handContactRadius(l,clapAxis)+handContactRadius(r,clapAxis)+.002;
        // A tracked clap can jump across contact between frames. Retain the
        // approach side and stop at the palms rather than swapping the hands.
        if(lateral<.12*Math.min(arms.left.hand.scale.x,arms.right.hand.scale.x)&&gap<minimum){
          const correction=clapAxis.clone().multiplyScalar((minimum-gap)*.51);
          move(arms.left,correction);move(arms.right,correction.clone().negate());lastContacts++;
        }
      }else clapAxis=null;
      // Solve constraints after animation smoothing so interpolation cannot carry
      // a palm or finger back into the chest. Arm bone lengths stay unchanged.
      for(let iteration=0;iteration<24;iteration++){
        let worst=0;
        for(const arm of Object.values(arms)){
          const hand=bodyPush(arm.handColliders),limb=armPush(arm);worst=Math.max(worst,hand.depth,limb.depth);
          if(hand.depth>.0005||limb.depth>.0005){
            if(hand.depth>.0005&&hand.kind==='furniture'||limb.depth>.0005&&limb.kind==='furniture')lastFurnitureContacts++;
            if(hand.depth>.0005&&hand.kind==='legs'||limb.depth>.0005&&limb.kind==='legs')lastLegContacts++;
            const assist=Math.max(0,Math.min(1,clapIntent||0));
            // During a clap, make room by flaring the elbow first. Dragging the
            // wrist outward with every upper-arm correction prevented contact.
            let delta=hand.push.addScaledVector(limb.push,limb.kind==='furniture'?.85:.8*(1-assist));
            if(clapAxis&&hand.kind==='body'&&hand.depth>.0005){
              let forward=0;for(const sample of arm.handColliders)if(sample.worldRadius+.006-bodyDistance(sample.world,sdf).distance>0)forward=Math.max(forward,.340+sample.worldRadius+.007-sample.world.z);
              delta=new Vector3(0,0,forward);
            }
            
            move(arm,delta,limb.push.clone().multiplyScalar(1.8+assist*2.2).addScaledVector(delta,.4));lastContacts++;
          }
        }
        const contact=handPush();if(contact&&contact.depth>.0005){
          worst=Math.max(worst,contact.depth);move(arms.left,contact.push.clone().multiplyScalar(.52));move(arms.right,contact.push.multiplyScalar(-.52));lastContacts++;
        }
        const armContact=armPairPush();if(armContact&&armContact.depth>.0005){
          worst=Math.max(worst,armContact.depth);move(arms.left,armContact.push.clone().multiplyScalar(.52));move(arms.right,armContact.push.multiplyScalar(-.52));lastContacts++;
        }
        if(worst<.001)break;
      }
      lastPenetration=penetration();
      if(lastPenetration>.003){
        // An unreachable/contradictory tracking pose must not punch through a
        // solid shell. Keep the last valid articulated pose instead.
        limited=true;
        if(hasSafe)for(let i=0;i<safeNodes.length;i++)safeNodes[i].quaternion.copy(safe[i]);
        refresh();lastPenetration=penetration();
        if(lastPenetration>.003){
          for(const arm of Object.values(arms)){arm.shoulder.rotation.set(-.1,0,arm.sign*.55);arm.elbow.rotation.set(-.23,0,arm.sign*.10);arm.forearmTwist.quaternion.identity();arm.hand.rotation.set(.08,0,0);}
          refresh();lastPenetration=penetration();
        }
      }
      if((limited||lastPenetration>.003)&&obstacles.length){
        // A last-safe pose can otherwise trap the arms forever at the same
        // contact. Route toward a reachable pose above the lap, retaining the
        // requested fingers, and ease from the previous safe articulation.
        const startPose=safeNodes.map(node=>node.quaternion.clone());let best=Infinity,bestPose=null;
        for(const x of [.44,.52,.60])for(const y of [1.12,1.27])for(const z of [.60,.72,.82]){
          safeNodes.forEach((node,i)=>node.quaternion.copy(requestedPose[i]));
          for(const arm of Object.values(arms))solveTwoBoneIK(arm,new Vector3(arm.sign*x,y,z),new Vector3(arm.sign*.75,1.02,.20));
          refresh();const depth=penetration(),error=Object.values(arms).reduce((sum,arm,i)=>sum+localPosition(arm.hand).distanceToSquared(requestedWrists[i]),0);
          if(depth<=.003&&error<best){best=error;bestPose=safeNodes.map(node=>node.quaternion.clone());}
        }
        if(bestPose){
          const angle=Math.max(...bestPose.map((q,i)=>q.angleTo(startPose[i]))),amount=Math.min(1,.08/Math.max(.0001,angle));
          safeNodes.forEach((node,i)=>node.quaternion.copy(startPose[i]).slerp(bestPose[i],amount));refresh();
          if(penetration()>.003){safeNodes.forEach((node,i)=>node.quaternion.copy(bestPose[i]));refresh();}
        }else{safeNodes.forEach((node,i)=>node.quaternion.copy(startPose[i]));refresh();}
        lastPenetration=penetration();
      }
      if(lastPenetration<=.003){for(let i=0;i<safeNodes.length;i++)safe[i].copy(safeNodes[i].quaternion);hasSafe=true;}
      for(const field of obstacles)previousObstacleSamples.set(field,Object.fromEntries(Object.entries(arms).map(([side,arm])=>[side,{hands:arm.handColliders.map(sample=>field.capture(sample.world)),limbs:limbSamples(arm).map(sample=>field.capture(sample.world))}])));
      for(const field of previousObstacleSamples.keys())if(!obstacles.includes(field))previousObstacleSamples.delete(field);
      previousPalms=[arms.left.handColliders[4].world.clone(),arms.right.handColliders[4].world.clone()];
      if(intent&&!limited&&!motionLimited&&contactCandidate.frames>=6&&lastPenetration<=.003&&(lastFurnitureContacts||lastLegContacts)&&clapIntent<=.2)contactCache={intent:{...intent},surfaceKey,pose:safeNodes.map(node=>node.quaternion.clone()),contacts:lastContacts,furniture:lastFurnitureContacts,legs:lastLegContacts};
    },
    smoothOutput(maxAngularStep=Infinity,repairContact=false){
      // Collision correction runs after ordinary smoothing. Bound its final
      // output too, otherwise elbow-circle changes can snap between safe poses.
      // Only interpolate from a pose which is still clear of current surfaces.
      if(shownPose&&Number.isFinite(maxAngularStep)){
        const resolved=safeNodes.map(node=>node.quaternion.clone()),joints=new Set(Object.values(arms).flatMap(arm=>[arm.shoulder,arm.elbow,arm.forearmTwist,arm.hand])),basePose=shownPose.map((q,i)=>joints.has(safeNodes[i])?q:resolved[i]);
        let angle=Math.max(...resolved.map((q,i)=>q.angleTo(basePose[i])));
        if(angle>maxAngularStep){
          motionLimited=true;
          safeNodes.forEach((node,i)=>node.quaternion.copy(basePose[i]));refresh();
          if(repairContact&&penetration()>.003){
            // A moving leaf can invalidate yesterday's contact. Project that
            // visible pose out of the new surface before blending toward IK,
            // rather than jumping straight to a distant alternate elbow pose.
            for(let iteration=0;iteration<24&&penetration()>.003;iteration++)for(const arm of Object.values(arms)){
              const hand=bodyPush(arm.handColliders),limb=armPush(arm);
              if(hand.depth>.0005||limb.depth>.0005){const delta=hand.push.addScaledVector(limb.push,.8);move(arm,delta,limb.push.clone().multiplyScalar(1.8).addScaledVector(delta,.4));}
            }
            if(penetration()<=.003){safeNodes.forEach((node,i)=>basePose[i].copy(node.quaternion));angle=Math.max(...resolved.map((q,i)=>q.angleTo(basePose[i])));}
          }
          if(penetration()<=.003){
            let amount=Math.max(0,maxAngularStep)/angle,accepted=false;
            for(let attempt=0;attempt<10;attempt++,amount*=.5){
              safeNodes.forEach((node,i)=>node.quaternion.copy(basePose[i]).slerp(resolved[i],amount));refresh();
              if(penetration()<=.003){accepted=true;break;}
            }
            if(!accepted){
              // At a surface, a straight quaternion blend can cut the corner.
              // Try small connected lifts around that corner, never teleporting
              // to a distant fallback and never accepting penetration.
              let bestScore=Infinity,bestStep=null;
              const targetWrists=[];safeNodes.forEach((node,i)=>node.quaternion.copy(resolved[i]));refresh();
              for(const arm of Object.values(arms))targetWrists.push(localPosition(arm.hand));
              for(const [lift,forward,outward] of [[1,0,0],[1,1,0],[1,0,1],[0,1,1]]){
                safeNodes.forEach((node,i)=>node.quaternion.copy(basePose[i]));refresh();
                for(const [j,arm] of Object.values(arms).entries()){
                  const wrist=localPosition(arm.hand),elbow=localPosition(arm.elbow),step=Math.min(.014,maxAngularStep*.22);
                  const delta=targetWrists[j].clone().sub(wrist);if(delta.length()>.004)delta.setLength(.004);
                  delta.add(new Vector3(arm.sign*outward*step,lift*step,forward*step));
                  solveTwoBoneIK(arm,wrist.add(delta),elbow.add(new Vector3(arm.sign*outward*step,lift*step,forward*step)));
                }
                refresh();const change=Math.max(...safeNodes.map((node,i)=>node.quaternion.angleTo(basePose[i])));
                const score=Object.values(arms).reduce((n,arm,j)=>n+localPosition(arm.hand).distanceToSquared(targetWrists[j]),0);
                if(change<=maxAngularStep&&penetration()<=.003&&score<bestScore){bestScore=score;bestStep=safeNodes.map(node=>node.quaternion.clone());}
              }
              safeNodes.forEach((node,i)=>node.quaternion.copy(bestStep?bestStep[i]:basePose[i]));refresh();
            }
          }else{safeNodes.forEach((node,i)=>node.quaternion.copy(resolved[i]));refresh();}
          lastPenetration=penetration();
        }
      }
      shownPose=safeNodes.map(node=>node.quaternion.clone());
      // Sweeps start at the visible pose, while the constraint solver retains
      // its resolved goal. Display interpolation must not change the goal.
      for(const field of obstacles)previousObstacleSamples.set(field,Object.fromEntries(Object.entries(arms).map(([side,arm])=>[side,{hands:arm.handColliders.map(sample=>field.capture(sample.world)),limbs:limbSamples(arm).map(sample=>field.capture(sample.world))}])));
      previousPalms=[arms.left.handColliders[4].world.clone(),arms.right.handColliders[4].world.clone()];
    },
    diagnostics(){return {contacts:lastContacts,furnitureContacts:lastFurnitureContacts,legContacts:lastLegContacts,penetration:lastPenetration,limited,motionLimited};},
    samples(){refresh();return Object.fromEntries(Object.entries(arms).map(([side,arm])=>[side,arm.handColliders.map(s=>({center:s.world.clone(),radius:s.worldRadius,normal:s.normal.clone(),contactXY:s.contactXY,contactZ:s.contactZ}))]));}
  };
}





