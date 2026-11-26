import {Matrix4,Vector3} from 'three';

// Chair primitives live on the actual mesh nodes, so resizing and the shared
// seat pivot cannot leave an invisible barrier behind in the room.
export function createFurnitureField(shapes,reference,{kind='furniture',clearance=.006}={}){
  const prepared=[],local=new Vector3(),normal=new Vector3(),segment=new Vector3(),relative=new Vector3(),sample=new Vector3(),scratch={};
  const referenceForward=new Matrix4(),referenceInverse=new Matrix4();
  let active=false;
  function distance(point,out={},limit=Infinity){
    out.distance=limit;out.nx=out.ny=out.nz=0;
    if(!active)return out;
    for(const shape of prepared){
      // An enclosing AABB gives a cheap conservative distance bound. Tall
      // backrests otherwise cost a full SDF evaluation for every finger.
      const qx=Math.abs(point.x-shape.center.x)-shape.extent.x,qy=Math.abs(point.y-shape.center.y)-shape.extent.y,qz=Math.abs(point.z-shape.center.z)-shape.extent.z;
      if(Math.max(qx,qy,qz)>out.distance)continue;
      local.copy(point).applyMatrix4(shape.inverse);let d;
      if(shape.type==='capsule'){
        segment.copy(shape.b).sub(shape.a);relative.copy(local).sub(shape.a);
        const t=Math.max(0,Math.min(1,relative.dot(segment)/Math.max(1e-12,segment.lengthSq())));
        normal.copy(relative).addScaledVector(segment,-t);d=normal.length()-shape.radius;
        if(normal.lengthSq()>1e-12)normal.normalize();else normal.set(0,1,0);
      }else{
        relative.copy(local).sub(shape.localCenter);const h=shape.half,r=shape.radius;
        const x=Math.abs(relative.x)-h.x+r,y=Math.abs(relative.y)-h.y+r,z=Math.abs(relative.z)-h.z+r;
        normal.set(Math.max(x,0),Math.max(y,0),Math.max(z,0));const length=normal.length();d=length+Math.min(Math.max(x,y,z),0)-r;
        if(length>1e-10){normal.divideScalar(length);normal.x*=Math.sign(relative.x)||1;normal.y*=Math.sign(relative.y)||1;normal.z*=Math.sign(relative.z)||1;}
        else{const max=Math.max(x,y,z);normal.set(max===x?Math.sign(relative.x)||1:0,max===y?Math.sign(relative.y)||1:0,max===z?Math.sign(relative.z)||1:0);}
      }
      d*=shape.scale;
      if(d<out.distance){normal.transformDirection(shape.forward);out.distance=d;out.nx=normal.x;out.ny=normal.y;out.nz=normal.z;}
    }
    return out;
  }
  return {
    kind,clearance,
    prepare(torso,enabled=true){
      active=enabled;prepared.length=0;if(!active)return;
      torso.updateWorldMatrix(true,false);const torsoInverse=new Matrix4().copy(torso.matrixWorld).invert();
      if(reference){reference.updateWorldMatrix(true,false);referenceForward.multiplyMatrices(torsoInverse,reference.matrixWorld);referenceInverse.copy(referenceForward).invert();}
      for(const primitive of shapes){
        primitive.node.updateWorldMatrix(true,false);
        const forward=new Matrix4().multiplyMatrices(torsoInverse,primitive.node.matrixWorld),scale=new Vector3().setFromMatrixScale(forward).x;
        const center=(primitive.type==='capsule'?primitive.a.clone().add(primitive.b).multiplyScalar(.5):primitive.center.clone()).applyMatrix4(forward);
        let extent;
        if(primitive.type==='capsule'){
          const delta=primitive.b.clone().applyMatrix4(forward).sub(primitive.a.clone().applyMatrix4(forward)).multiplyScalar(.5),r=primitive.radius*scale;
          extent=new Vector3(Math.abs(delta.x)+r,Math.abs(delta.y)+r,Math.abs(delta.z)+r);
        }else{const e=forward.elements,h=primitive.half;extent=new Vector3(Math.abs(e[0])*h.x+Math.abs(e[4])*h.y+Math.abs(e[8])*h.z,Math.abs(e[1])*h.x+Math.abs(e[5])*h.y+Math.abs(e[9])*h.z,Math.abs(e[2])*h.x+Math.abs(e[6])*h.y+Math.abs(e[10])*h.z);}
        prepared.push({...primitive,forward,inverse:forward.clone().invert(),scale,center,extent,localCenter:primitive.center});

      }
    },
    distance,
    support(point,radius){
      // Prefer the padded top when entering an armrest from above. Nearest-
      // face SDF pushes alone can alternate between its thin side and top.
      let best=null;
      for(const shape of prepared){
        if(shape.node.name!=='PaddedArmrest'||shape.type!=='box')continue;
        local.copy(point).applyMatrix4(shape.inverse).sub(shape.localCenter);const r=radius/shape.scale;
        if(Math.abs(local.x)>shape.half.x+r*.5||Math.abs(local.z)>shape.half.z+r*.5||local.y<-.010/shape.scale)continue;
        const depth=radius+.012-(local.y-shape.half.y)*shape.scale;
        if(depth<=0||depth>radius+.080)continue;
        if(!best||depth>best.depth)best={depth,normal:new Vector3(0,1,0).transformDirection(shape.forward)};
      }
      return best;
    },
    capture(point){return point.clone().applyMatrix4(referenceInverse);},
    fromRecorded(point){return point.clone().applyMatrix4(referenceForward);},
    // Sphere tracing detects thin rails and opposite-side endpoint jumps. SDF
    // steps are conservative; a hand already touching can still move away.
    sweep(start,end,radius){
      const direction=end.clone().sub(start),length=direction.length();if(!active||length<.025)return null;direction.divideScalar(length);
      distance(start,scratch);if(scratch.distance-radius<.001)return null;
      let travel=0;
      for(let step=0;step<64&&travel<=length;step++){
        sample.copy(start).addScaledVector(direction,travel);distance(sample,scratch);const gap=scratch.distance-radius;
        if(gap<.0007){return {point:sample.clone(),normal:new Vector3(scratch.nx,scratch.ny,scratch.nz)};}
        if(!Number.isFinite(gap))break;travel+=Math.max(.0005,gap*.85);
      }
      return null;
    },
    get signature(){return prepared.map(shape=>shape.forward.elements.map(value=>Math.round(value*100000)).join(',')).join(';');},
    get active(){return active;}
  };
}
