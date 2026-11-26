// Fine object-space wear breaks up the large metal panels without extra meshes.
export function finishEnemyArmor(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 armorPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\narmorPosition=position;');
  shader.fragmentShader='varying vec3 armorPosition;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 cell=floor(armorPosition*128.);float grain=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
   float scratch=pow(max(0.,sin(armorPosition.x*171.+armorPosition.y*47.+sin(armorPosition.z*37.)*2.)),48.)*step(.62,grain);
   float broad=sin(armorPosition.x*19.+armorPosition.z*13.)*sin(armorPosition.y*21.-armorPosition.z*7.);
   diffuseColor.rgb*=.93+grain*.065+broad*.025;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.57,.51),scratch*.22);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(grain-.5)*.12-scratch*.12,.17,.75);');
 };
 material.customProgramCacheKey=()=> 'enemy-metal-wear-v1';material.needsUpdate=true;return material;
}
