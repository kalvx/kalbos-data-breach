import * as THREE from 'three';
import {FRONT} from './portrait-blueprint.mjs';
import {addPart,contourCurve,ring} from './portrait-geometry.mjs';

export function installBlueprintHead(rig){
 const {head}=rig.bones,helmet=rig.root.getObjectByName('OvalHelmet'),{white,dark,light,glass,visor}=rig.materials;
 for(const part of head.children)if(part.isMesh)part.visible=false;
 for(const part of helmet.children)if(part.isMesh&&part!==rig.faceVisuals.facePlate&&part!==rig.faceVisuals.faceDecal)part.visible=false;
 helmet.scale.set(1,1,1);head.updateWorldMatrix(true,true);
 const outer=contourCurve(FRONT.helmet,helmet),inner=contourCurve(FRONT.visor,helmet),n=144;
 function geometry(rings,frontFacing=false){
  const positions=[],indices=[];
  for(const makePoint of rings)for(let k=0;k<=n;k++){const p=makePoint(k/n);positions.push(p.x,p.y,p.z);}
  for(let row=0;row<rings.length-1;row++)for(let k=0;k<n;k++){const a=row*(n+1)+k,b=a+n+1;indices.push(...(frontFacing?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 const outerCentre=new THREE.Vector3(),innerCentre=new THREE.Vector3();for(let k=0;k<n;k++){outerCentre.add(outer.getPoint(k/n));innerCentre.add(inner.getPoint(k/n));}outerCentre.divideScalar(n);innerCentre.divideScalar(n);
 const rearProfile=[[0,-.176],[.16,-.175],[.38,-.161],[.62,-.135],[.82,-.091],[.96,-.025],[1,.047],[1,.096]];
 const back=addPart('PortraitAuthoredHelmetShell',geometry(rearProfile.map(([r,z])=>t=>outerCentre.clone().lerp(outer.getPoint(t),r).setZ(z))),white,helmet);
 const bezel=addPart('PortraitVariableWidthVisorRim',geometry(Array.from({length:12},(_,i)=>{const t=i/11;return a=>outer.getPoint(a).lerp(inner.getPoint(a),t).setZ(.096+.055*Math.sin(t*Math.PI*.64));})),white,helmet);
 const faceGeometry=geometry(Array.from({length:33},(_,i)=>{const r=i/32;return t=>innerCentre.clone().lerp(inner.getPoint(t),r).setZ(.142+.093*(1-r*r));}),true);
 const face=rig.faceVisuals.facePlate;face.geometry=faceGeometry;face.position.set(0,0,0);face.scale.set(1,1,1);
 const decal=faceGeometry.clone(),uv=[],p=decal.attributes.position;
 for(let i=0;i<p.count;i++){uv.push(p.getX(i)/.402+.5,p.getY(i)/.428+.5);p.setZ(i,p.getZ(i)+.0016);}decal.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 rig.faceVisuals.faceDecal.geometry=decal;rig.faceVisuals.faceDecal.position.set(0,0,0);
 const gasketMaterial=new THREE.MeshStandardMaterial({color:0x080d15,metalness:.18,roughness:.3});
 addPart('PortraitInsetVisorSeal',geometry([t=>inner.getPoint(t).setZ(.141),t=>innerCentre.clone().lerp(inner.getPoint(t),1.012).setZ(.146)]),gasketMaterial,helmet);
 const ears=[];
 for(const sign of [-1,1]){
  for(const [name,radius,width,x,material]of [['WhiteEarReturn',.086,.030,.228,dark],['EarMechanism',.082,.050,.242,dark],['EarGlass',.067,.050,.244,glass]]){
   const part=addPart((sign<0?'left':'right')+name,new THREE.CylinderGeometry(radius,radius,width,64),material,head,[sign*x,-.018,-.025]);part.rotation.z=Math.PI/2;ears.push({part,sign,x});
  }
  const glow=ring((sign<0?'left':'right')+'PortraitEarLight',.072,.0045,head,light,[sign*.270,-.018,-.025],'x');ears.push({part:glow,sign,x:.270});
 }
 const seams=new THREE.MeshStandardMaterial({color:0x9da7b9,roughness:.55});
 for(const t of [.08,.42,.57,.91]){
  const a=outer.getPoint(t),points=[a.clone().setZ(.085),a.clone().multiplyScalar(.995).setZ(.035),a.clone().multiplyScalar(.97).setZ(-.016)];
  addPart('PortraitHelmetAssemblySeam',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),20,.00055,6,false),seams,helmet);
 }
 const enabled={value:1},referenceTexture={value:null},referenceReady={value:0},compile=visor.onBeforeCompile,key=visor.customProgramCacheKey();
 visor.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);shader.uniforms.portraitFaceEnabled=enabled;shader.fragmentShader='uniform float portraitFaceEnabled;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('displayMask * 1.25','displayMask * mix(1.25,3.8,portraitFaceEnabled)');
  shader.fragmentShader=shader.fragmentShader.replace(/vec2 displayUV=([^;]+);/,'vec2 portraitUV=vec2(0.5+vRobotDisplayPosition.x*1.953125,0.52734375+vRobotDisplayPosition.y*1.953125);vec2 displayUV=mix($1,portraitUV,portraitFaceEnabled);');
  shader.uniforms.portraitGlassReference=referenceTexture;shader.uniforms.portraitGlassReady=referenceReady;
  shader.fragmentShader='uniform sampler2D portraitGlassReference; uniform float portraitGlassReady;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 glassUV=vec2(.5+vRobotDisplayPosition.x*.48828125,.9016927083+vRobotDisplayPosition.y*.3255208333);
   vec3 sourceGlass=texture2D(portraitGlassReference,glassUV).rgb;
   float leftRegion=1.0-smoothstep(.9,1.3,length((vRobotDisplayPosition.xy-vec2(-.096,0.0))/vec2(.073,.060)));
   float rightRegion=1.0-smoothstep(.9,1.3,length((vRobotDisplayPosition.xy-vec2(.096,0.0))/vec2(.073,.060)));
   float mouthRegion=1.0-smoothstep(.9,1.3,length((vRobotDisplayPosition.xy-vec2(0.0,-.112))/vec2(.105,.055)));
   // Remove the complete photographed glyph, including its white core and
   // blue halo. Color keying alone leaves a second expression in the glass.
   float expressionRegion=max(max(leftRegion,rightRegion),mouthRegion);
   vec3 cleanGlass=vec3(.002,.003,.006);
   sourceGlass=mix(sourceGlass,cleanGlass,expressionRegion);
   outgoingLight=mix(outgoingLight,sourceGlass*1.5+totalEmissiveRadiance,portraitGlassReady*portraitFaceEnabled*.82);
   #include <opaque_fragment>`);
 };
 visor.customProgramCacheKey=()=>key+'-portrait-blueprint-display-v3';visor.needsUpdate=true;
 for(const material of [visor,glass])Object.assign(material,{roughness:.065,clearcoat:1,clearcoatRoughness:.045,envMapIntensity:.36,specularIntensity:.42});
 return {helmet,back,bezel,face,enabled,ears,outer,inner,setReferenceTexture(texture){referenceTexture.value=texture;referenceReady.value=texture?1:0;}};
}
