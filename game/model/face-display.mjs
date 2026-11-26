import * as THREE from 'three';

export const DISPLAY_WIDTH=.402,DISPLAY_HEIGHT=.428,LED_PITCH=.0058;
const clamp=(value,low,high)=>Math.max(low,Math.min(high,Number.isFinite(value)?value:low));

// A fixed LED grid: expressions illuminate cells, rather than moving pieces
// around on top of the visor. Coordinates are in the helmet's local metres.
export function faceLEDs(state={}){
  const emotion=state.emotion||'happy',jaw=clamp(state.jaw||0,0,1),cells=[];
  function eye(x,y,side){
    const blink=clamp(state[side<0?'blinkL':'blinkR']||0,0,1),dx=x-side*.098;
    const height=Math.max(.0037,(emotion==='listening'?.027:.019)*(1-blink));
    if(emotion==='laughing'){
      const arch=.060+.012*(1-(dx/.046)**2);
      return Math.abs(dx)<.046&&Math.abs(y-arch)<height*.38;
    }
    const dy=y-.055-(emotion==='angry'?side*dx*.28:0);
    if(state.symbol==='cosmic'){const angle=Math.atan2(dy,dx),radius=.035*(.73+.27*Math.cos(angle*5));return Math.hypot(dx,dy)<radius*(1-blink)+.002;}

    const width=state.bigSmile?.018:emotion==='listening'?.024:.044;
    return (dx/width)**(state.bigSmile?2:4)+(dy/height)**2<1;
  }
  function mouth(x,y){
    if(state.bigSmile&&jaw<.12)return y<-.052&&y>-.140&&(x/.080)**2+((y+.060)/.080)**2<1;
    const open=emotion==='laughing'?Math.max(.68,jaw):jaw;
    if(open>.10){
      const width=emotion==='laughing'?.068:.043+.025*open,height=.008+.043*open;
      const ellipse=Math.hypot(x/width,(y+.084)/height);
      return Math.abs(ellipse-1)<.18;
    }
    if(Math.abs(x)>.066)return false;
    const bend=.021*(1-(x/.066)**2),curve=emotion==='angry'?-.095+bend:emotion==='listening'?-.085:-.073-bend;
    return Math.abs(y-curve)<.0043;
  }
  for(let row=-24;row<=24;row++)for(let col=-30;col<=30;col++){
    const x=col*LED_PITCH,y=row*LED_PITCH;
    const lift=clamp(state.browLift||0,0,1),brow=lift>.05&&Math.abs(Math.abs(x)-.098)<.045&&Math.abs(y-(.101+lift*.018+.006*(1-((Math.abs(x)-.098)/.045)**2)))<.0025;
    if(eye(x,y,-1)||eye(x,y,1)||mouth(x,y)||brow)cells.push({x,y});
  }
  return cells;
}

export function drawLEDDisplay(context,state){
  const {width,height}=context.canvas,cells=faceLEDs(state),angry=state.emotion==='angry';
  context.clearRect(0,0,width,height);context.shadowBlur=0;
  if(state.symbol&&state.symbol!=='normal'&&state.symbol!=='cosmic'){drawFaceSymbol(context,state);return;}
  const cosmic=state.symbol==='cosmic',time=state.time||0;
  if(cosmic){
    context.save();
    for(let i=0;i<18;i++){const x=width*(.19+((i*.317+time*.008)% .62)),y=height*(.20+((i*.173+Math.sin(time*.2+i)*.018)% .57));context.fillStyle=`hsla(${(245+i*17+time*9)%360},85%,70%,${.35+.12*Math.sin(time*.8+i)})`;context.beginPath();context.arc(x,y,width*(.0016+i%3*.0007),0,Math.PI*2);context.fill();}
    context.restore();
  }
  const sx=width/DISPLAY_WIDTH,sy=height/DISPLAY_HEIGHT;
  for(const cell of cells){
    const x=(cell.x/DISPLAY_WIDTH+.5)*width,y=(.5-cell.y/DISPLAY_HEIGHT)*height;
    const dot=(radius,color)=>{context.fillStyle=color;context.beginPath();context.ellipse(x,y,radius*sx,radius*sy,0,0,Math.PI*2);context.fill();};
    const hue=angry?10:cosmic?(250+cell.x*450+cell.y*240+time*18)%360:(state.hue??200);
    dot(cosmic?.0037:.0031,`hsla(${hue},95%,55%,${cosmic?.25:.12})`);
    dot(cosmic?.0023:.00185,`hsl(${hue},95%,65%)`);
    dot(.00070,`hsl(${hue},85%,88%)`);
  }
}

export function drawFaceSymbol(c,state={}){
  const {width:w,height:h}=c.canvas,time=state.time||0;
  c.save();c.translate(w/2,h/2);c.scale(w,h);c.lineCap='round';c.lineJoin='round';c.lineWidth=.012;
  c.strokeStyle=`hsl(${state.hue??200},95%,65%)`;c.fillStyle=c.strokeStyle;
  if(state.symbol==='heart'){
    c.strokeStyle='#ff4b9d';const pulse=1+.025*Math.sin(time*2);c.scale(pulse,pulse);c.beginPath();c.moveTo(0,.15);c.bezierCurveTo(-.29,-.015,-.15,-.23,0,-.09);c.bezierCurveTo(.15,-.23,.29,-.015,0,.15);c.stroke();
  }else if(state.symbol==='wave'){
    for(let i=0;i<11;i++){const x=(i-5)*.032,a=.025+(.020+.090*clamp(state.jaw||0,0,1))*(.4+.6*Math.sin(time*3+i*.67)**2);c.beginPath();c.moveTo(x,-a);c.lineTo(x,a);c.stroke();}
  }else if(state.symbol==='warning'){
    c.fillStyle='#ff5b62';c.beginPath();c.moveTo(0,-.155);c.lineTo(.175,.135);c.lineTo(-.175,.135);c.closePath();c.fill();c.strokeStyle='#1b1020';c.lineWidth=.014;c.beginPath();c.moveTo(0,-.055);c.lineTo(0,.035);c.stroke();c.fillStyle='#1b1020';c.beginPath();c.arc(0,.080,.009,0,Math.PI*2);c.fill();
  }else if(state.symbol==='loading'){
    for(let i=0;i<12;i++){c.globalAlpha=.2+.8*((i/12+time*.22)%1);const angle=i*Math.PI/6;c.beginPath();c.arc(Math.cos(angle)*.105,Math.sin(angle)*.105,.008,0,Math.PI*2);c.fill();}
  }
  c.restore();
}

export function visorDisplayUV(position){
  return {u:position.x/DISPLAY_WIDTH+.5,v:position.y*1.05/DISPLAY_HEIGHT+.5,front:position.z>0};
}

// Emission belongs to the faceplate material itself. There are no expression
// meshes or decal sheets in front of it; the physical clearcoat covers eyes,
// mouth and unlit glass with the same continuous reflection and silhouette.
export function createVisorMaterial(texture){
  const material=new THREE.MeshPhysicalMaterial({color:0x010406,metalness:0,roughness:.14,specularIntensity:.40,clearcoat:1,clearcoatRoughness:.065,envMapIntensity:.10});
  material.name='ContinuousSmokedDisplayVisor';
  material.onBeforeCompile=shader=>{
    shader.uniforms.robotDisplay={value:texture};
    shader.vertexShader='varying vec3 vRobotDisplayPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRobotDisplayPosition = position;');
    shader.fragmentShader='uniform sampler2D robotDisplay;\nvarying vec3 vRobotDisplayPosition;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 displayUV=vec2(vRobotDisplayPosition.x/${DISPLAY_WIDTH.toFixed(3)}+0.5,vRobotDisplayPosition.y*1.05/${DISPLAY_HEIGHT.toFixed(3)}+0.5);
      float displayMask=step(0.0,vRobotDisplayPosition.z)*step(0.0,displayUV.x)*step(displayUV.x,1.0)*step(0.0,displayUV.y)*step(displayUV.y,1.0);
      vec4 displayLight=texture2D(robotDisplay,displayUV);
      totalEmissiveRadiance += displayLight.rgb * displayLight.a * displayMask * 1.25;
    `);
  };
  material.customProgramCacheKey=()=> 'robot-continuous-led-visor-v1';
  return material;
}
