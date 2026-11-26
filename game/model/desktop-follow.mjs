const bounded=(value,limit)=>Number.isFinite(value)?Math.max(-limit,Math.min(limit,value)):0;
export class DesktopActivity {
  constructor(){this.last=-Infinity;this.packet={};this.x=this.z=this.wheel=0;}
  accept(packet,now){
    this.packet=packet||{};this.last=now;this.wall=Date.now();
    if(packet?.supported){this.x=bounded(this.x+bounded(packet.dx,200)*.00012,.025);this.z=bounded(this.z+bounded(packet.dy,200)*.00010,.018);this.wheel=(this.wheel+bounded(packet.wheel,4)*.35)%(Math.PI*2);}
  }
  read(now){
    const p=now-this.last<1500&&this.packet.supported?this.packet:null;
    return {desktopConnected:!!p,desktopUpdatedAt:p?this.wall:0,desktopMouseActive:!!p?.mouseActive,desktopTypingActive:!!p?.typingActive,desktopClick:!!p?.click,desktopOffsetX:this.x,desktopOffsetZ:this.z,desktopWheel:this.wheel};
  }
  clear(){this.packet={};this.last=-Infinity;}
}

export function setupDesktopFollow(getState,update,{env=globalThis,nativeEnabled=true}={}){
  const activity=new DesktopActivity();let stream=null,lastPacket='',disposed=false;
  const status=env.document.getElementById('desktop-status');
  function sync(){
    if(disposed)return;
    const s=getState(),enabled=nativeEnabled&&s.mouseEnabled&&s.desktopFollow!==false&&!s.companionMode&&!s.actionAway;
    if(enabled&&!stream&&env.EventSource){
      try{stream=new env.EventSource('http://127.0.0.1:47838/events');stream.onmessage=event=>{try{activity.accept(JSON.parse(event.data),env.performance.now());emit();}catch{}};stream.onerror=()=>{activity.clear();emit();};}catch{}
    }else if(!enabled&&stream){stream.close();stream=null;activity.clear();}
    emit();
  }
  function emit(){
    const packet=activity.read(env.performance.now()),s=getState();
    if(status)status.textContent=!s.mouseEnabled?'Turn on the desk mouse to follow desktop activity.':s.desktopFollow===false?'Automatic desktop following off':s.companionMode||s.actionAway?'Desktop following paused':!packet.desktopConnected?'Desktop reader unavailable · rest pose remains available':packet.desktopTypingActive?(packet.desktopMouseActive?'Mouse + keyboard activity':'Typing · keyboard pose'):packet.desktopMouseActive?'Mouse activity · mouse pose':'Desktop reader connected · idle';
    const encoded=JSON.stringify(packet);if(encoded!==lastPacket){lastPacket=encoded;update(packet);}
  }
  const timer=env.setInterval(sync,100);sync();
  function close(){disposed=true;env.clearInterval(timer);stream?.close();stream=null;activity.clear();}
  env.window.addEventListener('pagehide',close,{once:true});return {refresh:sync,close};
}

export class DeskUsePose {
  constructor(){this.keyboard=0;this.both=0;this.click=0;}
  update(state,dt=1/60,now=Date.now()){
    const active=state.mouseEnabled&&state.desktopFollow!==false&&state.desktopConnected&&now-(state.desktopUpdatedAt||0)<2000&&!state.actionBody&&!state.companionMode&&!(state.padHolding&&state.padConnected);
    const ease=(key,target,speed=7)=>this[key]+=(target-this[key])*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*speed));
    ease('keyboard',active&&state.desktopTypingActive?1:0);ease('both',active&&state.desktopTypingActive&&!state.desktopMouseActive?1:0);ease('click',active&&state.desktopClick?1:0,18);
    return {keyboard:this.keyboard,both:this.both,click:this.click};
  }
}
