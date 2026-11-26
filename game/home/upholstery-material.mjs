// Preserve the existing upholstery photographs/stitching, and bring out the
// supplied close-up's creases without baking its broad lighting gradient in.
export function installUpholsteryDetail(material){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      #ifdef USE_BUMPMAP
        vec2 upholsteryUV=vBumpMapUv;
        vec2 upholsteryStep=vec2(0.018,0.018);
        float upholsteryCenter=dot(texture2D(bumpMap,upholsteryUV).rgb,vec3(0.2126,0.7152,0.0722));
        float upholsteryMean=(dot(texture2D(bumpMap,upholsteryUV+vec2(upholsteryStep.x,0.0)).rgb,vec3(0.2126,0.7152,0.0722))
          +dot(texture2D(bumpMap,upholsteryUV-vec2(upholsteryStep.x,0.0)).rgb,vec3(0.2126,0.7152,0.0722))
          +dot(texture2D(bumpMap,upholsteryUV+vec2(0.0,upholsteryStep.y)).rgb,vec3(0.2126,0.7152,0.0722))
          +dot(texture2D(bumpMap,upholsteryUV-vec2(0.0,upholsteryStep.y)).rgb,vec3(0.2126,0.7152,0.0722)))*0.25;
        float upholsteryCrease=clamp((upholsteryCenter-upholsteryMean)*2.8,-0.14,0.10);
        diffuseColor.rgb*=1.0+upholsteryCrease;
      #endif
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      #ifdef USE_BUMPMAP
        roughnessFactor=clamp(roughnessFactor-upholsteryCrease*0.4,0.6,1.0);
      #endif
    `);
  };
  material.customProgramCacheKey=()=>key+'-owner-upholstery-detail-v2';
}
