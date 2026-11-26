import * as THREE from 'three';
// Beveled armor in the X/Z plane, with an optional contoured height profile.
export function sweptArmor(points,{thickness=.1,bevel=.025,height=()=>0}={}){
 const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:1});g.rotateX(-Math.PI/2);
 const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)+height(x,z));u.setXY(i,(x+1.5)/3,(z+1.6)/3.2);}g.computeVertexNormals();return g;
}
export function armorEdge(mesh,color=0xa29e91,opacity=.23){const line=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,38),new THREE.LineBasicMaterial({color,transparent:true,opacity}));line.name=mesh.name+'EdgeWear';mesh.add(line);return line;}
// Copper winds around the squared pole, rather than forming a circular trim ring.
export function coilLoop(w,h,r=.055,tube=.025){
 const points=[];for(const [cx,cy,start]of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,Math.PI/2],[-w/2+r,-h/2+r,Math.PI],[w/2-r,-h/2+r,Math.PI*1.5]])for(let i=0;i<=6;i++){const a=start+i/6*Math.PI/2;points.push(new THREE.Vector3(cx+Math.cos(a)*r,cy+Math.sin(a)*r,0));}points.push(points[0].clone());return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,false,'centripetal'),40,tube,7,false);
}
// Small paint wear stays in the material; silhouette hardware remains geometry.
export function wornPaint(material,seed=193){
 if(typeof document==='undefined')return material;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const g=canvas.getContext('2d'),base='#'+material.color.getHexString();
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 g.fillStyle=base;g.fillRect(0,0,512,512);
 for(let i=0;i<7000;i++){g.globalAlpha=.03+rnd()*.09;g.fillStyle=i%2?'#171d1d':'#d0cbc0';g.fillRect(rnd()*512,rnd()*512,.5+rnd()*1.8,.5+rnd()*1.8);}
 for(let i=0;i<440;i++){const x=rnd()*512,y=rnd()*512;g.globalAlpha=.16+rnd()*.28;g.strokeStyle=i%3?'#c1b59b':'#1b2727';g.lineWidth=.4+rnd()*.9;g.beginPath();g.moveTo(x,y);g.lineTo(x+2+rnd()*15,y+1+rnd()*5);g.stroke();}
 for(let i=0;i<95;i++){g.globalAlpha=.22+rnd()*.30;g.fillStyle=i%2?'#333a38':'#b8ab91';g.fillRect(rnd()*512,rnd()*512,1+rnd()*4,.6+rnd()*2);}
 g.globalAlpha=1;const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;material.color.setHex(0xffffff);material.map=map;return material;
}
