import * as THREE from 'three';import {enemyKit} from './enemy-kit.mjs';
export function createOverrun(){
 const k=enemyKit('Overrun_ChargeCrawler',0x77f451),{root,body,parts,m,mesh,box,plate,cyl,pipe,bolt}=k,treads=[];
 const copper=new THREE.MeshStandardMaterial({color:0xb6612a,metalness:.88,roughness:.34});
 box('LowerChassis',1.28,.38,1.23,[0,.54,-.04],m.dark);const prowShape=new THREE.Shape();[[-.30,.67],[-.30,1.18],[.12,1.22],[.88,.90],[.90,.67]].forEach(([z,y],i)=>(i?prowShape.lineTo:prowShape.moveTo).call(prowShape,-z,y));prowShape.closePath();const prowGeometry=new THREE.ExtrudeGeometry(prowShape,{depth:1.34,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1,steps:1});prowGeometry.rotateY(Math.PI/2);prowGeometry.translate(-.67,0,0);mesh('FrontArmor',prowGeometry);
 box('ProwLowerGasket',1.28,.10,.22,[0,.67,.78],m.dark);
 for(const s of [-1,1]){const track=new THREE.Group();track.name='TrackAssembly'+s;track.position.x=s*.86;body.add(track);
  const belt=box('TrackBelt'+s,.35,.53,1.22,[0,.37,0],m.dark,track);const drive=cyl('DriveWheel'+s,.30,.58,[0,.37,-.36],m.armor,track);drive.rotation.z=Math.PI/2;
  const front=cyl('FrontIdler'+s,.25,.56,[0,.31,.38],m.dark,track);front.rotation.z=Math.PI/2;
  for(let j=0;j<3;j++){const roller=cyl('RoadWheel'+s+j,.13,.44,[0,.20,-.24+j*.28],m.dark,track);roller.rotation.z=Math.PI/2;}
  plate('TrackSideArmor'+s,[[-.63,-.12],[.61,-.12],[.63,.18],[-.58,.24]],.055,[s*.23,.39,0],m.armor,track).rotation.y=Math.PI/2;
  mesh('DriveRim'+s,new THREE.TorusGeometry(.245,.022,8,32),m.metal,track,[s*.305,.37,-.36]).rotation.y=Math.PI/2;pipe('TrackGreenTrace'+s,[[s*.27,.53,-.25],[s*.27,.52,.13],[s*.27,.35,.40]],.014,m.glow,track);
  for(const [z,r,y]of [[-.36,.20,.37],[.38,.16,.31]]){cyl('WheelHubCover'+s+'_'+z,r,.035,[s*.32,y,z],m.dark,track).rotation.z=Math.PI/2;cyl('WheelAxle'+s+'_'+z,.065,.045,[s*.34,y,z],m.metal,track).rotation.z=Math.PI/2;}
  for(let i=0;i<26;i++){const p=box('TreadPlate'+s+'_'+i,.54,.105,.22,[0,0,0],m.armor,track);treads.push({p,s,i});}
 }
 plate('LeftSlopedShell',[[-.79,-.23],[-.12,-.22],[-.25,.38],[-.57,.50],[-.86,.17]],.99,[-.02,1.00,-.10]);plate('RightSlopedShell',[[.12,-.22],[.79,-.23],[.86,.17],[.57,.50],[.25,.38]],.99,[.02,1.00,-.10]);
 plate('VisorHood',[[-.61,-.04],[-.42,.27],[.33,.31],[.62,-.07],[.39,-.18],[-.42,-.18]],.52,[0,1.21,.48]);box('GreenOpticRecess',.79,.25,.07,[0,1.17,.79],m.dark);for(let i=0;i<5;i++)box('GreenOpticBar'+i,.085,.17,.025,[-.26+i*.13,1.17,.84],m.glow).rotation.z=.12;
 // Copper-wound spool and rigid lifting supports form the high rear silhouette.
 const spool=cyl('CopperSpoolCore',.38,.90,[0,1.67,-.36],copper);spool.rotation.z=Math.PI/2;
 for(let i=0;i<17;i++){const ring=mesh('CopperWinding'+i,new THREE.TorusGeometry(.385,.024,8,36),copper,body,[-.42+i*.0525,1.67,-.36]);ring.rotation.y=Math.PI/2;}
 for(const s of [-1,1]){const hub=cyl('SpoolEndplate'+s,.45,.10,[s*.52,1.67,-.36],m.dark);hub.rotation.z=Math.PI/2;pipe('SpoolBrace'+s,[[s*.70,.77,-.53],[s*.57,1.45,-.61],[s*.53,2.13,-.36]],.085,m.armor);cyl('SpoolBearing'+s,.17,.13,[s*.64,1.67,-.36],m.metal).rotation.z=Math.PI/2;bolt('BraceBolt'+s,s*.57,1.34,.01);}
 pipe('CarryBar',[[-.53,2.12,-.36],[-.50,2.23,-.36],[.50,2.23,-.36],[.53,2.12,-.36]],.045,m.metal);
 for(const s of [-1,1]){pipe('SideGreenTrace'+s,[[s*.20,.82,.43],[s*.65,.93,.43],[s*.73,1.12,.43]],.015,m.glow);for(let i=0;i<3;i++)box('SideVent'+s+i,.034,.19,.025,[s*(.42+i*.065),.91,.45],m.dark).rotation.z=-s*.35;}
 const ram=new THREE.Group();ram.name='ElectricRam';ram.position.set(0,.78,.68);body.add(ram);box('RamHousing',.44,.37,.52,[0,0,.20],m.dark,ram);const piston=cyl('RamPiston',.12,.62,[0,0,.47],m.metal,ram);piston.rotation.x=Math.PI/2;
 for(let i=0;i<8;i++)mesh('PistonCoil'+i,new THREE.TorusGeometry(.15,.021,8,24),i%2?m.metal:copper,ram,[0,0,.22+i*.067]);
 box('RamHead',.62,.36,.25,[0,0,.85],m.armor,ram);for(const s of [-1,1]){box('RamFork'+s,.17,.24,.40,[s*.16,-.01,1.04],m.metal,ram);box('ForkChargeTrace'+s,.035,.18,.035,[s*.265,0,.97],m.glow,ram);}
 root.userData.kind='overrun';root.userData.reference='overrun-reference.png';
 function update(e={},time=0){root.scale.setScalar(1);const moving=e.state==='chase'||e.state==='strike',dead=e.state==='dead',warn=e.state==='windup',charge=warn?Math.min(1,(e.timer||0)/(e.windup||1.05)):0,t=dead?Math.min(1,(e.deathTime||0)/1.15):0;body.position.y=dead?-t*.17:Math.sin(time*12)*.009*Number(moving);body.rotation.set(warn?-charge*.07:e.state==='strike'?.05:0,0,t*.19);ram.position.z=.68-charge*.12+(e.state==='strike'?.12:0);
  for(const {p,i}of treads){const a=i/26*Math.PI*2+(moving?(e.phase||0)*.15:0),z=Math.sin(a)*.65,y=.37+Math.cos(a)*.31;p.position.set(0,y,z);p.rotation.x=-a;}
  m.armor.emissive.setHex(e.flash>0?0x5cae43:0);m.armor.emissiveIntensity=e.flash>0?.45:0;m.glow.color.setHex(dead?0x17351a:warn?0xa3ec68:e.state==='strike'?0xb6f17e:0x69d943);
 }
 update();return {root,body,parts,treads,materials:m,update,dispose(){copper.dispose();}};
}
