import {finishWorkshop} from './workshop-finish.mjs';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {worldSelection,WORLD_THEMES} from './world-catalog.mjs';

// A shared, metre-scale stage: props and the live avatar use the same depth
// buffer, lights and camera. Named interaction targets are real Object3Ds;
// a future idle controller can resolve them without guessing image positions.
export const WORLD_FLOOR=-.86;
const TAU=Math.PI*2;
export function createAnimatedWorld({polished=false}={}){
  const root=new THREE.Group();root.name='Swappable3DWorld';root.visible=false;
  let current=null,theme='',area='',elapsed=0,moving=true;
  function build(id){
    const group=new THREE.Group(),materials=[],textures=[],geometries=[],animations=[],targets=[],obstacles=[];
    const obstacle=(x,z,w,d)=>obstacles.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
    group.name='World_'+id;
    const mat=(color,metalness=0,roughness=.55,emissive=0)=>{
      const material=new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?1:0});materials.push(material);return material;
    };
    const graphite=mat('#19232d',.65,.32),black=mat('#080e16',.3,.42),silver=mat('#a9b9c0',.7,.28),white=mat('#d7e0df',.2,.37),rubber=mat('#121920',.05,.8);
    const cyan=mat('#76e7ef',.1,.3,'#42aab8'),amber=mat('#ffd9a3',.05,.4,'#dca05b');
    const add=(geometry,material,parent=group,x=0,y=0,z=0)=>{
      geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
    };
    const box=(x,y,z,w,h,d,m,parent=group,r=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)):new THREE.BoxGeometry(w,h,d),m,parent,x,y,z);
    const sphere=(x,y,z,r,m,parent=group)=>add(new THREE.SphereGeometry(r,16,10),m,parent,x,y,z);
    const cylinder=(x,y,z,r,h,m,parent=group,r2=r)=>add(new THREE.CylinderGeometry(r,r2,h,20),m,parent,x,y,z);
    const tube=(points,r,m,parent=group)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(12,points.length*5),r,6,false),m,parent);
    function label(text,x,y,z,w=.8,color='#c4e8ec',background='#111d29',height=96){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=height;const c=canvas.getContext('2d');
      c.fillStyle=background;c.fillRect(0,0,512,height);c.fillStyle=color;c.font='500 '+Math.round(height*.37)+'px Segoe UI';c.textBaseline='middle';c.fillText(text,20,height*.5,475);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
      const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});materials.push(material);
      return add(new THREE.PlaneGeometry(w,w*height/512),material,group,x,y,z);
    }
    function target(id,node,point,kind){
      const anchor=new THREE.Object3D();anchor.name='Interaction_'+id;anchor.position.set(...point);anchor.userData={interaction:kind};node.add(anchor);targets.push(anchor);return anchor;
    }
    function pointLight(color,intensity,x,y,z,distance=8){const l=new THREE.PointLight(color,intensity,distance,2);l.position.set(x,y,z);group.add(l);return l;}
    function beam(x,y,z,w,color=cyan){return box(x,y,z,w,.025,.025,color);}
    function desk(x,z,m=graphite){
      obstacle(x,z,2.12,.98);
      const top=box(x,.30,z,2.05,.095,.88,m,group,.035);
      for(const dx of [-.84,.84]){box(x+dx,-.29,z,.07,1.05,.64,graphite);box(x+dx,-.79,z,.19,.04,.72,rubber);}
      return top;
    }
    function shelf(x,z,m=graphite){
      obstacle(x,z+.25,2.04,.68);
      box(x,.54,z,1.94,2.8,.10,m,group,.035);
      for(const dx of [-.94,.94])box(x+dx,.55,z+.25,.09,2.85,.58,m);
      for(let j=0;j<4;j++)box(x,-.65+j*.79,z+.24,1.86,.055,.62,m);
    }
    function monitor(x,y,z,w=.85,h=.48,phase=0){
      box(x,y,z,w+.06,h+.055,.065,black,group,.025);
      const display=box(x,y,z+.038,w,h,.008,mat('#071a28',.2,.3,'#062232'));
      for(let i=0;i<(polished?0:6);i++)box(x-w*.32+((i+phase)%3)*w*.24,y-h*.28+Math.floor(i/3)*h*.26,z+.046,w*.17,.018,.006,i%2?cyan:mat('#537fa8',0,.4,'#284968'));
      box(x,y-h*.68,z,.045,h*.35,.045,silver);box(x,y-h*.86,z+.06,w*.42,.025,.21,black,group,.01);
      const scan=box(x,y,z+.05,w*.92,.006,.004,cyan);animations.push(t=>{scan.position.y=y+Math.sin(t*.7+phase)*h*.41;});
      return display;
    }
    // The background architecture leaves the central foreground free for Kalbo.
    const warm=id==='toys'||id==='christmas';
    const wall=mat(warm?'#323a43':'#253540',.15,.72),floor=mat(warm?'#5a473b':'#263039',.2,.64);
    box(0,WORLD_FLOOR-.08,-1.8,13,.16,15,floor);
    for(let x=-6;x<=6;x+=1.2)box(x,WORLD_FLOOR+.003,-2.2,.012,.006,13,rubber);
    for(let z=-8;z<=5;z+=1.2)box(0,WORLD_FLOOR+.004,z,12,.006,.012,rubber);
    box(-5.7,1.15,-2.1,.18,4.15,12,wall);box(5.7,1.15,-2.1,.18,4.15,12,wall);
    box(0,3.28,-2.4,11.4,.16,12,graphite);
    // Framed rear opening creates a second visible area, rather than a flat wall.
    box(-3.75,1.14,-4.7,3.7,4.1,.16,wall);box(3.75,1.14,-4.7,3.7,4.1,.16,wall);
    box(0,2.9,-4.7,4,.65,.16,wall);if(!(polished&&id==='workshop'))box(0,1.16,-7.7,4,4,.14,wall);
    for(const x of [-1.94,1.94]){box(x,.97,-4.58,.10,3.65,.20,silver);box(x+Math.sign(x)*.09,.97,-4.46,.024,3.63,.025,warm?amber:cyan);}
    box(0,2.78,-4.58,4,.10,.2,silver);
    obstacle(-3.8,-4.7,3.8,.35);obstacle(3.8,-4.7,3.8,.35);
    obstacle(-2.04,-6.2,.2,3);obstacle(2.04,-6.2,.2,3);
    for(const x of [-5.6,5.6]){box(x,-.65,-2,.045,.10,11,black);box(x,2.55,-2,.04,.035,11,warm?amber:cyan);}
    for(const z of [-3.8,-1.2,1.4]){
      box(0,3.16,z,7.6,.10,.16,silver);box(0,3.095,z,6.8,.015,.10,warm?amber:white);
    }
    group.add(new THREE.HemisphereLight(warm?0xffe5c5:0xc5e5ef,0x121820,.9));
    pointLight(warm?0xffc88d:0xafdff7,12,-3,2.3,-1,9);pointLight(warm?0xffd7a8:0x6ecfef,10,3,2,-2.5,9);
    label('KALBO  /  '+({computer:'COMPUTER ROOM',toys:'PLAY LAB',workshop:'ROBOTICS',christmas:'WINTER LOUNGE'}[id]),0,2.48,-4.54,2.8,'#b5cdd0','#1a2832',72);
    if(id==='computer'){
      desk(-3.15,-2.35);desk(3.15,-2.35);
      monitor(-3.6,1,-2.6,.85,.52,0);monitor(-2.65,1,-2.6,.85,.52,2);monitor(3.03,1,-2.6,1.35,.61,4);
      for(const x of [-3.15,3.15]){
        box(x,.37,-2.06,.75,.025,.25,black,group,.01);
        for(let row=0;row<4;row++)for(let col=0;col<13;col++)box(x-.33+col*.054,.389,-2.15+row*.054,.039,.008,.035,col%3===0?cyan:graphite);
        const mouse=box(x+.55,.39,-2.03,.11,.055,.16,silver,group,.025);target('computer-mouse-'+x,mouse,[0,.04,0],'mouse');
      }
      box(-4.2,.75,-2.38,.48,.82,.62,black,group,.035);
      const fans=[];
      for(let j=0;j<3;j++){
        const fan=new THREE.Group();fan.position.set(-4.2,.48+j*.245,-2.06);group.add(fan);
        add(new THREE.TorusGeometry(.087,.007,6,24),cyan,fan);
        for(let k=0;k<5;k++){const blade=box(0,.039,0,.022,.073,.01,graphite,fan,.005);const pivot=new THREE.Group();fan.remove(blade);pivot.add(blade);pivot.rotation.z=k*TAU/5;fan.add(pivot);}fans.push(fan);
      }
      animations.push(t=>fans.forEach((f,i)=>f.rotation.z=t*(i%2?1:-1)*1.6));
      for(const x of [2.65,3.7,4.75]){
        obstacle(x,-4.2,.9,.75);
        box(x,.53,-4.2,.83,2.76,.66,black,group,.035);
        for(let j=0;j<11;j++){
          box(x,-.62+j*.23,-3.85,.72,.185,.035,graphite,group,.01);
          for(let k=0;k<5;k++)box(x-.27+k*.065,-.61+j*.23,-3.823,.035,.012,.01,silver);
          const led=box(x+.26,-.62+j*.23,-3.82,.026,.019,.01,cyan.clone());materials.push(led.material);
          animations.push(t=>led.material.emissiveIntensity=.4+.7*(.5+.5*Math.sin(t*1.1+j+x)));
        }
      }
      shelf(-3.4,-4.2);label('LOCAL SYSTEMS / ONLINE',3.7,2.24,-4.06,1.8);
      for(let i=0;i<6;i++){const book=box(-4.1+i*.25,.38,-3.9,.16,.48,.25,i%2?white:graphite,group,.008);book.rotation.z=(i%3-1)*.07;}
      // A distant circular light gives the visible adjoining room another purpose.
      const portal=add(new THREE.TorusGeometry(.88,.035,10,64),cyan,group,0,1.13,-7.59);
      box(0,-.33,-6.8,2.2,.8,.9,graphite,group,.05);obstacle(0,-6.8,2.3,1);target('rear-console',group,[0,.1,-6.3],'console');
      animations.push(t=>portal.material.emissiveIntensity=.9+.12*Math.sin(t*TAU/12));
      target('gaming-keyboard',group,[-3.15,.39,-2.08],'keyboard');target('server-panel',group,[3.7,1.15,-3.8],'panel');
    }else if(id==='workshop'){
      desk(-3.1,-2.2,silver);desk(3.1,-2.2,silver);shelf(-3.25,-4.2);shelf(3.25,-4.2);
      for(const x of [-3.15,3.15]){
        box(x,1.43,-4.08,1.8,.72,.07,graphite);
        for(let i=0;i<7;i++){const tool=box(x-.7+i*.23,1.45,-4.02,.045,.35,.04,i%2?silver:amber,group,.012);tool.rotation.z=(i%3-1)*.18;}
        for(let i=0;i<3;i++){box(x-.55+i*.55,-.3,-3.88,.48,.45,.43,i%2?silver:graphite,group,.035);box(x-.55+i*.55,-.3,-3.64,.14,.04,.025,black);}
      }
      const tradeDisplay=monitor(-3.4,.94,-2.45,.85,.5);target('workshop-trade-terminal',tradeDisplay,[0,0,.015],'terminal');
      const base=new THREE.Group();base.position.set(3.2,.37,-2.2);group.add(base);
      cylinder(0,.03,0,.22,.09,graphite,base);const shoulder=new THREE.Group();base.add(shoulder);
      cylinder(0,.12,0,.14,.2,amber,shoulder);box(.25,.33,0,.18,.53,.2,silver,shoulder,.05).rotation.z=-.7;
      const elbow=new THREE.Group();elbow.position.set(.4,.53,0);shoulder.add(elbow);sphere(0,0,0,.125,graphite,elbow);box(-.19,.17,0,.45,.12,.13,white,elbow,.035);box(-.45,.16,0,.1,.19,.1,black,elbow,.02);
      animations.push(t=>{shoulder.rotation.y=Math.sin(t*TAU/12)*.23;elbow.rotation.z=Math.sin(t*TAU/12)*.18;});
      cylinder(0,-.84,-6,.9,.035,graphite);add(new THREE.TorusGeometry(.8,.022,8,64),cyan,group,0,-.81,-6).rotation.x=Math.PI/2;
      for(let i=0;i<5;i++)box(-3.6+i*.2,.4,-1.97,.12,.06,.18,i%2?graphite:silver,group,.015);
      target('repair-parts',group,[-3.1,.45,-2],'tinker');target('service-arm',base,[-.45,.8,0],'inspect');
    }else if(id==='toys'){
      const teal=mat('#56b6b2',.1,.48),ochre=mat('#dcab55',.08,.52),red=mat('#b56362',.05,.6),blue=mat('#6685bd',.1,.5),wood=mat('#b89970',0,.76);
      shelf(-3.2,-4.15,wood);shelf(3.2,-4.15,wood);desk(-3,-2,wood);
      // Construction blocks have real studs and can be individual idle props.
      function block(x,y,z,color,w=.28){
        const b=box(x,y,z,w,.14,w,color,group,.018);for(const dx of [-.065,.065])for(const dz of [-.065,.065])cylinder(x+dx,y+.085,z+dz,.035,.035,color);return b;
      }
      for(let row=0;row<4;row++)for(let j=0;j<5-row;j++)block(-3.5+j*.29+row*.14,.43+row*.16,-2,([teal,ochre,red,blue])[(j+row)%4]);
      for(let side of [-1,1])for(let row=0;row<3;row++){
        const sx=side*3.2;
        if(row===1){
          // Wind-up robot on a display shelf.
          box(sx,.62,-3.83,.43,.46,.28,teal,group,.07);box(sx,1.02,-3.83,.42,.29,.28,ochre,group,.06);
          for(const dx of [-.1,.1]){sphere(sx+dx,1.05,-3.665,.033,black);box(sx+dx,.25,-3.8,.1,.3,.12,silver,group,.015);}
          for(const dx of [-.29,.29])box(sx+dx,.6,-3.8,.12,.35,.13,red,group,.03);
        }else{
          for(let j=0;j<4;j++)block(sx-.62+j*.4,-.56+row*.79,-3.82,[teal,ochre,red,blue][j]);
        }
      }
      // A slow train follows an oval track, physically behind the avatar area.
      const trainRoot=new THREE.Group();group.add(trainRoot);
      const trackPoints=Array.from({length:49},(_,i)=>[Math.cos(i*TAU/48)*1.15,-.68,-6.15+Math.sin(i*TAU/48)*.55]);tube(trackPoints,.019,black);
      const train=box(0,0,0,.42,.19,.19,red,trainRoot,.025);box(-.07,.17,0,.18,.18,.19,ochre,trainRoot,.015);
      for(const x of [-.13,.13])for(const z of [-.105,.105]){const wheel=cylinder(x,-.07,z,.06,.025,black,trainRoot);wheel.rotation.x=Math.PI/2;}
      animations.push(t=>{const a=t*TAU/16;trainRoot.position.set(Math.cos(a)*1.15,-.54,-6.15+Math.sin(a)*.55);trainRoot.rotation.y=-Math.atan2(.55*Math.cos(a),-1.15*Math.sin(a));});
      const ball=sphere(3.1,-.58,-1.65,.26,ochre);add(new THREE.TorusGeometry(.263,.016,6,32),red,group,3.1,-.58,-1.65);
      box(3.15,-.43,-2.8,1.2,.8,.7,teal,group,.05);box(3.15,.01,-2.8,1.27,.09,.76,wood,group,.03);
      obstacle(3.15,-2.8,1.35,.84);obstacle(3.1,-1.65,.52,.52);
      label('BUILD / PLAY / REPEAT',0,1.9,-7.58,2.6,'#efc88b','#323a43',72);
      target('building-blocks',group,[-3,.56,-1.9],'build');target('toy-robot',group,[3.2,1,-3.6],'inspect');target('toy-chest',group,[3.15,.05,-2.4],'open');
    }else{
      const pine=mat('#1d5143',0,.85),red=mat('#8b333d',.1,.48),gold=mat('#d7ac68',.65,.3),wood=mat('#694a38',0,.8),stone=mat('#a39583',0,.95);
      const tree=new THREE.Group();tree.position.set(-3.05,WORLD_FLOOR,-2.8);group.add(tree);
      obstacle(-3.05,-2.8,2.1,2.1);obstacle(-3.1,-1.8,1.75,.65);obstacle(3.15,-3.55,2.35,1.35);
      cylinder(0,.15,0,.13,.3,wood,tree);
      for(let j=0;j<6;j++)add(new THREE.ConeGeometry(1.12-j*.155,.94,14),pine,tree,0,.65+j*.39,0);
      const bulbs=[];
      for(let i=0;i<56;i++){
        const u=i/55,a=u*TAU*5.3,r=1.02*(1-u)+.09,y=.45+u*2.36;
        const glow=mat(i%5===0?'#eaa2a0':'#ffe7b2',0,.35,i%5===0?'#ba514d':'#e7b062');
        const bulb=sphere(Math.cos(a)*r,y,Math.sin(a)*r,.026,glow,tree);bulbs.push(glow);
        if(i<55){const u2=(i+1)/55,a2=u2*TAU*5.3,r2=1.02*(1-u2)+.09;tube([[Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a2)*r2,.45+u2*2.36,Math.sin(a2)*r2]],.007,gold,tree);}
      }
      const star=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.08:.18;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?star.lineTo(x,y):star.moveTo(x,y);}star.closePath();
      add(new THREE.ExtrudeGeometry(star,{depth:.035,bevelEnabled:false}),amber,tree,0,2.99,0);
      animations.push(t=>bulbs.forEach((m,i)=>m.emissiveIntensity=.9+.55*(.5+.5*Math.sin(t*TAU/12-i*.19))));
      for(let i=0;i<6;i++){
        const x=-3.65+(i%3)*.55,z=-1.8-Math.floor(i/3)*.5,h=.22+(i%3)*.13,w=.37;
        box(x,WORLD_FLOOR+h/2,z,w,h,w,i%2?red:gold,group,.02);box(x,WORLD_FLOOR+h+.012,z,w+.02,.035,w+.02,i%2?red:gold,group,.01);
        box(x,WORLD_FLOOR+h/2,z,w+.025,h+.04,.045,white);box(x,WORLD_FLOOR+h/2,z,.045,h+.04,w+.025,white);
      }
      // Recessed fireplace uses separate logs and gently moving ember ribbons.
      box(3.15,.24,-3.7,2.05,2.2,.64,stone,group,.045);box(3.15,-.1,-3.345,1.44,1.14,.09,black,group,.025);
      box(3.15,1.42,-3.55,2.3,.12,.93,wood,group,.025);box(3.15,-.76,-3.35,2.3,.13,1.1,stone,group,.02);
      for(let i=0;i<3;i++){const log=cylinder(2.8+i*.31,-.52,-3.18,.09,.68,wood);log.rotation.z=Math.PI/2;log.rotation.y=(i-1)*.3;}
      for(let i=0;i<8;i++){
        const flame=add(new THREE.ConeGeometry(.05,.40,6),mat('#e79544',0,.6,'#e57227'),group,2.67+i*.14,-.27,-3.18+(i%2)*.08);
        animations.push(t=>{const a=t*TAU/6+i;flame.scale.set(1+.1*Math.sin(a),.83+.2*Math.sin(a*2),1);flame.rotation.z=.1*Math.sin(a);});
      }
      pointLight(0xffaa55,5,3.15,.06,-3,5);
      for(let i=0;i<44;i++){
        const x=-5.1+i*10.2/43,y=2.62-.17*Math.abs(Math.sin(x*.9));sphere(x,y,-4.37,.026,i%3===0?red:amber);
      }
      const snowGeometry=new THREE.BufferGeometry(),snow=[];
      for(let i=0;i<100;i++){const a=i*2.39996;snow.push(Math.sin(a)*1.78,((i*.618)%1)*3.4-.5,-7.4+(i%5)*.1);}
      snowGeometry.setAttribute('position',new THREE.Float32BufferAttribute(snow,3));geometries.push(snowGeometry);
      const snowMaterial=new THREE.PointsMaterial({color:'#d4edf5',size:.018,transparent:true,opacity:.65});materials.push(snowMaterial);const flakes=new THREE.Points(snowGeometry,snowMaterial);group.add(flakes);
      animations.push(t=>{const p=snowGeometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,((snow[i*3+1]+.5-t*.13)%3.4+3.4)%3.4-.5);p.needsUpdate=true;});
      label('A LITTLE WINTER MAGIC',0,1.8,-7.57,2.6,'#e8d6b2','#323a43',72);
      target('tree-ornament',tree,[.45,1.3,.5],'decorate');target('fireplace-mantel',group,[3.15,1.5,-3.1],'inspect');target('present',group,[-3.1,-.4,-1.6],'open');
    }
    const finishing=polished&&id==='workshop'?finishWorkshop(group,{wall,floor,graphite,silver,black,white,rubber,cyan,amber}):null;
    group.updateMatrixWorld(true);
    return {group,animations,targets,obstacles,finishing,dispose(){finishing?.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
  }
  return {root,
    update(state,dt=0){
      const selected=worldSelection(state);root.visible=state.background==='world3d';if(!root.visible)return;
      if(theme!==selected.theme){if(current){root.remove(current.group);current.dispose();}theme=selected.theme;current=build(theme);root.add(current.group);elapsed=0;}
      area=selected.area;moving=selected.motion;const anchor=area==='left'?-2.7:area==='right'?2.7:0;
      root.position.x=-anchor;if(moving)elapsed+=Math.min(Math.max(dt,0),.1);for(const animate of current.animations)animate(elapsed);
    },
    updateFinish(dt,player){current?.finishing?.update(dt,player);},
    getInteractionTargets(){root.updateMatrixWorld(true);return (current?.targets||[]).map(node=>({id:node.name,kind:node.userData.interaction,position:node.getWorldPosition(new THREE.Vector3()).toArray()}));},
    getNavigation(){const x=root.position.x;return {bounds:{minX:-5.55+x,maxX:5.55+x,minZ:-7.55,maxZ:3.4},obstacles:(current?.obstacles||[]).map(o=>({...o,minX:o.minX+x,maxX:o.maxX+x}))};},
    getStats(){return {theme,area,moving,elapsed,active:root.visible,label:WORLD_THEMES[theme]?.label,interactionTargets:current?.targets.length||0};},
    dispose(){current?.dispose();root.removeFromParent();}
  };
}
