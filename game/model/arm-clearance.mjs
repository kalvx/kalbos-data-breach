import {Vector3} from 'three';
// Closest points on finite segments, including parallel and degenerate cases.
export function segmentContact(a,b,c,d,radiusA,radiusB){
  const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),aa=u.dot(u),bb=u.dot(v),cc=v.dot(v),dd=u.dot(w),ee=v.dot(w);
  let s=0,t=0;
  if(aa<1e-10&&cc<1e-10){}
  else if(aa<1e-10)t=Math.max(0,Math.min(1,ee/cc));
  else if(cc<1e-10)s=Math.max(0,Math.min(1,-dd/aa));
  else{
    const denominator=aa*cc-bb*bb;s=denominator>1e-10?Math.max(0,Math.min(1,(bb*ee-cc*dd)/denominator)):0;
    t=(bb*s+ee)/cc;
    if(t<0){t=0;s=Math.max(0,Math.min(1,-dd/aa));}
    else if(t>1){t=1;s=Math.max(0,Math.min(1,(bb-dd)/aa));}
  }
  const left=a.clone().addScaledVector(u,s),right=c.clone().addScaledVector(v,t),delta=left.clone().sub(right),distance=delta.length(),depth=radiusA+radiusB+.006-distance;
  const normal=distance>1e-8?delta.divideScalar(distance):new Vector3(0,0,-1);
  return {left,right,depth,normal};
}
