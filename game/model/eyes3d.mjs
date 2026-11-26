import * as THREE from 'three';

function eyeShape(mode,sign){
  const shape=new THREE.Shape();
  if(mode==='listening'){shape.absellipse(0,0,.019,.030,0,Math.PI*2,false,0);return shape;}
  if(mode==='angry'){
    shape.moveTo(-.043,sign*.012+.006);shape.lineTo(.043,-sign*.012+.006);
    shape.quadraticCurveTo(.043,-sign*.012-.009,.034,-sign*.012-.012);
    shape.lineTo(-.034,sign*.012-.012);shape.quadraticCurveTo(-.043,sign*.012-.009,-.043,sign*.012+.006);
  }else{
    shape.moveTo(-.045,-.012);shape.quadraticCurveTo(0,.045,.045,-.012);
    shape.quadraticCurveTo(.048,-.022,.037,-.020);shape.quadraticCurveTo(0,.018,-.037,-.020);
    shape.quadraticCurveTo(-.048,-.022,-.045,-.012);
  }
  shape.closePath();return shape;
}

// The raised-eye concept remains available independently of the LED visor.
export function createSolidEyes(parent){
  const root=new THREE.Group();root.name='SolidLightEyes';parent.add(root);
  const socket=new THREE.MeshStandardMaterial({color:0x07131c,metalness:.65,roughness:.24});
  const core=new THREE.MeshStandardMaterial({color:0x07557a,emissive:0x039cff,emissiveIntensity:1.2,metalness:.05,roughness:.33,envMapIntensity:.35});
  const lens=new THREE.MeshPhysicalMaterial({color:0x279ccd,roughness:.13,metalness:0,clearcoat:1,clearcoatRoughness:.10,transmission:.55,thickness:.004,transparent:true,opacity:.28,depthWrite:false,envMapIntensity:1});
  const eyes=[],lamps=[];
  function insert(shape,material,center,scale,depth,offset,name){
    const geometry=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.0012,bevelThickness:.001,curveSegments:24});
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i)*scale+center,y=positions.getY(i)*scale+.055,z=positions.getZ(i);
      const surface=.143+.121*Math.sqrt(Math.max(.015,1-(x/.242)**2-(y/.2541)**2));
      positions.setXYZ(i,x-center,y-.055,surface+offset+z);
    }
    geometry.computeVertexNormals();geometry.computeBoundingBox();const mesh=new THREE.Mesh(geometry,material);mesh.name=name;return mesh;
  }
  for(const [side,sign] of [['left',-1],['right',1]]){
    const eye=new THREE.Group();eye.name=side+'LightEye';eye.position.set(sign*.098,.055,0);root.add(eye);const modes={};
    for(const mode of ['happy','angry','listening']){
      const shape=eyeShape(mode,sign),group=new THREE.Group();group.name=side+mode+'EyeInsert';eye.add(group);
      group.add(insert(shape,socket,sign*.098,1.17,.002,-.0005,'RecessedEyeSocket'));
      group.add(insert(shape,core,sign*.098,1,.004,.002,'SolidEmissiveEyeCore'));
      group.add(insert(shape,lens,sign*.098,1.025,.002,.007,'ReflectiveEyeLens'));modes[mode]=group;
    }
    eyes.push({eye,modes,side});const lamp=new THREE.PointLight(0x29caff,.012,.16,2);lamp.position.set(sign*.098,.055,.30);root.add(lamp);lamps.push(lamp);
  }
  function update(state={}){
    const mode=state.emotion==='angry'?'angry':state.emotion==='listening'?'listening':'happy',angry=mode==='angry';
    core.color.set(angry?0x7f1706:0x07557a);core.emissive.set(angry?0xff1709:0x039cff);lens.color.set(angry?0xba3422:0x279ccd);
    for(const lamp of lamps)lamp.color.set(angry?0xff3722:0x29caff);
    for(const {eye,modes,side} of eyes){for(const [name,group] of Object.entries(modes))group.visible=name===mode;eye.scale.y=Math.max(.12,1-Math.max(0,Math.min(1,state[side==='left'?'blinkL':'blinkR']||0)));}
  }
  update();return {root,update,materials:{socket,core,lens},eyes};
}
