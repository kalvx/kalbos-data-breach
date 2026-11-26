import {powerHeight} from './power-layout.mjs';
export const CYBER_ROOMS=Object.freeze([{name:'Access Cubicles',x:136,z:-349,w:24,d:24,elevation:0},{name:'Switch Fabric',x:136,z:-381,w:24,d:24,elevation:.85},{name:'Command Exchange',x:168,z:-381,w:24,d:24,elevation:.85}]);
export const SERVER_BAYS=Object.freeze([{name:'Recovery Server',x:166,z:-349,w:20,d:18,elevation:0,node:1},{name:'Signature Archive',x:104,z:-381,w:20,d:18,elevation:.85,node:2}]);
export const inServerBay=p=>SERVER_BAYS.some(r=>Math.abs(p.x-r.x)<r.w/2&&Math.abs(p.z-r.z)<r.d/2);
export const CYBER_FLOORS=Object.freeze([{x:120,z:-349,w:20,d:6},...CYBER_ROOMS,{x:136,z:-365,w:6,d:14},{x:152,z:-381,w:14,d:6},...SERVER_BAYS,{x:152,z:-349,w:12,d:6},{x:120,z:-381,w:14,d:6}]);
export const CYBER_OBSTACLES=SERVER_BAYS.flatMap((r,index)=>[...[-1,1].flatMap(s=>Array.from({length:5},(_,j)=>j===2&&s===(index===0?-1:1)?null:{x:r.x+s*8.8,z:r.z-6+j*3,w:1.2,d:2.2,h:3.3}).filter(Boolean)),{x:r.x,z:r.z,w:2,d:1.1,h:.85}]);
export function cyberHeight(x,z){const power=powerHeight(x,z);if(power!==null)return power;if(x<123&&z>-370)return 0;if(x>=124&&x<=148&&z<-361&&z>-369)return Math.max(0,Math.min(.85,(-z-361)/8*.85));return x>=94&&x<=181&&z<=-369&&z>=-394?.85:0;}
export function cyberSpawn(w){const n=w.cyberRooms||0,needsNode=n>0&&n<3&&!((w.cyberNodes||0)&(1<<(n-1))),r=CYBER_ROOMS[needsNode?n-1:Math.min(2,n)];return {x:r.x,z:r.z+7};}
