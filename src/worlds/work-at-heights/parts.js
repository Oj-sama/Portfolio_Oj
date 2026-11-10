// Geometry builders for the work site. Everything is low-poly and mostly instanced.

const tmp = {};
function vec(THREE) { return tmp.v || (tmp.v = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1) }); }

/** One instanced mesh of thin boxes, each spanning [a, b] with an optional thickness. */
export function beams(THREE, segments, thickness, material) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, material, segments.length);
  const { m, q, s, c, d, z } = vec(THREE);
  segments.forEach(([a, b, th], i) => {
    d.subVectors(b, a);
    const len = d.length();
    d.normalize();
    q.setFromUnitVectors(z, d);
    c.addVectors(a, b).multiplyScalar(0.5);
    const t = th ?? thickness;
    s.set(t, t, len);
    m.compose(c, q, s);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere?.();
  return mesh;
}

/** Instanced axis-aligned boxes: [x, y, z, w, h, d, rotY]. */
export function boxes(THREE, list, material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, y, z, w, h, d, ry = 0], i) => {
    e.set(0, ry, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere?.();
  return mesh;
}

// ---------------------------------------------------------------- tower crane
export function buildCrane(THREE, { height = 40, jib = 46, counter = 13, mats, withLoad = true }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group();
  const h2 = 0.9, step = 2.4, n = Math.floor(height / step);
  const corners = [[-h2, -h2], [h2, -h2], [h2, h2], [-h2, h2]];
  const segs = [];
  for (const [x, z] of corners) segs.push([V(x, 0, z), V(x, height, z), 0.17]);
  for (let k = 0; k < n; k++) {
    const y0 = k * step, y1 = y0 + step;
    for (let f = 0; f < 4; f++) {
      const [ax, az] = corners[f], [bx, bz] = corners[(f + 1) % 4];
      segs.push([V(ax, y0, az), V(bx, y1, bz), 0.075]);
      segs.push([V(ax, y1, az), V(bx, y1, bz), 0.07]);
    }
  }
  root.add(beams(THREE, segs, 0.1, mats.crane));
  // foundation block
  root.add(boxes(THREE, [[0, 0.4, 0, 4.2, 0.8, 4.2]], mats.concrete));

  const slew = new THREE.Group();
  slew.position.y = height;
  root.add(slew);
  // slewing ring + cab
  slew.add(boxes(THREE, [[0, 0.35, 0, 2.6, 0.7, 2.6]], mats.steelDark));
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 1.9), mats.cab);
  cab.position.set(1.2, -0.35, 1.9);
  slew.add(cab);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), mats.glass);
  glass.position.set(2.26, -0.05, 1.9); glass.rotation.y = Math.PI / 2;
  slew.add(glass);

  // jib: triangular lattice along +x
  const jw = 0.7, jh = 1.55, js = 2.0, jn = Math.floor(jib / js);
  const b1 = (x) => V(x, 0.8, -jw), b2 = (x) => V(x, 0.8, jw), tp = (x) => V(x, 0.8 + jh * Math.max(0.25, 1 - x / (jib * 1.15)), 0);
  const jsg = [[b1(0), b1(jib), 0.13], [b2(0), b2(jib), 0.13], [tp(0), tp(jib - 1), 0.11]];
  for (let k = 0; k < jn; k++) {
    const x0 = k * js, x1 = x0 + js;
    jsg.push([b1(x0), tp(x1), 0.06], [b2(x0), tp(x1), 0.06], [b1(x1), b2(x1), 0.06], [b1(x0), b2(x1), 0.05]);
  }
  // counter-jib: flat frame along -x with walkway
  const cw = 1.0;
  jsg.push([V(0, 0.8, -cw), V(-counter, 0.8, -cw), 0.16], [V(0, 0.8, cw), V(-counter, 0.8, cw), 0.16]);
  for (let x = 0; x <= counter; x += 2.2) jsg.push([V(-x, 0.8, -cw), V(-x, 0.8, cw), 0.08]);
  // tower head (apex) and tie bars
  const apex = V(0, 8.5, 0);
  for (const [x, z] of corners) jsg.push([V(x, 0.8, z), apex, 0.12]);
  jsg.push([apex, tp(jib * 0.6), 0.05], [apex, tp(jib * 0.3), 0.05], [apex, V(-counter + 1, 0.9, 0), 0.06]);
  slew.add(beams(THREE, jsg, 0.08, mats.crane));
  // counterweights
  slew.add(boxes(THREE, [[-counter + 1.6, -0.4, 0, 2.4, 2.4, 1.9], [-counter + 3.8, -0.2, 0, 1.8, 2.0, 1.8]], mats.concrete));
  // trolley and hook
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.7), mats.steelDark);
  slew.add(trolley);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), mats.cable);
  slew.add(cable);
  const hook = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.42), mats.hook);
  block.position.y = -0.45;
  hook.add(block);
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12, Math.PI * 1.4), mats.steelDark);
  hk.position.y = -1.15; hk.rotation.z = Math.PI * 0.8;
  hook.add(hk);
  // load: three steel beams on two slings (optional: the site choreography hangs pallets instead)
  const load = new THREE.Group();
  load.visible = withLoad;
  load.position.y = -4.1;
  load.add(boxes(THREE, [[0, 0, -0.32, 7.5, 0.34, 0.22], [0, 0, 0, 7.5, 0.34, 0.22], [0, 0, 0.32, 7.5, 0.34, 0.22], [0, 0.17, 0, 7.5, 0.04, 0.9], [0, -0.17, 0, 7.5, 0.04, 0.9]], mats.beam));
  hook.add(load);
  const slings = beams(THREE, [[V(0, -1.3, 0), V(-2.6, -3.9, 0), 0.03], [V(0, -1.3, 0), V(2.6, -3.9, 0), 0.03]], 0.03, mats.cable);
  slings.visible = withLoad;
  hook.add(slings);
  slew.add(hook);
  return { root, slew, trolley, cable, hook, load, jib, height };
}

// A distant crane: a silhouette with a few boxes.
export function simpleCrane(THREE, { height, jib, mats }) {
  const g = new THREE.Group();
  g.add(boxes(THREE, [[0, height / 2, 0, 1.2, height, 1.2], [jib * 0.35, height + 0.5, 0, jib, 0.9, 0.9], [0, height + 3, 0, 0.5, 6, 0.5], [-5, height + 0.2, 0, 4, 1.8, 1.4]], mats.crane));
  return g;
}

// ---------------------------------------------------------------- buildings
export function buildFrameBuilding(THREE, { floors = 6, fh = 3.3, w = 24, d = 14, mats, r }) {
  const g = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const slabs = [], cols = [];
  const nx = 6, nz = 4;
  for (let f = 0; f <= floors; f++) {
    const y = f * fh;
    const partial = f === floors;
    if (f > 0) slabs.push(partial ? [-w / 4, y, 0, w / 2, 0.36, d] : [0, y, 0, w, 0.36, d]);
    if (f < floors) {
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = -w / 2 + 0.4 + (i * (w - 0.8)) / (nx - 1);
        const z = -d / 2 + 0.4 + (j * (d - 0.8)) / (nz - 1);
        if (f === floors - 1 && x > 0 && r() < 0.5) continue;
        cols.push([x, y + fh / 2, z, 0.5, fh, 0.5]);
      }
    }
  }
  g.add(boxes(THREE, slabs, mats.concrete));
  g.add(boxes(THREE, cols, mats.concreteDark));
  // rebar sticking out of the unfinished top
  const rebar = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + 0.4 + (i * (w - 0.8)) / (nx - 1), z = -d / 2 + 0.4 + (j * (d - 0.8)) / (nz - 1);
    if (x > 0) for (const [ox, oz] of [[-0.15, -0.15], [0.15, 0.15]]) rebar.push([V(x + ox, floors * fh, z + oz), V(x + ox * 1.5, floors * fh + 1.6 + r() * 0.6, z + oz * 1.5), 0.04]);
  }
  g.add(beams(THREE, rebar, 0.04, mats.rust));
  // scaffold on the front face (+z)
  const tubes = [], boards = [];
  const z0 = d / 2 + 0.7, z1 = d / 2 + 1.9, H = floors * fh - 0.4;
  const bay = 2.4, bays = Math.floor(w / bay);
  for (let i = 0; i <= bays; i++) {
    const x = -w / 2 + i * bay;
    tubes.push([V(x, 0, z0), V(x, H, z0), 0.06], [V(x, 0, z1), V(x, H, z1), 0.06]);
  }
  for (let y = 2; y <= H; y += 2) {
    tubes.push([V(-w / 2, y, z0), V(w / 2, y, z0), 0.05], [V(-w / 2, y, z1), V(w / 2, y, z1), 0.05], [V(-w / 2, y + 1, z1), V(w / 2, y + 1, z1), 0.045]);
    for (let i = 0; i <= bays; i++) tubes.push([V(-w / 2 + i * bay, y, z0), V(-w / 2 + i * bay, y, z1), 0.045]);
    for (let i = 0; i < bays; i++) boards.push([-w / 2 + i * bay + bay / 2, y + 0.04, (z0 + z1) / 2, bay - 0.08, 0.06, z1 - z0 - 0.1]);
  }
  for (let i = 0; i < bays; i += 2) tubes.push([V(-w / 2 + i * bay, 0.2, z1 + 0.05), V(-w / 2 + (i + 2) * bay, Math.min(H, 9), z1 + 0.05), 0.045]);
  g.add(beams(THREE, tubes, 0.05, mats.scaffold));
  g.add(boxes(THREE, boards, mats.wood));
  // safety netting over part of the scaffold
  const net = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, H * 0.6), mats.net);
  net.position.set(w * 0.2, H * 0.62, z1 + 0.12);
  g.add(net);
  return g;
}

export function buildWarehouse(THREE, { frames = 6, span = 16, eave = 8, ridge = 11, spacing = 6, mats }) {
  const g = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const segs = [];
  for (let i = 0; i < frames; i++) {
    const z = -i * spacing;
    segs.push([V(-span / 2, 0, z), V(-span / 2, eave, z), 0.4], [V(span / 2, 0, z), V(span / 2, eave, z), 0.4]);
    segs.push([V(-span / 2, eave, z), V(0, ridge, z), 0.34], [V(span / 2, eave, z), V(0, ridge, z), 0.34]);
  }
  const len = (frames - 1) * spacing;
  for (let k = 0; k <= 4; k++) {
    const t = k / 4;
    segs.push([V(-span / 2 + (span / 2) * t, eave + (ridge - eave) * t, 0), V(-span / 2 + (span / 2) * t, eave + (ridge - eave) * t, -len), 0.14]);
    segs.push([V(span / 2 - (span / 2) * t, eave + (ridge - eave) * t, 0), V(span / 2 - (span / 2) * t, eave + (ridge - eave) * t, -len), 0.14]);
  }
  segs.push([V(-span / 2, eave * 0.5, 0), V(-span / 2, eave * 0.5, -len), 0.14], [V(span / 2, eave * 0.5, 0), V(span / 2, eave * 0.5, -len), 0.14]);
  g.add(beams(THREE, segs, 0.3, mats.steel));
  // partial cladding on the far bays
  const clad = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.55, eave), mats.cladding);
  clad.position.set(-span / 2 - 0.05, eave / 2, -len * 0.7);
  clad.rotation.y = -Math.PI / 2;
  g.add(clad);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(span / 2, ridge - eave), len * 0.45), mats.cladding);
  roof.position.set(-span / 4, (eave + ridge) / 2 + 0.2, -len * 0.75);
  roof.rotation.order = 'YXZ';
  roof.rotation.x = -Math.PI / 2;
  roof.rotation.y = Math.atan2(ridge - eave, span / 2);
  g.add(roof);
  return g;
}

// ---------------------------------------------------------------- props
export function buildCones(THREE, positions, mats) {
  const g = new THREE.Group();
  const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(0.19, 0.72, 18, 1, true), mats.cone, positions.length);
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.05, 0.44), mats.coneBase, positions.length);
  const m = new THREE.Matrix4();
  positions.forEach(([x, z, ry = 0], i) => {
    m.makeRotationY(ry); m.setPosition(x, 0.39, z); cone.setMatrixAt(i, m);
    m.makeRotationY(ry); m.setPosition(x, 0.025, z); base.setMatrixAt(i, m);
  });
  cone.computeBoundingSphere?.(); base.computeBoundingSphere?.();
  g.add(cone, base);
  return g;
}

export function buildContainers(THREE, list, mats) {
  const g = new THREE.Group();
  for (const [x, y, z, ry, color] of list) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(6.06, 2.59, 2.44), mats.container[color]);
    m.position.set(x, y + 1.295, z);
    m.rotation.y = ry;
    g.add(m);
  }
  return g;
}

// ---------------------------------------------------------------- caution tape
// All tape runs share one geometry; flutter happens in the vertex shader.
// runs: [{ a:[x,y,z], b:[x,y,z], sag, loose? }]
export function buildTapes(THREE, runs, material, { width = 0.075, perMeter = 6 } = {}) {
  const pos = [], uv = [], aS = [], aEdge = [], aNrm = [], aPhase = [], aLoose = [], idx = [];
  let base = 0;
  runs.forEach((run, ri) => {
    const A = new THREE.Vector3(...run.a), B = new THREE.Vector3(...run.b);
    const len = A.distanceTo(B);
    const n = Math.max(8, Math.round(len * perMeter));
    const dir = new THREE.Vector3().subVectors(B, A).setY(0).normalize();
    const nrm = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const p = new THREE.Vector3().lerpVectors(A, B, s);
      const sagS = run.loose ? s * s : 4 * s * (1 - s);
      p.y -= (run.sag ?? 0.12) * sagS;
      for (const e of [-1, 1]) {
        pos.push(p.x, p.y + (e * width) / 2, p.z);
        uv.push((s * len) / 1.6, e < 0 ? 0 : 1);
        aS.push(s); aEdge.push(e); aNrm.push(nrm.x, nrm.z); aPhase.push(ri * 1.7 + (run.phase || 0)); aLoose.push(run.loose ? 1 : 0);
      }
      if (i < n) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    base += (n + 1) * 2;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(aEdge, 1));
  geo.setAttribute('aNrm', new THREE.Float32BufferAttribute(aNrm, 2));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(aPhase, 1));
  geo.setAttribute('aLoose', new THREE.Float32BufferAttribute(aLoose, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  return mesh;
}

export function tapeMaterial(THREE, map, uniforms) {
  const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aS; attribute float aEdge; attribute vec2 aNrm; attribute float aPhase; attribute float aLoose;
        uniform float uTime; uniform float uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float env = mix(4.0 * aS * (1.0 - aS), aS * aS, aLoose);
        float w = uWind * (0.6 + 0.4 * sin(uTime * 0.31 + aPhase));
        float wave = sin(uTime * 7.5 + aS * 26.0 + aPhase) * 0.6 + sin(uTime * 3.1 + aS * 11.0 + aPhase * 2.0) * 0.4;
        float twist = sin(uTime * 9.0 + aS * 34.0 + aPhase) * aEdge;
        float amp = env * w * (0.10 + aLoose * 0.35);
        transformed.x += aNrm.x * (wave * amp + twist * amp * 0.35);
        transformed.z += aNrm.y * (wave * amp + twist * amp * 0.35);
        transformed.y += sin(uTime * 5.3 + aS * 17.0 + aPhase) * amp * 0.25 - aLoose * env * 0.15;`);
  };
  return mat;
}

export function buildPosts(THREE, list, mats) {
  const g = new THREE.Group();
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), mats.post, list.length);
  const foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 14), mats.steelDark, list.length);
  const m = new THREE.Matrix4();
  list.forEach(([x, z, h = 1.0], i) => {
    m.makeScale(1, h, 1); m.setPosition(x, h / 2, z); post.setMatrixAt(i, m);
    m.identity(); m.setPosition(x, 0.03, z); foot.setMatrixAt(i, m);
  });
  post.computeBoundingSphere?.(); foot.computeBoundingSphere?.();
  g.add(post, foot);
  return g;
}

// ---------------------------------------------------------------- site fence (mesh panels on feet)
export function buildFence(THREE, { from, to, panels, mats, sign }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g = new THREE.Group();
  const A = V(from[0], 0, from[1]), B = V(to[0], 0, to[1]);
  const len = A.distanceTo(B), h = 2;
  const segs = [], feet = [];
  for (let i = 0; i <= panels; i++) {
    const p = new THREE.Vector3().lerpVectors(A, B, i / panels);
    segs.push([V(p.x, 0.12, p.z), V(p.x, h, p.z), 0.05]);
    feet.push([p.x, 0.09, p.z, 0.65, 0.18, 0.22, Math.atan2(B.z - A.z, B.x - A.x) * -1]);
  }
  segs.push([V(A.x, h, A.z), V(B.x, h, B.z), 0.045], [V(A.x, 0.2, A.z), V(B.x, 0.2, B.z), 0.045]);
  g.add(beams(THREE, segs, 0.05, mats.scaffold));
  g.add(boxes(THREE, feet, mats.concrete));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.2), mats.fence);
  mesh.position.set((A.x + B.x) / 2, 0.1 + (h - 0.2) / 2, (A.z + B.z) / 2);
  mesh.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
  g.add(mesh);
  if (sign) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), sign);
    const p = new THREE.Vector3().lerpVectors(A, B, 0.38);
    s.position.set(p.x, 1.25, p.z);
    s.rotation.y = mesh.rotation.y;
    s.translateZ(0.06);
    g.add(s);
  }
  return g;
}

// ---------------------------------------------------------------- a parked wheel loader
export function buildLoader(THREE, mats) {
  const g = new THREE.Group();
  g.add(boxes(THREE, [[0, 1.25, -0.4, 2.3, 1.1, 3.4], [0, 1.55, -2.05, 2.1, 1.3, 1.1]], mats.crane));
  g.add(boxes(THREE, [[0, 2.55, -0.9, 1.5, 1.5, 1.5]], mats.glass));
  g.add(boxes(THREE, [[0, 3.33, -0.9, 1.7, 0.12, 1.7]], mats.crane));
  const wheel = new THREE.CylinderGeometry(0.82, 0.82, 0.6, 18);
  wheel.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1.25, 0.9], [1.25, 0.9], [-1.25, -1.8], [1.25, -1.8]]) {
    const w = new THREE.Mesh(wheel, mats.steelDark);
    w.position.set(x, 0.82, z);
    g.add(w);
  }
  const arm = new THREE.Group();
  arm.position.set(0, 1.9, 1.1);
  arm.add(boxes(THREE, [[-0.85, 0, 1.1, 0.22, 0.32, 2.4], [0.85, 0, 1.1, 0.22, 0.32, 2.4]], mats.crane));
  const bucket = new THREE.Group();
  bucket.position.set(0, -0.2, 2.35);
  bucket.add(boxes(THREE, [[0, -0.35, 0.25, 2.6, 0.12, 0.95], [0, 0.05, -0.15, 2.6, 0.9, 0.12], [-1.27, -0.15, 0.15, 0.08, 0.6, 0.85], [1.27, -0.15, 0.15, 0.08, 0.6, 0.85]], mats.steelDark));
  arm.add(bucket);
  g.add(arm);
  g.userData = { arm, bucket };
  return g;
}

// ---------------------------------------------------------------- birds
export function buildBirds(THREE, count, material) {
  const birds = [];
  const g = new THREE.Group();
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.12, 0.75, 0.0, 0.0], 3));
  wing.computeVertexNormals();
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    const l = new THREE.Mesh(wing, material), r = new THREE.Mesh(wing, material);
    r.scale.x = -1;
    b.add(l, r);
    b.userData = { l, r };
    g.add(b);
    birds.push(b);
  }
  return { group: g, birds };
}
