import {Vector3,Matrix4,Quaternion} from 'three';

export const FINGERS=['Index','Middle','Ring','Pinky','Thumb'];
export const JOINTS=['MCP','PIP','DIP'];
export const HAND_DEFAULTS={clapIntent:0};
for(const side of ['left','right']){
  HAND_DEFAULTS[side+'HandRecovering']=0;HAND_DEFAULTS[side+'HandTracked']=0;HAND_DEFAULTS[side+'HandRaised']=0;
  HAND_DEFAULTS[side+'HandObserved']=0;HAND_DEFAULTS[side+'ObservedRaised']=0;
  for(const axis of ['X','Y','Z','W'])HAND_DEFAULTS[side+'Wrist'+axis]=axis==='W'?1:0;
  for(const finger of FINGERS){
    for(const joint of JOINTS)HAND_DEFAULTS[side+finger+joint]=0;
    HAND_DEFAULTS[side+finger+'Spread']=0;
  }
}
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const point=p=>new Vector3(p.x,-p.y,-p.z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function bend(points,a,b,c){
  const incoming=point(points[b]).sub(point(points[a])),outgoing=point(points[c]).sub(point(points[b]));
  if(incoming.lengthSq()<1e-10||outgoing.lengthSq()<1e-10)return 0;
  return clamp(incoming.angleTo(outgoing),0,1.65);
}

export function measureHand(points,side){
  if(points?.length!==21||!points.every(finite))return null;
  const wrist=point(points[0]),y=wrist.clone().sub(point(points[9])).normalize();
  const thumbSign=side==='left'?1:-1;
  const x=point(points[5]).sub(point(points[17])).multiplyScalar(thumbSign).normalize();
  const z=new Vector3().crossVectors(x,y);
  if(z.lengthSq()<.03||y.lengthSq()<.5)return null;
  z.normalize();x.crossVectors(y,z).normalize();
  const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)).normalize();
  const values={};
  for(const [i,axis] of ['X','Y','Z','W'].entries())values[side+'Wrist'+axis]=rotation.toArray()[i];
  for(const [finger,base] of [['Index',5],['Middle',9],['Ring',13],['Pinky',17]]){
    values[side+finger+'PIP']=bend(points,base,base+1,base+2);
    values[side+finger+'DIP']=bend(points,base+1,base+2,base+3);
    const direction=point(points[base+1]).sub(point(points[base])).normalize();
    // Measure knuckle flexion out of the palm plane, separately from splay.
    // A flat, spread hand must not become a partly clenched robot hand.
    values[side+finger+'MCP']=clamp(Math.atan2(-direction.dot(z),-direction.dot(y)),0,1.65);
    values[side+finger+'Spread']=clamp(Math.atan2(direction.dot(x),-direction.dot(y)),-.42,.42);
  }
  // Thumb names map to its base, middle and tip hinges in the mechanical rig.
  values[side+'ThumbMCP']=bend(points,0,1,2);
  values[side+'ThumbPIP']=bend(points,1,2,3);
  values[side+'ThumbDIP']=bend(points,2,3,4);
  const thumb=point(points[2]).sub(point(points[1])).normalize();
  const localX=thumb.dot(x)*thumbSign,localY=-thumb.dot(y);
  values[side+'ThumbSpread']=clamp(Math.atan2(localX,localY),.15,1.35);
  values[side+'HandTracked']=1;
  return values;
}

// Match against BODY wrists, rather than trusting mirrored camera handedness.
// Joint crossings keep anatomical identity when the body wrist is visible.
export function handsFromResult(result,posePoints,context){
  const out={leftHandTracked:0,rightHandTracked:0,leftHandRaised:0,rightHandRaised:0,clapIntent:0};
  const candidates=[];
  for(let i=0;i<(result?.landmarks?.length||0);i++){
    const image=result.landmarks[i],world=result.worldLandmarks?.[i];
    const score=result.handedness?.[i]?.[0]?.score??1;
    if(image?.length===21&&finite(image[0])&&score>=.5&&world?.length===21)candidates.push({image,world,label:result.handedness?.[i]?.[0]?.categoryName});
  }
  const distance=(hand,side)=>{
    const wrist=posePoints?.[side==='left'?16:15];
    if(wrist&&(wrist.visibility??1)>.35)return Math.hypot(hand.image[0].x-wrist.x,hand.image[0].y-wrist.y);
    return Math.abs(hand.image[0].x-(side==='left'?.25:.75));
  };
  const bodyWrists=posePoints?.[15]&&posePoints?.[16]?Math.hypot(posePoints[15].x-posePoints[16].x,posePoints[15].y-posePoints[16].y):1;
  const close=bodyWrists<.18||(candidates.length===2&&Math.hypot(candidates[0].image[0].x-candidates[1].image[0].x,candidates[0].image[0].y-candidates[1].image[0].y)<.18);
  const uniqueLabels=candidates.every(hand=>hand.label)&&new Set(candidates.map(hand=>hand.label)).size===candidates.length;
  const cost=(hand,side)=>{
    const last=context?.previous?.[side];let score=distance(hand,side);
    if(!close||!last||context.now-last.time>500)return score;
    score=score*.3+Math.hypot(hand.image[0].x-last.wrist.x,hand.image[0].y-last.wrist.y)*.6;
    if(uniqueLabels&&last.label&&hand.label!==last.label)score+=.12;
    const measured=measureHand(hand.world,side);
    if(measured&&last.rotation){const rotation=new Quaternion(...['X','Y','Z','W'].map(axis=>measured[side+'Wrist'+axis]));score+=last.rotation.angleTo(rotation)*.025;}
    return score;
  };
  let assignments=[];
  if(candidates.length>=2){
    const [a,b]=candidates;
    assignments=cost(a,'left')+cost(b,'right')<=cost(a,'right')+cost(b,'left')?[[a,'left'],[b,'right']]:[[a,'right'],[b,'left']];
  }else if(candidates.length)assignments=[[candidates[0],cost(candidates[0],'left')<=cost(candidates[0],'right')?'left':'right']];
  for(const [hand,side] of assignments){
    if(distance(hand,side)>.40)continue;
    const values=measureHand(hand.world,side);if(!values)continue;
    Object.assign(out,values);
    const shoulder=posePoints?.[side==='left'?12:11];
    out[side+'HandRaised']=hand.image[0].y<(shoulder?.y??.40)+.15?1:0;
    context?.onAssigned?.(side,{...hand,close});
  }
  if(out.leftHandTracked&&out.rightHandTracked){
    const images=Object.fromEntries(assignments.map(([hand,side])=>[side,hand.image]));
    out.clapIntent=clapIntent(out,images.left,images.right);
  }
  return out;
}

// Only facing, fairly open palms close together get faster arm response.
// This changes responsiveness; it never plays a canned clap animation.
export function clapIntent(values,left,right){
  if(!left?.[9]||!right?.[9]||!values.leftHandTracked||!values.rightHandTracked)return 0;
  const normals=['left','right'].map(side=>new Vector3(0,0,1).applyQuaternion(new Quaternion(...['X','Y','Z','W'].map(axis=>values[side+'Wrist'+axis]??(axis==='W'?1:0)))));
  const facing=clamp((-normals[0].dot(normals[1])-.3)/.5,0,1);
  if(!facing)return 0;
  const dx=left[0].x-right[0].x,dy=-(left[0].y-right[0].y),distance=Math.hypot(dx,dy);
  const palm=(Math.hypot(left[9].x-left[0].x,left[9].y-left[0].y)+Math.hypot(right[9].x-right[0].x,right[9].y-right[0].y))/2;
  if(palm<.005||!Number.isFinite(distance))return 0;
  const alignment=distance>.005?Math.abs((normals[0].x*dx+normals[0].y*dy)/distance):1;
  if(alignment<.4)return 0;
  let curl=0;for(const side of ['left','right'])for(const finger of FINGERS.slice(0,4))curl+=values[side+finger+'PIP']||0;
  return facing*clamp((6-distance/palm)/3,0,1)*clamp((1.1-curl/8)/.5,0,1);
}
