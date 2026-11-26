export const HOME_TRADE_TERMINAL=Object.freeze({x:-3.4,z:-2.45,radius:1.8});
export function canUseTradeTerminal(player,motion,terminal=HOME_TRADE_TERMINAL){return !!motion?.walking&&Math.hypot(player?.x-terminal.x,player?.z-terminal.z)<=HOME_TRADE_TERMINAL.radius;}
export class HomeState{
 constructor(){this.mode='seated';this.amount=0;this.timer=0;}
 get seated(){return this.mode==='seated';}get walking(){return this.mode==='walking';}
 stand(){if(!this.seated)return false;this.mode='rising';this.timer=0;return true;}
 sit(){if(!this.walking)return false;this.mode='sitting';this.timer=0;return true;}
 reset(){this.mode='seated';this.amount=0;this.timer=0;}
 step(dt){if(this.mode==='rising'||this.mode==='sitting'){this.timer=Math.min(1,this.timer+Math.max(0,Math.min(.05,dt)));const t=this.timer*this.timer*(3-2*this.timer);this.amount=this.mode==='rising'?t:1-t;if(this.timer>=1){this.mode=this.amount===1?'walking':'seated';}}return this.amount;}
}
