import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const bounded=(n,lo,hi)=>THREE.MathUtils.clamp(Number.isFinite(n)?n:0,lo,hi);
export function createController3D(){
  const root=new THREE.Group();root.name='XboxSeriesController';
  const shell=new THREE.MeshPhysicalMaterial({color:0x16191d,roughness:.62,metalness:.02,clearcoat:.10,clearcoatRoughness:.55});
  const trim=new THREE.MeshStandardMaterial({color:0x080a0c,roughness:.86});
  const rubber=new THREE.MeshStandardMaterial({color:0x24272b,roughness:.96});
  const white=new THREE.MeshStandardMaterial({color:0xe9edf0,roughness:.5});
  const buttonCap=new THREE.MeshPhysicalMaterial({color:0x252a31,roughness:.30,clearcoat:.45,metalness:.05});
  const led=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xf0f7ff,emissiveIntensity:2.1,roughness:.32,toneMapped:false});
  if(typeof document!=='undefined'){
    // The owner's unmodified plastic close-up supplies grain only. Keep its
    // photographed highlights out of base color so scene lighting stays live.
    const grain=new THREE.TextureLoader().load('/assets/references/controller-plastic-user.png');
    grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(5,5);grain.colorSpace=THREE.NoColorSpace;grain.anisotropy=4;
    shell.bumpMap=grain;shell.bumpScale=.00022;rubber.bumpMap=grain;rubber.bumpScale=.00038;
  }
  const buttons=[],sticks=[],triggers=[],bumpers=[];
  function mesh(g,m,p,name){const o=new THREE.Mesh(g,m);o.position.set(...p);o.name=name||'';o.castShadow=o.receiveShadow=true;root.add(o);return o;}
  function box(w,h,d,r,m,p,name){return mesh(new RoundedBoxGeometry(w,h,d,3,r),m,p,name);}
  function disc(radius,depth,m,p,name){const o=mesh(new THREE.CylinderGeometry(radius,radius,depth,32),m,p,name);o.rotation.x=Math.PI/2;return o;}
  const outline=[[-.17,.065],[-.125,.108],[.125,.108],[.17,.065],[.197,-.015],[.194,-.135],[.16,-.164],[.125,-.127],[.082,-.053],[-.082,-.053],[-.125,-.127],[-.16,-.164],[-.194,-.135],[-.197,-.015]];
  const shape=new THREE.Shape();outline.forEach(([x,y],i)=>(i?shape.lineTo:shape.moveTo).call(shape,x,y));shape.closePath();
  mesh(new THREE.ExtrudeGeometry(shape,{depth:.066,bevelEnabled:true,bevelSize:.013,bevelThickness:.012,bevelSegments:4,curveSegments:16}),shell,[0,0,-.033],'SculptedShell');
  for(const sign of [-1,1]){const grip=box(.068,.128,.059,.022,rubber,[sign*.159,-.080,-.029],'TexturedGrip');grip.rotation.z=sign*.25;}
  function label(text,color,position,size=.019){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
    c.fillStyle=color;c.font='bold 94px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,64,69);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const tag=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));tag.position.set(...position);return tag;
  }
  const layout=[['A',.117,-.005,'#5dd461'],['B',.151,.029,'#ff625b'],['X',.083,.029,'#62b5ff'],['Y',.117,.063,'#ffd65d']];
  for(const [name,x,y,color] of layout){disc(.021,.004,rubber,[x,y,.045],name+'Well');const button=disc(.019,.017,buttonCap,[x,y,.055],name);const tag=label(name,color,[0,.0093,0],.027);if(tag){tag.rotation.x=-Math.PI/2;button.add(tag);}buttons.push(button);}
  for(const [index,x,y] of [[0,-.103,.046],[1,.052,-.047]]){
    disc(.039,.009,trim,[x,y,.045],'StickWell'+index);const pivot=new THREE.Group();pivot.position.set(x,y,.052);root.add(pivot);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,.022,20),rubber);stem.rotation.x=Math.PI/2;stem.position.z=.012;pivot.add(stem);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.029,.027,.011,36),rubber);cap.rotation.x=Math.PI/2;cap.position.z=.026;pivot.add(cap);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.025,.0025,8,32),trim);ring.position.z=.032;pivot.add(ring);pivot.name='AnalogStick'+index;sticks.push(pivot);
  }
  const dpad=new THREE.Group();dpad.position.set(-.057,-.046,.049);root.add(dpad);
  for(const [w,h] of [[.053,.018],[.018,.053]])dpad.add(new THREE.Mesh(new RoundedBoxGeometry(w,h,.012,2,.004),rubber));dpad.name='DirectionalPad';
  for(const [i,x] of [[8,-.033],[9,.033],[17,0]]){const button=disc(.009,.009,trim,[x,i===17?.006:.044,.050],['View','Menu','Share'][i===8?0:i===9?1:2]);buttons[i]=button;const mark=label(i===8?'▣':i===9?'≡':'↑','#bdc4c9',[0,.005,0],.010);if(mark){mark.rotation.x=-Math.PI/2;button.add(mark);}}
  const guide=disc(.015,.010,led,[0,.081,.050],'XboxGuide');const mark=label('X','#071017',[0,.0057,0],.023);if(mark){mark.rotation.x=-Math.PI/2;guide.add(mark);}buttons[16]=guide;
  const halo=new THREE.Mesh(new THREE.RingGeometry(.016,.022,40),new THREE.MeshBasicMaterial({color:0xc7edff,transparent:true,opacity:.20,depthWrite:false,toneMapped:false}));halo.rotation.x=-Math.PI/2;halo.position.y=.0055;guide.add(halo);
  for(const [i,sign] of [[0,-1],[1,1]]){
    const bumper=box(.094,.023,.028,.008,trim,[sign*.116,.100,-.008],i?'RB':'LB');bumpers.push(bumper);buttons[4+i]=bumper;
    const trigger=new THREE.Group();trigger.position.set(sign*.126,.093,-.038);root.add(trigger);trigger.name=i?'RT':'LT';
    const lever=new THREE.Mesh(new RoundedBoxGeometry(.068,.041,.030,3,.009),rubber);lever.position.set(0,-.009,-.010);trigger.add(lever);triggers.push(trigger);
  }
  function update(state={}){
    for(const [i,button] of buttons.entries())if(button){button.userData.press=bounded(state['padButton'+i],0,1);if(i<4)button.position.z=.055-.005*button.userData.press;else if([8,9,16,17].includes(i))button.position.z=.050-.003*button.userData.press;}
    for(let i=0;i<2;i++){sticks[i].rotation.set(-bounded(state['padAxis'+(i*2+1)],-1,1)*.27,bounded(state['padAxis'+(i*2)],-1,1)*.27,0);sticks[i].position.z=.052-.003*bounded(state['padButton'+(10+i)],0,1);triggers[i].rotation.x=-bounded(state['padButton'+(6+i)],0,1)*.32;bumpers[i].position.y=.100-.004*bounded(state['padButton'+(4+i)],0,1);}
    dpad.rotation.x=(bounded(state.padButton13,0,1)-bounded(state.padButton12,0,1))*.10;dpad.rotation.y=(bounded(state.padButton14,0,1)-bounded(state.padButton15,0,1))*.10;
  }
  update();return {root,update,buttons,sticks,triggers,dpad,materials:{shell,trim,rubber}};
}
