import {fastenerDecal} from './enemy-surface-detail.mjs';
import {finishEnemyArmor} from './armor-wear.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
let shared;
export function enemyMaterials(){
 if(shared)return shared;
 let color,normal;
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#596171';g.fillRect(0,0,512,512);
  let seed=70211;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<9000;i++){const shade=rnd()>.5?'#b1b4b8':'#141d2c';g.globalAlpha=.025+rnd()*.08;g.fillStyle=shade;g.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<350;i++){const x=rnd()*512,y=rnd()*512;g.strokeStyle=i%4?'#b9b4a8':'#111a25';g.globalAlpha=.12+rnd()*.3;g.lineWidth=.3+rnd()*.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+2+rnd()*26,y+2+rnd()*15);g.stroke();}
  // Chipped paint is registered to the shell UVs, rather than baked lighting.
  const outline=[[-.035,-.74],[-.51,-.77],[-.75,-.54],[-.84,-.12],[-.78,.28],[-.60,.55],[-.18,.57],[-.035,.45]];
  for(const sign of [-1,1])for(let edge=0;edge<outline.length;edge++){
   const a=outline[edge],b=outline[(edge+1)%outline.length];
   for(let i=0;i<65;i++){const t=rnd(),x=(a[0]+(b[0]-a[0])*t)*sign,z=a[1]+(b[1]-a[1])*t,px=(x+1)*256,py=(1-(z+.9)/1.8)*512;g.globalAlpha=.25+rnd()*.45;g.strokeStyle=rnd()>.2?'#c1b8a4':'#2d333e';g.lineWidth=.4+rnd()*1.6;g.beginPath();g.moveTo(px+(rnd()-.5)*2,py+(rnd()-.5)*2);g.lineTo(px+(rnd()-.5)*6,py+(rnd()-.5)*6);g.stroke();}
  }
  g.globalAlpha=1;color=new THREE.CanvasTexture(c);color.colorSpace=THREE.SRGBColorSpace;color.anisotropy=8;
  const n=document.createElement('canvas');n.width=n.height=256;const ng=n.getContext('2d');ng.fillStyle='#8080ff';ng.fillRect(0,0,256,256);for(let i=0;i<1200;i++){ng.globalAlpha=.07;ng.fillStyle=i%2?'#b580ed':'#4b80ed';ng.fillRect(rnd()*256,rnd()*256,rnd()*10,.6);}normal=new THREE.CanvasTexture(n);
 }
 const armor=new THREE.MeshStandardMaterial({color:color?0x9098aa:0x394352,map:color||null,normalMap:normal||null,normalScale:new THREE.Vector2(.18,.18),metalness:.72,roughness:.32});
 const rim=new THREE.MeshStandardMaterial({color:0x494949,metalness:.7,roughness:.57});
 const dark=new THREE.MeshStandardMaterial({color:0x101419,metalness:.64,roughness:.4});
 const metal=new THREE.MeshStandardMaterial({color:0x77766f,metalness:.9,roughness:.33});
 const orange=new THREE.MeshStandardMaterial({color:0xd77721,metalness:.3,roughness:.54});
 const glow=new THREE.MeshBasicMaterial({color:0xffa51d,toneMapped:false});
 return shared={armor,rim,dark,metal,orange,glow};
}
export function createRootkit(){
 const base=enemyMaterials(),m={...base,armor:base.armor.clone(),glow:base.glow.clone()},root=new THREE.Group();root.name='Rootkit_Quadruped';
 finishEnemyArmor(m.armor);
 const body=new THREE.Group();body.position.y=.02;root.add(body);body.name='RootkitBody';const parts={},legs=[];
 function mesh(name,geometry,material,parent=body,position=[0,0,0]){const p=new THREE.Mesh(geometry,material);p.name=name;p.position.set(...position);p.castShadow=true;p.receiveShadow=true;parent.add(p);parts[name]=p;return p;}
 function box(name,w,h,d,pos,material=m.armor,parent=body,r=.02){return mesh(name,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)),material,parent,pos);}
 function plate(name,points,y,h,material=m.armor,parent=body,bevel=.035){const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:1});geometry.rotateX(-Math.PI/2);const p=geometry.attributes.position,uv=geometry.attributes.uv;for(let i=0;i<p.count;i++){uv.setXY(i,(p.getX(i)+1)/2,(p.getZ(i)+.9)/1.8);if(/ShellReturn|SplitCarapace/.test(name))p.setY(i,p.getY(i)-Math.max(0,p.getZ(i))*.19);}geometry.computeVertexNormals();const part=mesh(name,geometry,material,parent,[0,y,0]);if(material===m.armor){const worn=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,34),new THREE.LineBasicMaterial({color:0xa39e93,transparent:true,opacity:.27}));worn.name=name+'WornBevels';part.add(worn);}return part;}
 function cylinder(name,r,h,pos,material=m.metal,parent=body){const p=mesh(name,new THREE.CylinderGeometry(r,r,h,24),material,parent,pos);p.rotation.z=Math.PI/2;return p;}
 function bolt(name,x,y,z,parent=body){const p=fastenerDecal(name+'Socket',[x,y+.004,z],'y');parent.add(p);parts[name+'Socket']=parts[name+'Pin']=p;return p;}
 const underside=[[-.64,-.61],[.64,-.61],[.77,-.35],[.74,.38],[.49,.66],[-.49,.66],[-.74,.38],[-.77,-.35]];
 plate('UnderbodyRubber',underside.map(([x,z])=>[x,Math.min(z,.44)]),.35,.23,m.dark,body,.045);
 plate('LowerArmorBelt',underside.map(([x,z])=>[x*.97,Math.min(z*.97,.47)]),.43,.15,m.armor,body,.035);
 box('RecessedCenterSpine',.070,.17,1.35,[0,.67,-.01],m.dark);for(const sign of [-1,1])box('ShellSeamReturn'+sign,.025,.12,1.15,[sign*.047,.765,-.11],m.rim);
 const left=[[-.035,-.74],[-.51,-.77],[-.75,-.54],[-.84,-.12],[-.78,.28],[-.60,.55],[-.18,.57],[-.035,.45]];
 for(const [side,sign]of [['Left',-1],['Right',1]]){
  const outline=sign===-1?left:left.map(([x,z])=>[-x,z]).reverse();
  const edge=plate(side+'WornShellReturn',outline,.67,.15,m.rim,body,.036);edge.rotation.z=-sign*.065;
  const upper=plate(side+'SplitCarapace',outline.map(([x,z])=>[x*.994,z*.994]),.70,.15,m.armor,body,.034);upper.rotation.z=-sign*.065;
  const cap=box(side+'RearAmberLatch',.25,.045,.12,[sign*.48,.874,-.64],m.orange);cap.rotation.x=-.07;
  bolt(side+'FrontShellBolt',sign*.37,.797,.39);
  bolt(side+'RearShellBolt',sign*.48,.886,-.47);
  // Recessed cooling bank, seam plates and tiny fasteners read in close view.
  box(side+'RearVentHousing',.26,.09,.06,[sign*.45,.57,-.67],m.dark);
  for(let j=0;j<5;j++)box(side+'RearVentFin'+j,.025,.065,.08,[sign*.45+(j-2)*.045,.57,-.69],m.metal);
  const seam=box(side+'ServiceSeam',.012,.006,.22,[sign*.30,.893,-.34],m.dark,body,.001);seam.rotation.z=-sign*.065;
  box(side+'AmberSideMarker',.075,.025,.035,[sign*.77,.66,-.22],m.glow);

  // Three compact painted warning bars follow the actual armor surface.
  for(let i=0;i<3;i++){const stripe=box(side+'HazardMark'+i,.065,.006,.18,[sign*(.47+i*.092),.895-(.47+i*.092)*.065,-.02],m.orange,body,.001);stripe.rotation.y=sign*.10;stripe.rotation.z=-sign*.065;}
 }
 // Recessed curved amber face, entirely behind a thick armored eyebrow.
 const facePoints=[];for(let i=0;i<=32;i++){const a=-Math.PI/2+i/32*Math.PI;facePoints.push([Math.sin(a)*.64,.51+Math.cos(a)*.235]);}
 const visorGeometry=new THREE.BufferGeometry(),positions=[],uv=[];
 for(let i=0;i<facePoints.length-1;i++){const [x1,z1]=facePoints[i],[x2,z2]=facePoints[i+1];for(const [x,y,z,u,v]of [[x1,.40,z1,i/32,0],[x2,.40,z2,(i+1)/32,0],[x2,.59,z2,(i+1)/32,1],[x1,.40,z1,i/32,0],[x2,.59,z2,(i+1)/32,1],[x1,.59,z1,i/32,1]]){positions.push(x,y,z);uv.push(u,v);}}
 visorGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));visorGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));visorGeometry.computeVertexNormals();
 const gasket=visorGeometry.clone();gasket.scale(1.035,1.17,1);gasket.translate(0,-.075,-.018);mesh('VisorRecessGasket',gasket,m.dark);mesh('AmberRecessedVisor',visorGeometry,m.glow);const lip=[...facePoints.map(([x,z])=>[x*1.04,z+.028]),...facePoints.map(([x,z])=>[x*.97,z-.055]).reverse()];plate('ContinuousVisorLowerLip',lip,.325,.075,m.armor,body,.018);
 const brow=[[-.65,.43],[-.56,.75],[0,.81],[.56,.75],[.65,.43],[.40,.40],[-.40,.40]];
 plate('BrowWornEdge',brow,.60,.13,m.rim,body,.025);plate('ArmoredEyebrow',brow.map(([x,z])=>[x*.985,z]),.63,.11,m.armor,body,.022);
 bolt('LeftBrowBolt',-.21,.745,.63);bolt('RightBrowBolt',.21,.745,.63);
 const chin=[[-.52,.52],[-.46,.73],[-.17,.79],[-.11,.69],[-.32,.65],[-.36,.52]];
 for(const [side,s]of [['Left',-1],['Right',1]]){
  plate(side+'CheekWornLip',s===-1?chin:chin.map(([x,z])=>[-x,z]).reverse(),.29,.13,m.rim,body,.02);
  plate(side+'CheekArmor',s===-1?chin.map(([x,z])=>[x*.99,z]):chin.map(([x,z])=>[-x*.99,z]).reverse(),.307,.12,m.armor,body,.018);
 }
 box('FrontLowerVentArmor',.30,.19,.15,[.13,.34,.725],m.armor,body,.025);
 for(let i=0;i<3;i++)box('FrontVent'+i,.025,.105,.012,[.055+i*.075,.34,.809],m.dark,body,.006);
 box('LeftIntake',.15,.04,.015,[-.32,.353,.771],m.dark,body,.006);
 // Four rigid articulated legs: chassis socket -> hip bearing -> strut -> ankle -> foot.
 for(const sign of [-1,1])for(const row of [-1,1]){
  const name=(sign<0?'Left':'Right')+(row>0?'Front':'Rear'),hip=new THREE.Group();hip.name=name+'Hip';hip.position.set(sign*.67,.46,row*.46);root.add(hip);
  const reach=sign*.31,hipJoint=cylinder(name+'HipBearing',.145,.12,[sign*.09,0,0],m.dark,hip);cylinder(name+'HipRing',.116,.13,[sign*.12,0,0],m.metal,hip);cylinder(name+'HipPin',.078,.14,[sign*.13,0,0],m.dark,hip);cylinder(name+'HipPinFace',.058,.148,[sign*.14,0,0],m.metal,hip);
  const upper=box(name+'UpperStrut',.15,.20,.19,[sign*.18,-.055,row*.05],m.dark,hip,.015);upper.rotation.z=sign*.55;
  const knee=new THREE.Group();knee.name=name+'Knee';knee.position.set(reach,-.06,row*.06);hip.add(knee);
  cylinder(name+'KneeBacking',.115,.19,[0,0,0],m.dark,knee);cylinder(name+'KneeRing',.095,.20,[sign*.025,0,.002],m.rim,knee);cylinder(name+'KneePin',.063,.212,[sign*.033,0,.002],m.metal,knee);
  const shin=new THREE.Group();shin.name=name+'LowerLeg';knee.add(shin);shin.rotation.z=sign*.40;
  box(name+'LegInnerPiston',.115,.37,.13,[0,-.18,0],m.dark,shin,.012);
  const sh=[[-.105,-.10],[.105,-.10],[.125,.04],[.086,.24],[-.083,.24],[-.12,.045]];
  const shell=plate(name+'LegArmor',sh,.0,.065,m.armor,shin,.022);shell.rotation.x=Math.PI/2;shell.position.set(0,-.14,.075);shell.scale.y=1.7;
  box(name+'LegHazardStripe',.19,.045,.012,[0,-.21,.17],m.orange,shin,.001);
  // Exposed paired hydraulic sleeves and rods stay parented to each leg.
  for(const dz of [-.065,.065]){
   box(name+'HydraulicSleeve'+dz,.038,.17,.038,[sign*.075,-.10,dz],m.metal,shin,.006);
   box(name+'HydraulicRod'+dz,.021,.19,.021,[sign*.075,-.26,dz],m.metal,shin,.004);
  }
  cylinder(name+'KneeSocket',.028,.218,[sign*.035,0,.002],m.dark,knee);

  const foot=new THREE.Group();foot.name=name+'Ankle';foot.position.set(0,-.34,0);shin.add(foot);
  const sole=box(name+'RubberSole',.30,.075,.34,[0,-.015,.02],m.dark,foot,.018);
  box(name+'WornFootLip',.31,.095,.34,[0,.045,.025],m.rim,foot,.024);
  box(name+'ArmoredFoot',.28,.10,.31,[0,.062,.025],m.armor,foot,.023);
  bolt(name+'FootBolt',0,.121,-.035,foot);
  for(const dx of [-.085,.085])box(name+'SoleTread'+dx,.035,.025,.27,[dx,-.053,.02],m.rim,foot,.004);
  const cableCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.025,-.13),new THREE.Vector3(sign*.15,-.07,-.17),new THREE.Vector3(sign*.24,-.16,-.1)]);
  mesh(name+'ArmoredCable',new THREE.TubeGeometry(cableCurve,10,.023,6,false),m.dark,hip);
  legs.push({name,sign,row,hip,knee,shin,foot,hipJoint,upper,sole,rest:{hip:hip.position.clone(),knee:knee.position.clone(),foot:foot.position.clone()}});
 }
 // Separate cheek sensors, socket collars and layered belly cooling fins.
 for(const sign of [-1,1]){box('CheekSensorHousing'+sign,.12,.075,.08,[sign*.54,.455,.60],m.dark);box('CheekSensorLens'+sign,.065,.024,.018,[sign*.54,.46,.648],m.glow);for(let j=0;j<4;j++)box('BellyCoolingFin'+sign+'_'+j,.045,.10,.36,[sign*(.20+j*.065),.29,-.18],m.metal);}
 root.userData.kind='rootkit';root.userData.reference='rootkit-reference.png';root.userData.surface='procedural worn metal';
 function update(enemy,time=0){
  const state=enemy.state||'idle',moving=['chase','strike'].includes(state),ram=state==='strike'&&enemy.attackKind==='ram',warn=state==='windup',dead=state==='dead';
  const bob=moving?Math.sin((enemy.phase||time*8)*2)*.018:Math.sin(time*2)*.004,wind=warn?Math.min(1,(enemy.timer||0)/(enemy.windup||.85)):0,pounce=state==='strike'&&enemy.attackKind==='pounce'?Math.sin(Math.min(1,(enemy.timer||0)/.42)*Math.PI):0;root.position.y=pounce*.28;
  body.position.y=.02+bob-wind*.09;body.rotation.x=ram?-.14:wind*.08-pounce*.13;body.rotation.y=moving?Math.sin(enemy.phase||0)*.035:0;body.rotation.z=state==='stagger'?Math.sin(time*45)*.06:0;
  for(let i=0;i<legs.length;i++){const leg=legs[i],phase=(enemy.phase||0)+(i===0||i===3?0:Math.PI),step=moving?Math.sin(phase):0;leg.hip.position.copy(leg.rest.hip);leg.hip.position.y+=Math.max(0,step)*.075;leg.hip.rotation.y=step*.23;leg.knee.rotation.y=-step*.12;leg.shin.rotation.z=leg.sign*(.4+Math.max(0,-step)*.12);leg.foot.rotation.z=-leg.shin.rotation.z;
   if(state==='strike'&&enemy.attackKind==='leg'&&leg.row===1){const kick=Math.sin(Math.min(1,(enemy.timer||0)/.25)*Math.PI);leg.hip.rotation.x=-kick*.65;leg.hip.position.y+=kick*.14;}else leg.hip.rotation.x=pounce*.5+wind*.1;
  }
  m.armor.emissive.setHex(enemy.flash>0?0xffac44:0x000000);m.armor.emissiveIntensity=enemy.flash>0?.55:0;m.glow.color.setHex(warn?0xffbc35:0xf6a31c);
  root.visible=true;root.scale.setScalar(1);root.rotation.z=0;
  if(dead){root.position.y=0;body.rotation.y=0;const t=Math.min(1,(enemy.deathTime||0)/.8);body.position.y=.02-t*.09;body.rotation.x=t*.07;body.rotation.z=0;m.glow.color.setHex(t>.65?0x251a08:0x7e4b0b);m.armor.emissive.setHex(0x000000);m.armor.emissiveIntensity=0;
   for(const leg of legs){leg.hip.position.copy(leg.rest.hip);leg.hip.position.y-=t*.06;leg.hip.rotation.set(0,leg.sign*leg.row*t*.14,0);leg.shin.rotation.z=leg.sign*(.4+t*.25);leg.foot.rotation.z=-leg.shin.rotation.z;}
  }
 }
 update({state:'idle'},0);
 return {root,body,legs,parts,materials:m,update};
}
