// Procedural site machines: a forklift whose carriage and forks really move up the mast,
// a flatbed truck, and pallets with different loads.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { boxes, beams } from './parts.js';
import { rng } from './textures.js';

export const FORK_CENTER = 1.5;    // fork centre, ahead of the forklift's origin (m)
export const FORK_GROUND = 0.07;   // fork height when a pallet sits on the ground
export const PALLET_DROP = 0.07;   // pallet bottom = fork height - this
export const LOAD_H = 0.62;        // every load is the same height so pallets stack cleanly
export const PALLET_H = 0.145;
export const STACK_H = PALLET_H + LOAD_H;

const rbox = (THREE, w, h, d, r = 0.06, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);

// ------------------------------------------------------------------ forklift
export function buildForklift(THREE, mats, { body = '#f2b33b' } = {}) {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: new THREE.Color(c) });
  const paint = lam(body);
  const dark = mats.steelDark;
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // chassis, counterweight, cowl
  add(rbox(THREE, 1.12, 0.5, 2.05, 0.08), paint, 0, 0.5, -0.1);
  add(rbox(THREE, 1.14, 0.66, 0.52, 0.12), lam('#2e3036'), 0, 0.74, -1.02);
  add(rbox(THREE, 1.0, 0.34, 0.92, 0.06), paint, 0, 0.88, -0.42);
  add(rbox(THREE, 1.04, 0.36, 0.3, 0.05), paint, 0, 0.84, 0.42);
  add(new THREE.BoxGeometry(1.0, 0.06, 0.28), dark, 0, 0.36, 0.86); // front step
  // seat and steering
  add(rbox(THREE, 0.5, 0.12, 0.44, 0.04), dark, 0, 1.1, -0.42);
  add(rbox(THREE, 0.5, 0.48, 0.09, 0.04), dark, 0, 1.36, -0.64);
  const col = add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), dark, 0, 1.12, 0.26);
  col.rotation.x = -0.5;
  const wheel = add(new THREE.TorusGeometry(0.16, 0.022, 6, 16), dark, 0, 1.36, 0.16);
  wheel.rotation.x = -1.1;
  // overhead guard
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  g.add(beams(THREE, [
    [V(-0.5, 0.9, -0.74), V(-0.5, 2.18, -0.74), 0.065], [V(0.5, 0.9, -0.74), V(0.5, 2.18, -0.74), 0.065],
    [V(-0.5, 1.0, 0.52), V(-0.5, 2.18, 0.42), 0.065], [V(0.5, 1.0, 0.52), V(0.5, 2.18, 0.42), 0.065],
    [V(-0.53, 2.2, -0.76), V(-0.53, 2.2, 0.46), 0.06], [V(0.53, 2.2, -0.76), V(0.53, 2.2, 0.46), 0.06],
    [V(-0.53, 2.2, -0.76), V(0.53, 2.2, -0.76), 0.06], [V(-0.53, 2.2, 0.46), V(0.53, 2.2, 0.46), 0.06],
    [V(-0.53, 2.2, -0.45), V(0.53, 2.2, -0.45), 0.035], [V(-0.53, 2.2, -0.15), V(0.53, 2.2, -0.15), 0.035], [V(-0.53, 2.2, 0.15), V(0.53, 2.2, 0.15), 0.035],
  ], 0.06, dark));
  // outer mast (fixed) and inner mast (telescopes when the forks go high)
  g.add(beams(THREE, [[V(-0.37, 0.18, 0.78), V(-0.37, 2.35, 0.78), 0.1], [V(0.37, 0.18, 0.78), V(0.37, 2.35, 0.78), 0.1],
    [V(-0.37, 0.3, 0.78), V(0.37, 0.3, 0.78), 0.07], [V(-0.37, 2.3, 0.78), V(0.37, 2.3, 0.78), 0.07]], 0.1, lam('#3c3f47')));
  const inner = new THREE.Group();
  inner.add(beams(THREE, [[V(-0.27, 0.25, 0.84), V(-0.27, 2.25, 0.84), 0.075], [V(0.27, 0.25, 0.84), V(0.27, 2.25, 0.84), 0.075], [V(-0.27, 2.22, 0.84), V(0.27, 2.22, 0.84), 0.06]], 0.07, lam('#4a4e57')));
  g.add(inner);
  // carriage + forks (moves with fork height; origin = fork blade bottom)
  const carriage = new THREE.Group();
  carriage.add(boxes(THREE, [[0, 0.3, 0.93, 0.96, 0.42, 0.05], [0, 0.98, 0.93, 0.96, 0.05, 0.04]], dark));
  carriage.add(beams(THREE, [[V(-0.4, 0.5, 0.93), V(-0.4, 1.0, 0.93), 0.035], [V(0, 0.5, 0.93), V(0, 1.0, 0.93), 0.035], [V(0.4, 0.5, 0.93), V(0.4, 1.0, 0.93), 0.035]], 0.035, dark));
  carriage.add(boxes(THREE, [[-0.26, 0.24, 0.965, 0.1, 0.48, 0.045], [0.26, 0.24, 0.965, 0.1, 0.48, 0.045],
    [-0.26, 0.0225, 1.49, 0.11, 0.045, 1.08], [0.26, 0.0225, 1.49, 0.11, 0.045, 1.08]], lam('#3a3a40')));
  g.add(carriage);
  // wheels
  const wheels = [];
  const tyre = lam('#232327'), hub = lam('#9aa0a6');
  for (const [x, z, r, w, front] of [[-0.49, 0.62, 0.3, 0.24, 1], [0.49, 0.62, 0.3, 0.24, 1], [-0.43, -0.8, 0.25, 0.2, 0], [0.43, -0.8, 0.25, 0.2, 0]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, r, z);
    const spin = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), tyre); t.rotation.z = Math.PI / 2;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.01, 10), hub); h.rotation.z = Math.PI / 2;
    spin.add(t, h); pivot.add(spin); g.add(pivot);
    wheels.push({ pivot, spin, r, front: !!front });
  }
  // lights: amber beacon, headlights, reverse light, blue safety spot
  const beaconBulb = add(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffae3a') }), 0.32, 2.3, -0.58);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.06, 10), dark, 0.32, 2.24, -0.58);
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4d8') });
  add(new THREE.BoxGeometry(0.14, 0.09, 0.04), head, -0.5, 1.3, 0.53);
  add(new THREE.BoxGeometry(0.14, 0.09, 0.04), head, 0.5, 1.3, 0.53);
  const revMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5b5b5b') });
  add(new THREE.BoxGeometry(0.16, 0.08, 0.03), revMat, -0.34, 0.86, -1.29);
  add(new THREE.BoxGeometry(0.16, 0.08, 0.03), revMat, 0.34, 0.86, -1.29);
  return { group: g, carriage, inner, wheels, beaconBulb, revMat, paint };
}

/** Pose the forklift's moving parts. fork = carriage height (m), dist = metres travelled, steer = rad. */
export function poseForklift(f, { fork, dist, steer = 0 }) {
  f.carriage.position.y = fork;
  f.inner.position.y = Math.max(0, fork - 1.55);
  for (const w of f.wheels) {
    w.spin.rotation.x = dist / w.r;
    w.pivot.rotation.y = w.front ? 0 : -steer;
  }
}

// ------------------------------------------------------------------ flatbed truck
export const TRUCK = { bedTop: 1.24, bedLen: 6.0, bedHalfW: 1.225, bedStart: -4.3, cabEnd: 4.3 };

export function buildTruck(THREE, mats, { body = '#2f6db5' } = {}) {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: new THREE.Color(c) });
  const g = new THREE.Group();
  const paint = lam(body), dark = mats.steelDark;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  // truck faces +x: cab at the +x end, bed toward -x
  add(new THREE.BoxGeometry(8.4, 0.32, 1.1), dark, 0, 0.78, 0);
  add(rbox(THREE, 2.3, 2.15, 2.42, 0.16, 3), paint, 3.05, 2.0, 0);
  add(rbox(THREE, 0.5, 0.9, 2.3, 0.1), paint, 4.18, 1.05, 0);
  const glass = new THREE.MeshLambertMaterial({ color: new THREE.Color('#25384a') });
  const ws = add(new THREE.PlaneGeometry(1.95, 0.85), glass, 4.205, 2.45, 0); ws.rotation.y = Math.PI / 2;
  const sw1 = add(new THREE.PlaneGeometry(1.0, 0.7), glass, 3.3, 2.45, 1.215);
  const sw2 = add(new THREE.PlaneGeometry(1.0, 0.7), glass, 3.3, 2.45, -1.215); sw2.rotation.y = Math.PI;
  void sw1;
  add(new THREE.BoxGeometry(0.12, 0.3, 2.5), lam('#d9d9d9'), 4.42, 0.72, 0);
  const hl = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4d8') });
  add(new THREE.BoxGeometry(0.06, 0.16, 0.3), hl, 4.44, 1.05, 0.85);
  add(new THREE.BoxGeometry(0.06, 0.16, 0.3), hl, 4.44, 1.05, -0.85);
  // bed (deck top at TRUCK.bedTop), headboard and stakes
  add(new THREE.BoxGeometry(TRUCK.bedLen, 0.16, TRUCK.bedHalfW * 2), mats.wood, TRUCK.bedStart + TRUCK.bedLen / 2, TRUCK.bedTop - 0.08, 0);
  add(new THREE.BoxGeometry(0.12, 0.9, 2.45), dark, TRUCK.bedStart + TRUCK.bedLen + 0.06, TRUCK.bedTop + 0.45, 0);
  const stakes = [];
  // stakes on the far side only: the forklift unloads from the near (+z) side
  for (let i = 0; i <= 4; i++) for (const s of [-1]) stakes.push([TRUCK.bedStart + 0.1 + i * 1.45, TRUCK.bedTop + 0.12, s * (TRUCK.bedHalfW - 0.04), 0.08, 0.24, 0.08]);
  g.add(boxes(THREE, stakes, paint));
  // wheels
  const wheels = [];
  const tyre = lam('#232327'), hub = lam('#b9bcc0');
  for (const x of [3.15, -1.6, -2.85]) for (const s of [-1, 1]) {
    const spin = new THREE.Group(); spin.position.set(x, 0.5, s * 1.02);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 20), tyre); t.rotation.x = Math.PI / 2;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.37, 10), hub); h.rotation.x = Math.PI / 2;
    spin.add(t, h); g.add(spin); wheels.push(spin);
  }
  const brake = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5a2020') });
  add(new THREE.BoxGeometry(0.05, 0.12, 0.28), brake, -4.32, 0.86, 0.95);
  add(new THREE.BoxGeometry(0.05, 0.12, 0.28), brake, -4.32, 0.86, -0.95);
  return { group: g, wheels, brake };
}

// ------------------------------------------------------------------ pallets
function brickTexture(THREE, renderer) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 128, 64);
  const r = rng(9);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 9; i++) {
    const x = i * 16 + (row % 2) * 8, y = row * 8;
    g.fillStyle = `hsl(${12 + r() * 8}, ${48 + r() * 12}%, ${38 + r() * 9}%)`;
    g.fillRect(x + 1, y + 1, 14, 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function bagTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#cfc6b4'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#2f6db5'; g.fillRect(0, 22, 64, 14);
  g.fillStyle = '#f2ead8'; g.fillRect(8, 26, 48, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function cartonTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#c69a62'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(120,80,40,0.35)'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 62, 64, 2); g.fillRect(0, 0, 2, 64); g.fillRect(62, 0, 2, 64);
  g.fillStyle = '#d8c7a4'; g.fillRect(28, 0, 8, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Loads: 0 bricks, 1 cement bags, 2 cartons, 3 pipes, 4 drums. Pallet length (1.2 m) runs along local x. */
export function makePalletKit(THREE, renderer, mats) {
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const brick = lam({ map: brickTexture(THREE, renderer) });
  brick.map.repeat.set(1.5, 1.4);
  const bag = lam({ map: bagTexture(THREE) });
  const carton = lam({ map: cartonTexture(THREE) });
  const pipe = lam({ color: new THREE.Color('#5d7f9e') });
  const drum = lam({ color: new THREE.Color('#2f6db5') });
  const strap = lam({ color: new THREE.Color('#f2ead8') });
  const film = new THREE.MeshLambertMaterial({ color: new THREE.Color('#ffffff'), transparent: true, opacity: 0.18, depthWrite: false });
  const wood = mats.wood;
  const L = LOAD_H, B = PALLET_H;

  function base() {
    return boxes(THREE, [
      [0, B - 0.0125, 0, 1.2, 0.025, 1.0], [0, 0.01, 0, 1.2, 0.02, 1.0],
      [0, 0.0725, -0.42, 1.2, 0.105, 0.1], [0, 0.0725, 0, 1.2, 0.105, 0.1], [0, 0.0725, 0.42, 1.2, 0.105, 0.1],
    ], wood);
  }
  const loads = [
    () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(1.12, L, 0.92), brick); m.position.y = B + L / 2; const f = new THREE.Mesh(new THREE.BoxGeometry(1.15, L + 0.01, 0.95), film); f.position.y = m.position.y; g.add(m, f); return g; },
    () => { const g = new THREE.Group(); const geo = new RoundedBoxGeometry(0.54, L / 4 - 0.01, 0.44, 2, 0.05); for (let ly = 0; ly < 4; ly++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(geo, bag); m.position.set(-0.28 + i * 0.56, B + (ly + 0.5) * (L / 4), -0.23 + j * 0.46 + (ly % 2 ? 0.02 : -0.02)); m.rotation.y = ly % 2 ? 0.04 : -0.03; g.add(m); } return g; },
    () => { const g = new THREE.Group(); for (let ly = 0; ly < 2; ly++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.56, L / 2 - 0.01, 0.46), carton); m.position.set(-0.29 + i * 0.58, B + (ly + 0.5) * (L / 2), -0.24 + j * 0.48); g.add(m); } return g; },
    () => { const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(0.09, 0.09, 1.2, 10); geo.rotateZ(Math.PI / 2); for (let ly = 0; ly < 3; ly++) for (let i = 0; i < 5 - (ly % 2); i++) { const m = new THREE.Mesh(geo, pipe); m.position.set(0, B + 0.09 + ly * 0.165, -0.38 + i * 0.19 + (ly % 2) * 0.095); g.add(m); } g.add(boxes(THREE, [[-0.35, B + L / 2 - 0.05, 0, 0.05, L - 0.08, 0.98], [0.35, B + L / 2 - 0.05, 0, 0.05, L - 0.08, 0.98]], strap)); return g; },
    () => { const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(0.27, 0.27, L, 16); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(geo, drum); m.position.set(-0.29 + i * 0.58, B + L / 2, -0.24 + j * 0.48); g.add(m); } return g; },
  ];
  return {
    make() {
      const g = new THREE.Group();
      g.add(base());
      const variants = loads.map((fn) => { const v = fn(); v.visible = false; g.add(v); return v; });
      g.userData.variants = variants;
      g.userData.setLoad = (i) => variants.forEach((v, k) => { v.visible = k === i; });
      return g;
    },
  };
}
