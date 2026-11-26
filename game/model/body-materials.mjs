// Object-space detail follows the articulated shells. No photo is projected
// onto moving parts and no texture downloads or extra render passes are used.
export function createBodyFinish({white,dark,edge,socketMetal}){
  const enabled={value:0},materials=[white,dark,edge,socketMetal];
  const keys=['metalness','roughness','clearcoat','clearcoatRoughness','envMapIntensity'];
  const original=materials.map(material=>({color:material.color.clone(),...Object.fromEntries(keys.filter(key=>key in material).map(key=>[key,material[key]]))}));
  for(const [material,kind] of [[white,'shell'],[dark,'joint']]){
    const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);shader.uniforms.robotSatinFinish=enabled;
      shader.vertexShader='varying vec3 vShellPosition;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvShellPosition = position;');
      shader.fragmentShader='uniform float robotSatinFinish;\nvarying vec3 vShellPosition;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float shellBroad = sin(dot(vShellPosition,vec3(19.1,23.7,17.3))) * sin(dot(vShellPosition,vec3(11.7,-16.3,21.9)));
        float shellFade = 1.0-smoothstep(0.4,1.8,length(fwidth(vShellPosition))*220.0);
        float shellGrain = sin(dot(vShellPosition,vec3(247.1,213.7,281.3))) * sin(dot(vShellPosition,vec3(-189.7,253.3,217.9))) * shellFade;
        diffuseColor.rgb *= 1.0-robotSatinFinish*(0.012+0.012*shellBroad+0.010*shellGrain);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+robotSatinFinish*(shellBroad*0.050+shellGrain*${kind==='shell'?'0.025':'0.055'}),0.08,1.0);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float shellHeight=robotSatinFinish*shellGrain*${kind==='shell'?'0.00006':'0.00009'};
        vec3 shellDX=dFdx(-vViewPosition),shellDY=dFdy(-vViewPosition);
        vec3 shellR1=cross(shellDY,normal),shellR2=cross(normal,shellDX);
        float shellDet=dot(shellDX,shellR1);
        if(abs(shellDet)>1e-12)normal=normalize(abs(shellDet)*normal-sign(shellDet)*(dFdx(shellHeight)*shellR1+dFdy(shellHeight)*shellR2));
      `);
    };
    material.customProgramCacheKey=()=>key+'-satin-surface-v2-'+kind;
  }
  let selected;
  function set(style='satin'){
    style=['classic','gloss'].includes(style)?style:'satin';if(style===selected)return;selected=style;enabled.value=style==='satin'?1:style==='gloss'?.35:0;
    materials.forEach((material,i)=>{material.color.copy(original[i].color);for(const key of keys)if(original[i][key]!==undefined)material[key]=original[i][key];});
    if(style==='satin'){
      white.color.setHex(0xd1d3d5);Object.assign(white,{metalness:.06,roughness:.34,clearcoat:.48,clearcoatRoughness:.25,envMapIntensity:.65});
      dark.color.setHex(0x151a20);Object.assign(dark,{metalness:.30,roughness:.46,clearcoat:.18,clearcoatRoughness:.32,envMapIntensity:.65});
      edge.color.setHex(0x28313a);Object.assign(edge,{metalness:.55,roughness:.41});
      socketMetal.color.setHex(0x172029);Object.assign(socketMetal,{metalness:.45,roughness:.48});
    }else if(style==='gloss'){
      white.color.setHex(0xe1e3e5);Object.assign(white,{metalness:.04,roughness:.19,clearcoat:.92,clearcoatRoughness:.12,envMapIntensity:1.10});
      dark.color.setHex(0x101720);Object.assign(dark,{metalness:.38,roughness:.26,clearcoat:.55,clearcoatRoughness:.18,envMapIntensity:.95});
      edge.color.setHex(0x25303c);Object.assign(edge,{metalness:.58,roughness:.30});
      socketMetal.color.setHex(0x172029);Object.assign(socketMetal,{metalness:.55,roughness:.34});
    }
  }
  set('satin');return {set,get style(){return selected;},uniform:enabled};
}
