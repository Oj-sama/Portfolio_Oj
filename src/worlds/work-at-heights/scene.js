// Work at Heights: a sunny, dusty construction site that is actually working.
// A truck backs in with two pallets; forklift A takes them to the crane landing; riggers hook each
// one on and the tower crane lifts it to the top floor of the building. Forklift B shuttles pallets
// around the yard, a welder works on a steel column, a supervisor checks a tablet, people walk the
// site. Everything follows a deterministic loop (see choreo.js), so it never jumps and a still frame
// is well defined. On a case page the camera climbs with your reading progress.
import { NOISE_GLSL } from '../../engine/glsl.js';
import { altitudeFor, GROUND_EYE } from './altitude.js';
import * as T from './textures.js';
import {
  beams, boxes, buildCrane, simpleCrane, buildFrameBuilding, buildWarehouse, buildCones,
  buildContainers, buildTapes, tapeMaterial, buildPosts, buildBirds, buildFence, buildLoader,
} from './parts.js';
import { buildForklift, poseForklift, buildTruck, makePalletKit, FORK_CENTER, PALLET_DROP, STACK_H, TRUCK } from './machines.js';
import { buildSite, SITE, SLING, Route } from './choreo.js';
import { loadWorkerKit, makeWorker, HELMETS, VESTS } from './people.js';

// Home-reel crossfade INTO this world: a band of diagonal hazard stripes sweeps across the screen.
export const crossfade = {
  mask: /* glsl */`
const float WAH_BAND = 0.2;
float wahFront(float p) { return p * (1.0 + 2.0 * WAH_BAND) - WAH_BAND; }
float wahD(vec2 uv) { return uv.x + (uv.y - 0.5) * 0.22; }
float wahStripe(vec2 uv) {
  float a = uResolution.x / max(uResolution.y, 1.0);
  return step(0.5, fract((uv.x * a + uv.y) * 8.0));
}
float transitionMask(vec2 uv, float p) {
  float f = wahFront(p), d = wahD(uv);
  if (d < f - WAH_BAND) return 1.0;
  if (d > f) return 0.0;
  return wahStripe(uv);
}
vec3 transitionEdge(vec2 uv, float p, float m) {
  float f = wahFront(p), d = wahD(uv);
  float inBand = step(f - WAH_BAND, d) * step(d, f);
  float lip = smoothstep(0.012, 0.0, abs(d - f)) + smoothstep(0.012, 0.0, abs(d - (f - WAH_BAND)));
  vec3 orange = vec3(0.871, 0.223, 0.022);
  return inBand * (m * vec3(0.3, -0.15, -0.6) - (1.0 - m) * vec3(0.8)) + lip * orange;
}
`,
};

const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;
const SKY_FRAG = /* glsl */`
precision highp float;
uniform vec3 uZenith, uHorizon, uGround, uSun, uSunDir;
uniform float uTime;
varying vec3 vDir;
${NOISE_GLSL}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(-0.02, 0.6, h), 0.75));
  col = mix(uGround, col, smoothstep(-0.06, 0.0, h));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSun * (pow(sd, 900.0) * 3.0 + pow(sd, 40.0) * 0.35 + pow(sd, 6.0) * 0.12);
  vec2 cp = d.xz / (max(h, 0.0) + 0.14) * 0.42 + vec2(uTime * 0.0045, uTime * 0.0012);
  float c = fbm(cp * 1.6) * 0.75 + fbm3(cp * 4.1 + 7.0) * 0.25;
  float cover = smoothstep(0.5, 0.78, c) * smoothstep(0.015, 0.2, h) * (1.0 - smoothstep(0.75, 1.0, h));
  vec3 cloud = mix(uHorizon, vec3(1.0), 0.7 + 0.3 * smoothstep(0.55, 0.9, c));
  cloud = mix(cloud, uSun, pow(sd, 4.0) * 0.4);
  col = mix(col, cloud, cover * 0.85);
  gl_FragColor = vec4(col, 1.0);
}`;

const POINTS_VERT = /* glsl */`
attribute float aSize; attribute float aAlpha;
varying float vAlpha;
#include <fog_pars_vertex>
uniform float uScale;
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = aSize * uScale / max(-mvPosition.z, 0.5);
  vAlpha = aAlpha;
  #include <fog_vertex>
}`;
const POINTS_FRAG = /* glsl */`
uniform vec3 uColor;
varying float vAlpha;
#include <fog_pars_fragment>
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(q)) * vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
  #include <fog_fragment>
}`;
const SPARK_VERT = /* glsl */`
attribute float aSize; attribute float aAlpha;
varying float vAlpha;
uniform float uScale;
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = max(1.5, aSize * uScale / max(-mvPosition.z, 0.5));
  vAlpha = aAlpha;
}`;
const SPARK_FRAG = /* glsl */`
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.95, 0.8), smoothstep(0.35, 0.0, d)), a);
}`;

const MOTES_VERT = /* glsl */`
attribute vec3 aBase; attribute float aPhase;
uniform float uTime; uniform float uScale; uniform vec3 uBox; uniform vec3 uOrigin;
varying float vAlpha;
void main() {
  vec3 p = aBase + vec3(uTime * 0.35 + sin(uTime * 0.21 + aPhase * 6.0) * 0.8, sin(uTime * 0.17 + aPhase * 9.0) * 0.6 + uTime * 0.05, cos(uTime * 0.13 + aPhase * 4.0) * 0.6);
  p = mod(p, uBox) - uBox * 0.5 + uOrigin;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (0.025 + aPhase * 0.05) * uScale / max(-mv.z, 0.5);
  vAlpha = (0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * 1.3 + aPhase * 30.0))) * smoothstep(40.0, 6.0, -mv.z);
}`;
const MOTES_FRAG = /* glsl */`
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vAlpha * 0.55;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const inWin = (t, a, b) => t >= a && t < b;
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const WALK_SPEED = 1.3; // ground speed (m/s) the Walk clip is authored for, roughly

export default function createWorld(ctx) {
  const { THREE } = ctx;
  const renderer = ctx.renderer;
  const mobile = ctx.isMobile;
  const q = ctx.quality;
  const C = (hex) => new THREE.Color(hex);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 1200);
  const HORIZON = '#efe2cc';
  scene.fog = new THREE.Fog(C(HORIZON), 60, 430);
  const uniforms = { uTime: { value: 0 }, uWind: { value: 1 } };
  const lookAt = new THREE.Vector3();
  const st = { camY: GROUND_EYE, ready: false, aspect: 1.6, yaw: null };
  // Reduced motion shows one still frame (the stage holds t at 4): shift it to a busy moment.
  const T_OFF = ctx.reducedMotion ? 17.5 : 0;

  const hemi = new THREE.HemisphereLight(C('#dcefff'), C('#cfae84'), 2.2);
  const sun = new THREE.DirectionalLight(C('#fff0d4'), 2.5);
  sun.position.set(60, 70, 55);
  scene.add(hemi, sun);

  const lambert = (o) => new THREE.MeshLambertMaterial(o);
  const mats = {
    crane: lambert({ color: C('#f2b33b') }),
    concrete: lambert({ color: C('#d8d0c3') }),
    concreteDark: lambert({ color: C('#bfb5a6') }),
    steel: lambert({ color: C('#565b66') }),
    steelDark: lambert({ color: C('#3a3d45') }),
    cab: lambert({ color: C('#f6f2ea') }),
    glass: lambert({ color: C('#2f5872'), side: THREE.DoubleSide }),
    cable: lambert({ color: C('#2d2f35') }),
    hook: lambert({ color: C('#f08229') }),
    beam: lambert({ color: C('#b8542b') }),
    rust: lambert({ color: C('#7b4a2c') }),
    scaffold: lambert({ color: C('#a6adb3') }),
    helmet: lambert({ color: C('#f6c42c') }),
    paint: lambert({ color: C('#f4c21b') }),
    post: null, cone: null, coneBase: lambert({ color: C('#25252b') }),
    container: {},
  };

  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uZenith: { value: C('#86c3ea') }, uHorizon: { value: C(HORIZON) }, uGround: { value: C('#dcc7a3') },
      uSun: { value: C('#fff3d8') }, uSunDir: { value: new THREE.Vector3(0.62, 0.36, -0.7).normalize() }, uTime: uniforms.uTime,
    },
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  function facadeMaterial() {
    const m = lambert({ color: C('#ddd4c6') });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
varying vec3 vWPos;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 wp4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wp4 = instanceMatrix * wp4;
#endif
vWPos = (modelMatrix * wp4).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vWPos;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
float wr = step(0.42, fract(vWPos.y / 3.3)) * step(0.5, fract((vWPos.x + vWPos.z) / 2.8));
float floorLine = 1.0 - step(0.93, fract(vWPos.y / 3.3)) * 0.08;
diffuseColor.rgb *= mix(1.0, 0.86, wr) * floorLine;`);
    };
    m.customProgramCacheKey = () => 'wah-facade';
    return m;
  }

  const site = buildSite(THREE);
  const CYCLE = site.T;
  const L = SITE.landing, W = SITE.weld;
  const ARC = { x: W.x + 0.13, y: 0.93, z: W.z + 0.25 }; // where the welding arc sits on the beam
  let crane, slingGroup, flock, puffs, sparks, weldGlow, motes, tapes, building, loader, truck;
  const lifts = [];        // forklift A, forklift B
  const truckPallets = []; // pool of 4 (two cycles x two pallets)
  const yardPallets = [];  // B's two pallets
  const people = [];       // { actor, job(t, tau) -> { x, z, y?, heading, clip, speed? } }
  const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), hookW = new THREE.Vector3();
  const pose = {};

  async function init() {
    const R = T.rng(42);
    let tapeFont = 'Impact, "Arial Black", sans-serif';
    try {
      await document.fonts?.load('800 34px "Big Shoulders Stencil Display"');
      if (document.fonts?.check('800 34px "Big Shoulders Stencil Display"')) tapeFont = '"Big Shoulders Stencil Display", Impact, sans-serif';
    } catch { /* fallback font */ }

    const tex = {
      dirt: T.dirtTexture(THREE, renderer),
      tape: T.tapeTexture(THREE, renderer, { font: tapeFont }),
      cone: T.coneTexture(THREE, renderer),
      post: T.stripeTexture(THREE, renderer, '#f5c21b', '#1d1d22', 8),
      wood: T.woodTexture(THREE, renderer),
      net: T.netTexture(THREE, renderer),
      glow: T.radialTexture(THREE, renderer, 'rgba(255,200,120,1)', 'rgba(255,160,40,0)', 128, 'rgba(255,170,60,0.55)'),
      shadow: T.radialTexture(THREE, renderer, 'rgba(70,50,30,0.55)', 'rgba(70,50,30,0)', 128, 'rgba(70,50,30,0.38)'),
      blue: T.radialTexture(THREE, renderer, 'rgba(90,170,255,1)', 'rgba(40,120,255,0)', 128, 'rgba(60,150,255,0.6)'),
      weld: T.radialTexture(THREE, renderer, 'rgba(235,245,255,1)', 'rgba(140,190,255,0)', 128, 'rgba(180,215,255,0.55)'),
      window: T.windowTexture(THREE, renderer),
    };
    mats.cone = lambert({ map: tex.cone });
    mats.post = lambert({ map: tex.post });
    mats.wood = lambert({ map: tex.wood });
    mats.net = new THREE.MeshLambertMaterial({ map: tex.net, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    mats.cladding = lambert({ map: T.corrugatedTexture(THREE, renderer, '#c9ccc8'), side: THREE.DoubleSide });
    for (const [k, hex] of Object.entries({ red: '#b8452e', orange: '#d9822b', blue: '#3e6c9e', teal: '#3b7f78' })) {
      mats.container[k] = lambert({ map: T.corrugatedTexture(THREE, renderer, hex) });
    }
    const shadowMat = new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false });
    const blob = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = 1; return m; };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // ---- ground and painted bays (truck bay, crane landing, the two yard spots)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), lambert({ map: tex.dirt }));
    tex.dirt.repeat.set(1400 / 7, 1400 / 7);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const lines = [];
    const frame = (x0, z0, x1, z1) => lines.push([(x0 + x1) / 2, 0.012, z0, x1 - x0, 0.01, 0.1], [(x0 + x1) / 2, 0.012, z1, x1 - x0, 0.01, 0.1], [x0, 0.012, (z0 + z1) / 2, 0.1, 0.01, z1 - z0], [x1, 0.012, (z0 + z1) / 2, 0.1, 0.01, z1 - z0]);
    frame(-2.2, -17.6, 8.2, -14.4);
    frame(L.x - 1.05, L.z - 1.05, L.x + 1.05, L.z + 1.05);
    lines.push([L.x, 0.013, L.z, 1.5, 0.01, 0.08, Math.PI / 4], [L.x, 0.013, L.z, 1.5, 0.01, 0.08, -Math.PI / 4]);
    for (const s of SITE.yard) frame(s.x - 0.75, s.z - 0.85, s.x + 0.75, s.z + 0.85);
    scene.add(boxes(THREE, lines, mats.paint));

    // ---- distant skyline + cranes, softened by the haze
    const skyline = [];
    for (let i = 0; i < (mobile ? 26 : 44); i++) {
      const x = -260 + R() * 520, z = -150 - R() * 120, w = 10 + R() * 26, h = 8 + R() * R() * 48, d = 10 + R() * 20;
      skyline.push([x, h / 2, z, w, h, d, R() * 0.3]);
    }
    scene.add(boxes(THREE, skyline, facadeMaterial()));
    for (const [x, z, h, j, ry] of [[-120, -200, 58, 40, 0.5], [95, -230, 64, 46, 2.4], [180, -170, 46, 30, 1.2]]) {
      const c = simpleCrane(THREE, { height: h, jib: j, mats: { crane: lambert({ color: C('#d9c79e') }) } });
      c.position.set(x, 0, z); c.rotation.y = ry; scene.add(c);
    }

    // ---- the tower crane: carries each pallet from the landing to the top floor
    crane = buildCrane(THREE, { height: SITE.craneH, jib: SITE.jib, counter: 13, mats, withLoad: false });
    crane.root.position.set(SITE.mast.x, 0, SITE.mast.z);
    scene.add(crane.root);
    const dropTop = -SLING + STACK_H;
    slingGroup = beams(THREE, [[V(0, -1.35, 0), V(-0.56, dropTop, -0.46), 0.025], [V(0, -1.35, 0), V(0.56, dropTop, -0.46), 0.025], [V(0, -1.35, 0), V(-0.56, dropTop, 0.46), 0.025], [V(0, -1.35, 0), V(0.56, dropTop, 0.46), 0.025]], 0.025, mats.cable);
    slingGroup.rotation.y = Math.PI / 2 - site.ang.thL; // match the pallet's yaw under the hook
    crane.hook.add(slingGroup);

    // ---- buildings under construction
    building = buildFrameBuilding(THREE, { floors: 6, fh: 3.3, w: 24, d: 14, mats, r: R });
    building.position.set(40, 0, -58);
    building.rotation.y = -0.38;
    scene.add(building);
    const warehouse = buildWarehouse(THREE, { mats });
    warehouse.position.set(-40, 0, -34);
    warehouse.rotation.y = 0.55;
    scene.add(warehouse);

    // ---- yard: containers, site office, the steel frame being welded, the cordoned work zone
    scene.add(buildContainers(THREE, [
      [31, 0, -19, -0.25, 'red'], [32.6, 0, -21.6, -0.25, 'blue'], [31.9, 2.59, -20.3, -0.25, 'orange'],
      [34, 0, -33, 0.1, 'teal'], [-33, 0, -26, 0.5, 'orange'],
    ], mats));
    const office = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.7, 2.6), [lambert({ map: tex.window }), lambert({ map: tex.window }), mats.cab, mats.cab, lambert({ map: tex.window }), lambert({ map: tex.window })]);
    tex.window.wrapS = THREE.RepeatWrapping; tex.window.repeat.set(3, 1);
    office.position.set(30, 1.45, -12);
    office.rotation.y = -0.5;
    scene.add(office);
    // a steel beam on two trestles with a cross piece being welded on, and the beam stack
    scene.add(boxes(THREE, [
      [W.x, 0.82, W.z, 0.22, 0.3, 4.2], [W.x - 0.62, 0.8, W.z + 0.25, 1.0, 0.24, 0.16],
      [-17, 0.15, -24, 7, 0.3, 0.3, 0.2], [-17, 0.45, -24, 7, 0.3, 0.3, 0.22], [-16.9, 0.15, -23.4, 7, 0.3, 0.3, 0.19],
    ], mats.beam));
    const legs = [];
    for (const dz of [-1.5, 1.5]) for (const sx of [-1, 1]) legs.push([V(W.x, 0.66, W.z + dz), V(W.x + sx * 0.42, 0, W.z + dz), 0.05]);
    for (const dz of [-1.5, 1.5]) legs.push([V(W.x - 0.3, 0.66, W.z + dz), V(W.x + 0.3, 0.66, W.z + dz), 0.06]);
    scene.add(beams(THREE, legs, 0.05, mats.steelDark));
    const pit = new THREE.Mesh(new THREE.BoxGeometry(4, 0.05, 2.4), lambert({ color: C('#5a4634') }));
    pit.position.set(23, 0.02, -21.5);
    scene.add(pit);
    const mound = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.1, 14), lambert({ map: tex.dirt, color: C('#c9a77c') }));
    mound.position.set(25.6, 0.5, -23.2); mound.scale.z = 0.7;
    scene.add(mound);
    const flood = new THREE.Group();
    flood.add(beams(THREE, [[V(0, 0, 0.6), V(0, 4.2, 0), 0.07], [V(-0.55, 0, -0.35), V(0, 4.2, 0), 0.07], [V(0.55, 0, -0.35), V(0, 4.2, 0), 0.07], [V(-0.9, 4.25, 0), V(0.9, 4.25, 0), 0.08]], 0.07, mats.helmet));
    flood.add(boxes(THREE, [[-0.75, 4.55, 0.05, 0.7, 0.55, 0.32], [0.75, 4.55, 0.05, 0.7, 0.55, 0.32]], mats.helmet));
    flood.position.set(28.5, 0, -18.2);
    flood.rotation.y = -0.35;
    scene.add(flood);

    // ---- cones: truck bay ends, beside the landing, the yard, a loose row out front
    scene.add(buildCones(THREE, [
      [-2.6, -17.9], [8.7, -13.9], [-3.4, -8.2], [-3.7, -10.6], [9.2, -0.4], [14.9, -7.8], [W.x + 1.4, W.z - 2.3],
      [-13, 7.2, 0.4], [-8.6, 7.6, 1.2], [-4.2, 7.3, 2.1], [16.5, 7.4, 0.7], [20.8, 7.1, 1.9],
    ], mats));

    // ---- caution tape: the front line, the work zone, two loose ends
    const postsList = [[-23, 9.6], [-14, 10.2], [-5.4, 9.9], [5.4, 10.3], [14, 9.8], [24, 10.1],
      [19, -19], [27, -19], [27, -24], [19, -24]];
    scene.add(buildPosts(THREE, postsList, mats));
    const H = 0.95;
    const runs = [];
    for (let i = 0; i < 5; i++) runs.push({ a: [postsList[i][0], H, postsList[i][1]], b: [postsList[i + 1][0], H, postsList[i + 1][1]], sag: 0.16 });
    const zone = postsList.slice(6);
    for (let i = 0; i < 4; i++) runs.push({ a: [zone[i][0], H, zone[i][1]], b: [zone[(i + 1) % 4][0], H, zone[(i + 1) % 4][1]], sag: 0.1, phase: 3 });
    runs.push({ a: [24, H, 10.1], b: [26.6, 0.35, 12.6], loose: true, sag: 0.4, phase: 1.3 });
    runs.push({ a: [-23, H, 9.6], b: [-25.2, 0.3, 7.9], loose: true, sag: 0.4, phase: 2.2 });
    tapes = buildTapes(THREE, runs, tapeMaterial(THREE, tex.tape, uniforms));
    scene.add(tapes);

    // a mesh fence with a DANGER sign along the left of the yard, and a wheel loader at work
    mats.fence = new THREE.MeshLambertMaterial({ map: T.fenceTexture(THREE, renderer), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    mats.fence.map.wrapS = THREE.RepeatWrapping; mats.fence.map.repeat.set(7, 1);
    scene.add(buildFence(THREE, { from: [-34, -13], to: [-12, -11], panels: 7, mats, sign: lambert({ map: T.signTexture(THREE, renderer, tapeFont) }) }));
    loader = buildLoader(THREE, mats);
    loader.position.set(-22, 0, -38); loader.rotation.y = 0.9;
    scene.add(loader);

    // ---- machines: two forklifts, a flatbed truck, pallets
    for (const [i, color] of [[0, '#f2b33b'], [1, '#f08229']]) {
      const f = buildForklift(THREE, mats, { body: color });
      f.group.add(blob(1.9, 3.6));
      const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: C('#ffb347'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      beacon.position.set(0.32, 2.3, -0.58);
      f.group.add(beacon);
      const spot = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex.blue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
      spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.03, -4.0);
      f.group.add(spot);
      scene.add(f.group);
      lifts.push({ f, route: i === 0 ? () => site.A : (c) => site.B[site.par(c)], beacon, spot, phase: i * 0.31 });
    }
    const tr = buildTruck(THREE, mats);
    tr.group.add(blob(9.4, 3.2));
    tr.group.position.set(SITE.bayX, 0, SITE.truckZ);
    scene.add(tr.group);
    truck = tr;
    const kit = makePalletKit(THREE, renderer, mats);
    for (let i = 0; i < 4; i++) { const p = kit.make(); p.visible = false; scene.add(p); truckPallets.push(p); }
    for (let i = 0; i < 2; i++) { const p = kit.make(); p.userData.setLoad(i === 0 ? 1 : 2); scene.add(p); yardPallets.push(p); }

    // ---- dust behind the wheels (analytic, so a still frame is well defined)
    const PER = mobile ? 12 : 22;
    const nPuff = PER * 3;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nPuff * 3), 3));
    pg.setAttribute('aSize', new THREE.Float32BufferAttribute(new Float32Array(nPuff), 1));
    pg.setAttribute('aAlpha', new THREE.Float32BufferAttribute(new Float32Array(nPuff), 1));
    puffs = new THREE.Points(pg, new THREE.ShaderMaterial({
      vertexShader: POINTS_VERT, fragmentShader: POINTS_FRAG, transparent: true, depthWrite: false, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: C('#d9c4a1') }, uScale: { value: 300 } }]),
    }));
    puffs.frustumCulled = false;
    puffs.userData.per = PER;
    scene.add(puffs);

    // ---- welding sparks + arc glow at the steel column
    const NS = mobile ? 24 : 48;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3));
    sg.setAttribute('aSize', new THREE.Float32BufferAttribute(new Float32Array(NS), 1));
    sg.setAttribute('aAlpha', new THREE.Float32BufferAttribute(new Float32Array(NS), 1));
    sparks = new THREE.Points(sg, new THREE.ShaderMaterial({
      vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 300 } },
    }));
    sparks.frustumCulled = false;
    scene.add(sparks);
    weldGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.weld, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    weldGlow.position.set(ARC.x + 0.05, ARC.y, ARC.z);
    weldGlow.scale.setScalar(0.8);
    scene.add(weldGlow);

    // ---- sunlit dust motes around the camera
    const nM = Math.round((mobile ? 150 : 520) * Math.max(0.5, q));
    const base = new Float32Array(nM * 3), phase = new Float32Array(nM);
    for (let i = 0; i < nM; i++) { base[i * 3] = R() * 40; base[i * 3 + 1] = R() * 16; base[i * 3 + 2] = R() * 34; phase[i] = R(); }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nM * 3), 3));
    mg.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 3));
    mg.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    motes = new THREE.Points(mg, new THREE.ShaderMaterial({
      vertexShader: MOTES_VERT, fragmentShader: MOTES_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: uniforms.uTime, uScale: { value: 300 }, uBox: { value: new THREE.Vector3(40, 16, 34) }, uOrigin: { value: new THREE.Vector3(0, 6, -2) }, uColor: { value: C('#fff1d2') } },
    }));
    motes.frustumCulled = false;
    scene.add(motes);

    // ---- birds
    flock = buildBirds(THREE, mobile ? 4 : 7, lambert({ color: C('#4d4a52'), side: THREE.DoubleSide }));
    scene.add(flock.group);

    // ---- people (skinned workers with jobs)
    try {
      const wk = await loadWorkerKit(ctx);
      setupPeople(wk, blob);
      if (import.meta.env?.DEV) window.__wah = { scene, people, kit: wk, site, camera };
    } catch (e) { console.warn('[work-at-heights] workers unavailable', e); }

    st.ready = true;
  }

  // ---------------------------------------------------------------- workers and their jobs
  function setupPeople(kit, blob) {
    let n = 0;
    const add = (opts, job, parent = scene, shadow = true) => {
      const a = makeWorker(kit, { helmet: HELMETS[n % HELMETS.length], vest: VESTS[(n * 3 + 1) % VESTS.length], scale: 0.96 + hash(n) * 0.08, seed: n, ...opts });
      if (shadow) a.root.add(blob(0.9, 0.9));
      parent.add(a.root);
      people.push({ actor: a, job });
      n++;
      return a;
    };
    const A = site.A;
    const walk = (a, b, x, dur) => ({ x: a.x + (b.x - a.x) * x, z: a.z + (b.z - a.z) * x, heading: faceTo(a.x, a.z, b.x, b.z), clip: 'Walk', speed: Math.hypot(b.x - a.x, b.z - a.z) / dur });

    // banksman at the truck bay: waves the truck in, guides forklift A out, waves the truck off
    add({}, (t, tau) => {
      let clip = 'Idle_Neutral';
      if (inWin(tau, 1.2, site.truckIn)) clip = 'Wave';
      for (const k of [0, 1]) { const p = A.ev('pickA', k).t; if (inWin(tau, p + 0.2, p + 5.2)) clip = 'Wave'; }
      if (inWin(tau, site.truckOut - 0.4, site.truckOut + 3.2)) clip = 'Wave';
      return { x: -2.2, z: -13.2, heading: faceTo(-2.2, -13.2, 1.8, -12.4), clip };
    });

    // riggers: walk out as the hook comes down, hook the pallet on, step back, signal the lift
    const rigger = (S, P, signal) => (t, tau) => {
      let u = Infinity;
      for (const l of site.lift) { let d = tau - l; if (d < 0) d += CYCLE; u = Math.min(u, d); }
      const faceP = faceTo(P.x, P.z, L.x, L.z), faceS = faceTo(S.x, S.z, L.x, L.z);
      // (the crane holds the hook low until 7.4 s, so they are back and clear before the load lifts)
      if (inWin(u, 0.2, 2.8)) return walk(S, P, (u - 0.2) / 2.6, 2.6);
      if (inWin(u, 2.8, 3.2)) return { x: P.x, z: P.z, heading: faceP, clip: signal ? 'Wave' : 'Idle' };
      if (inWin(u, 3.2, 4.6)) return { x: P.x, z: P.z, heading: faceP, clip: 'Interact' };
      if (inWin(u, 4.6, 7.2)) return walk(P, S, (u - 4.6) / 2.6, 2.6);
      if (signal && inWin(u, 7.2, 11.6)) return { x: S.x, z: S.z, heading: faceS, clip: 'Wave' };
      return { x: S.x, z: S.z, heading: faceS, clip: 'Idle_Neutral' };
    };
    // (they wait off to the side by the truck's tail, clear of the forklift's lane and the lift)
    add({ helmet: '#f4f2ea' }, rigger({ x: -3.6, z: -12.9 }, { x: L.x - 0.95, z: L.z + 0.4 }, true));
    if (!mobile) add({}, rigger({ x: -3.4, z: -14.3 }, { x: L.x - 0.9, z: L.z - 0.6 }, false));

    // the welder at the steel column
    add({ helmet: '#3a3d45' }, (t) => ({ x: W.x + 0.6, z: W.z + 0.25, heading: -Math.PI / 2, clip: (((t % 8) + 8) % 8) < 4.4 ? 'Interact' : 'Idle' }));

    if (!mobile) {
      // the supervisor checking a tablet by the work zone
      add({ tablet: true, helmet: '#f4f2ea', vest: '#c9f03a' }, (t) => ({ x: 18.3, z: -17.4, heading: faceTo(18.3, -17.4, 23, -21.5), clip: (((t % 14) + 14) % 14) < 9 ? 'Interact' : 'Idle_Neutral' }));
    }
    if (!mobile && q > 0.5) {
      // someone crossing the yard and back
      const w = new Route(THREE, { x: -1.6, z: 0.6, heading: Math.PI / 2, fork: 0 });
      w.wait(3.0);
      w.go([[3.2, 1.1], [8.0, 0.9]], { vmax: WALK_SPEED, acc: 2.6, lead: 0 });
      w.wait(6.0);
      w.go([[4.0, 0.4], [-1.6, 0.6]], { vmax: WALK_SPEED, acc: 2.6, lead: 0 });
      const wT = w.t;
      add({}, (t) => {
        const lt = ((t % wT) + wT) % wT;
        const p = w.poseAt(lt, pose);
        const moving = Math.abs(p.speed) > 0.15;
        const atEnd = Math.hypot(p.x - 8.0, p.z - 0.9) < 0.3;
        const heading = atEnd && !moving ? faceTo(p.x, p.z, SITE.yard[0].x, SITE.yard[0].z) : p.heading; // checks the stacks
        return { x: p.x, z: p.z, heading, clip: moving ? 'Walk' : atEnd ? 'Interact' : 'Idle_Neutral', speed: Math.abs(p.speed) };
      });
      // someone walking the scaffold, in the building's own coordinates
      const s = new Route(THREE, { x: -6, z: 8.3, heading: Math.PI / 2, fork: 0 });
      s.go([[5.0, 8.3]], { vmax: 1.1, acc: 2, lead: 0 }); s.wait(3.5);
      s.go([[-6, 8.3]], { vmax: 1.1, acc: 2, lead: 0 }); s.wait(3.5);
      const sT = s.t;
      add({ vest: '#b8e02c' }, (t) => {
        const p = s.poseAt(((t % sT) + sT) % sT, pose);
        const moving = Math.abs(p.speed) > 0.1;
        return { x: p.x, z: p.z, y: 6.07, heading: moving ? p.heading : Math.PI, clip: moving ? 'Walk' : 'Interact', speed: Math.abs(p.speed) }; // works facing the wall
      }, building, false);
    }
    // drivers, seated in the forklifts
    for (const l of lifts) {
      const d = add({ scale: 0.92 }, () => ({ clip: 'Idle_Neutral', fixed: true }), l.f.group, false);
      d.root.position.set(0, 0.18, -0.4);
    }
  }

  function place(obj, x, y, z, yaw) { obj.position.set(x, y, z); obj.rotation.set(0, yaw, 0); obj.visible = true; }

  function update(tIn, dt, input) {
    const t = tIn + T_OFF;
    uniforms.uTime.value = t;
    uniforms.uWind.value = 1 + 0.45 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.71);

    // ---- camera: parallax, idle drift, and the climb on case pages
    const climbing = document.documentElement.dataset.page === 'case';
    const p = climbing ? input.scroll.progress : 0;
    const targetY = altitudeFor(p);
    st.camY = dt ? st.camY + (targetY - st.camY) * (1 - Math.exp(-dt * 3.5)) : targetY;
    const px = input.pointer.sx - 0.5, py = input.pointer.sy - 0.5;
    const climb = st.camY - GROUND_EYE;
    // the home reel's gap between the project list and the card sits further right than the case
    // hero's, so the view turns a little left there (eased, so entering the case page pans)
    // (portrait screens: a little too, so the crane cable clears the title)
    const yawTo = st.aspect < 1.25 ? -4.6 : climbing ? 0 : -4.2;
    st.yaw = dt && st.yaw !== null ? st.yaw + (yawTo - st.yaw) * (1 - Math.exp(-dt * 2.2)) : yawTo;
    camera.position.set(px * 1.7 + Math.sin(t * 0.07) * 0.6, st.camY + Math.sin(t * 0.11) * 0.12 - py * 0.45, 17 + Math.min(1, climb / 32) * 9);
    lookAt.set(px * 0.9 + st.yaw, 6.6 + climb * 0.3 - Math.min(1, climb / 32) * 4.5, -40);
    camera.lookAt(lookAt);
    sky.position.copy(camera.position);
    if (!st.ready) return;
    motes.material.uniforms.uOrigin.value.set(camera.position.x, camera.position.y + 2, camera.position.z - 14);

    const c = site.cyc(t), tau = t - c * CYCLE;

    // ---- crane
    const cs = site.craneAt(t);
    crane.slew.rotation.y = cs.th;
    crane.trolley.position.set(cs.r, 0.55, 0);
    const amp = 0.05 * cs.sway; // the load hangs straight under a slowly swinging cable
    const hookLocalY = cs.h - SITE.craneH;
    const Lc = Math.max(1, -hookLocalY);
    const hx = cs.r + amp * Math.sin(t * 1.25) * Lc * 0.15, hz = amp * 0.6 * Math.sin(t * 0.9 + 1) * Lc * 0.15;
    crane.hook.position.set(hx, hookLocalY, hz);
    const top = tmpV.set(cs.r, 0.33, 0), bot = tmpW.set(hx, hookLocalY, hz);
    crane.cable.position.addVectors(top, bot).multiplyScalar(0.5);
    crane.cable.scale.set(1, top.distanceTo(bot), 1);
    crane.cable.quaternion.setFromUnitVectors(UP, bot.sub(top).normalize());
    slingGroup.visible = cs.carrying;
    crane.root.updateMatrixWorld(true);
    crane.hook.getWorldPosition(hookW);

    // ---- truck
    const ts = site.truckAt(t);
    truck.group.visible = ts.present;
    truck.group.position.x = ts.x;
    truck.group.position.y = Math.abs(ts.speed) > 0.2 ? Math.abs(Math.sin(t * 13)) * 0.012 : 0;
    for (const w of truck.wheels) w.rotation.z = -ts.dist / 0.5;
    const braking = ts.present && ts.speed < -0.05 && ts.speed > -2.6; // easing into the bay
    truck.brake.color.setRGB(braking ? 1 : 0.36, 0.12, 0.12);

    // ---- forklifts
    for (const l of lifts) {
      const fp = l.route(c).poseAt(tau, pose);
      l.f.group.position.set(fp.x, Math.abs(fp.speed) > 0.3 ? Math.abs(Math.sin(t * 11 + l.phase)) * 0.01 : 0, fp.z);
      l.f.group.rotation.y = fp.heading;
      poseForklift(l.f, { fork: fp.fork, dist: fp.dist, steer: fp.steer || 0 });
      const rate = fp.reversing ? 2.4 : 1.5;
      const k = Math.pow(0.5 + 0.5 * Math.sin((t + l.phase) * Math.PI * 2 * rate), 3);
      l.beacon.material.opacity = 0.15 + 0.6 * k;
      l.beacon.scale.setScalar(0.35 + 0.45 * k);
      l.f.beaconBulb.material.color.setRGB(1, 0.42 + 0.3 * k, 0.05 + 0.1 * k);
      l.f.revMat.color.setRGB(fp.reversing ? 1 : 0.36, fp.reversing ? 1 : 0.36, fp.reversing ? 0.96 : 0.36);
      l.spot.visible = fp.reversing;
    }

    // ---- truck pallets: wherever the choreography says each one is
    for (const o of truckPallets) o.visible = false;
    for (const cb of [c - 1, c]) for (const k of [0, 1]) {
      const s = site.palletAt(cb, k, t);
      if (s.at === 'none') continue;
      const obj = truckPallets[(((cb % 2) + 2) % 2) * 2 + k];
      obj.userData.setLoad(Math.floor(hash(cb * 2 + k + 0.5) * 5));
      if (s.at === 'truck') {
        if (ts.present) place(obj, ts.x - SITE.bayX + SITE.bed[k].x, TRUCK.bedTop, SITE.bed[k].z, Math.PI / 2);
      } else if (s.at === 'fork') {
        const fp = s.route.poseAt(s.local, pose);
        place(obj, fp.x + Math.sin(fp.heading) * FORK_CENTER, fp.fork - PALLET_DROP, fp.z + Math.cos(fp.heading) * FORK_CENTER, fp.heading - Math.PI / 2);
      } else if (s.at === 'landing') {
        place(obj, L.x, 0, L.z, Math.PI / 2);
      } else if (s.at === 'hook') {
        place(obj, hookW.x, hookW.y - SLING, hookW.z, Math.PI / 2 + (cs.th - site.ang.thL));
      } else if (s.at === 'roof') {
        place(obj, SITE.roof.x, SITE.roof.y, SITE.roof.z, Math.PI / 2 + (site.ang.thD - site.ang.thL));
      }
    }
    // ---- B's yard pallets
    for (let id = 0; id < 2; id++) {
      const s = site.yardPalletAt(id, t);
      if (s.at === 'spot') { const y = SITE.yard[s.spot]; place(yardPallets[id], y.x, s.level * STACK_H, y.z, Math.PI / 2); }
      else {
        const fp = s.route.poseAt(s.local, pose);
        place(yardPallets[id], fp.x + Math.sin(fp.heading) * FORK_CENTER, fp.fork - PALLET_DROP, fp.z + Math.cos(fp.heading) * FORK_CENTER, fp.heading - Math.PI / 2);
      }
    }

    // ---- dust behind both forklifts and the truck (each puff born at a time we can compute)
    if (puffs) {
      const P = 1.25, per = puffs.userData.per;
      const pos = puffs.geometry.attributes.position.array, sz = puffs.geometry.attributes.aSize.array, al = puffs.geometry.attributes.aAlpha.array;
      let k = 0;
      for (let src = 0; src < 3; src++) {
        for (let i = 0; i < per; i++, k++) {
          const o = (i / per) * P + src * 0.31;
          const age = ((t + o) % P + P) % P;
          const cy = Math.floor((t + o) / P);
          const tb = t - age;
          const cbirth = site.cyc(tb), taub = tb - cbirth * CYCLE;
          let x, z, yaw, speed, back, half;
          if (src < 2) {
            const fp = lifts[src].route(cbirth).poseAt(taub, pose);
            x = fp.x; z = fp.z; yaw = fp.heading; speed = Math.abs(fp.speed); back = -0.8; half = 0.45;
          } else {
            const tb2 = site.truckAt(tb);
            x = tb2.x; z = SITE.truckZ; yaw = Math.PI / 2; speed = tb2.present ? Math.abs(tb2.speed) : 0; back = -2.2; half = 1.0;
          }
          const side = (i % 2 ? 1 : -1) * half;
          const jx = (hash(cy * 13.1 + i + src * 7) - 0.5) * 0.4, jz = (hash(cy * 7.7 + i * 3.3 + src) - 0.5) * 0.4;
          const wx = Math.cos(yaw) * side + Math.sin(yaw) * back, wz = -Math.sin(yaw) * side + Math.cos(yaw) * back;
          pos[k * 3] = x + wx + jx + age * 0.6;
          pos[k * 3 + 1] = 0.16 + age * 0.4;
          pos[k * 3 + 2] = z + wz + jz;
          sz[k] = (src === 2 ? 0.9 : 0.5) + age * (src === 2 ? 2.6 : 1.7);
          al[k] = Math.pow(1 - age / P, 1.6) * 0.42 * smooth01((speed - 0.25) / 1.2);
        }
      }
      puffs.geometry.attributes.position.needsUpdate = true;
      puffs.geometry.attributes.aSize.needsUpdate = true;
      puffs.geometry.attributes.aAlpha.needsUpdate = true;
    }

    // ---- welding: sparks and a flickering arc while the welder works
    if (sparks) {
      const welding = (tb) => { const m = ((tb % 8) + 8) % 8; return m > 0.5 && m < 4.2; };
      const n = sparks.geometry.attributes.aAlpha.count, P = 0.6;
      const pos = sparks.geometry.attributes.position.array, sz = sparks.geometry.attributes.aSize.array, al = sparks.geometry.attributes.aAlpha.array;
      for (let i = 0; i < n; i++) {
        const o = (i / n) * P;
        const age = ((t + o) % P + P) % P, cy = Math.floor((t + o) / P), tb = t - age;
        const a = (hash(cy * 3.1 + i) - 0.5) * 2.8; // spray out from the column's face, mostly toward +x
        const sp = 0.8 + hash(cy * 5.7 + i * 1.3) * 2.0, up = 0.6 + hash(cy + i * 9.1) * 1.6;
        pos[i * 3] = ARC.x + Math.cos(a) * sp * age;
        pos[i * 3 + 1] = Math.max(0.03, ARC.y + up * age - 4.9 * age * age);
        pos[i * 3 + 2] = ARC.z + Math.sin(a) * sp * age;
        sz[i] = 0.07 + hash(i) * 0.06;
        al[i] = welding(tb) ? (1 - age / P) : 0;
      }
      sparks.geometry.attributes.position.needsUpdate = true;
      sparks.geometry.attributes.aSize.needsUpdate = true;
      sparks.geometry.attributes.aAlpha.needsUpdate = true;
      const on = welding(t);
      weldGlow.visible = on;
      weldGlow.material.opacity = 0.6 + 0.35 * Math.sin(t * 37.0) * Math.sin(t * 23.0);
    }

    // ---- people
    for (const pp of people) {
      const j = pp.job(t, tau);
      const a = pp.actor;
      if (!j.fixed) {
        a.root.position.set(j.x, j.y || 0, j.z);
        // people turn quickly but not instantly (a still frame just uses the target heading)
        if (dt && pp.h !== undefined) { const d = Math.atan2(Math.sin(j.heading - pp.h), Math.cos(j.heading - pp.h)); pp.h += d * (1 - Math.exp(-dt * 7)); }
        else pp.h = j.heading;
        a.root.rotation.y = pp.h;
      }
      const speed = j.clip === 'Walk' ? Math.max(0.5, (j.speed || WALK_SPEED) / WALK_SPEED) : 1;
      a.play(j.clip, { fade: dt ? 0.3 : 0, speed });
      a.update(dt);
    }

    // ---- the wheel loader works its bucket
    if (loader) {
      const lift = 0.5 + 0.5 * Math.sin(t * 0.35);
      loader.userData.arm.rotation.x = -0.15 - lift * 0.55;
      loader.userData.bucket.rotation.x = 0.25 + lift * 0.5;
    }

    // ---- birds wheeling high over the site
    if (flock) {
      flock.birds.forEach((b, i) => {
        const a = t * 0.045 + i * 0.09;
        b.position.set(Math.cos(a) * 70 + Math.sin(i * 2.1) * 6 - 10, 34 + Math.sin(t * 0.3 + i) * 2 + i * 0.8, -95 + Math.sin(a) * 30 + Math.cos(i * 1.7) * 6);
        b.rotation.y = -a + Math.PI;
        const flap = Math.sin(t * 7 + i * 1.3) * 0.6;
        b.userData.l.rotation.z = flap; b.userData.r.rotation.z = -flap;
        b.scale.setScalar(1.4);
      });
    }

    // dev only: window.__wahTop = true for a top-down view, window.__wahCam = [x, y, z, tx, ty, tz] to look around
    if (import.meta.env?.DEV) {
      if (window.__wahTop) { camera.position.set(5, 44, 1); camera.lookAt(5, 0, -6); }
      if (window.__wahCam) { const k = window.__wahCam; camera.position.set(k[0], k[1], k[2]); camera.lookAt(k[3], k[4], k[5]); }
    }
  }

  function resize(w, h, dpr = 1) {
    st.aspect = w / h;
    camera.aspect = w / h;
    camera.fov = st.aspect < 0.8 ? 64 : st.aspect < 1.25 ? 52 : 42;
    camera.updateProjectionMatrix();
    const scale = h * dpr * 0.9;
    if (puffs) puffs.material.uniforms.uScale.value = scale;
    if (motes) motes.material.uniforms.uScale.value = scale;
    if (sparks) sparks.material.uniforms.uScale.value = scale;
  }

  function render(target) {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const pp of people) pp.actor.mixer.stopAllAction();
    scene.traverse((o) => {
      if (o.isSkinnedMesh) o.skeleton?.dispose?.();
      o.geometry?.dispose?.();
      const m = o.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); });
    });
  }

  return { init, resize, update, render, dispose, toneMap: false, exposure: 1 };
}
