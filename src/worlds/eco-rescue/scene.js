// Eco Rescue: night falls on a volcanic island. A big bonfire dances and throws sparks, herds
// walk past behind it and graze, birds cross the sky, fireflies blink in the grass, gusts roll
// through the pines, and every 20-40 s the volcano erupts. Scrolling a case page deepens dusk
// into night.
import { createSky } from './sky.js';
import { createLand, halfWidth } from './land.js';
import { createVolcano } from './volcano.js';
import { createFire } from './fire.js';
import { createFauna } from './fauna.js';
import { createLife } from './life.js';
import { gustEnvelope, gustAt } from './wind.js';

// Home-reel blend into this world: the old world burns away from the bottom on an ember edge.
export const crossfade = {
  mask: /* glsl */`
    float burnHeight(vec2 uv) {
      float n = fbm(uv * vec2(3.2, 2.2) + vec2(0.0, -uTime * 0.25));
      return uv.y + (n - 0.5) * 0.38;
    }
    float transitionMask(vec2 uv, float p) {
      float front = p * 1.48 - 0.24;
      float h = burnHeight(uv);
      return smoothstep(h - 0.015, h + 0.015, front);
    }
    vec3 transitionEdge(vec2 uv, float p, float m) {
      float front = p * 1.48 - 0.24;
      float d = front - burnHeight(uv);
      float q = (d - 0.012) / 0.017;
      float rim = exp(-q * q);
      vec3 col = vec3(1.0, 0.34, 0.05) * rim * 1.8 + vec3(1.0, 0.82, 0.45) * pow(rim, 5.0) * 1.1;
      vec2 g = uv * vec2(70.0, 42.0) + vec2(0.0, -uTime * 5.0);
      float sp = step(0.965, hash12(floor(g))) * smoothstep(0.45, 0.0, length(fract(g) - 0.5));
      col += vec3(1.0, 0.55, 0.15) * sp * smoothstep(0.2, 0.0, abs(d - 0.07)) * 1.6;
      return col;
    }
  `,
};

export default function createWorld(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 900);
  const target = new THREE.Vector3(0, 2.1, 0);
  const base = { x: 0, y: 1.9, z: 13 };
  camera.position.set(base.x, base.y, base.z);

  const shared = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uFirePos: { value: new THREE.Vector3(2.2, 0, 5.4) },
    uFireLight: { value: new THREE.Vector3(2.2, 0.9, 5.5) },
    uFireColor: { value: new THREE.Color('#ff7a2e') },
    uFireStrength: { value: 1 },
    uFog: { value: new THREE.Color('#2b2438') },
    uMoon: { value: new THREE.Color('#8fa3dc') },
    uWind: { value: new THREE.Vector2(0, 0) },
    uGust: { value: 0.3 },
    uFireGust: { value: 0 },
    uFlash: { value: 0 },
    uLavaBoost: { value: 0 },
    uAsh: { value: 0 },
  };
  scene.fog = new THREE.FogExp2(shared.uFog.value.clone(), 0.017);

  const opts = { quality: ctx.quality, isMobile: ctx.isMobile };
  const sky = createSky(THREE, shared);
  scene.add(sky.mesh);
  const land = createLand(THREE, shared, opts);
  scene.add(land.group);
  const volcano = createVolcano(THREE, shared, opts);
  scene.add(volcano.group);
  const fire = createFire(THREE, shared, opts);
  scene.add(fire.group);
  const fauna = createFauna(THREE, ctx, shared, opts);
  scene.add(fauna.group);
  const life = createLife(THREE, shared, opts);
  scene.add(life.group);

  const hemi = new THREE.HemisphereLight('#5d6ea8', '#22170e', 1.1);
  const moon = new THREE.DirectionalLight('#a9bbff', 1.25);
  moon.position.set(-25, 30, -40);
  scene.add(hemi, moon);

  let night = 0, windX = 0, ready = false, sinceEnter = 0, nextErupt = 8 + Math.random() * 5;
  let vh = 900, dprNow = 1;
  if (import.meta.env?.DEV) window.__eco = { scene, camera, fauna, land, fire, volcano, life, shared };

  function layout() {
    const portrait = camera.aspect < 1;
    camera.fov = portrait ? 50 : 38;
    camera.updateProjectionMatrix();
    const FZ = 5.4;
    const fd = base.z - FZ;
    const fx = portrait ? halfWidth(camera, fd) * 0.22 : Math.min(3.4, Math.max(1.2, halfWidth(camera, fd) * 0.46));
    shared.uFirePos.value.set(fx, 0, FZ);
    fire.group.position.set(fx, 0, FZ);
    const vx = volcano.layout(camera, vh, dprNow);
    land.layout(camera, shared.uFirePos.value, vx);
    life.layout(camera, vh, dprNow);
    fauna.layout(camera, new THREE.Vector3(-halfWidth(camera, base.z + 15) * (portrait ? 0.3 : 0.6), 0, -15));
  }

  const erupt = (big) => {
    volcano.erupt(shared.uTime.value, big);
    ctx.emit('eruption', { big });
  };

  // Shaders compile in the background (KHR_parallel_shader_compile) for the stage's linear target,
  // so entering this world doesn't freeze the frame, and nothing compiles mid-eruption.
  async function precompile(root) {
    const prev = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(ctx.stage.rtA);
      const p = renderer.compileAsync ? renderer.compileAsync(root, camera, scene) : (renderer.compile(root, camera, scene), null);
      renderer.setRenderTarget(prev);
      if (p) await p;
    } catch (e) { renderer.setRenderTarget(prev); }
  }
  // one hidden frame uploads buffers, textures and bone data before anyone is watching
  function warmUp() {
    const prev = renderer.getRenderTarget();
    try { renderer.setRenderTarget(ctx.stage.rtA); renderer.render(scene, camera); } catch (e) { /* the first frame does it */ }
    renderer.setRenderTarget(prev);
  }

  return {
    toneMap: false,
    exposure: 1,
    async init() {
      layout();
      // Show the world after at most ~1.2 s even on a slow connection; herds that load later walk in.
      const animals = fauna.load(camera, { late: () => ready }).then(() => layout()).catch(() => {});
      const shaders = precompile(scene);
      await Promise.race([animals, new Promise((r) => setTimeout(r, ctx.reducedMotion ? 4000 : 1200))]);
      await shaders;
      if (fauna.herds.length) await precompile(fauna.group);
      else animals.then(() => precompile(fauna.group)); // late herds wait off-screen meanwhile
      warmUp();
      if (ctx.reducedMotion) life.seed();
      ready = true;
    },
    resize(width, height, dpr) {
      vh = height; dprNow = dpr;
      camera.aspect = width / height;
      layout();
      fire.resize(height, dpr);
    },
    onEnter() { fauna.setActive(true); sinceEnter = 0; nextErupt = 8 + Math.random() * 5; },
    onLeave() { fauna.setActive(false); },
    event(name, data) {
      if (name === 'flyaway') fauna.flyaway();
      if (name === 'burst') fire.burst();
      if (name === 'erupt') erupt(!!data?.big);
    },
    update(t, dt, input) {
      shared.uTime.value = t;
      const p = input.pointer;
      const page = document.documentElement.dataset.page;
      const s = page === 'home' ? 0 : Math.min(1, Math.max(0, input.scroll.progress || 0));
      const k = dt ? 1 - Math.exp(-dt * 2) : 1;
      night += (Math.min(1, s * 1.25) * 0.85 - night) * k;
      shared.uNight.value = night;
      sky.uniforms.uNight.value = night;
      sky.uniforms.uTime.value = t;

      // wind: a slow breeze, the pointer's push, and gusts rolling through
      const gust = gustEnvelope(t);
      shared.uGust.value = gust;
      const push = Math.max(-1.6, Math.min(1.6, (p.active ? p.vx : 0) * 0.9));
      windX += (push + Math.sin(t * 0.37) * 0.22 - windX) * (dt ? 1 - Math.exp(-dt * 2.5) : 1);
      shared.uWind.value.set(windX, 0);
      shared.uFireGust.value = gustAt(shared.uFirePos.value.x, shared.uFirePos.value.z, t, gust);

      // the volcano: an eruption every 20-40 s while this world is on screen
      if (dt > 0 && ready) {
        sinceEnter += dt;
        if (sinceEnter >= nextErupt) {
          erupt(Math.random() < 0.28);
          nextErupt = sinceEnter + 20 + Math.random() * 20;
        }
      }
      const shake = volcano.update(t);
      const sx = shake ? (Math.sin(t * 37) * 0.6 + Math.sin(t * 23 + 1.3) * 0.4) * shake : 0;
      const sy = shake ? (Math.sin(t * 31 + 0.7) * 0.6 + Math.sin(t * 19 + 2.1) * 0.4) * shake : 0;

      // camera: pointer parallax, a slow breath, a gentle lift while reading, the rumble
      camera.position.set(
        base.x + (p.sx - 0.5) * 0.9 + sx,
        base.y + s * 0.55 + (0.5 - p.sy) * 0.3 + Math.sin(t * 0.17) * 0.05 + sy,
        base.z - s * 0.4,
      );
      target.set((p.sx - 0.5) * 0.3 + sx * 0.4, 2.1 + s * 1.5 + sy * 0.4, 0);
      camera.lookAt(target);
      sky.mesh.position.copy(camera.position);
      scene.fog.color.copy(shared.uFog.value).multiplyScalar(1 - night * 0.4);
      hemi.intensity = 1.1 - night * 0.35;
      moon.intensity = 1.25 - night * 0.3;

      land.update(t);
      fire.update(t, dt);
      life.update(t, dt);
      if (ready) fauna.update(t, dt, input);
    },
    render(rt) {
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
    },
    dispose() { fauna.dispose(); },
  };
}
