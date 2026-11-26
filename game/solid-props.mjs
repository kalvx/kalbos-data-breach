import {cyberHeight} from './cyber-data.mjs';
const registry=new Map(),applied=new WeakMap();let revision=0;
export const collisionFloor=(x,z)=>cyberHeight(x,z)||0;
export function obstacleBlocksHeight(o,bottom,bodyHeight=1.8,floor=0){const low=o.minY??floor,high=o.maxY??(o.h===undefined?Infinity:floor+o.h);return bottom<high-.04&&bottom+bodyHeight>low+.04;}
export function overlapsProp(x,z,o,r=.48){const dx=x-Math.max(o.x-o.w/2,Math.min(o.x+o.w/2,x)),dz=z-Math.max(o.z-o.d/2,Math.min(o.z+o.d/2,z));return dx*dx+dz*dz<r*r-1e-9;}
export function registerSolidProps(key,root,excluded=new Set()){
 root.updateWorldMatrix(true,true);const boxes=[];root.userData.solidRegistryKey=key;
 function visit(o){if(excluded.has(o)||o.userData.nonBlocking||o!==root&&o.userData.solidRegistryKey||/ElementalGateway|Gateway|Quantum|Witness|TravelSignal|Socket_Component|Uplink_Project|AreaSign|Portal/.test(o.name))return;if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.name!=='BatchedPowerSurface'&&!o.material?.isMeshBasicMaterial&&!o.material?.wireframe&&!['PlaneGeometry','TorusGeometry'].includes(o.geometry?.type)&&!(o.material?.transparent&&o.material.opacity<.4)){
   o.geometry.computeBoundingBox();const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);const w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z,h=bounds.max.y-bounds.min.y,x=(bounds.min.x+bounds.max.x)/2,z=(bounds.min.z+bounds.max.z)/2,ground=collisionFloor(x,z);
   // Floor slabs, decals, wide scenery and particle/effect geometry never become walls.
   if([w,d,h,x,z].every(Number.isFinite)&&w>=.12&&d>=.12&&Math.max(w,d)>=.35&&w<=18&&d<=18&&h>=.32&&bounds.max.y>ground+.32)boxes.push({id:'visible-prop-'+key+'-'+boxes.length,x,z,w,d,minY:bounds.min.y,maxY:bounds.max.y,h,_worldProp:true});
  }for(const child of o.children)visit(child);}
 visit(root);registry.set(key,boxes);revision++;return boxes;
}
export function solidWorldKey(w){return w.finaleActive?'finale':w.whiteoutActive?'whiteout':w.outspanActive?'outspan':w.broadcastActive?'broadcast':w.powerActive?'power':w.zone==='relay'?'relay':'perimeter';}
export function applySolidProps(arena,key){if(!arena)return;const prior=applied.get(arena);if(prior?.revision===revision&&prior.key===key)return;const base=arena.obstacles.filter(o=>!o._worldProp),extra=[...registry].filter(([k])=>k===key||k.startsWith(key+'-')).flatMap(([,v])=>v);arena.obstacles=[...base,...extra];arena.solids=(arena.solids||[]).map(o=>{if(o.id||o.h!==undefined)return o;const matches=extra.filter(p=>Math.abs(p.x-o.x)<.16&&Math.abs(p.z-o.z)<.16&&Math.abs(p.w-o.w)<.25&&Math.abs(p.d-o.d)<.25);return matches.length?{...o,minY:Math.min(...matches.map(p=>p.minY)),maxY:Math.max(...matches.map(p=>p.maxY))}:o;});applied.set(arena,{revision,key});}
export function resolveFlightProps(arena,p,from,to){if(!arena)return to;const floor=collisionFloor(p.x,p.z),radius=arena.radius||.48;let next=to;for(const o of arena.obstacles){if(!overlapsProp(p.x,p.z,o,radius))continue;const low=o.minY??floor,high=o.maxY??(floor+(o.h??2.4)),before=floor+from,after=floor+next;if(next<from&&before>=high-.01&&after<high+.10)next=Math.max(next,high+.10-floor);if(next>from&&before+1.8<=low+.02&&after+1.8>low-.08)next=Math.max(0,Math.min(next,low-1.88-floor));}return Math.max(0,next);}
export function registeredSolidProps(key){return [...registry].filter(([k])=>k===key||k.startsWith(key+'-')).flatMap(([,v])=>v);}
