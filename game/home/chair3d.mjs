import {installUpholsteryDetail} from './upholstery-material.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// S-600-style upholstered chair, built in metres. Scale is applied at the
// scene level to fit the existing stylized robot; the seat stays the anchor.
export const CHAIR_DIMENSIONS={width:.7049,depth:.762,seatHeight:.55,seatWidth:.5334,seatDepth:.4763,backHeight:.6477};
export const CHAIR_SEAT_ANCHOR=.52;
export const CHAIR_SCENE_SCALE=1.9;
export function placeChairAndRider(chair,rider,robot,{enabled=true,size=1,depth=0,shiftX=0,shiftY=0,pose={}}={}){
  const scale=CHAIR_SCENE_SCALE*THREE.MathUtils.clamp(size,.7,1.5),pitch=enabled?(pose.pitch||0):0,yaw=enabled?(pose.yaw||0):0,roll=enabled?(pose.roll||0):0,bounce=enabled?(pose.bounce||0):0;
  chair.root.visible=enabled;chair.root.scale.setScalar(scale);chair.root.position.set(0,CHAIR_SEAT_ANCHOR-CHAIR_DIMENSIONS.seatHeight*scale,depth);
  chair.seat.rotation.set(pitch,yaw,roll);chair.seat.position.y=CHAIR_DIMENSIONS.seatHeight+bounce/scale;
  rider.position.set(0,CHAIR_SEAT_ANCHOR+bounce,depth);rider.rotation.set(pitch,yaw,roll);
  robot.position.set(shiftX,shiftY-CHAIR_SEAT_ANCHOR,-depth);robot.rotation.y=0;
}
export function createChair3D(){
  const collisionShapes=[];
  const root=new THREE.Group();root.name='SeparateRoomChair';
  const base=new THREE.Group();base.name='FixedChairBase';root.add(base);
  const seat=new THREE.Group();seat.name='SwivelSeatAndBack';seat.position.y=CHAIR_DIMENSIONS.seatHeight;root.add(seat);
  const leather=new THREE.MeshPhysicalMaterial({color:0xcdd0d0,roughness:.96,metalness:0,clearcoat:0,clearcoatRoughness:1,envMapIntensity:.10,sheen:.035,sheenRoughness:1,sheenColor:0xd5d8d8});
  const lumbarLeather=leather.clone();lumbarLeather.color.set(0xb7ad98);lumbarLeather.roughness=.87;lumbarLeather.clearcoat=.03;
  const gray=new THREE.MeshStandardMaterial({color:0x64717b,roughness:.83,metalness:0});
  const quilt=gray.clone();quilt.color.set(0x343b42);
  const seam=new THREE.MeshStandardMaterial({color:0x929da3,roughness:.95});
  const frame=new THREE.MeshStandardMaterial({color:0x3b4145,roughness:.66,metalness:.30});
  const rubber=new THREE.MeshStandardMaterial({color:0x181d22,roughness:.86});
  // Subtle leather grain, generated locally as material data.
  const grain=new Uint8Array(128*128*4);let seed=21;
  for(let i=0;i<grain.length;i+=4){seed=Math.imul(seed,1664525)+1013904223|0;const value=115+(seed>>>25);grain[i]=grain[i+1]=grain[i+2]=value;grain[i+3]=255;}
  const texture=new THREE.DataTexture(grain,128,128);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(16,16);texture.needsUpdate=true;leather.bumpMap=texture;leather.bumpScale=.00035;gray.bumpMap=texture;gray.bumpScale=.00028;
  lumbarLeather.bumpMap=texture;lumbarLeather.bumpScale=.00025;
  if(typeof document!=='undefined'){
    // Use the owner's unmodified close-ups as relief only: photographed light
    // gradients should not replace the chair's live lighting or white color.
    const upholstery=new THREE.TextureLoader().load('/assets/references/chair-upholstery-grain-user.png');upholstery.wrapS=upholstery.wrapT=THREE.RepeatWrapping;upholstery.repeat.set(1.8,1.35);upholstery.anisotropy=4;upholstery.colorSpace=THREE.NoColorSpace;
    leather.bumpMap=upholstery;leather.bumpScale=.0015;lumbarLeather.bumpMap=upholstery;lumbarLeather.bumpScale=.0016;
    const coating=new THREE.TextureLoader().load('/assets/references/chair-frame-grain-user.png');coating.wrapS=coating.wrapT=THREE.RepeatWrapping;coating.repeat.set(2,4);coating.anisotropy=4;coating.colorSpace=THREE.NoColorSpace;
    frame.bumpMap=coating;frame.bumpScale=.0009;gray.bumpMap=coating;gray.bumpScale=.00055;
  }
  const photoMaterials={};
  function photoMaterial(name,base,[x,y,w,h]){
    const material=base.clone();material.name='OwnerChairPhoto_'+name;material.userData.ownerPhoto=true;
    if(typeof document!=='undefined'){
      const map=new THREE.TextureLoader().load('/assets/references/chair-front-user.png');map.colorSpace=THREE.SRGBColorSpace;map.repeat.set(w,h);map.offset.set(x,1-y-h);map.anisotropy=4;
      material.map=map;material.color.set(0xffffff);
    }
    photoMaterials[name]=material;return material;
  }
  const headPhoto=photoMaterial('headrest',leather,[.36,.045,.32,.15]),lumbarPhoto=photoMaterial('lumbar',lumbarLeather,[.36,.28,.31,.24]),seatPhoto=photoMaterial('seat',leather,[.30,.62,.40,.23]),armPhoto=photoMaterial('arm',leather,[.035,.445,.13,.055]),quiltPhoto=photoMaterial('quilt',quilt,[.265,.09,.065,.15]),seatQuiltPhoto=photoMaterial('seatQuilt',quilt,[.26,.905,.45,.06]);
  // Relief on every padded surface; retain the lumbar and dark quilt photos.
  for(const material of [headPhoto,seatPhoto,armPhoto]){material.map=null;material.color.copy(leather.color);}
  for(const material of [leather,lumbarLeather,headPhoto,lumbarPhoto,seatPhoto,armPhoto])installUpholsteryDetail(material);
  const face=(object,material,index=4)=>{
    // Project once across the chosen upholstery surface. Rounded-box UVs wrap
    // their bevel separately and otherwise repeat/stretch the photograph.
    const geometry=object.geometry,p=geometry.attributes.position,uv=geometry.attributes.uv;
    geometry.computeBoundingBox();const bounds=geometry.boundingBox,size=bounds.getSize(new THREE.Vector3()),group=geometry.groups.find(g=>g.materialIndex===index);
    if(group)for(let i=group.start;i<group.start+group.count;i++){
      const vertex=geometry.index?geometry.index.getX(i):i;
      uv.setXY(vertex,(p.getX(vertex)-bounds.min.x)/size.x,index===2?1-(p.getZ(vertex)-bounds.min.z)/size.z:(p.getY(vertex)-bounds.min.y)/size.y);
    }
    uv.needsUpdate=true;const materials=Array(6).fill(object.material);materials[index]=material;object.material=materials;return object;
  };
  function mesh(geometry,material,parent,position=[0,0,0],name){const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.castShadow=m.receiveShadow=true;if(name)m.name=name;parent.add(m);if(geometry.type==='CylinderGeometry'){const p=geometry.parameters;collisionShapes.push({type:'capsule',node:m,a:new THREE.Vector3(0,-p.height/2,0),b:new THREE.Vector3(0,p.height/2,0),radius:Math.max(p.radiusTop,p.radiusBottom)});}return m;}
  function cushion(w,h,d,r,parent,position,material=leather,name){
    const geometry=new RoundedBoxGeometry(w,h,d,5,r),p=geometry.attributes.position,n=geometry.attributes.normal;
    if(material===leather||material===lumbarLeather){
      const top=name==='SeatCushion'||name==='PaddedArmrest';
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),bulge=Math.min(.018,Math.min(w,h,d)*.17);
        // Preserve smooth rounded-box normals. Recomputing normals on its
        // non-indexed triangles produces a visible checkerboard on upholstery.
        const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
        if(top&&y>0){
          const fx=Math.max(0,1-(2*x/w)**4),fz=Math.max(0,1-(2*z/d)**4),dx=-64*x**3/w**4*fz*bulge,dz=-64*z**3/d**4*fx*bulge;
          p.setY(i,y+bulge*fx*fz);const normal=new THREE.Vector3(nx-ny*dx,ny,nz-ny*dz).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
        }
        if(!top&&z>0){
          const fx=Math.max(0,1-(2*x/w)**4),fy=Math.max(0,1-(2*y/h)**4),dx=-64*x**3/w**4*fy*bulge,dy=-64*y**3/h**4*fx*bulge;
          p.setZ(i,z+bulge*fx*fy);const normal=new THREE.Vector3(nx-nz*dx,ny-nz*dy,nz).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
        }
      }
      p.needsUpdate=true;n.needsUpdate=true;
    }
    const object=mesh(geometry,material,parent,position,name);
    if(['SeatCushion','PaddedArmrest','LumbarPillow','SideBolster','WideHeadrest','SeatMechanism'].includes(name)){
      geometry.computeBoundingBox();const center=geometry.boundingBox.getCenter(new THREE.Vector3()),half=geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5);
      collisionShapes.push({type:'box',node:object,center,half,radius:Math.min(r,half.x,half.y,half.z)*.75});
    }
    return object;
  }
  function tube(points,radius,material,parent,name,closed=false){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed,'centripetal'),object=mesh(new THREE.TubeGeometry(curve,64,radius,8,closed),material,parent,[0,0,0],name);if(name==='ArmrestSupport'){const samples=curve.getPoints(12);for(let i=1;i<samples.length;i++)collisionShapes.push({type:'capsule',node:object,a:samples[i-1],b:samples[i],radius:radius+.002});}return object;}
  function link(a,b,radius,material,parent){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);const m=mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),24),material,parent,av.clone().add(bv).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;}
  function contour(points,depth,material,parent,position,name){const shape=new THREE.Shape(),curve=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0)),true,'centripetal');curve.getPoints(96).forEach((p,i)=>(i?shape.lineTo:shape.moveTo).call(shape,p.x,p.y));shape.closePath();return mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:4,steps:1}),material,parent,position,name);}
  // Five-star base and twin casters remain anchored while the seat gives.
  mesh(new THREE.CylinderGeometry(.037,.045,.31,32),frame,base,[0,.25,0],'GasLift');
  mesh(new THREE.CylinderGeometry(.053,.053,.12,32),rubber,base,[0,.39,0]);
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5+.25,x=Math.sin(angle),z=Math.cos(angle);
    link([0,.145,0],[x*.31,.073,z*.31],.027,frame,base);
    const caster=new THREE.Group();caster.position.set(x*.31,.049,z*.31);caster.rotation.y=angle;base.add(caster);
    cushion(.067,.042,.055,.014,caster,[0,.019,0],frame);
    for(const side of [-1,1]){const wheel=mesh(new THREE.CylinderGeometry(.036,.036,.019,24),rubber,caster,[side*.028,0,0]);wheel.rotation.z=Math.PI/2;}
  }
  cushion(.43,.065,.39,.027,seat,[0,-.114,0],frame,'SeatMechanism');
  face(cushion(.5334,.112,.4763,.047,seat,[0,-.056,0],leather,'SeatCushion'),seatPhoto,2);
  face(cushion(.47,.052,.018,.008,seat,[0,-.082,.237],quilt,'QuiltedSeatFront'),seatQuiltPhoto);
  tube([[-.22,-.027,.215],[0,-.03,.228],[.22,-.027,.215]],.0014,seam,seat,'SeatFrontStitch');
  const back=new THREE.Group();back.name='UpholsteredBack';back.position.set(0,.018,-.246);back.rotation.x=-.085;seat.add(back);
  const outline=[[-.235,0],[-.263,.10],[-.279,.39],[-.267,.54],[-.222,.600],[.222,.600],[.267,.54],[.279,.39],[.263,.10],[.235,0]];
  const backShell=contour(outline,.065,gray,back,[0,0,-.047],'GrayBackShell');backShell.geometry.computeBoundingBox();collisionShapes.push({type:'box',node:backShell,center:backShell.geometry.boundingBox.getCenter(new THREE.Vector3()),half:backShell.geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5),radius:.025});
  face(cushion(.43,.342,.112,.065,back,[0,.211,.020],lumbarLeather,'LumbarPillow'),lumbarPhoto);
  for(const sign of [-1,1]){
    face(cushion(.041,.225,.024,.009,back,[sign*.253,.452,.029],quilt,'QuiltedBackPanel'),quiltPhoto);
    const bolster=cushion(.086,.355,.106,.038,back,[sign*.235,.238,.011],leather,'SideBolster');bolster.rotation.z=-sign*.10;
    tube([[sign*.185,.059,.071],[sign*.205,.20,.077],[sign*.195,.365,.073]],.0014,seam,back,'LumbarStitch');
  }
  face(cushion(.485,.221,.135,.075,back,[0,.490,.020],leather,'WideHeadrest'),headPhoto);
  tube([[-.203,.435,.087],[0,.414,.091],[.203,.435,.087]],.0015,seam,back,'HeadrestSeam');
  // Gray structural loops and separate white upholstered arm pads.
  for(const sign of [-1,1]){
    const x=sign*.307;
    tube([[x,-.08,-.155],[x,.102,-.15],[x,.137,.02],[x,.11,.18],[x,-.09,.13]],.019,frame,seat,'ArmrestSupport');
    const pad=face(cushion(.088,.058,.375,.039,seat,[x,.148,.015],leather,'PaddedArmrest'),armPhoto,2);pad.rotation.x=-.025;
    tube([[x-sign*.032,.16,-.13],[x-sign*.034,.172,.012],[x-sign*.032,.158,.17]],.0012,seam,seat,'ArmPadStitch');
  }
  const lever=link([.14,-.12,0],[.26,-.12,.02],.006,frame,seat);lever.name='HeightLever';cushion(.055,.018,.031,.008,seat,[.264,-.12,.02],rubber);
  root.userData.reference='Sharper Image S-600 white/gray reference';root.userData.dimensions={...CHAIR_DIMENSIONS};
  return {root,base,seat,collisionShapes,materials:{leather,lumbarLeather,gray,quilt,frame,...photoMaterials}};
}

// Damped seat response, driven by pose rather than an idle animation. This
// suggests weight shifting; it does not claim visual tracking of the chair.
export class ChairMotion {
  constructor(){this.value={pitch:0,roll:0,yaw:0,bounce:0};this.velocity={pitch:0,roll:0,yaw:0,bounce:0};}
  update(input={},dt=1/60,strength=.35){
    const bounded=(v,a,b)=>THREE.MathUtils.clamp(Number.isFinite(v)?v:0,a,b),s=bounded(strength,0,1);
    const balance=bounded(input.leftRaised,0,1)-bounded(input.rightRaised,0,1),activity=bounded(input.activity,0,1);
    const chestSwivel=Number.isFinite(input.bodyYaw);
    const target={pitch:bounded(input.pitch,-.3,.3)*.045+activity*.005,roll:bounded(input.bodyRoll,-.07,.07)*.18+bounded(input.roll,-.4,.4)*.025+balance*.008,yaw:chestSwivel?bounded(input.bodyYaw,-.55,.55):bounded(input.yaw,-.4,.4)*.025+balance*.005,bounce:-activity*.003};
    const steps=Math.ceil(bounded(dt,0,.1)*120)||1,h=bounded(dt,0,.1)/steps;
    for(let step=0;step<steps;step++)for(const key of Object.keys(target)){
      const desired=target[key]*(key==='yaw'&&chestSwivel?1:s);
      const omega=key==='yaw'?5:7;this.velocity[key]+=((desired-this.value[key])*omega*omega-2*.95*omega*this.velocity[key])*h;this.value[key]+=this.velocity[key]*h;
    }
    return {...this.value};
  }
}
