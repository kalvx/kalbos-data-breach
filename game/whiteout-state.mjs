import {normalizeFinale,mergeFinale} from './finale-progress.mjs';
export const STREAM_ORBS_REQUIRED=8;
export const WHITEOUT_SECTORS=[{name:'Pale Circuit',x:1100,z:-802,count:96},{name:'Glass Orchard',x:1100,z:-852,count:104},{name:'The Quiet Array',x:1100,z:-904,count:100}];
export const WHITEOUT_SPAWN={x:1100,z:-778};
export const WHITEOUT_RETURN={x:1100,z:-774};
export const WHITEOUT_CORE={x:1107,z:-783};
export const WHITEOUT_EXIT={x:1100,z:-937};
export const WHITEOUT_FLOORS=[{x:1100,z:-786,w:26,d:30},...WHITEOUT_SECTORS.map(p=>({...p,w:44,d:42})),{x:1100,z:-879,w:12,d:132}];
export function createWhiteoutArena(){return {half:1130,minZ:-947,maxZ:-770,radius:.62,campaign:false,regions:WHITEOUT_FLOORS,obstacles:[],solids:[]};}
export function normalizeWhiteout(v={}){const n={};if(Number(v.streamData)>0)n.streamData=Math.min(999,Math.floor(Number(v.streamData)||0));if(v.nexusMet)n.nexusMet=true;if(v.coreMet)n.coreMet=true;if(v.cacheChargeUnlocked&&n.streamData>=STREAM_ORBS_REQUIRED){n.cacheChargeUnlocked=true;if(v.atomicUnlocked)n.atomicUnlocked=true;}if(v.whiteoutStarted){n.whiteoutStarted=true;const sectors=Math.max(0,Math.min(3,Math.floor(Number(v.whiteoutSectors)||0)));if(sectors)n.whiteoutSectors=sectors;if(sectors===3)n.whiteoutCleared=true;}if(n.whiteoutCleared)Object.assign(n,normalizeFinale(v));return n;}
export function mergeWhiteout(a,b){return normalizeWhiteout({...a,...b,...mergeFinale(a,b),streamData:Math.max(a.streamData||0,b.streamData||0),nexusMet:a.nexusMet||b.nexusMet,coreMet:a.coreMet||b.coreMet,cacheChargeUnlocked:a.cacheChargeUnlocked||b.cacheChargeUnlocked,atomicUnlocked:a.atomicUnlocked||b.atomicUnlocked,whiteoutStarted:a.whiteoutStarted||b.whiteoutStarted,whiteoutSectors:Math.max(a.whiteoutSectors||0,b.whiteoutSectors||0)});}
export function awardCacheCharge(w){if(w.cacheChargeUnlocked||!w.realmExit||(w.streamData||0)<STREAM_ORBS_REQUIRED)return false;w.cacheChargeUnlocked=w.atomicUnlocked=true;w.emit('coreEvolution',{stage:5});return true;}
export class WhiteoutSwarm{
 constructor(completed=0){this.completed=Math.max(0,Math.min(3,completed));this.killed=0;this.time=0;this.contact=0;this.bugs=[];this.hitThisSwing=new Set();let id=0;for(const [sector,s]of WHITEOUT_SECTORS.entries())for(let i=0;i<s.count;i++){const angle=i*2.399963,r=3+Math.sqrt(i/s.count)*14,x=s.x+Math.cos(angle)*r,z=s.z+Math.sin(angle)*r;this.bugs.push({id:++id,sector,x,z,homeX:x,homeZ:z,y:0,hp:sector<this.completed?0:1,yaw:angle,phase:i*1.7,flash:0,deadTime:sector<this.completed?3:0,alertUntil:0,mode:'patrol',modeTime:0,knockX:0,knockZ:0});}}
 get remaining(){return this.bugs.filter(b=>b.sector===this.completed&&b.hp>0).length;}
 blast(p,r,cone=-1,yaw=0){let hits=0;for(const b of this.bugs){if(b.hp<=0||b.sector!==this.completed)continue;const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);if(d>r||cone>-1&&(dx*Math.sin(yaw)+dz*Math.cos(yaw))/(d||1)<cone)continue;b.hp=0;b.flash=.3;b.deadTime=0;hits++;}this.killed+=hits;return hits;}
 swing(w,p){if(w.flightActive||this.hitThisSwing.has(w.time))return 0;this.hitThisSwing.add(w.time);if(this.hitThisSwing.size>20)this.hitThisSwing.clear();return this.blast(p,3.1,-.2,w.attackYaw||p.yaw||0);}
 claim(index){if(index!==this.completed||this.remaining)return false;this.completed++;return true;}
 cosmeticKnockback(b,from){if(!b?.hp)return;const dx=b.x-from.x,dz=b.z-from.z,d=Math.hypot(dx,dz)||1;b.knockX+=dx/d*.8;b.knockZ+=dz/d*.8;b.flash=.18;}
 hitPackets(packets){let hits=0;for(const p of packets||[]){if(p.dead)continue;const b=this.bugs.find(b=>b.hp>0&&b.sector===this.completed&&b.y>.55&&Math.hypot(b.x-p.x,b.z-p.z)<.65&&Math.abs(b.y+.25-(p.y??.95))<.5);if(b){b.hp=0;b.deadTime=0;b.flash=.2;p.dead=true;this.killed++;hits++;}}return hits;}
 step(dt,p,w){
  dt=Math.max(0,Math.min(.05,dt));this.time+=dt;this.contact=Math.max(0,this.contact-dt);const s=WHITEOUT_SECTORS[this.completed];let hits=0;
  for(const b of this.bugs){b.flash=Math.max(0,b.flash-dt);b.knockX*=Math.exp(-dt*6);b.knockZ*=Math.exp(-dt*6);if(!b.hp){b.deadTime=Math.min(3,b.deadTime+dt);b.y=Math.max(0,b.y-dt*5);}}
  if(!s||p.z>-790)return 0;
  const local=this.bugs.filter(b=>b.hp>0&&b.sector===this.completed),inArea=Math.abs(p.z-s.z)<26;
  // Local proximity wakes a group; the rest continue to roam their own patch.
  if(inArea){const newly=local.filter(b=>Math.hypot(p.x-b.x,p.z-b.z)<7.5&&b.alertUntil<this.time);for(const a of newly)for(const b of local)if(Math.hypot(a.x-b.x,a.z-b.z)<4.5)b.alertUntil=this.time+7;}
  const active=new Set(local.filter(b=>inArea&&b.alertUntil>this.time&&Math.hypot(p.x-b.x,p.z-b.z)<18).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z)).slice(0,18));
  const interceptors=new Set([...active].filter(b=>b.id%2===0).slice(0,6));
  for(const b of local){
   const chasing=active.has(b),air=chasing&&interceptors.has(b)&&w.flightActive&&(p.flightY||0)>.8,wantedY=air?(p.flightY||0)+.65:0;b.y+=Math.max(-dt*3.3,Math.min(dt*3,wantedY-b.y));
   b.modeTime+=dt;const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz)||1;let tx,tz,speed;
   if(!chasing){b.mode='patrol';b.modeTime=0;tx=b.homeX+Math.cos(this.time*.55+b.phase)*1.1;tz=b.homeZ+Math.sin(this.time*.7+b.phase)*1.1;speed=1.35;}
   else{
    if(b.mode==='patrol'){b.mode='orbit';b.modeTime=0;}
    const angle=b.phase+this.time*(b.id%2?.75:-.75),radius=2.2+(b.id%4)*.65;tx=p.x+Math.sin(angle)*radius;tz=p.z+Math.cos(angle)*radius;speed=b.sector===1?3.2:2.6;
    if(b.mode==='orbit'&&b.modeTime>1+(b.id%5)*.18&&d<5.5&&Math.abs(b.y+.25-((p.flightY||0)+.8))<1.2){b.mode='windup';b.modeTime=0;}
    if(b.mode==='windup'){speed=.3;b.flash=.12;if(b.modeTime>.48){b.mode='strike';b.modeTime=0;}}
    if(b.mode==='strike'){tx=p.x;tz=p.z;speed=5.8;if(d<1.1&&Math.abs(b.y+.25-((p.flightY||0)+.8))<1.1&&!this.contact){this.contact=.65;hits++;w.hurt(Math.max(1,Math.round(w.maxHP*.03)),{kind:b.y>.6?'system-mite-air':'system-mite'},p);}if(b.modeTime>.42){b.mode='recover';b.modeTime=0;}}
    if(b.mode==='recover'&&b.modeTime>.8){b.mode='orbit';b.modeTime=0;}
   }
   const mx=tx-b.x,mz=tz-b.z,len=Math.hypot(mx,mz)||1;b.x+=mx/len*Math.min(len,speed*dt);b.z+=mz/len*Math.min(len,speed*dt);b.x=Math.max(s.x-19,Math.min(s.x+19,b.x));b.z=Math.max(s.z-18,Math.min(s.z+18,b.z));if(chasing)b.yaw=Math.atan2(dx,dz);else b.yaw=Math.atan2(mx,mz);
  }return hits;
 }
}
