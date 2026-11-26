import * as THREE from 'three';
import {FRONT, BONES} from './portrait-blueprint.mjs';
import {addPart, blueprintPoint} from './portrait-geometry.mjs';

// This sleeve follows the traced armor, including its crowned shoulder lip,
// asymmetric sides and scalloped elbow opening. It is a wall around an open
// bore, rather than a capped extrusion or a regular elliptical cylinder.
export function installReferenceUpperArm(parent, material, sign = 1, {
  thickness = .009,
  shoulderGap = .024,
  shoulderScallop = .030,
  frontCuffArch = .018,
  rows = 64,
  columns = 128,
} = {}) {
  sign = sign < 0 ? -1 : 1;
  const side = sign < 0 ? 'left' : 'right';
  const mirrorX = -sign;
  parent.updateWorldMatrix(true, false);
  const pixels = FRONT.leftUpper.map(([x, y]) => [sign < 0 ? x : 1024 - x, y]);
  const outline = pixels.map(p => {
    const v = parent.worldToLocal(blueprintPoint(p));
    v.x *= mirrorX;
    v.z = 0;
    return v;
  });
  const curve = indices => new THREE.CatmullRomCurve3(indices.map(i => outline[i]), false, 'centripetal');
  const left = curve([0, 12, 11, 10, 9]);
  const right = curve([3, 4, 5, 6, 7]);
  const top = curve([0, 1, 2, 3]);
  const bottom = curve([9, 8, 7]);
  const tl = outline[0], tr = outline[3], bl = outline[9], br = outline[7];
  const depth = new THREE.CatmullRomCurve3([
    new THREE.Vector3(.073, 0, 0), new THREE.Vector3(.084, 0, 0),
    new THREE.Vector3(.087, 0, 0), new THREE.Vector3(.080, 0, 0),
    new THREE.Vector3(.076, 0, 0),
  ], false, 'centripetal');
  const elbowY = -BONES.upperLength;

  function patch(t, u) {
    const l = left.getPoint(t), r = right.getPoint(t), a = top.getPoint(u), b = bottom.getPoint(u);
    const x = (1-u)*l.x + u*r.x + (1-t)*a.x + t*b.x
      - ((1-t)*((1-u)*tl.x+u*tr.x) + t*((1-u)*bl.x+u*br.x));
    const y = (1-u)*l.y + u*r.y + (1-t)*a.y + t*b.y
      - ((1-t)*((1-u)*tl.y+u*tr.y) + t*((1-u)*bl.y+u*br.y));
    return {x, y};
  }

  function surface(t, u, front = true, inside = false) {
    const p = patch(t, u), l = left.getPoint(t), r = right.getPoint(t);
    const centre = (l.x+r.x)/2, radius = Math.max(.025, (r.x-l.x)/2);
    const across = 2*u-1, crown = Math.max(0, 1-across*across)**.43;
    const wall = inside ? thickness : 0;
    const x = centre+(p.x-centre)*(radius-wall)/radius;
    const z = (front ? 1 : -.94)*(depth.getPoint(t).x-wall)*crown;
    // In side view the opening is a U: front and back retain their tall lips,
    // while the wall over the axle descends around the shoulder cover. The
    // asymmetric weight balances the two traced side-rail endpoint heights.
    const shoulderScoop = shoulderScallop*(1-crown*crown)*(1-.55*u);
    let y = p.y-(shoulderGap+.005*(1-u)**2+shoulderScoop)*(1-t)**3;
    const arch = frontCuffArch*crown*crown*(front ? 1 : .35);
    const b = bottom.getPoint(u);
    const innerZ = (front ? 1 : -.94)*(.076-thickness)*crown;
    const authoredBottom = b.y+arch;
    // Continue the circular elbow cutout across the entire wall, including
    // the outside skirt beyond the axle. This makes the joint's round shape
    // legible in side view instead of leaving a straight hem over its disc.
    // Include the reference elbow's small relative rotation: its axle tips
    // rise by about 6 mm in the humerus frame.
    const hingeLimit = elbowY+Math.sqrt(Math.max(0, .079**2-innerZ**2));
    const clearance = Math.max(0, hingeLimit-authoredBottom);
    // Spread the cuff correction along the side rail. Concentrating it in
    // the final rows would turn the rail back on itself and fold the skin.
    y += (arch+clearance)*t*t;
    return [x*mirrorX, y, z];
  }

  const positions = [], indices = [], samples = [];
  const stride = columns+1, count = (rows+1)*stride;
  for (let layer=0; layer<2; layer++) for (let row=0; row<=rows; row++) for (let col=0; col<=columns; col++) {
    const a = col/columns*Math.PI*2;
    positions.push(...surface(row/rows, (Math.sin(a)+1)/2, Math.cos(a)>=0, layer===1));
    if (layer===0 && row%8===0 && col%8===0 && col<columns) samples.push(row*stride+col);
  }
  // Reflecting x changes winding. Keep both outer faces and the inner bore
  // outward-facing, including the two narrow, annular cuff returns.
  function triangle(a,b,c) { indices.push(...(mirrorX===1 ? [a,b,c] : [a,c,b])); }
  for (let layer=0; layer<2; layer++) for (let row=0; row<rows; row++) for (let col=0; col<columns; col++) {
    const a = layer*count+row*stride+col, b = a+stride;
    if (layer) { triangle(a,a+1,b); triangle(a+1,b+1,b); }
    else { triangle(a,b,a+1); triangle(a+1,b,b+1); }
  }
  for (const row of [0, rows]) for (let col=0; col<columns; col++) {
    const a = row*stride+col, b = a+count;
    if (row) { triangle(a,b,a+1); triangle(a+1,b,b+1); }
    else { triangle(a,a+1,b); triangle(a+1,b+1,b); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // The duplicated angular seam must shade as one continuous shell.
  const normal = geometry.attributes.normal;
  for (let layer=0; layer<2; layer++) for (let row=0; row<=rows; row++) {
    const a = layer*count+row*stride, b = a+columns;
    const n = new THREE.Vector3().fromBufferAttribute(normal,a).add(new THREE.Vector3().fromBufferAttribute(normal,b)).normalize();
    normal.setXYZ(a,n.x,n.y,n.z); normal.setXYZ(b,n.x,n.y,n.z);
  }
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  const mesh = addPart(side+'PortraitUpperArm', geometry, material, parent);
  mesh.userData.referenceSurface = false;
  mesh.userData.armorSampleIndices = samples;
  mesh.userData.blueprint = pixels;
  mesh.userData.hollowArmor = true;
  mesh.userData.wallThickness = thickness;
  mesh.userData.openCuffs = true;
  mesh.userData.shoulderScallop = shoulderScallop;
  mesh.userData.rows = rows;
  mesh.userData.columns = columns;
  mesh.userData.layerVertexCount = count;
  mesh.userData.referenceContour = outline.map(v => v.toArray());
  mesh.userData.upperArmBounds = {start: geometry.boundingBox.max.y, end: geometry.boundingBox.min.y};
  // Existing panel-join code projects onto the real curved front surface.
  mesh.userData.depthAt = (x, y, front = true) => {
    const canonicalX = x*mirrorX;
    let lowT=0, highT=1, u=.5, t=.5;
    for (let iteration=0; iteration<18; iteration++) {
      t=(lowT+highT)/2;
      let lowU=0, highU=1;
      for (let j=0; j<15; j++) {
        u=(lowU+highU)/2;
        if (patch(t,u).x<canonicalX) lowU=u; else highU=u;
      }
      u=(lowU+highU)/2;
      if (surface(t,u,front)[1]>y) lowT=t; else highT=t;
    }
    return surface(t,u,front)[2];
  };
  return mesh;
}
