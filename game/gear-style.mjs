import {itemById} from './equipment.mjs';
const colors={basic:{shell:'#dce6ec',color:'#d6e8ed'},improved:{shell:'#96aebf',color:'#64baff'},unique:{shell:'#597477',color:'#65e0aa'},rare:{shell:'#354555',color:'#efc361'}};
export function gearStyle(item){const rarity=item?.rarity||((item?.mods&&Object.keys(item.mods).length)?'improved':'basic');return {...(colors[rarity]||colors.basic),rarity};}
export function styleGearIcon(element,item){const style=gearStyle(item);element.dataset.rarity=style.rarity;element.style.setProperty('--gear-color',style.color);element.style.setProperty('--gear-shell',style.shell);}
const roots=new WeakMap();
export function applyGearColors(root,white,prefs){let state=roots.get(root);if(!state){const materials={};root.traverse(o=>{if(!o.isMesh)return;let slot=o.userData.gearSlot;if(!slot&&o.material!==white)return;const names=[];for(let n=o;n&&n!==root;n=n.parent)names.push(n.name||'');const name=names.join(' ').toLowerCase();slot||=/foot|feet|toe|heel|sole|ankle/.test(name)?'feet':/thigh|shin|calf|knee|patella/.test(name)?'legs':/finger|palm|thumb|knuckle|hand|wrist|forearm/.test(name)?'hands':'armor';o.userData.gearSlot=slot;if(!materials[slot]){materials[slot]=white.clone();materials[slot].userData.gearOwner=root.uuid;}o.material=materials[slot];});state={materials};roots.set(root,state);}
 for(const [slot,material]of Object.entries(state.materials)){const item=itemById(prefs.loadout?.[slot]),style=gearStyle(item);material.color.set(slot==='armor'||style.rarity==='basic'?prefs.shell:style.shell);material.metalness=style.rarity==='basic'?.22:.56;material.roughness=style.rarity==='basic'?.30:.34;material.emissive.copy(white.emissive);material.emissiveIntensity=white.emissiveIntensity;}
 return state.materials;
}
