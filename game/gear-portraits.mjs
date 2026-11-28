import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createGearModel} from './gear-model.mjs';

// All portraits share one renderer and cached rendered images, not a context per item.
let painter;const cache=new Map();
function setup(){const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(192,192);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;const scene=new THREE.Scene(),pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;pmrem.dispose();scene.add(new THREE.HemisphereLight(0xe6f6ff,0x536273,3));const key=new THREE.DirectionalLight(0xffffff,4);key.position.set(-2,4,5);scene.add(key);const camera=new THREE.PerspectiveCamera(32,1,.01,20);return {renderer,scene,camera};}
export function gearPortrait(item){
 if(cache.has(item.id+'_'+item.slot))return cache.get(item.id+'_'+item.slot);
 painter||=setup();const {renderer,scene,camera}=painter,gear=createGearModel(item);gear.root.rotation.set(.12,item.slot==='weapon'?-.25:-.4,item.slot==='weapon'?-.55:0);scene.add(gear.root);gear.root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(gear.root),sphere=box.getBoundingSphere(new THREE.Sphere());camera.position.copy(sphere.center).add(new THREE.Vector3(1,.65,3.4).normalize().multiplyScalar(sphere.radius/Math.sin(16*Math.PI/180)*1.07));camera.lookAt(sphere.center);renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');scene.remove(gear.root);gear.dispose();cache.set(item.id+'_'+item.slot,url);return url;
}
export function gearImage(item){return '<img class="gear-render" src="'+gearPortrait(item)+'" alt="" draggable="false">';}
