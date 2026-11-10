// Dafoor world: a purple quiz-show stage. A shader backdrop (sunburst rays, a 15-second
// countdown ring, sweeping spotlights) behind glossy props that are always busy: question
// marks bob, wobble, spin and hop; hint bulbs switch on, glow and dim; coins spin and flip;
// trophies turn and celebrate; answer pills slide in, tick their radio dot and slide out.
// Fly-bys rush past the camera, coin showers fall in the margins, and confetti bursts.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Home-reel crossfade: answer pills pop open in a wave from the pointer, rimmed in lime.
export const crossfade = {
  mask: /* glsl */`
float dqPill(vec2 uv, float p, out float tl) {
  float aspect = uResolution.x / uResolution.y;
  float rows = 8.0;
  float cols = max(3.0, floor(rows * aspect / 2.3 + 0.5));
  vec2 cells = vec2(cols, rows);
  vec2 g = uv * cells;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float cellAspect = (uResolution.x / cols) / (uResolution.y / rows);
  f.x *= cellAspect;
  vec2 c = (id + 0.5) / cells;
  float d = length((c - uPointer) * vec2(aspect, 1.0)) / length(vec2(aspect, 1.0));
  float delay = clamp(d * 0.85 + hash12(id) * 0.15, 0.0, 1.0);
  tl = clamp((p - delay * 0.55) / 0.45, 0.0, 1.0);
  float e = tl * tl * (3.0 - 2.0 * tl);
  float r = e * 0.82;
  float hx = e * (cellAspect * 0.5 + 0.32);
  vec2 q = abs(f) - vec2(max(hx - r, 0.0), 0.0);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float transitionMask(vec2 uv, float p) {
  float tl; float s = dqPill(uv, p, tl);
  return (1.0 - smoothstep(-0.02, 0.02, s)) * step(0.0001, tl);
}
vec3 transitionEdge(vec2 uv, float p, float m) {
  float tl; float s = dqPill(uv, p, tl);
  float ring = 1.0 - smoothstep(0.0, 0.065, abs(s));
  float live = step(0.001, tl) * step(tl, 0.985);
  return vec3(0.24, 0.86, 0.0) * ring * live * 0.95;
}
`,
};

const BG_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const BG_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uCenter;
uniform vec3 uCore, uMid, uEdge, uRay, uRing, uSpot;
uniform float uRingProg;
uniform float uPulse;
uniform float uKick;
uniform vec2 uPointer;
const float PI = 3.14159265;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - uCenter.x) * aspect, uv.y - uCenter.y);
  float r = length(p);
  float a = atan(p.y, p.x);

  // stage: hot core that breathes, purple body, deeper edges
  float breathe = 0.5 + 0.5 * sin(uTime * 0.9);
  vec3 col = mix(uMid, uEdge, smoothstep(0.15, 1.45, r));
  col = mix(col, uCore, (1.0 - smoothstep(0.0, 0.72 + 0.06 * breathe, r)) * (0.5 + 0.08 * breathe));

  // sunburst: two sets of rays turning in opposite directions; scrolling spins them a little faster
  float spin = uTime * 0.12 + uKick * 0.35;
  float rays = smoothstep(0.42, 0.58, 0.5 + 0.5 * cos(a * 16.0 + spin));
  float rays2 = smoothstep(0.46, 0.54, 0.5 + 0.5 * cos(a * 7.0 - uTime * 0.07 + 1.3));
  float rayMask = smoothstep(0.03, 0.42, r) * (1.0 - smoothstep(0.55, 1.9, r));
  col += uRay * (rays * 0.08 + rays2 * 0.035) * rayMask;

  // the 15-second countdown ring with tick marks
  float R = 0.31;
  float ang = mod(PI * 0.5 - a, 2.0 * PI) / (2.0 * PI);       // 0 at 12 o'clock, clockwise
  float band = 1.0 - smoothstep(0.006, 0.013, abs(r - R));
  float remaining = step(ang, uRingProg);
  float tickPos = fract(ang * 15.0);
  float tick = (1.0 - smoothstep(0.0, 0.035, abs(tickPos - 0.5) - 0.465)) * (1.0 - smoothstep(0.012, 0.022, abs(r - (R + 0.045))));
  float glow = exp(-abs(r - R) * 38.0);
  float beat = exp(-fract(uRingProg * 15.0) * 6.0);              // a soft pulse on every second
  col += uRing * band * (0.14 + 0.62 * remaining);
  col += uRing * glow * 0.08 * (1.0 + uPulse * 2.5 + beat * 0.6);
  col += uRing * tick * 0.22;
  float head = exp(-pow((ang - uRingProg) * 40.0, 2.0)) * band;
  col += vec3(1.0) * head * 0.6;

  // two sweeping stage spotlights from above
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 o = vec2(0.18 + 0.64 * fi, 1.18);
    float swing = sin(uTime * (0.32 + 0.08 * fi) + fi * 2.1) * 0.55;
    vec2 dir = normalize(vec2(swing * (fi > 0.5 ? -1.0 : 1.0), -1.0));
    vec2 v = vec2((uv.x - o.x) * aspect, uv.y - o.y);
    float along = dot(v, dir);
    float side = abs(v.x * dir.y - v.y * dir.x);
    float cone = (1.0 - smoothstep(along * 0.13, along * 0.3, side)) * smoothstep(0.0, 0.25, along) * (1.0 - smoothstep(0.6, 1.6, along));
    col += uSpot * cone * 0.09;
  }

  // a soft light where the pointer is
  vec2 pp = vec2((uv.x - uPointer.x) * aspect, uv.y - uPointer.y);
  col += uRay * exp(-dot(pp, pp) * 7.0) * 0.05;

  // vignette and twinkling dust that drifts upward
  col *= 1.0 - 0.22 * smoothstep(0.55, 1.5, length((uv - 0.5) * vec2(aspect, 1.0)));
  vec2 g = (uv + vec2(0.0, -uTime * 0.012)) * vec2(aspect, 1.0) * 70.0;
  vec2 gid = floor(g);
  float h = hash(gid);
  float star = step(0.985, h) * (1.0 - smoothstep(0.0, 0.08, length(fract(g) - 0.5))) * (0.5 + 0.5 * sin(uTime * 2.4 + h * 40.0));
  col += vec3(1.0) * star * 0.28;
  gl_FragColor = vec4(col, 1.0);
}`;

// Normalised screen anchors: x, y in -1..1 at their depth, so props hug the edges at any aspect.
// Far props (z < -8) may sit behind text: fog fades them into the stage.
const ANCHORS = [
  ['q', -0.97, 0.97, -3, 0.9, 0], ['coin', -0.52, 0.93, -6, 1.0], ['q', 0.16, 0.94, -8, 1.05, 1],
  ['bulb', 0.6, 0.8, -2, 1.0], ['pill', 0.93, 0.5, -4, 0.92, 'A'], ['q', 0.9, 0.02, -1.5, 0.95, 2],
  ['trophy', 0.64, -0.66, -3, 1.0], ['stack', 0.94, -0.88, -2, 1.0], ['pill', 0.28, -0.9, -5, 0.8, 'C'],
  ['q', -0.16, -0.86, -7, 1.0, 3], ['bulb', -0.62, -0.76, -3, 0.9], ['coin', -0.93, -0.9, -1.5, 0.9],
  ['pill', -0.55, -0.97, -6, 0.75, 'B'], ['q', 0.32, -0.42, -12, 1.0, 4], ['trophy', 0.14, 0.42, -13, 1.0],
  ['coin', 0.44, 0.12, -9, 0.95], ['bulb', 0.05, -0.36, -11, 0.9], ['q', 0.74, 0.4, -14, 1.1, 5],
  ['stack', -0.78, 0.55, -10, 0.9], ['pill', 0.52, 0.66, -12, 0.75, 'D'],
];
const Q_COLORS = ['#86ef04', '#ffffff', '#ffc715', '#00c6ff', '#ff5fa2', '#c9b8ff'];
const CONFETTI_COLORS = ['#86ef04', '#ffc715', '#00c6ff', '#ffffff', '#ff5fa2', '#a584f9', '#ff8413'];

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const rand = (a, b) => a + Math.random() * (b - a);
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
const easeInBack = (x, s = 1.7) => (s + 1) * x * x * x - s * x * x;
const arc = (x) => 4 * x * (1 - x); // 0 -> 1 -> 0

export default function createWorld(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0, 16);
  scene.fog = new THREE.Fog(new THREE.Color('#6b4cf6'), 15, 32);

  const C = (hex) => new THREE.Color(hex);
  const bgU = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uCenter: { value: new THREE.Vector2(0.72, 0.56) },
    uCore: { value: C('#a07bff') }, uMid: { value: C('#7354fd') }, uEdge: { value: C('#4f31dd') },
    uRay: { value: C('#ffffff') }, uRing: { value: C('#c8ff66') }, uSpot: { value: C('#fff2c4') },
    uRingProg: { value: 1 }, uPulse: { value: 0 }, uKick: { value: 0 }, uPointer: { value: new THREE.Vector2(0.5, 0.5) },
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BG_VERT, fragmentShader: BG_FRAG, uniforms: bgU, depthTest: false, depthWrite: false, fog: false }));
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // Lights: violet sky, a white key from the top left, a cyan rim from behind, a warm orbiting point.
  scene.add(new THREE.HemisphereLight(C('#d9ccff'), C('#3b1fb0'), 1.1));
  const key = new THREE.DirectionalLight(C('#ffffff'), 2.4); key.position.set(-6, 8, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(C('#00c6ff'), 1.6); rim.position.set(8, -2, -6); scene.add(rim);
  const warm = new THREE.PointLight(C('#ffd36b'), 30, 30, 1.6); warm.position.set(6, 3, 4); scene.add(warm);

  const props = [];
  const flyers = [];
  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };
  let quality = ctx.quality;
  const lite = ctx.isMobile || quality < 0.6;

  // ---------- prop builders ----------
  const glossy = (hex, extra = {}) => track(new THREE.MeshPhysicalMaterial({ color: C(hex), roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, ...extra }));

  function questionMark(hex) {
    const g = new THREE.Group();
    const pts = [[-0.55, 0.5], [-0.47, 0.86], [-0.05, 1.08], [0.42, 0.95], [0.6, 0.6], [0.45, 0.24], [0.1, 0.02], [0.02, -0.22], [0.02, -0.4]].map(([x, y]) => new THREE.Vector3(x, y, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const mat = glossy(hex);
    const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, lite ? 40 : 72, 0.17, lite ? 10 : 16, false)), mat);
    const capGeo = track(new THREE.SphereGeometry(0.17, 16, 12));
    const c1 = new THREE.Mesh(capGeo, mat); c1.position.copy(pts[0]);
    const c2 = new THREE.Mesh(capGeo, mat); c2.position.copy(pts[pts.length - 1]);
    const dot = new THREE.Mesh(track(new THREE.SphereGeometry(0.21, 20, 16)), mat); dot.position.set(0.02, -0.82, 0);
    g.add(tube, c1, c2, dot);
    // pivot near the bottom so hops squash from the ground up
    const pivot = new THREE.Group(); g.position.y = 0.3; pivot.add(g);
    return pivot;
  }

  function bulb() {
    const g = new THREE.Group();
    const glassMat = glossy('#895df8', { emissive: C('#7b52ff'), emissiveIntensity: 0.3 });
    const glass = new THREE.Mesh(track(new THREE.SphereGeometry(0.55, 32, 24)), glassMat);
    glass.scale.set(1, 1.05, 1); glass.position.y = 0.25;
    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.3, 0.26, 0.36, 24)), glossy('#5b36f0'));
    neck.position.y = -0.38;
    const ringGeo = track(new THREE.TorusGeometry(0.27, 0.05, 10, 28));
    const ringMat = glossy('#4a2bd6');
    for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(ringGeo, ringMat); t.rotation.x = Math.PI / 2; t.position.y = -0.3 - i * 0.14; g.add(t); }
    const bangMat = glossy('#ffffff', { emissive: C('#fff1a6'), emissiveIntensity: 0.25 });
    const bar = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.075, 0.26, 6, 12)), bangMat); bar.position.set(0, 0.34, 0.5);
    const dot = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 14, 10)), bangMat); dot.position.set(0, 0.04, 0.53);
    g.add(glass, neck, bar, dot);
    const glowMat = spriteMat('#c9b8ff');
    const glow = new THREE.Sprite(glowMat); glow.scale.set(3.2, 3.2, 1); glow.position.y = 0.2; glow.renderOrder = -1;
    g.add(glow);
    g.userData = { glassMat, bangMat, glow, glowMat };
    return g;
  }

  const goldMat = track(new THREE.MeshPhysicalMaterial({ color: C('#ffc715'), metalness: 0.85, roughness: 0.28, clearcoat: 0.6 }));
  const goldDarkMat = track(new THREE.MeshPhysicalMaterial({ color: C('#ff8413'), metalness: 0.8, roughness: 0.35 }));
  const coinBodyGeo = track(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 40));
  const coinRimGeo = track(new THREE.TorusGeometry(0.5, 0.05, 10, 40));
  const coinFaceGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 32));
  function coinFace() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(coinBodyGeo, goldMat);
    const rimT = new THREE.Mesh(coinRimGeo, goldDarkMat); rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.085;
    const rimB = rimT.clone(); rimB.position.y = -0.085;
    const face = new THREE.Mesh(coinFaceGeo, goldDarkMat);
    g.add(body, rimT, rimB, face);
    return g;
  }
  function coin() {
    const g = coinFace();
    g.rotation.x = Math.PI / 2;      // face the camera
    const spinner = new THREE.Group(); spinner.add(g);
    const wrap = new THREE.Group(); wrap.add(spinner);
    wrap.userData = { spinner };
    return wrap;
  }
  function stack() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const c = coinFace();
      c.position.set((Math.random() - 0.5) * 0.12, i * 0.2 - 0.2, (Math.random() - 0.5) * 0.12);
      g.add(c);
    }
    const wrap = new THREE.Group(); wrap.add(g); wrap.userData = { top: g.children[2] };
    return wrap;
  }

  const letterTex = new Map();
  function letterTexture(letter) {
    if (letterTex.has(letter)) return letterTex.get(letter);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(70, 64, 44, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#6a45f5'; x.font = '64px Digitalt, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 70, 68);
    x.fillStyle = '#1c1532'; x.font = '58px Digitalt, "Arial Black", sans-serif'; x.textAlign = 'left';
    x.fillText({ A: 'TRUE', B: 'FALSE', C: '15 SEC', D: 'DAFOOR' }[letter] || '', 134, 70);
    x.lineWidth = 9; x.strokeStyle = '#1c1532'; x.beginPath(); x.arc(452, 64, 26, 0, Math.PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    track(t); letterTex.set(letter, t);
    return t;
  }

  const pillTopGeo = track(new RoundedBoxGeometry(2.6, 0.66, 0.32, 5, 0.3));
  const pillLipGeo = track(new RoundedBoxGeometry(2.6, 0.66, 0.3, 5, 0.3));
  const pillLabelGeo = track(new THREE.PlaneGeometry(2.5, 0.625));
  const discGeo = track(new THREE.CircleGeometry(0.085, 24));
  const discMat = track(new THREE.MeshBasicMaterial({ color: C('#1c1532'), toneMapped: false }));
  const PILL_BASE = C('#ebe9f5'), PILL_LIME = C('#86ef04');
  function pill(letter) {
    const g = new THREE.Group();
    const topMat = glossy('#ebe9f5', { clearcoat: 0.6, roughness: 0.4 });
    const top = new THREE.Mesh(pillTopGeo, topMat);
    const lip = new THREE.Mesh(pillLipGeo, glossy('#43d309', { clearcoat: 0.4, roughness: 0.45 }));
    lip.position.set(0, -0.11, -0.04);
    const label = new THREE.Mesh(pillLabelGeo, track(new THREE.MeshBasicMaterial({ map: letterTexture(letter), transparent: true, toneMapped: false })));
    label.position.z = 0.165;
    const disc = new THREE.Mesh(discGeo, discMat); disc.position.set(0.957, 0, 0.172); disc.scale.setScalar(0.001);
    g.add(lip, top, label, disc);
    const wrap = new THREE.Group(); wrap.add(g);
    wrap.userData = { topMat, disc };
    return wrap;
  }

  let trophyProto = null;
  function trophy() {
    const g = new THREE.Group();
    if (trophyProto) g.add(trophyProto.clone(true));
    return g;
  }

  const glowCanvasTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return track(new THREE.CanvasTexture(cv));
  })();
  function spriteMat(hex) {
    return track(new THREE.SpriteMaterial({ map: glowCanvasTex, color: C(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  }

  // ---------- confetti (instanced) ----------
  const MAX_C = lite ? 280 : 640;
  const confetti = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(0.13, 0.22)), track(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, metalness: 0.1 })), MAX_C);
  confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  confetti.frustumCulled = false;
  const cPos = new Float32Array(MAX_C * 3), cVel = new Float32Array(MAX_C * 3), cRot = new Float32Array(MAX_C * 3), cSpin = new Float32Array(MAX_C * 3), cLife = new Float32Array(MAX_C);
  const dummy = new THREE.Object3D();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_C; i++) { confetti.setMatrixAt(i, zero); confetti.setColorAt(i, C(CONFETTI_COLORS[i % CONFETTI_COLORS.length])); }
  scene.add(confetti);
  let cHead = 0;

  function burst(x, y, z, n = 80, power = 1, up = 1) {
    if (ctx.reducedMotion) return;
    const count = Math.round(n * (lite ? 0.5 : 1) * Math.max(0.5, quality));
    for (let k = 0; k < count; k++) {
      const i = cHead; cHead = (cHead + 1) % MAX_C;
      const a = Math.random() * TAU;
      const s = (2.5 + Math.random() * 5.5) * power;
      cPos[i * 3] = x; cPos[i * 3 + 1] = y; cPos[i * 3 + 2] = z;
      cVel[i * 3] = Math.cos(a) * s * 0.75; cVel[i * 3 + 1] = (Math.abs(Math.sin(a)) * s + 3.5 * up) * (up >= 0 ? 1 : -1); cVel[i * 3 + 2] = (Math.random() - 0.3) * s * 0.6;
      cRot[i * 3] = Math.random() * 6; cRot[i * 3 + 1] = Math.random() * 6; cRot[i * 3 + 2] = Math.random() * 6;
      cSpin[i * 3] = (Math.random() - 0.5) * 14; cSpin[i * 3 + 1] = (Math.random() - 0.5) * 14; cSpin[i * 3 + 2] = (Math.random() - 0.5) * 8;
      cLife[i] = 2.6 + Math.random() * 1.6;
      confetti.setColorAt(i, C(CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0]));
    }
    if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
  }

  function stepConfetti(dt) {
    let any = false;
    for (let i = 0; i < MAX_C; i++) {
      if (cLife[i] <= 0) continue;
      cLife[i] -= dt;
      if (cLife[i] <= 0) { confetti.setMatrixAt(i, zero); any = true; continue; }
      const j = i * 3;
      cVel[j + 1] -= 7.5 * dt;
      const drag = Math.exp(-dt * 1.9);
      cVel[j] *= drag; cVel[j + 1] *= drag; cVel[j + 2] *= drag;
      cVel[j] += Math.sin((cPos[j + 1] + i) * 2.0) * dt * 1.2;
      cPos[j] += cVel[j] * dt; cPos[j + 1] += cVel[j + 1] * dt; cPos[j + 2] += cVel[j + 2] * dt;
      cRot[j] += cSpin[j] * dt; cRot[j + 1] += cSpin[j + 1] * dt; cRot[j + 2] += cSpin[j + 2] * dt;
      dummy.position.set(cPos[j], cPos[j + 1], cPos[j + 2]);
      dummy.rotation.set(cRot[j], cRot[j + 1], cRot[j + 2]);
      dummy.scale.setScalar(Math.min(1, cLife[i] * 1.5));
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
      any = true;
    }
    if (any) confetti.instanceMatrix.needsUpdate = true;
  }

  // ---------- coin shower (instanced) ----------
  const MAX_S = lite ? 12 : 28;
  const shower = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.42, 0.42, 0.11, 28)), goldMat, MAX_S);
  shower.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shower.frustumCulled = false;
  for (let i = 0; i < MAX_S; i++) shower.setMatrixAt(i, zero);
  scene.add(shower);
  const sPos = new Float32Array(MAX_S * 3), sVel = new Float32Array(MAX_S * 3), sRot = new Float32Array(MAX_S * 3), sSpin = new Float32Array(MAX_S * 3), sOn = new Uint8Array(MAX_S);
  let sHead = 0;

  // ---------- layout helpers ----------
  let aspect = 1;
  const halfAt = (z) => { const d = camera.position.z - z; const hh = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return [hh * camera.aspect, hh]; };
  /** screen (0..1, y down) -> world point at depth z */
  const toWorld = (sx, sy, z) => { const [hw, hh] = halfAt(z); return new THREE.Vector3((sx * 2 - 1) * hw, (1 - sy * 2) * hh, z); };

  /** Rain coins down one or both side margins (they never cross the reading column on wide screens). */
  function coinShower(side = 'both', n = 0) {
    if (ctx.reducedMotion) return;
    const sides = side === 'both' ? [-1, 1] : [side === 'left' ? -1 : 1];
    const per = n || Math.round((lite ? 6 : 12) * Math.max(0.5, quality));
    for (const sd of sides) {
      for (let k = 0; k < per; k++) {
        const i = sHead; sHead = (sHead + 1) % MAX_S;
        const z = rand(-7, -1);
        const [hw, hh] = halfAt(z);
        // the outermost strip of the screen: the margins on wide screens, the very edges on phones
        const edge = aspect < 0.9 ? rand(0.86, 1.02) : (sd < 0 ? rand(0.93, 1.03) : rand(0.9, 1.03));
        sPos[i * 3] = sd * hw * edge; sPos[i * 3 + 1] = hh + 0.8 + Math.random() * hh * 0.9; sPos[i * 3 + 2] = z;
        sVel[i * 3] = rand(-0.4, 0.4); sVel[i * 3 + 1] = -rand(0.5, 2.5); sVel[i * 3 + 2] = 0;
        sRot[i * 3] = Math.random() * 6; sRot[i * 3 + 1] = Math.random() * 6; sRot[i * 3 + 2] = Math.random() * 6;
        sSpin[i * 3] = rand(-9, 9); sSpin[i * 3 + 1] = rand(-4, 4); sSpin[i * 3 + 2] = rand(-6, 6);
        sOn[i] = 1;
      }
    }
  }
  function stepShower(dt) {
    let any = false;
    for (let i = 0; i < MAX_S; i++) {
      if (!sOn[i]) continue;
      const j = i * 3;
      sVel[j + 1] -= 6.5 * dt;
      sPos[j] += sVel[j] * dt; sPos[j + 1] += sVel[j + 1] * dt;
      sRot[j] += sSpin[j] * dt; sRot[j + 1] += sSpin[j + 1] * dt; sRot[j + 2] += sSpin[j + 2] * dt;
      const [, hh] = halfAt(sPos[j + 2]);
      if (sPos[j + 1] < -hh - 1.5) { sOn[i] = 0; shower.setMatrixAt(i, zero); any = true; continue; }
      dummy.position.set(sPos[j], sPos[j + 1], sPos[j + 2]);
      dummy.rotation.set(sRot[j], sRot[j + 1], sRot[j + 2]);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      shower.setMatrixAt(i, dummy.matrix);
      any = true;
    }
    if (any) shower.instanceMatrix.needsUpdate = true;
  }

  function placeProps() {
    // On phones the text runs edge to edge: props move back into the fog, and near ones
    // only appear in the top and bottom bands, never across the copy.
    const narrow = aspect < 0.9;
    for (const p of props) {
      p.zEff = narrow ? p.z - 6 : p.z;
      p.show = !narrow || Math.abs(p.ny) >= 0.6 || (p.zEff <= -14 && Math.abs(p.nx) >= 0.5);
      const [hw, hh] = halfAt(p.zEff);
      p.hw = hw; p.hh = hh;
      p.base.set(p.nx * hw * 0.92, p.ny * hh * 0.9, p.zEff);
      p.range = hh * 2.3;
      p.offDist = (hw - Math.abs(p.base.x)) + 3.2;
    }
  }

  // ---------- acts: the little performances props do every few seconds ----------
  const ACTS = { q: ['spin', 'hop', 'flip', 'hop', 'spin'], coin: ['flip', 'flip', 'hop'], stack: ['hop', 'pop'], trophy: ['celebrate'], bulb: ['hop'], pill: [] };
  const ACT_DUR = { spin: 1.05, hop: 0.8, flip: 0.95, pop: 0.9, celebrate: 1.3 };
  const ACT_GAP = { q: [2.5, 6.5], coin: [3, 7], stack: [4, 8], trophy: [6, 11], bulb: [7, 13], pill: [99, 99] };
  const nextAct = (p, t) => { const [a, b] = ACT_GAP[p.kind]; p.next = t + rand(a, b); };

  // bulb light cycle: switch on (two quick blinks), glow and pulse, dim, rest
  function bulbLevel(p, t) {
    const c = ((t + p.litPh) % p.litP + p.litP) % p.litP;
    if (c < 0.42) {
      const f = c < 0.08 ? 1 : c < 0.15 ? 0.18 : c < 0.23 ? 1 : c < 0.29 ? 0.4 : 1;
      return f * Math.min(1, 0.35 + c / 0.06);
    }
    if (c < 3.8) return 0.84 + 0.16 * Math.sin((c - 0.42) * TAU * 1.1);
    if (c < 4.7) return 1 - easeInOutCubic((c - 3.8) / 0.9) * 0.9;
    return 0.1;
  }
  const GLOW_COOL = C('#c9b8ff'), GLOW_WARM = C('#fff0a0');
  const BANG_OFF = C('#ffffff'), BANG_ON = C('#ffe066');
  const tmpC = new THREE.Color();

  // ---------- fly-bys: props that rush past the camera at the edges ----------
  function flight(f, t) {
    const right = Math.random() < 0.5;
    const sx = right ? rand(0.7, 0.92) : rand(0.06, 0.26);
    // on the left (where the copy starts) fly-bys keep to the top and bottom bands
    const sy = right ? rand(0.12, 0.88) : (Math.random() < 0.5 ? rand(0.05, 0.2) : rand(0.84, 0.95));
    f.from.copy(toWorld(sx, sy, -26));
    const [hwN, hhN] = halfAt(9);
    f.to.set((right ? 1 : -1) * hwN * rand(1.35, 1.7), (1 - sy * 2) * hhN * 0.9 + rand(-1, 1), 9);
    f.t0 = t; f.dur = rand(1.7, 2.6); f.active = true; f.obj.visible = true;
    f.rs.set(rand(-4, 4), rand(-6, 6), rand(-3, 3));
  }

  // ---------- world API ----------
  let ringCycle = -1, pulse = 0, entered = false, fresh = true;
  let nextFly = 3, nextShower = 6;
  const tilt = { x: 0, y: 0 };
  let lastScroll = 0, kick = 0;
  const v3 = new THREE.Vector3();

  function onPointerDown(e) {
    if (e.button !== 0 || e.target.closest?.('a, button, input, select, textarea, label, summary, [data-demo], .sheet, .facts, .case-role, .reel-card, .chrome, .pager, .site-footer')) return;
    const p = toWorld(e.clientX / window.innerWidth, e.clientY / window.innerHeight, 2);
    burst(p.x, p.y, p.z, 70, 0.9, 0.6);
    pulse = 1;
    // nearby props jump in surprise
    for (const pr of props) if (!pr.act && pr.kind !== 'pill' && Math.random() < 0.6) { pr.act = pr.kind === 'trophy' ? 'celebrate' : 'hop'; pr.t0 = lastT; }
  }

  let lastT = 0;

  return {
    toneMap: false,
    async init() {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = env.texture;
        scene.environmentIntensity = 0.85;
        disposables.push(env, pmrem);
      } catch (e) { /* plain lighting is fine */ }
      try { await document.fonts?.load('64px Digitalt'); } catch { /* fallback font */ }
      try {
        const gltf = await ctx.loadGLTF('models/trophy.glb');
        const t = gltf.scene;
        const box = new THREE.Box3().setFromObject(t);
        const size = box.getSize(new THREE.Vector3());
        const centre = box.getCenter(new THREE.Vector3());
        t.position.sub(centre);
        const holder = new THREE.Group(); holder.add(t);
        holder.scale.setScalar(1.9 / Math.max(size.y, 0.001));
        t.traverse((o) => { if (o.isMesh && o.material) o.material.envMapIntensity = 1.2; });
        trophyProto = holder;
      } catch (e) { trophyProto = null; }

      const anchors = lite ? ANCHORS.filter((_, i) => i % 3 !== 2) : ANCHORS;
      anchors.forEach(([type, nx, ny, z, s, arg], i) => {
        let obj;
        let kind = type;
        if (type === 'q') obj = questionMark(Q_COLORS[arg % Q_COLORS.length]);
        else if (type === 'bulb') obj = bulb();
        else if (type === 'coin') obj = coin();
        else if (type === 'stack') obj = stack();
        else if (type === 'pill') obj = pill(arg);
        else if (type === 'trophy') { if (trophyProto) obj = trophy(); else { obj = coin(); kind = 'coin'; } }
        const scale = s * (type === 'pill' ? 0.85 : type === 'trophy' ? 1.05 : 1.15);
        obj.scale.setScalar(scale);
        scene.add(obj);
        const far = z <= -10;
        const p = {
          obj, kind, nx, ny, z, s: scale, base: new THREE.Vector3(), range: 10, hw: 8, hh: 5, offDist: 6, show: true, zEff: z,
          ph: Math.random() * TAU, bobA: rand(0.28, 0.5), bobF: rand(0.55, 0.95), wob: rand(0.14, 0.26),
          act: null, t0: 0, next: rand(0.8, 4.5),
          off: new THREE.Vector3(), spinI: 0, spinA: 0, ang: Math.random() * TAU,
          drift: far ? rand(0.22, 0.45) * (Math.random() < 0.5 ? -1 : 1) : 0, dx: 0,
          depthK: 1 / (1 + Math.max(0, -z) * 0.12), i,
          // bulbs
          litP: rand(6.5, 9.5), litPh: rand(0, 9),
          // pills
          pst: i % 2 ? 'hold' : 'hidden', pt0: -rand(0, 1.5), pwait: rand(0.4, 3), slide: i % 2 ? 0 : 1, side: nx >= 0 ? 1 : -1, ticked: i % 2 === 1,
        };
        if (kind === 'trophy') p.ang = Math.random() * TAU;
        props.push(p);
      });

      // fly-by pool
      const flyCount = lite ? 2 : 3;
      const makers = [() => questionMark(Q_COLORS[(Math.random() * Q_COLORS.length) | 0]), () => coin(), () => pill('D')];
      for (let k = 0; k < flyCount; k++) {
        const obj = makers[k]();
        obj.visible = false;
        obj.scale.setScalar(k === 2 ? 0.9 : 1.2);
        scene.add(obj);
        flyers.push({ obj, active: false, t0: 0, dur: 2, from: new THREE.Vector3(), to: new THREE.Vector3(), rs: new THREE.Vector3() });
      }
      placeProps();
      // Fly-bys start hidden, so their shaders would compile mid-flight. Compile them in the
      // background with the main scene's lights (without delaying the first frame), then add them back.
      if (renderer.compileAsync) {
        const holder = new THREE.Group();
        flyers.forEach((f) => { f.obj.visible = true; holder.add(f.obj); });
        // Compile against the stage's offscreen target (the variant actually used), main scene included.
        const prevRT = renderer.getRenderTarget();
        renderer.setRenderTarget(ctx.stage.rtA);
        const mainJob = renderer.compileAsync(scene, camera).catch(() => {});
        const flyJob = renderer.compileAsync(holder, camera, scene);
        renderer.setRenderTarget(prevRT);
        await mainJob;
        flyJob.catch(() => {}).finally(() => {
          flyers.forEach((f) => { f.obj.visible = f.active; scene.add(f.obj); });
        });
      }
    },
    resize(w, h) {
      aspect = w / h;
      camera.aspect = aspect; camera.updateProjectionMatrix();
      bgU.uRes.value.set(w, h);
      if (aspect < 0.9) bgU.uCenter.value.set(0.5, 0.62); else bgU.uCenter.value.set(0.72, 0.56);
      placeProps();
    },
    onEnter() {
      entered = true;
      fresh = true;
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      setTimeout(() => {
        if (!entered) return;
        const l = toWorld(0.08, 1.02, 0), r = toWorld(0.92, 1.02, 0);
        burst(l.x, l.y, 0, 60, 1.25, 1.6); burst(r.x, r.y, 0, 60, 1.25, 1.6);
      }, 350);
    },
    onLeave() { entered = false; window.removeEventListener('pointerdown', onPointerDown); },
    event(name, data = {}) {
      if (name === 'confetti') {
        const p = toWorld(data.x ?? 0.5, data.y ?? 0.5, data.z ?? 1);
        burst(p.x, p.y, p.z, data.n ?? 90, data.power ?? 1.1, 1);
        pulse = 1;
      } else if (name === 'coins') {
        coinShower(data.side || 'both', data.n || 0);
      } else if (name === 'bulbs') {
        // every bulb switches on together
        for (const p of props) if (p.kind === 'bulb') p.litPh = p.litP - (lastT % p.litP);
      } else if (name === 'flyby') {
        const f = flyers.find((x) => !x.active);
        if (f) flight(f, lastT);
      } else if (name === 'cheer') {
        for (const p of props) if (!p.act && p.kind !== 'pill' && p.kind !== 'bulb') { p.act = p.kind === 'trophy' ? 'celebrate' : p.kind === 'coin' ? 'flip' : 'hop'; p.t0 = lastT + Math.random() * 0.3; }
      } else if (name === 'pulse') pulse = 1;
    },
    update(t, dt, input) {
      quality = ctx.quality;
      const still = ctx.reducedMotion || dt === 0;
      if (fresh && !still) {
        // timers restart whenever the world comes on screen, so the show starts staggered
        fresh = false;
        nextFly = t + rand(2, 4); nextShower = t + rand(4, 7);
        for (const p of props) { p.next = t + rand(0.4, 3.5); if (p.kind === 'pill') { p.pst = p.i % 2 ? 'hold' : 'hidden'; p.pt0 = t - rand(0, 1.2); p.pwait = t + rand(0.3, 2.5); } }
      }
      const ptr = input.pointer;
      bgU.uTime.value = t;
      bgU.uPointer.value.set(ptr.sx, 1 - ptr.sy);

      // 15-second countdown; confetti pops from the ring when it runs out
      const cycle = Math.floor(t / 15);
      const prog = 1 - (t / 15 - cycle);
      bgU.uRingProg.value = ctx.reducedMotion ? 0.62 : prog;
      if (ringCycle >= 0 && cycle !== ringCycle && !still) {
        const c = bgU.uCenter.value;
        const p = toWorld(c.x, 1 - c.y - 0.31, -2);
        burst(p.x, p.y, p.z, 110, 1.15, 1);
        pulse = 1;
      }
      ringCycle = cycle;
      pulse = Math.max(0, pulse - dt * 1.6);
      bgU.uPulse.value = pulse;

      // scroll speed: props lag behind a fast scroll and spin up, then settle
      const sy = input.scroll.y;
      const sv = dt > 0 ? (sy - lastScroll) / dt : 0;
      lastScroll = sy;
      kick += (Math.max(-1.6, Math.min(1.6, sv / 1400)) - kick) * Math.min(1, dt * 5);
      bgU.uKick.value += (kick - bgU.uKick.value) * Math.min(1, dt * 2);

      // pointer tilt and a gentle camera parallax
      tilt.x += ((ptr.sy - 0.5) - tilt.x) * Math.min(1, dt * 3);
      tilt.y += ((ptr.sx - 0.5) - tilt.y) * Math.min(1, dt * 3);
      camera.position.x = tilt.y * 0.9; camera.position.y = -tilt.x * 0.55;
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const pnx = ptr.sx * 2 - 1, pny = -(ptr.sy * 2 - 1);
      const pSpeed = Math.hypot(ptr.vx, ptr.vy);

      // occasional fly-bys and coin showers
      if (!still) {
        if (t > nextFly) { const f = flyers.find((x) => !x.active); if (f) flight(f, t); nextFly = t + (lite ? rand(8, 13) : rand(4, 8)); }
        if (t > nextShower) { coinShower(Math.random() < 0.5 ? 'left' : 'right'); nextShower = t + (lite ? rand(14, 20) : rand(9, 15)); }
      }

      const scrollOff = sy * 0.0042;
      for (const p of props) {
        const o = p.obj;
        o.visible = p.show;
        if (!p.show) continue;

        // --- base float ---
        let x = p.base.x + p.bobA * 0.55 * Math.cos(t * p.bobF * 0.7 + p.ph);
        let y = p.base.y + p.bobA * Math.sin(t * p.bobF * TAU * 0.5 + p.ph);
        let z = p.base.z + 0.5 * Math.sin(t * 0.4 + p.ph * 2);
        if (p.zEff <= -10) {
          // far props (deep in the fog) drift across the screen and up with the page, wrapping around
          if (!still) p.dx += p.drift * dt;
          const spanX = p.hw * 2.4;
          x = ((((x + p.dx + spanX / 2) % spanX) + spanX) % spanX) - spanX / 2;
          y += scrollOff * p.depthK * (p.range / 10);
          const half = p.range / 2;
          y = ((((y + half) % p.range) + p.range) % p.range) - half;
        } else {
          y += Math.sin(sy * 0.0016 + p.ph) * 0.45;
        }

        // --- scroll lag and pointer push (springy offset) ---
        v3.set(x, y, z).project(camera);
        const dxn = (v3.x - pnx) * aspect, dyn = v3.y - pny;
        const d = Math.hypot(dxn, dyn) || 1;
        const R = 0.34;
        let tx = 0, ty = -kick * (p.zEff > -10 ? 0.9 : 0.45), tz = 0;
        if (ptr.active && d < R && !still) {
          const f = (1 - d / R) ** 2 * 1.6;
          tx += (dxn / d) * f; ty += (dyn / d) * f; tz += f * 0.6;
          if (pSpeed > 0.9) p.spinI = Math.min(10, p.spinI + pSpeed * 3 * dt * 10);
        }
        const k = Math.min(1, dt * 5);
        p.off.x += (tx - p.off.x) * k; p.off.y += (ty - p.off.y) * k; p.off.z += (tz - p.off.z) * k;
        p.spinI *= Math.exp(-dt * 1.6);
        p.spinA = (p.spinA + p.spinI * dt) % TAU;

        // --- act (every few seconds) ---
        if (!still && !p.act && t >= p.next && ACTS[p.kind].length) {
          const list = ACTS[p.kind];
          p.act = list[(Math.random() * list.length) | 0]; p.t0 = t;
        }
        let ay = 0, arx = 0, ary = 0, sY = 1;
        if (p.act) {
          const a = clamp01((t - p.t0) / ACT_DUR[p.act]);
          if (t >= p.t0) {
            if (p.act === 'spin') { ary = TAU * easeInOutCubic(a); ay = 0.35 * arc(a); }
            else if (p.act === 'hop') { ay = 1.0 * arc(a); sY = a < 0.12 ? 1 - 0.22 * Math.sin((a / 0.12) * Math.PI) : a > 0.86 ? 1 - 0.2 * Math.sin(((a - 0.86) / 0.14) * Math.PI) : 1 + 0.14 * Math.sin(((a - 0.12) / 0.74) * Math.PI); }
            else if (p.act === 'flip') { ay = 1.3 * arc(a); arx = TAU * (p.kind === 'coin' ? 3 : 1) * easeInOutCubic(a); }
            else if (p.act === 'pop') { ay = 0.7 * arc(a); const top = o.userData.top; if (top) { top.position.y = 0.2 + 1.2 * arc(a); top.rotation.x = TAU * easeInOutCubic(a); } }
            else if (p.act === 'celebrate') {
              ay = 0.9 * arc(a); ary = TAU * easeInOutCubic(a);
              if (!p.cheered && a > 0.45) { p.cheered = true; const w = o.getWorldPosition(v3); burst(w.x, w.y + 1.2, w.z, 26, 0.7, 1); }
            }
          }
          if (a >= 1) { p.act = null; p.cheered = false; nextAct(p, t); if (o.userData.top) { o.userData.top.position.y = 0.2; o.userData.top.rotation.x = 0; } }
        }

        // --- kind-specific motion ---
        const kAbs = Math.abs(kick);
        if (p.kind === 'q') {
          const look = Math.atan2(pnx - v3.x, 3) * 0.6;
          o.rotation.set(
            p.wob * Math.sin(t * 1.1 + p.ph) + tilt.x * 0.5 + arx,
            0.7 * Math.sin(t * 0.55 + p.ph) + look + ary + p.spinA + kick * 0.6,
            0.22 * Math.sin(t * 1.3 + p.ph * 1.7),
          );
          o.scale.set(p.s / Math.sqrt(sY), p.s * sY, p.s / Math.sqrt(sY));
        } else if (p.kind === 'coin') {
          if (!still) p.ang += (2.1 + kAbs * 5 + p.spinI * 0.6) * dt;
          o.rotation.set(arx + 0.2 * Math.sin(t * 0.8 + p.ph), p.ang, 0.12 * Math.sin(t * 0.6 + p.ph));
        } else if (p.kind === 'stack') {
          if (!still) p.ang += (0.7 + kAbs * 2 + p.spinI * 0.3) * dt;
          o.rotation.set(0.22 * Math.sin(t * 0.7 + p.ph) + tilt.x * 0.4, p.ang, 0.12 * Math.sin(t * 0.5 + p.ph));
          o.scale.set(p.s / Math.sqrt(sY), p.s * sY, p.s / Math.sqrt(sY));
        } else if (p.kind === 'trophy') {
          if (!still) p.ang += (0.9 + kAbs * 2 + p.spinI * 0.3) * dt;
          o.rotation.set(0.12 * Math.sin(t * 0.7 + p.ph) + tilt.x * 0.3, p.ang + ary, 0.08 * Math.sin(t * 0.5 + p.ph));
        } else if (p.kind === 'bulb') {
          const lv = still ? (p.i % 2 ? 1 : 0.1) : bulbLevel(p, t);
          const lvBang = still ? lv : bulbLevel(p, t - 0.28);
          const ud = o.userData;
          ud.glassMat.emissiveIntensity = 0.22 + lv * 1.45;
          ud.bangMat.emissive.copy(tmpC.copy(BANG_OFF).lerp(BANG_ON, lvBang));
          ud.bangMat.emissiveIntensity = 0.2 + lvBang * 2.3;
          ud.glowMat.color.copy(tmpC.copy(GLOW_COOL).lerp(GLOW_WARM, lv));
          ud.glowMat.opacity = 0.12 + lv * 0.88;
          const gs = 2.3 + lv * 2.4;
          ud.glow.scale.set(gs, gs, 1);
          o.rotation.set(0.15 * Math.sin(t * 0.9 + p.ph) + tilt.x * 0.4, 0.5 * Math.sin(t * 0.5 + p.ph) + tilt.y * 0.6 + p.spinI * 0.05, 0.18 * Math.sin(t * 1.1 + p.ph));
        } else if (p.kind === 'pill') {
          const ud = o.userData;
          if (still) { p.slide = 0; ud.disc.scale.setScalar(p.ticked ? 1 : 0.001); ud.topMat.color.copy(p.ticked ? PILL_LIME : PILL_BASE); }
          else {
            const e = t - p.pt0;
            if (p.pst === 'hidden') { p.slide = 1; ud.disc.scale.setScalar(0.001); ud.topMat.color.copy(PILL_BASE); if (t >= p.pwait) { p.pst = 'in'; p.pt0 = t; } }
            else if (p.pst === 'in') { const a = clamp01(e / 0.9); p.slide = 1 - easeOutBack(a, 1.3); if (a >= 1) { p.pst = 'tick'; p.pt0 = t; } }
            else if (p.pst === 'tick') {
              p.slide = 0;
              const a = clamp01((e - 0.35) / 0.4);
              ud.disc.scale.setScalar(Math.max(0.001, easeOutBack(a, 2.6)));
              ud.topMat.color.copy(PILL_BASE).lerp(PILL_LIME, clamp01((e - 0.4) / 0.25));
              if (e > 0.85) { p.pst = 'hold'; p.pt0 = t; }
            } else if (p.pst === 'hold') { p.slide = 0; ud.disc.scale.setScalar(1); ud.topMat.color.copy(PILL_LIME); if (e > 2.2) { p.pst = 'out'; p.pt0 = t; } }
            else if (p.pst === 'out') { const a = clamp01(e / 0.75); p.slide = easeInBack(a, 1.3); if (a >= 1) { p.pst = 'hidden'; p.pwait = t + rand(1.2, 3.6); } }
          }
          x += p.side * p.slide * p.offDist;
          const lean = p.pst === 'in' || p.pst === 'out' ? -p.side * 0.25 * Math.sin(Math.PI * clamp01((t - p.pt0) / 0.85)) : 0;
          o.rotation.set(0.3 * Math.sin(t * 0.9 + p.ph) + tilt.x * 0.5, 0.4 * Math.sin(t * 0.6 + p.ph) + tilt.y * 0.7, 0.12 * Math.sin(t * 0.4 + p.ph) + lean);
        }
        o.position.set(x + p.off.x, y + ay + p.off.y, z + p.off.z);
      }

      // fly-bys
      for (const f of flyers) {
        if (!f.active) continue;
        const a = (t - f.t0) / f.dur;
        if (a >= 1 || still) { f.active = false; f.obj.visible = false; continue; }
        const e = Math.pow(a, 2.1);
        f.obj.position.lerpVectors(f.from, f.to, e);
        f.obj.rotation.set(f.rs.x * a * 2, f.rs.y * a * 2, f.rs.z * a * 2);
      }

      warm.position.x = 6 * Math.cos(t * 0.45); warm.position.y = 3 + 2 * Math.sin(t * 0.6);
      if (!still) { stepConfetti(dt); stepShower(dt); }
      lastT = t;
    },
    render(target) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('pointerdown', onPointerDown);
      for (const d of disposables) d.dispose?.();
      bg.geometry.dispose(); bg.material.dispose();
    },
  };
}
