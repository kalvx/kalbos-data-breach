import {createElementalPortal} from '../elemental-portal.mjs';
import * as THREE from 'three';
import {createAnimatedWorld} from './animated-world.mjs';
import {createChair3D} from './chair3d.mjs';
import {HomeState,canUseTradeTerminal} from './home-state.mjs';
export function createMindspace(scene){
 const root=new THREE.Group();root.name='MindspaceWorkshop';scene.add(root);const world=createAnimatedWorld({polished:true});root.add(world.root);const state={background:'world3d',worldTheme:'workshop',worldArea:'center',worldMotion:true};world.update(state,0);world.root.position.y=.86;
 const chair=createChair3D();chair.root.scale.setScalar(1.14);chair.root.position.set(0,0,.2);root.add(chair.root);const motion=new HomeState();let active=true;
 const exitPortal=createElementalPortal({destination:'perimeter',radius:1.05}),arch=exitPortal.root;arch.position.set(0,1.5,-7.52);root.add(arch);
 const nav=world.getNavigation(),arena={half:5.55,minZ:-7.5,maxZ:5.2,radius:.32,obstacles:[...nav.obstacles.map(o=>({x:(o.minX+o.maxX)/2,z:(o.minZ+o.maxZ)/2,w:o.maxX-o.minX,d:o.maxZ-o.minZ})),{x:0,z:.2,w:.85,d:1.0}],solids:[]};
 const terminalTarget=world.getInteractionTargets().find(t=>t.id==='Interaction_workshop-trade-terminal');const terminalPosition=terminalTarget?{x:terminalTarget.position[0],z:terminalTarget.position[2]}:null;
 return {root,exitPortal,motion,arena,get active(){return active;},setActive(value){active=value;root.visible=value;},reset(){motion.reset();},update(dt,time,player){if(!active)return;world.update(state,dt);world.updateFinish(dt,player);world.root.position.y=.86;motion.step(dt);if(!motion.walking){player.x=motion.amount*1.05;player.z=.2+motion.amount*1.05;player.yaw=motion.amount*Math.PI;player.stop();}},nearTradeTerminal(player){return active&&!!terminalPosition&&canUseTradeTerminal(player,motion,terminalPosition);},nearChair(player){return Math.hypot(player.x,player.z-.2)<1.8;},atExit(player){return motion.walking&&player.z<-6.45&&Math.abs(player.x)<1.8;}};
}
