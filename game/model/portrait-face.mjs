// Animated source-design display. Coordinates share the clean full-body
// blueprint; the visor maps this crop in its own local space as the head moves.
export function drawPortraitFace(c,state={}){
 const w=c.canvas.width,h=c.canvas.height;c.clearRect(0,0,w,h);c.save();c.scale(w/256,h/256);c.translate(-384,-30);
 const angry=state.emotion==='angry',listening=state.emotion==='listening',hue=angry?0:(state.hue??200),jaw=Math.max(0,Math.min(1,state.jaw||0));
 const bigSmile=Boolean(state.bigSmile)&&!angry&&!listening&&state.emotion!=='laughing';
 const highlight=angry?'#ff6970':'#d9ffff';
 c.lineJoin='round';c.lineCap='round';c.shadowColor=`hsl(${hue},100%,50%)`;c.shadowBlur=7;
 function eye(cx,blink,side){
  const a=1-Math.max(0,Math.min(1,blink||0));c.save();c.beginPath();c.rect(cx-34,151-27*a,68,54*a);c.clip();
  const fill=c.createLinearGradient(0,139,0,168);fill.addColorStop(0,highlight);fill.addColorStop(.32,`hsl(${hue},100%,${angry?62:76}%)`);fill.addColorStop(1,`hsl(${hue},100%,49%)`);c.fillStyle=fill;
  c.beginPath();
  if(angry){
   // Inner corners point down toward the nose: a scowl, rather than red smiles.
   c.moveTo(cx-side*25,140);c.lineTo(cx+side*23,155);c.lineTo(cx+side*17,166);c.quadraticCurveTo(cx,169,cx-side*22,158);c.quadraticCurveTo(cx-side*27,151,cx-side*25,140);
  }else if(listening){
   // Open attentive eyes, visibly distinct from the relaxed crescent eyes.
   c.ellipse(cx,151,12,20,0,0,Math.PI*2);
  }else if(bigSmile){
   c.moveTo(cx-25,157);c.bezierCurveTo(cx-18,130,cx+18,130,cx+25,157);c.quadraticCurveTo(cx+25,163,cx+18,155);c.quadraticCurveTo(cx,143,cx-18,155);c.quadraticCurveTo(cx-26,163,cx-25,157);
  }else{
   c.moveTo(cx-23,160);c.bezierCurveTo(cx-22,148,cx-11,139,cx,139);c.bezierCurveTo(cx+13,139,cx+22,148,cx+24,160);c.quadraticCurveTo(cx+24,166,cx+19,160);c.quadraticCurveTo(cx+1,147,cx-19,160);c.quadraticCurveTo(cx-25,166,cx-23,160);
  }
  c.closePath();c.fill();c.restore();
  if(a<.05){c.strokeStyle=`hsl(${hue},100%,70%)`;c.lineWidth=2;c.beginPath();c.moveTo(cx-16,153);c.lineTo(cx+16,153);c.stroke();}
 }
 eye(464,state.blinkL,1);eye(560,state.blinkR,-1);
 c.strokeStyle=`hsl(${hue},100%,${angry?62:76}%)`;c.fillStyle=c.strokeStyle;
 if(angry){
  c.lineWidth=6;c.beginPath();c.moveTo(485,216);c.quadraticCurveTo(512,191,539,216);
  if(jaw>.1){c.lineTo(539,216+18*jaw);c.quadraticCurveTo(512,207+18*jaw,485,216+18*jaw);c.closePath();}c.stroke();
 }
 else if(bigSmile){
  const gradient=c.createLinearGradient(0,195,0,237);gradient.addColorStop(0,'#d7ffff');gradient.addColorStop(.45,`hsl(${hue},100%,74%)`);gradient.addColorStop(1,`hsl(${hue},100%,51%)`);c.fillStyle=gradient;
  c.beginPath();c.moveTo(468,195);c.quadraticCurveTo(512,212,556,195);c.bezierCurveTo(554,221+8*jaw,535,233+8*jaw,512,234+8*jaw);c.bezierCurveTo(489,233+8*jaw,470,221+8*jaw,468,195);c.closePath();c.fill();
 }
 else if(jaw>.1){c.beginPath();c.ellipse(512,207,29+8*jaw,4+25*jaw,0,0,Math.PI*2);c.fill();}
 else if(listening){c.lineWidth=4;c.beginPath();c.moveTo(496,208);c.quadraticCurveTo(512,213,528,208);c.stroke();}
 else{
  const gradient=c.createLinearGradient(0,198,0,219);gradient.addColorStop(0,'#d7ffff');gradient.addColorStop(.5,`hsl(${hue},100%,74%)`);gradient.addColorStop(1,`hsl(${hue},100%,51%)`);c.fillStyle=gradient;
  c.beginPath();c.moveTo(479,199);c.quadraticCurveTo(512,225,545,199);c.quadraticCurveTo(551,196,546,207);c.quadraticCurveTo(512,231,478,207);c.quadraticCurveTo(473,196,479,199);c.closePath();c.fill();
 }
 const brow=Math.max(0,Math.min(1,state.browLift||0));if(brow>.1&&!angry){c.globalAlpha=brow;c.lineWidth=2;c.beginPath();c.moveTo(445,127);c.quadraticCurveTo(464,116,482,126);c.moveTo(542,126);c.quadraticCurveTo(560,116,578,127);c.stroke();}
 c.restore();
}
