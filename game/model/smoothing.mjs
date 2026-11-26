const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:.65));
export function armSmoothingAmount(amount=.65,clapIntent=0){return clamp(amount)*(1-.7*Math.max(0,Math.min(1,clapIntent||0)));}
export function smoothingSettings(amount=.65){
  const value=clamp(amount);
  return {response:24-20*value,maxAngularSpeed:10-9*value,lossGrace:80+400*value};
}
// Shortest-path interpolation plus a speed limit: a new pose cannot turn a
// mechanical joint a huge angle in a single frame, including after reacquiring.
export function easeJoint(target,previous,dt,amount=.65){
  const {response,maxAngularSpeed}=smoothingSettings(amount);
  const seconds=Math.max(0,Math.min(.1,dt));
  target.normalize();previous.normalize();const angle=previous.angleTo(target);
  const fraction=Math.min(1-Math.exp(-seconds*response),angle>1e-8?seconds*maxAngularSpeed/angle:1);
  target.copy(previous.clone().slerp(target,fraction));
  return target;
}

export function holdBriefHandLoss(next,previous,lastSeen,now,amount=.65){
  const result={...next},grace=smoothingSettings(amount).lossGrace;
  for(const side of ['left','right']){
    if(next[side+'HandRecovering']){lastSeen[side]=-Infinity;continue;}
    if(next[side+'HandTracked'])lastSeen[side]=now;
    else if(previous[side+'HandTracked']&&now-(lastSeen[side]??-Infinity)<grace){
      for(const [key,value] of Object.entries(previous))if(key.startsWith(side)&&!key.endsWith('HandObserved')&&!key.endsWith('ObservedRaised'))result[key]=value;
    }
  }
  // Palms briefly hide one another at contact. Keep the same brief hold used
  // by the wrist pose, without manufacturing movement through a longer loss.
  if(previous.clapIntent&&result.leftHandTracked&&result.rightHandTracked&&(!next.leftHandTracked||!next.rightHandTracked))result.clapIntent=previous.clapIntent;
  return result;
}
