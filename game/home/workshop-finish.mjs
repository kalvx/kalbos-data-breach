import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function workshopGrain(size=256){
 const rough=new Uint8Array(size*size*4),relief=new Uint8Array(size*size*4);let seed=731;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){seed=Math.imul(seed,1664525)+1013904223|0;const n=(seed>>>24)/255,v=150+Math.round(n*34+Math.sin(y*.8)*3),b=125+Math.round(n*8+Math.sin(y*1.7)*3),i=(y*size+x)*4;rough.set([v,v,v,255],i);relief.set([b,b,b,255],i);}
 const texture=data=>{const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};return {roughness:texture(rough),relief:texture(relief)};
}
export function finishWorkshop(group,base){
 const root=new THREE.Group();root.name='WorkshopMaterialFinish';group.add(root);const grain=workshopGrain(),textures=[grain.roughness,grain.relief],materials=[],geometries=[];
 for(const [id,color,metal,rough]of [['wall',0x343d45,.48,.76],['floor',0x242e35,.38,.82],['graphite',0x303a42,.73,.44],['silver',0xaeb9bf,.87,.36],['black',0x111920,.35,.54]]){const m=base[id];m.color.setHex(color);m.metalness=metal;m.roughness=rough;m.roughnessMap=grain.roughness;m.bumpMap=grain.relief;m.bumpScale=id==='floor'?.0013:.0007;m.envMapIntensity=id==='floor'?.32:.55;m.needsUpdate=true;}
 base.cyan.emissiveIntensity=.42;base.amber.emissiveIntensity=.45;
 group.traverse(o=>{if(o.isMesh&&!o.material?.isMeshBasicMaterial){o.receiveShadow=true;o.castShadow=!(o.geometry?.parameters?.width>9);}});
 const material=(color,metalness=.7,roughness=.45)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness,roughnessMap:grain.roughness,bumpMap:grain.relief,bumpScale:.0009});materials.push(m);return m;};
 const wear=new Uint8Array(256*256*4);let wearSeed=91;for(let y=0;y<256;y++)for(let x=0;x<256;x++){wearSeed=Math.imul(wearSeed,1664525)+1013904223|0;const noise=wearSeed>>>25,edge=Math.min(x,y,255-x,255-y),v=edge<2?219+noise:edge<6&&noise>22?235:173+Math.floor(noise/7);const i=(y*256+x)*4;wear.set([v,v,v,255],i);}const painted=new THREE.DataTexture(wear,256,256);painted.magFilter=THREE.LinearFilter;painted.minFilter=THREE.LinearMipmapLinearFilter;painted.generateMipmaps=true;painted.colorSpace=THREE.SRGBColorSpace;painted.needsUpdate=true;textures.push(painted);
 const paint=material(0x6b7883);paint.map=painted;const rim=material(0x68747e,.85,.35),dark=material(0x18232c,.5,.58),copper=material(0x99714e,.88,.31),glow=new THREE.MeshBasicMaterial({color:0xafd9df,toneMapped:false});materials.push(glow);
 function mesh(g,m,pos,parent=root){geometries.push(g);const p=new THREE.Mesh(g,m);p.position.set(...pos);p.castShadow=p.receiveShadow=!m.isMeshBasicMaterial;parent.add(p);return p;}
 function box(w,h,d,pos,m=paint,parent=root){return mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.025,w/4,h/4,d/4)),m,pos,parent);}
 // Separated, bevelled plates catch light; seams remain real gaps.
 const tiles=new THREE.InstancedMesh(new RoundedBoxGeometry(1.17,.018,1.17,2,.008),base.floor,110);tiles.name='BevelledWorkshopFloor';tiles.receiveShadow=true;geometries.push(tiles.geometry);const transform=new THREE.Object3D();let index=0;
 for(let x=-5.4;x<=5.4;x+=1.2)for(let z=-6.6;z<=5.4;z+=1.2){transform.position.set(x,-.866,z);transform.updateMatrix();tiles.setMatrixAt(index,transform.matrix);tiles.setColorAt(index++,new THREE.Color().setScalar(.91+(index%7)*.017));}tiles.count=index;root.add(tiles);
 for(const side of [-1,1])for(let z=-3.2;z<3;z+=1.85)for(let row=0;row<3;row++){const p=box(1.78,1.12,.065,[side*5.58,-.23+row*1.18,z]);p.rotation.y=side*Math.PI/2;}
 for(const x of [-4.72,-2.83,2.83,4.72])for(let row=0;row<3;row++)box(1.79,1.12,.07,[x,-.23+row*1.18,-4.56]);
 // Copper and steel service runs, with clamp hardware rather than bright strips.
 for(const side of [-1,1]){
  const points=[[side*5.47,-.56,2.8],[side*5.47,-.56,-2.8],[side*5.47,-.25,-3.25],[side*5.47,2.63,-3.25]];
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),36,.035,8,false),side<0?copper:rim,[0,0,0]);
  for(const z of [-2.6,-.8,1.1,2.6])box(.11,.16,.10,[side*5.45,-.56,z],dark);
  box(.24,.43,.32,[side*5.42,.34,-3.23],dark);for(let i=0;i<3;i++)box(.03,.035,.038,[side*5.28,.25+i*.08,-3.04],glow);
 }
 // Closed airlock is behind the chair; it parts as Kalbo approaches the exit.
 const doors=[];for(const side of [-1,1]){const door=new THREE.Group();door.position.set(side*.97,1.0,-7.52);root.add(door);box(1.89,3.53,.15,[0,0,0],paint,door);box(1.63,3.17,.045,[0,0,.105],dark,door);box(.045,2.8,.04,[side*.66,0,.15],rim,door);box(.04,.35,.05,[-side*.74,.15,.15],glow,door);doors.push({door,side});}
 box(4,.1,4,[0,-.91,-9.1],dark);box(4,3.8,.15,[0,1.0,-10.6],dark);
 box(4.05,.18,.28,[0,2.85,-7.48],rim);box(4.05,.13,.28,[0,-.78,-7.48],dark);
 for(const x of [-3.1,3.1]){
  box(1.05,.032,.57,[x,.367,-2.18],dark);
  for(let i=0;i<3;i++){mesh(new THREE.CylinderGeometry(.045,.045,.24,16),i===1?copper:rim,[x-.34+i*.14,.48,-2.35]);}
  const cable=[[x+.63,.37,-2.43],[x+.83,.39,-2.17],[x+.64,.40,-1.97],[x+.32,.38,-2.10]];mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable.map(p=>new THREE.Vector3(...p))),20,.015,6,false),dark,[0,0,0]);
 }
 // Soft practical sources provide warm/cool separation, not colored ambient wash.
 group.traverse(o=>{if(o.isHemisphereLight)o.intensity=.32;if(o.isPointLight){o.color.setHex(o.position.x<0?0xd8e6ef:0xffd8b2);o.intensity=o.position.x<0?4.5:3.5;}});
 const light=new THREE.SpotLight(0xe3edf5,16,11,.8,.7,1.6);light.position.set(-2.8,3,-.6);light.target.position.set(0,.4,.1);root.add(light,light.target);
 const fill=new THREE.PointLight(0x75bfc9,1.4,3,2);fill.position.set(-3.4,1.2,-2.2);root.add(fill);
 // Draw the trade interface as a real screen texture; the terminal stays in place.
 const target=group.getObjectByName('Interaction_workshop-trade-terminal')?.parent;
 if(target&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#08151c';g.fillRect(0,0,1024,512);g.strokeStyle='#345561';g.lineWidth=2;g.strokeRect(28,28,968,456);g.fillStyle='#b2dce0';g.font='500 35px Segoe UI';g.fillText('PRIMARY SERVER  /  TRADE LINK',52,82);g.strokeStyle='#4c8a96';g.beginPath();g.moveTo(52,108);g.lineTo(970,108);g.stroke();
  for(let i=0;i<5;i++){g.fillStyle='#507780';g.fillRect(54,146+i*55,320,3);g.fillStyle='#6cabb6';g.fillRect(54,158+i*55,130+i*23,9);g.fillStyle='#b5d6d6';g.font='19px monospace';g.fillText(['SYSTEMS EXCHANGE','RECOVERED EQUIPMENT','PROCESSOR TELEMETRY','AREA DIRECTORY','LINK: ONLINE'][i],425,168+i*55);}
  g.strokeStyle='#406875';for(let i=0;i<24;i++){g.beginPath();g.moveTo(426+i*22,398);g.lineTo(426+i*22,398-Math.sin(i*.7)**2*56);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;textures.push(t);target.material.map=t;target.material.emissiveMap=t;target.material.emissive.setHex(0x527c82);target.material.emissiveIntensity=.38;target.material.color.setHex(0xffffff);target.material.needsUpdate=true;
 }
 let doorAmount=0;
 return {root,update(dt,player){const wanted=player&&player.z<-3.9?1:0;doorAmount+=(wanted-doorAmount)*(1-Math.exp(-Math.max(0,dt)*3));for(const {door,side}of doors)door.position.x=side*(.97+doorAmount*1.68);},dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}};
}
