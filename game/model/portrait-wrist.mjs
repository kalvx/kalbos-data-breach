import * as THREE from 'three';
import {addPart} from './portrait-geometry.mjs';

// This is the shaped end of the forearm casing, not a circular flange on the
// hand. Its section and tilted edge match the adjoining hollow armor sleeve.
export function installInsetWrist(parent,sign,light,rubber){
 function section(name,profile,material,thickness=.008){
  const columns=96,stride=columns+1,count=profile.length*stride,positions=[],indices=[];
  for(let layer=0;layer<2;layer++)for(const [y,rx,rz]of profile)for(let col=0;col<=columns;col++){
   const a=col/columns*Math.PI*2,sin=Math.sin(a),cos=Math.cos(a),wall=layer?thickness:0;
   positions.push((rx-wall)*sin,y+.002*(.5*cos+.5*sin*sign),(rz-wall)*Math.sign(cos)*Math.abs(cos)**.86);
  }
  for(let layer=0;layer<2;layer++)for(let row=0;row<profile.length-1;row++)for(let col=0;col<columns;col++){
   const a=layer*count+row*stride+col,b=a+stride;indices.push(...(layer?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));
  }
  for(const row of [0,profile.length-1])for(let col=0;col<columns;col++){
   const a=row*stride+col,b=a+count;indices.push(...(row?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const part=addPart(name,geometry,material,parent);part.userData.referenceSurface=false;return part;
 }
 const side=sign<0?'left':'right';
 const upper=section(side+'InsetWristUpperBezel',[[-.336,.073,.077],[-.3384,.073,.077]],rubber);
 const lower=section(side+'InsetWristLowerBezel',[[-.3508,.0728,.0768],[-.3525,.0728,.0768],[-.355,.053,.056],[-.3585,.052,.055]],rubber);
 const emitter=section(side+'RecessedWristLight',[[-.3386,.0721,.0761],[-.3394,.0724,.0764],[-.3500,.0724,.0764],[-.3506,.0721,.0761]],light,.002);
 const liner=section(side+'InsetWristInnerLiner',[[-.337,.0645,.0685],[-.348,.060,.064],[-.352,.052,.055],[-.365,.050,.053]],rubber,.005);
 return {upper,lower,emitter,liner};
}
