import * as THREE from 'three';

// Join the projected breastplate and lower returns around the rib cage.
// The loft starts inside their front lip and ends inside the dorsal shell;
// it stops above the approved lower corners.
export function installTorsoSidewalls(torso, chest, sideReturns, rear, white, seamMaterial) {
  const group = new THREE.Group();
  group.name = 'PortraitFormedTorsoSidewalls';
  torso.add(group);
  torso.updateWorldMatrix(true, true);
  const toTorso = new THREE.Matrix4().copy(torso.matrixWorld).invert();
  const probeMaterial = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
  const probe = new THREE.Mesh(rear.geometry, probeMaterial);
  probe.matrixWorld.copy(rear.matrixWorld);
  const ray = new THREE.Raycaster(), origin = new THREE.Vector3(), direction = new THREE.Vector3();
  const rows = 96, regularColumns = 48, seamWidth = .0025, seamDepth = .0016, thickness = .006;
  const sampleContour = mesh => Array.from({length: 768}, (_, i) => {
    const p = mesh.userData.curve.getPoint(i / 768).clone();
    return p.applyMatrix4(mesh.matrixWorld).applyMatrix4(toTorso);
  });
  const rearContour = sampleContour(rear);
  const rearLow = Math.min(...rearContour.map(p => p.y));
  const rearHigh = Math.max(...rearContour.map(p => p.y));
  function outside(points, y, sign) {
    let found = -Infinity;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j], b = points[i];
      if ((a.y > y) === (b.y > y)) continue;
      found = Math.max(found, sign * THREE.MathUtils.lerp(a.x, b.x, (y - a.y) / (b.y - a.y)));
    }
    return Number.isFinite(found) ? found : null;
  }
  function dorsalPoint(y, sign) {
    const edge = outside(rearContour, y, sign);
    if (edge === null) return null;
    const x = Math.max(.001, edge - .010) * sign;
    origin.set(x, y, 1).applyMatrix4(torso.matrixWorld);
    direction.set(0, 0, -1).transformDirection(torso.matrixWorld);
    ray.set(origin, direction);
    const hits = ray.intersectObject(probe, false);
    if (!hits.length) return null;
    const p = hits.at(-1).point.clone().applyMatrix4(toTorso);
    // A small overlap buries the joint instead of leaving a second open rim.
    return {x: Math.abs(p.x) - .0005, z: p.z + .001};
  }
  const panels = [];
  const upperContour = sampleContour(chest);
  for (const panel of sideReturns) {
    const contour = sampleContour(panel);
    const sign = panel.userData.centre.x < 0 ? -1 : 1;
    const label = sign < 0 ? 'Left' : 'Right';
    // The front's traced lower corners remain exposed exactly as authored.
    // Stop this lateral return above them instead of adding a second white hem.
    const ys = contour.map(p => p.y), low = Math.max(1.195, Math.min(...ys) + .00005), high = 1.526;
    const positions = [], indices = [], uv = [], rowInfo = [];
    for (let row = 0; row <= rows; row++) {
      const y = THREE.MathUtils.lerp(low, high, row / rows);
      const frontX = outside(contour, y, sign) ?? outside(upperContour, y, sign);
      const fx = Math.max(.001, frontX ?? .001) - .0008;
      const fz = panel.userData.depthAt(sign * fx, y) - .0015;
      const back = dorsalPoint(y, sign);
      const endWeight = THREE.MathUtils.smoothstep(y, low, low + .045)
        * (1 - THREE.MathUtils.smoothstep(y, high - .035, high))
        * THREE.MathUtils.smoothstep(y, rearLow + .002, rearLow + .047)
        * (1 - THREE.MathUtils.smoothstep(y, rearHigh - .035, rearHigh));
      const weight = back ? endWeight : 0;
      const bx = THREE.MathUtils.lerp(fx, back?.x ?? fx, weight);
      const bz = THREE.MathUtils.lerp(fz, back?.z ?? fz, weight);
      // Every row has explicit vertices at both groove lips and its white
      // recessed floor. This keeps a 2.5 mm seam independent of tessellation.
      const seamActive = fz > .006 && bz < -.006;
      const parameterAtZ = z => Math.acos(1 - 2 * THREE.MathUtils.clamp((z - fz) / (bz - fz), 0, 1)) / Math.PI;
      const leftT = seamActive ? parameterAtZ(seamWidth / 2) : .46;
      const rightT = seamActive ? parameterAtZ(-seamWidth / 2) : .54;
      const ts = Array.from({length: regularColumns / 2 + 1}, (_, i) => leftT * i / (regularColumns / 2));
      for (let i = 1; i <= 4; i++) ts.push(seamActive
        ? parameterAtZ(seamWidth / 2 - seamWidth * i / 4)
        : THREE.MathUtils.lerp(leftT, rightT, i / 4));
      for (let i = 1; i <= regularColumns / 2; i++) ts.push(THREE.MathUtils.lerp(rightT, 1, i / (regularColumns / 2)));
      rowInfo.push({y, fx, fz, bx, bz, weight, ts});
    }
    const stride = rowInfo[0].ts.length, count = (rows + 1) * stride;
    for (let layer = 0; layer < 2; layer++) for (let row = 0; row <= rows; row++) {
      const {y, fx, fz, bx, bz, weight, ts} = rowInfo[row];
      const span = Math.hypot(fx - bx, fz - bz);
      for (const t of ts) {
        const ease = .5 - .5 * Math.cos(Math.PI * t), z = THREE.MathUtils.lerp(fz, bz, ease);
        const bow = Math.min(.008, span * .08) * weight;
        let x = THREE.MathUtils.lerp(fx, bx, ease) + bow * Math.sin(Math.PI * t);
        const seam = Math.abs(z) < seamWidth / 2 && fz > .006 && bz < -.006
          ? .5 + .5 * Math.cos(Math.PI * z / (seamWidth / 2)) : 0;
        x -= seamDepth * seam * weight + layer * thickness * weight;
        positions.push(sign * x, y, z);
        uv.push(t, row / rows);
      }
    }
    const triangle = (a, b, c) => indices.push(...(sign < 0 ? [a, b, c] : [a, c, b]));
    for (let layer = 0; layer < 2; layer++) for (let row = 0; row < rows; row++) for (let col = 0; col < stride - 1; col++) {
      const a = layer * count + row * stride + col, b = a + stride;
      if (layer) {triangle(a, a + 1, b); triangle(a + 1, b + 1, b);}
      else {triangle(a, b, a + 1); triangle(a + 1, b, b + 1);}
    }
    const edge = [];
    for (let col = 0; col < stride; col++) edge.push(col);
    for (let row = 1; row <= rows; row++) edge.push(row * stride + stride - 1);
    for (let col = stride - 2; col >= 0; col--) edge.push(rows * stride + col);
    for (let row = rows - 1; row > 0; row--) edge.push(row * stride);
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i], b = edge[(i + 1) % edge.length];
      triangle(a, b, a + count); triangle(b, b + count, a + count);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, white);
    mesh.name = label + 'ContinuousTorsoSidewall';
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.referenceSurface = true;
    mesh.userData.whiteFinishPatch = true;
    mesh.userData.seamWidth = seamWidth;
    mesh.userData.seamDepth = seamDepth;
    mesh.userData.rowCount = rows + 1;
    mesh.userData.rowStride = stride;
    group.add(mesh); panels.push(mesh);
  }
  probeMaterial.dispose();
  return {group, panels};
}
