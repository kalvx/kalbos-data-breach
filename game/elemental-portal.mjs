import {batchPowerGeometry} from './power-batching.mjs';
import * as THREE from 'three';
const portals=new Set(),TAU=Math.PI*2;
export function createElementalPortal({destination='home',radius=1,color=0x42e5ef,name='ElementalGateway'}={}){
 const root=new THREE.Group();root.name=name;root.userData.portalDestination=destination;
 const shell=new THREE.MeshStandardMaterial({color:0x566f7a,metalness:.65,roughness:.4}),edge=new THREE.MeshStandardMaterial({color:0x637f89,metalness:.8,roughness:.27}),dark=new THREE.MeshStandardMaterial({color:0x0e1c27,metalness:.6,roughness:.5});
 const energy=new THREE.MeshBasicMaterial({color,toneMapped:false}),rotor=new THREE.Group();rotor.name='PortalSegmentRotor';root.add(rotor);
 const add=(geo,mat,parent=root)=>{const o=new THREE.Mesh(geo,mat);parent.add(o);return o;};
 const box=(w,h,d,x,y,z,mat=shell)=>{const m=add(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m;};
 add(new THREE.TorusGeometry(radius*1.14,radius*.14,8,80),shell);add(new THREE.TorusGeometry(radius*1.01,radius*.028,6,80),energy);
 add(new THREE.TorusGeometry(radius*1.27,radius*.025,6,80),edge);
 for(let i=0;i<16;i++){const a=i*TAU/16;const m=add(new THREE.TorusGeometry(radius*1.145,radius*.064,5,6,TAU/16-.09),energy,rotor);m.rotation.z=a;m.position.z=radius*.15;const back=m.clone();back.position.z=-radius*.15;rotor.add(back);
  const plate=box(radius*.16,radius*.31,radius*.29,Math.cos(a)*radius*1.29,Math.sin(a)*radius*1.29,0);plate.rotation.z=a-Math.PI/2;
  const bolt=add(new THREE.CylinderGeometry(radius*.035,radius*.035,radius*.34,6),edge);bolt.rotation.x=Math.PI/2;bolt.position.set(Math.cos(a)*radius*1.3,Math.sin(a)*radius*1.3,0);
 }
 for(const side of [-1,1]){const foot=box(radius*.39,radius*.73,radius*.55,side*radius*1.01,-radius*.91,0);foot.rotation.z=side*-.25;box(radius*.45,radius*.06,radius*.59,side*radius*1.01,-radius*1.24,0,dark);}
 box(radius*2.35,radius*.08,radius*.62,0,-radius*1.22,0,edge);
 const uniforms={time:{value:0},color:{value:new THREE.Color(color)},preview:{value:null},ready:{value:0},open:{value:1}};
 const surface=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float time;uniform vec3 color;uniform sampler2D preview;uniform float ready;uniform float open;
 void main(){vec2 p=v*2.-1.;float r=length(p);if(r>1.)discard;vec2 uv=v;uv+=vec2(sin(p.y*14.+time*1.4),cos(p.x*11.-time))*.004*smoothstep(.1,1.,r);if(!gl_FrontFacing)uv.x=1.-uv.x;
 vec3 view=texture2D(preview,uv).rgb;float ripples=pow(.5+.5*sin(r*34.-time*3.+sin(atan(p.y,p.x)*5.+time)*.7),10.);float rim=pow(r,9.);vec3 fallback=color*(.035+.12*ripples)+vec3(.005,.014,.025);
 vec3 c=mix(fallback,view,ready)*(.86+.14*open)+color*(rim*.75+ripples*.045);c*=mix(.18,1.,open);gl_FragColor=vec4(c,1.);}`});
 const aperture=add(new THREE.CircleGeometry(radius*.98,80),surface);aperture.name='PortalDestinationWindow';aperture.position.z=.01;
 const sparks=new THREE.InstancedMesh(new THREE.OctahedronGeometry(radius*.012),energy,36),spark=new THREE.Object3D();sparks.name='PortalEnergyParticles';sparks.frustumCulled=false;root.add(sparks);batchPowerGeometry(rotor);batchPowerGeometry(root,new Set([aperture,sparks]));
 const portal={root,destination,radius,surface,rotor,active:true,setDestination(value){if(value!==this.destination){this.destination=value;root.userData.portalDestination=value;uniforms.ready.value=0;}},setPreview(texture){uniforms.preview.value=texture;uniforms.ready.value=1;},update(t,open=true){uniforms.time.value=t;uniforms.open.value=open?1:0;rotor.rotation.z=Math.sin(t*.15)*.025;for(let i=0;i<36;i++){const a=i*2.39996+t*(.12+i%3*.04),r=radius*(.65+(i%7)/22);spark.position.set(Math.cos(a)*r,Math.sin(a)*r,Math.sin(t+i)*radius*.18);spark.scale.setScalar(.5+(Math.sin(t*2+i)+1)*.45);spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix);}sparks.instanceMatrix.needsUpdate=true;sparks.visible=open;}};
 root.userData.elementalPortal=portal;portals.add(portal);return portal;
}
export function updateElementalPortals(scene,t){for(const portal of portals){let node=portal.root,visible=true;while(node&&node!==scene){visible&&=node.visible;node=node.parent;}if(node===scene&&visible)portal.update(t,portal.root.userData.portalOpen!==false);}}
export function visiblePortals(scene,position,maxDistance=55){const out=[];for(const p of portals){let node=p.root,visible=true;while(node&&node!==scene){visible&&=node.visible;node=node.parent;}if(node!==scene||!visible||p.root.userData.portalOpen===false)continue;const distance=p.root.getWorldPosition(new THREE.Vector3()).distanceTo(position);if(distance<maxDistance)out.push({portal:p,distance});}return out.sort((a,b)=>a.distance-b.distance);}
