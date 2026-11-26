import * as THREE from 'three';

// Fine satin graphite: local, stable grain, with softer brushed variation in
// the reflections. Generated in memory; no external image service or assets.
export function finishGraphiteTrims(root,materials){
 const size=128,color=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
 let seed=7139;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const brush=Array.from({length:size},()=>random());
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,n=random()-.5,
   soft=Math.sin(x/size*Math.PI*8+.4*Math.sin(y/size*Math.PI*4)),
   shade=Math.round(224+30*n+9*soft+12*(brush[y]-.5)),r=Math.round(212+48*n+22*(brush[y]-.5));
  color.set([shade,shade,shade,255],i);rough.set([r,r,r,255],i);
  normal.set([Math.round(128+n*48),Math.round(128+(brush[y]-.5)*54),254,255],i);
 }
 const texture=(data,srgb=false)=>{
  const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
 };
 const map=texture(color,true),roughnessMap=texture(rough),normalMap=texture(normal);
 for(const material of materials){
  Object.assign(material,{map,roughnessMap,normalMap,roughness:.52,metalness:.38,clearcoat:.12,clearcoatRoughness:.42});
  material.normalScale=new THREE.Vector2(.32,.32);material.needsUpdate=true;
 }
 root.traverse(mesh=>{
  if(!mesh.isMesh||!materials.has(mesh.material))return;
  const p=mesh.geometry.attributes.position,uv=[];
  // A slight diagonal avoids stretching the grain along sloping collar faces.
  for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.35)/.128,(p.getY(i)+p.getZ(i)*.8)/.128);
  mesh.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 });
}
