import * as THREE from 'three';
const textures=new Map();let fastenerMaterial;
function canvas(w,h){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');return g?.fillRect?{c,g}:null;}
function seeded(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
export function ivoryPanelFinish(material){
 let tex=textures.get('ivory');if(!tex){const surface=canvas(512,512);if(!surface)return;const {c,g}=surface,r=seeded(7193);g.fillStyle='#c9c7bc';g.fillRect(0,0,512,512);
  for(let i=0;i<1600;i++){g.globalAlpha=.025+r()*.045;g.fillStyle=i%3?'#22262c':'#eee9db';g.fillRect(r()*512,r()*512,1+r()*3,.5+r()*2);}
  for(let i=0;i<160;i++){const x=r()*512,y=r()*512;g.globalAlpha=.10+r()*.13;g.strokeStyle=i%4?'#6a6861':'#ede7d8';g.lineWidth=.5+r()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+3+r()*24,y+1+r()*8);g.stroke();}
  g.globalAlpha=.28;g.strokeStyle='#515457';g.lineWidth=1.5;g.strokeRect(20,20,472,472);for(const [x,y]of [[30,30],[482,30],[30,482],[482,482]]){g.fillStyle='#53575a';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();g.strokeStyle='#c4c6bf';g.beginPath();g.moveTo(x-2,y-1);g.lineTo(x+2,y+1);g.stroke();}
  g.globalAlpha=1;tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;textures.set('ivory',tex);
 }material.map=tex;material.color.setHex(0xffffff);material.roughness=.47;material.needsUpdate=true;
}
export function fastenerDecal(name,position,axis='z',diameter=.07){
 if(!fastenerMaterial){const surface=canvas(96,96);let map=null;if(surface){const {c,g}=surface;g.clearRect(0,0,96,96);g.fillStyle='#131b23';g.beginPath();g.arc(48,48,43,0,Math.PI*2);g.fill();g.strokeStyle='#9a9c95';g.lineWidth=5;g.beginPath();g.arc(48,48,35,0,Math.PI*2);g.stroke();g.fillStyle='#4e575c';g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(48+Math.cos(a)*24,48+Math.sin(a)*24);}g.closePath();g.fill();g.strokeStyle='#101921';g.lineWidth=8;g.beginPath();g.moveTo(34,43);g.lineTo(62,53);g.stroke();map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;}
  fastenerMaterial=new THREE.MeshStandardMaterial({map,color:map?0xffffff:0x4b5358,transparent:true,alphaTest:.08,metalness:.62,roughness:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }const p=new THREE.Mesh(new THREE.PlaneGeometry(diameter,diameter),fastenerMaterial);p.name=name;p.position.set(...position);if(axis==='y')p.rotation.x=-Math.PI/2;else if(axis==='x')p.rotation.y=Math.PI/2;p.receiveShadow=true;return p;
}
export function vaultStripeTexture(){let tex=textures.get('vault-stripe');if(tex)return tex;const surface=canvas(512,1024);if(!surface)return null;const {c,g}=surface,r=seeded(1873);g.clearRect(0,0,512,1024);g.strokeStyle='#d6a126';g.lineWidth=174;g.beginPath();g.moveTo(-58,1000);g.lineTo(570,12);g.stroke();g.globalCompositeOperation='destination-out';for(let i=0;i<1700;i++){g.globalAlpha=.15+r()*.55;g.fillRect(r()*512,r()*1024,.5+r()*5,.5+r()*2);}g.globalAlpha=.6;for(let i=0;i<140;i++){const x=r()*512,y=r()*1024;g.beginPath();g.moveTo(x,y);g.lineTo(x+3+r()*24,y+2+r()*10);g.lineWidth=.7;g.stroke();}g.globalCompositeOperation='source-over';g.globalAlpha=1;tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;textures.set('vault-stripe',tex);return tex;}
