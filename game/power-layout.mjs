export const POWER_PORTAL=Object.freeze({x:177,z:-373});
export const POWER_SECTORS=Object.freeze([
 {name:'Turbine Gallery',x:220,z:-450,w:28,d:28,y:2,node:1,count:5},
 {name:'Copper Causeway',x:262,z:-450,w:24,d:22,y:2,count:6},
 {name:'Induction Terraces',x:304,z:-450,w:28,d:28,y:4,node:2,count:6},
 {name:'Relay Spine',x:304,z:-502,w:24,d:28,y:6,node:3,count:7},
 {name:'Generator Crown',x:348,z:-502,w:36,d:32,y:6,count:8}
]);
export const POWER_NODES=Object.freeze([{x:211,z:-457,sector:0,name:'Turbine feed'},{x:312,z:-458,sector:2,name:'Induction feed'},{x:296,z:-509,sector:3,name:'Command feed'}]);
export const POWER_CACHE=Object.freeze({x:262,z:-482});
export const POWER_BREAKER=Object.freeze({x:358,z:-510});
export const POWER_RETURN=Object.freeze({x:217,z:-409});
export const POWER_EXIT=Object.freeze({x:354,z:-493});
export const POWER_FLOORS=Object.freeze([{x:220,z:-410,w:22,d:18},...POWER_SECTORS,{x:220,z:-427,w:8,d:20},{x:242,z:-450,w:18,d:8},{x:282,z:-450,w:18,d:8},{x:304,z:-476,w:8,d:26},{x:323,z:-502,w:16,d:8},{x:262,z:-480,w:18,d:16},{x:262,z:-466,w:6,d:14}]);
export const POWER_GATES=Object.freeze([{x:238,z:-450,w:.22,d:8},{x:282,z:-450,w:.22,d:8},{x:304,z:-476,w:8,d:.22},{x:323,z:-502,w:.22,d:8}]);
export const POWER_OBSTACLES=Object.freeze([{id:'crown-reactor',x:348,z:-502,w:6,d:6,h:1.1},...POWER_SECTORS.flatMap(r=>[-1,1].map(s=>({x:r.x+s*(r.w/2-2),z:r.z-3,w:1.6,d:3,h:2.2})))]);
export const onPowerFloor=(x,z)=>POWER_FLOORS.some(r=>Math.abs(x-r.x)<=r.w/2&&Math.abs(z-r.z)<=r.d/2);
export function powerHeight(x,z){if(x<204||x>370||z> -400||z< -522)return null;if(x>=330||x>316&&z< -486)return 6;if(x>=290){if(z<=-488)return 6;if(z< -464)return 4+(-z-464)/24*2;return 4;}if(x>274)return 2+(x-274)/16*2;if(z< -418&&z> -436&&x<232)return (-z-418)/18*2;return z<=-436?2:0;}
export function powerGateOpen(w,index){const prior=POWER_SECTORS[index];return (w.powerRooms||0)>index&&(!prior.node||!!((w.powerNodes||0)&(1<<(prior.node-1))));}
export function powerArena(){return {half:370,minZ:-521,maxZ:-399,radius:.48,campaign:false,regions:POWER_FLOORS,obstacles:POWER_OBSTACLES.map(x=>({...x})),solids:[]};}
export function powerSpawn(w){if(w.powerCleared)return {x:354,z:-496};const count=w.powerRooms||0,prior=POWER_SECTORS[count-1],pending=prior?.node&&!((w.powerNodes||0)&(1<<(prior.node-1)));if(!count)return {x:220,z:-410};const r=POWER_SECTORS[pending?count-1:Math.min(4,count)];return {x:r.x,z:r.z+6};}
