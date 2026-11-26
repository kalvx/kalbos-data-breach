export const ORB_COLORS={xp:0xffd451,energy:0x359dff,health:0xff405b,core:0xc28bff,bits:0x7fe5c4,component:0xffc871,item:0xd3a0ff};
export function orbQuality(drop){return drop.magnatronReward?1:['core','bits','item','component'].includes(drop.type)?1:Math.max(.25,1-Math.max(0,drop.age-4)/42*.75);}
export function orbValue(drop){return Math.max(1,Math.round(drop.value*orbQuality(drop)));}
export function scatterReward(type,total,enemy,nextId,random=Math.random){
 const count=type==='core'?1:type==='xp'?(enemy.kind==='rogue'?8:3):2;
 return Array.from({length:count},(_,i)=>{const angle=i/count*Math.PI*2+random()*.4,radius=.5+random()*.65;
  return {id:nextId(),type,x:enemy.x+Math.sin(angle)*radius,z:enemy.z+Math.cos(angle)*radius,value:Math.floor(total/count)+(i<total%count?1:0),age:0,y:.6,vy:2.1+random()*.7,vx:Math.sin(angle)*.8,vz:Math.cos(angle)*.8,landed:false};
 });
}
