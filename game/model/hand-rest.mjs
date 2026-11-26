const clamp=x=>Math.max(0,Math.min(1,x||0));

// Arm intent and wrist rotation have different reliability. An edge-on hand
// can still locate a raised arm even when its palm normal is unusable.
export class HandRest {
  constructor(){this.arms={};}
  update(state,side,dt=1/60,stand=0){
    const seconds=Math.max(0,Math.min(.1,dt)),arm=this.arms[side]??={rest:state.deskPose?1:0,quiet:0,wrist:0};
    const override=state.actionBody||state.companionMode||stand>0||(state.controllerEnabled!==false&&state.padHolding&&state.padConnected);
    const observed=Number.isFinite(state[side+'HandObserved'])?state[side+'HandObserved']>.5:state[side+'HandTracked']>.5;
    const raised=state[side+'ObservedRaised']??state[side+'HandRaised']??0;
    const gesture=Math.max(observed?raised:0,state.clapIntent||0,(state.handTogether||0)*(state[side+'TargetWeight']||0));
    if(gesture>.55){arm.quiet=0;arm.active=true;}
    else if(!observed||raised<.22){arm.quiet+=seconds;if(arm.quiet>.55)arm.active=false;}
    const wanted=override||!state.deskPose?0:arm.active?0:1;
    arm.rest+=(wanted-arm.rest)*(1-Math.exp(-seconds*(wanted?3:10)));
    if(override)arm.rest=0;
    const valid=state.handsEnabled!==false&&state[side+'HandTracked']>.5&&!(state[side+'HandRecovering']>.5);
    arm.wrist+=(Number(valid)-arm.wrist)*(1-Math.exp(-seconds*(valid?8:4)));
    return {rest:clamp(arm.rest),wrist:clamp(arm.wrist),holdWrist:!valid&&arm.rest<.98};
  }
}
