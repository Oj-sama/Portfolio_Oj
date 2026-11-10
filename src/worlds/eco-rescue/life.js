// Small life around the camp: a flock of birds crossing the dusk sky now and then (procedural
// flapping "M" silhouettes), and fireflies drifting over the grass, blinking slowly.
import { halfWidth, mulberry } from './land.js';

export function createLife(THREE, shared, { quality, isMobile }) {
  const group = new THREE.Group();
  const rnd = mulberry(77);

  // ---------------- birds ----------------
  const nBirds = isMobile ? 5 : 8;
  const VERTS = 12; // two wings x two segments x one triangle each
  const birdPos = new Float32Array(nBirds * VERTS * 3);
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.BufferAttribute(birdPos, 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: '#17131d', side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false, fog: false });
  const birds = new THREE.Mesh(birdGeo, birdMat);
  birds.frustumCulled = false;
  birds.renderOrder = -40;
  group.add(birds);
  const flock = { active: false, x: 0, y: 20, z: -72, dir: 1, speed: 7, next: 4, members: [] };
  for (let i = 0; i < nBirds; i++) flock.members.push({ k: 0, ph: rnd() * 6.28, rate: 5.2 + rnd() * 1.6, dy: 0, glide: rnd() * 6.28 });
  let camera = null;

  function launchFlock() {
    flock.active = true;
    flock.dir = Math.random() < 0.5 ? 1 : -1;
    flock.z = -60 - Math.random() * 25;
    flock.y = 17 + Math.random() * 7;
    flock.speed = 6.5 + Math.random() * 2;
    const hw = halfWidth(camera, camera.position.z - flock.z);
    flock.x = -flock.dir * (hw + 8);
    const n = 5 + Math.floor(Math.random() * (nBirds - 4));
    flock.members.forEach((m, i) => {
      m.on = i < n;
      const k = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      m.k = k;
      m.jx = (Math.random() - 0.5) * 0.8;
      m.jy = (Math.random() - 0.5) * 0.5;
    });
  }

  function writeBird(i, cx, cy, cz, span, flap, on) {
    const o = i * VERTS * 3;
    if (!on) { birdPos.fill(0, o, o + VERTS * 3); return; }
    const tipY = Math.sin(flap) * 0.55 * span, elbY = Math.sin(flap + 0.7) * 0.22 * span, th = 0.09 * span;
    const pts = [];
    for (const s of [-1, 1]) {
      const R = [cx, cy, cz], E = [cx + s * 0.45 * span, cy + elbY, cz], T = [cx + s * span, cy + tipY, cz];
      pts.push(...R, ...E, cx + s * 0.45 * span, cy + elbY - th, cz);
      pts.push(...E, ...T, cx + s * 0.45 * span, cy + elbY - th * 0.7, cz);
    }
    birdPos.set(pts, o);
  }

  // ---------------- fireflies ----------------
  const nFly = Math.round((isMobile ? 30 : 75) * Math.max(0.5, quality));
  const fSeeds = new Float32Array(nFly * 4);
  for (let i = 0; i < nFly; i++) fSeeds.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nFly * 3), 3));
  flyGeo.setAttribute('aSeed', new THREE.BufferAttribute(fSeeds, 4));
  const flyMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uScale: { value: 60 }, uSpanX: { value: 14 }, uColor: { value: new THREE.Color('#d6ff6a') } },
    vertexShader: /* glsl */`
      attribute vec4 aSeed;
      uniform float uTime, uScale, uSpanX, uNight;
      varying float vA;
      void main() {
        vec3 b = vec3((aSeed.x - 0.5) * 2.0 * uSpanX, mix(0.25, 1.6, aSeed.y), mix(-6.0, 7.5, aSeed.z));
        float t = uTime;
        b += vec3(sin(t * 0.31 * (0.7 + aSeed.w) + aSeed.x * 20.0) * 0.9,
                  sin(t * 0.53 * (0.6 + aSeed.z) + aSeed.y * 15.0) * 0.35,
                  cos(t * 0.27 * (0.8 + aSeed.y) + aSeed.w * 9.0) * 0.7);
        vec4 mv = viewMatrix * vec4(b, 1.0);
        gl_Position = projectionMatrix * mv;
        float blink = smoothstep(0.45, 1.0, sin(t * mix(0.5, 1.1, aSeed.w) + aSeed.x * 40.0));
        vA = blink * (0.45 + 0.55 * uNight);
        gl_PointSize = vA > 0.001 ? mix(0.8, 1.4, aSeed.y) * uScale / max(-mv.z, 1.0) : 0.0;
      }`,
    fragmentShader: /* glsl */`
      varying float vA; uniform vec3 uColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = a * a;
        gl_FragColor = vec4(uColor * a * vA * 1.4, 1.0);
      }`,
  });
  const fireflies = new THREE.Points(flyGeo, flyMat);
  fireflies.frustumCulled = false;
  fireflies.renderOrder = 23;
  group.add(fireflies);

  return {
    group,
    layout(cam, h, dpr) {
      camera = cam;
      flyMat.uniforms.uScale.value = 30 * dpr * (h / 900) * 2.2;
      flyMat.uniforms.uSpanX.value = halfWidth(cam, cam.position.z) * 1.1;
      if (!flock.active) flock.x = -halfWidth(cam, cam.position.z - flock.z) - 8;
    },
    /** Puts a flock in the sky right away (used for the still frame). */
    seed() { if (!camera) return; launchFlock(); flock.x = -flock.dir * 6; },
    update(t, dt) {
      if (!camera) return;
      if (!flock.active && dt > 0) {
        flock.next -= dt;
        if (flock.next <= 0) launchFlock();
      }
      if (flock.active) {
        flock.x += flock.dir * flock.speed * dt;
        const hw = halfWidth(camera, camera.position.z - flock.z);
        if ((flock.dir > 0 && flock.x > hw + 14) || (flock.dir < 0 && flock.x < -hw - 14)) {
          flock.active = false;
          flock.next = 14 + Math.random() * 18;
        }
      }
      flock.members.forEach((m, i) => {
        const on = flock.active && m.on;
        const k = Math.abs(m.k);
        const cx = flock.x - flock.dir * k * 2.4 + m.k * 0.3 + m.jx;
        const cy = flock.y - k * 0.9 + m.jy + Math.sin(t * 0.7 + m.ph) * 0.25;
        // flap, with an occasional glide
        const glide = Math.sin(t * 0.4 + m.glide) > 0.65;
        const flap = glide ? 0.5 : t * m.rate + m.ph;
        writeBird(i, cx, cy, flock.z + m.k * 0.6, 1.25, flap, on);
      });
      birdGeo.attributes.position.needsUpdate = true;
    },
  };
}
