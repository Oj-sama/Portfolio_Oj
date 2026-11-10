// Shadow Links: a pitch-black ruin in drifting fog where a 4v1 match plays out behind the page.
// Bulbs swing and die on their wires, towers crack and collapse, watchers' eyes glow in far ruins,
// four Survivors fight around their Lantern while the Killer leaps between pillars, and the
// visitor's cursor is a Lantern too (it flickers faster as it nears the Killer; a click is a Burst).
import { createFog } from './fog.js';
import { createTowers } from './towers.js';
import { createBulbs, makeGlowTexture } from './bulbs.js';
import { createEyes } from './eyes.js';
import { createDust, createSparks } from './dust.js';
import { createFx } from './fx.js';
import { createBattle } from './battle.js';

// Home-reel crossfade: an iris of lantern light opens from the pointer while darkness
// swallows the old world around it.
const IRIS = /* glsl */`
float slR(float p) {
  vec2 c = uPointer;
  float asp = uResolution.x / uResolution.y;
  float far = length(vec2(max(c.x, 1.0 - c.x) * asp, max(c.y, 1.0 - c.y)));
  return mix(-0.08, far + 0.12, smoothstep(0.08, 1.0, p));
}
float slDist(vec2 uv) {
  float asp = uResolution.x / uResolution.y;
  vec2 d = vec2((uv.x - uPointer.x) * asp, uv.y - uPointer.y);
  return length(d);
}
float transitionMask(vec2 uv, float p) {
  float asp = uResolution.x / uResolution.y;
  vec2 d = vec2((uv.x - uPointer.x) * asp, uv.y - uPointer.y);
  float wob = (noise(vec2(atan(d.y, d.x) * 2.5, uTime * 1.3)) - 0.5) * 0.06;
  float r = slR(p);
  return 1.0 - smoothstep(r - 0.05, r + 0.015, length(d) + wob);
}
vec3 transitionEdge(vec2 uv, float p, float m) {
  float r = slR(p);
  float dist = slDist(uv);
  float flick = 0.86 + 0.14 * noise(vec2(uTime * 7.0, 3.0));
  float ring = exp(-pow((dist - r) * 24.0, 2.0)) * flick;
  float env = sin(clamp(p, 0.0, 1.0) * 3.14159);
  float dark = smoothstep(0.0, 0.42, p) * (1.0 - m);
  return vec3(1.0, 0.74, 0.38) * ring * env * 0.9 - vec3(0.95) * dark;
}
`;
export const crossfade = { mask: IRIS };
export const toneMap = true;

const GROUND_Y = -2.4;

export default function createWorld(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color('#06090c'), 0.042);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 140);
  camera.position.set(0, 0.25, 10);
  const look = new THREE.Vector3(0, 0, 0);

  const fog = createFog(ctx);
  scene.add(fog.backdrop, fog.haze);

  // The ground dissolves into the fog toward the horizon, so there's no hard line.
  const groundMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#0d0e11'), transparent: true, depthWrite: true });
  groundMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a *= 1.0 - smoothstep(13.0, 30.0, length(vViewPosition));');
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 80), groundMat);
  ground.renderOrder = -50;
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, GROUND_Y, -28);
  scene.add(ground);
  scene.add(new THREE.HemisphereLight(new THREE.Color('#1a2633'), new THREE.Color('#000000'), 0.12));

  const towers = createTowers(ctx, { groundY: GROUND_Y });
  scene.add(towers.mesh, towers.crack, towers.bellPivot);
  const crackLight = new THREE.PointLight(new THREE.Color('#ff7a2e'), 0, 10, 1.6);
  scene.add(crackLight);

  const bulbs = createBulbs(ctx, { topY: 3.95 });
  scene.add(bulbs.group);

  // Watchers: eyes in the far ruins (the Bell Tower's chamber, the Ward Arch, a far ruin, the spire)
  const eyes = createEyes(ctx, {
    spots: [
      { x: 4.6, y: 2.3, z: -6.6 },
      { x: -8.4, y: 0.5, z: -15.2 },
      { x: 10.2, y: 1.1, z: -14.4 },
      { x: -1.2, y: 4.6, z: -27.2 },
    ],
  });
  scene.add(eyes.group);

  const dust = createDust(ctx, { count: 380 });
  scene.add(dust.motes, dust.puffs);
  const sparks = createSparks(ctx, { max: ctx.isMobile ? 110 : 220 });
  scene.add(sparks.points);
  towers.onImpact = (at, k) => dust.spawn(at, 0, k);
  let emberAcc = 0;

  const glowTex = makeGlowTexture(THREE);
  const fx = createFx(ctx, { groundY: GROUND_Y, glowTexture: glowTex });
  scene.add(fx.group);
  const fxLight = new THREE.PointLight(new THREE.Color('#fff5cc'), 0, 9, 1.6);
  scene.add(fxLight);
  let battle = null;

  // The visitor's Lantern: a warm light that follows the pointer.
  const lanternColor = new THREE.Color('#ffd88a');
  const lanternLight = new THREE.PointLight(lanternColor, 0, 24, 1.35);
  scene.add(lanternLight);
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: lanternColor.clone(), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
  lanternGlow.renderOrder = 80;
  scene.add(lanternGlow);

  const cold = new THREE.Color('#cfd8e3');
  const ember = new THREE.Color('#ff7a2e');
  const bulbColor = new THREE.Color('#ffbe6a');
  const flashColor = new THREE.Color('#fff5cc');

  const state = {
    aspect: 1, lantern: new THREE.Vector2(0.7, 0.36), flickPhase: 0, flicker: 1, near: 0, rate: 0,
    breakIn: 4.2, menace: 0, menaceTarget: 0, flash: 0, flashAt: new THREE.Vector2(0.5, 0.5),
    camX: 0, scrollY: 0, wind: 0,
  };
  const ray = new THREE.Vector3(), dir = new THREE.Vector3(), tmpV2 = new THREE.Vector2(), proj = new THREE.Vector3();
  const toWorld = (sx, sy, z) => {
    ray.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(camera);
    dir.copy(ray).sub(camera.position).normalize();
    const t = (z - camera.position.z) / dir.z;
    return camera.position.clone().addScaledVector(dir, t);
  };
  // Where a screen point (y up) meets the ground, or null above the horizon.
  const groundAt = (sx, sy) => {
    ray.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(camera);
    dir.copy(ray).sub(camera.position).normalize();
    if (dir.y > -0.002) return null;
    const t = (GROUND_Y - camera.position.y) / dir.y;
    const g = camera.position.clone().addScaledVector(dir, t);
    return g.z < -14 || g.z > 6 ? null : g;
  };
  const screenOf = (v) => { proj.copy(v).project(camera); return tmpV2.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5); };

  const hooks = {
    dust: (p, a) => dust.spawn(p, 0, a),
    sparks: (p, n, spread, up) => sparks.burst(p, n, spread, up),
    shake: (a) => { towers.shake = Math.max(towers.shake, a); },
    burst: () => bulbs.buzzAll(),
  };

  // Click the dark (not the page's content) to fire a Burst: a single flash, at most once a second.
  // It stuns the Killer if it's close, and the watchers' eyes flinch shut.
  const CONTENT = 'a, button, input, textarea, select, label, summary, details, .sheet, .reel-card, .reel-drum, .case-role, figure, .demo, .chrome, .pager, .facts, .toc, .stats, .breather-inner, .case-hero-text, .site-footer, .contact-inner, .sl-hud';
  let lastBurst = -1e9, offPointer = null;
  const onPointerDown = (pt) => {
    if (ctx.stage.current?.id !== 'shadow-links' || ctx.reducedMotion) return;
    const now = performance.now();
    if (now - lastBurst < 1000) return;
    const el = document.elementFromPoint(pt.px, pt.py);
    if (el && el.closest(CONTENT)) return;
    lastBurst = now;
    world.event('burst', { x: pt.x, y: 1 - pt.y });
    const g = groundAt(pt.x, 1 - pt.y);
    battle?.burstAt(pt.x, 1 - pt.y, g);
    bulbs.buzzAll();
    for (const pair of eyes.pairs) {
      const d = Math.hypot((pair.screen.x - pt.x) * state.aspect, pair.screen.y - (1 - pt.y));
      if (d < 0.45 && pair.state !== 'hidden') { pair.open = 0.12; pair.state = 'opening'; }
    }
    sparks.burst(toWorld(pt.x, 1 - pt.y, 1.8), 10, 2.2, 1.4);
  };

  const pickLights = [];
  const world = {
    toneMap: true,
    exposure: 1.0,
    get debug() { return { battle, towers, eyes, bulbs, state, fx }; },
    async init() {
      offPointer = ctx.stage.on('pointerdown', onPointerDown);
      try {
        battle = await createBattle(ctx, { scene, fx, groundY: GROUND_Y, glowTexture: glowTex, hooks });
        battle.resize(camera);
        if (ctx.reducedMotion) battle.pose();
      } catch (e) { console.warn('[shadow-links] battle failed to load', e); battle = null; }
      if (ctx.reducedMotion) towers.preBreak(1);
      // Compile and upload everything ahead of time, one small piece per frame, so neither loading
      // nor the first leap, dash or collapse makes the page stutter. Shader variants depend on the
      // target's colour space and on how many lights are in the scene, so every piece compiles
      // against the stage's linear target with all the scene's lights in place (lights, and the
      // groups that hold them, are never hidden here).
      const r = ctx.renderer;
      const nextFrame = () => new Promise((res) => requestAnimationFrame(() => res()));
      const hasLight = (o) => { let l = false; o.traverse((c) => { if (c.isLight) l = true; }); return l; };
      const heavy = battle ? battle.heavy : [];
      const battleRest = battle ? battle.group.children.filter((o) => !hasLight(o) && !heavy.includes(o)) : [];
      const baseKids = scene.children.filter((o) => o !== fx.group && o !== battle?.group && !hasLight(o));
      // meshes that live in a group with a light (the bulbs): never hidden; compiled one by one so
      // the group's lights are not counted twice
      const alwaysOn = scene.children.filter((o) => o !== battle?.group && !o.isLight && hasLight(o)).flatMap((o) => o.children.filter((c) => !hasLight(c)));
      const toggles = [...baseKids, ...battleRest, ...heavy, fx.group];
      const was = new Map(toggles.map((o) => [o, o.visible]));
      battle?.showAll(true);
      fx.showAll(true);
      towers.crack.visible = true;
      const third = Math.ceil(baseKids.length / 3);
      const pieces = [[], baseKids.slice(0, third), baseKids.slice(third, third * 2), baseKids.slice(third * 2), battleRest, ...heavy.map((g) => [g]), [fx.group]];
      for (const [i, piece] of pieces.entries()) {
        toggles.forEach((o) => { o.visible = false; });
        piece.forEach((o) => { o.visible = true; });
        const prev = r.getRenderTarget();
        try {
          r.setRenderTarget(ctx.stage.rtA);
          const jobs = i === 0
            ? [r.compileAsync(fog.scene, fog.camera), ...alwaysOn.map((o) => r.compileAsync(o, camera, scene))]
            : piece.map((o) => r.compileAsync(o, camera, scene));
          r.setRenderTarget(prev);
          await Promise.all(jobs);
          if (i === 0) fog.render(r);
          r.setRenderTarget(ctx.stage.rtA);
          r.render(scene, camera); // uploads buffers, bone textures and uniforms while nobody is watching
        } catch (e) { /* warming up is only an optimisation */ }
        r.setRenderTarget(prev);
        await nextFrame();
      }
      fx.showAll(false);
      battle?.showAll(false);
      toggles.forEach((o) => { o.visible = was.get(o); });
      towers.crack.visible = false;
    },
    resize(width, height, dpr) {
      state.aspect = width / height;
      camera.aspect = state.aspect;
      // keep the ruin framed on narrow screens
      camera.fov = state.aspect < 0.8 ? 52 : state.aspect < 1.2 ? 42 : 35;
      camera.updateProjectionMatrix();
      fog.uniforms.uAspect.value = state.aspect;
      const q = ctx.isMobile ? 0.34 : 0.5 * Math.max(0.6, ctx.quality);
      const fw = Math.min(900, Math.round(width * q)), fh = Math.round(fw / state.aspect);
      fog.resize(fw, fh);
      dust.moteUniforms.uSize.value = 26 * Math.min(2, dpr || 1);
      battle?.resize(camera);
    },
    onEnter() { state.breakIn = 3.6; },
    event(name, data) {
      if (name === 'dash') battle?.dash();
      else if (name === 'break') towers.breakOne(data?.index);
      else if (name === 'menace') state.menaceTarget = Math.max(0, Math.min(1, +data || 0));
      else if (name === 'burst') { state.flash = 1; if (data) state.flashAt.set(data.x, data.y); else state.flashAt.copy(state.lantern); }
    },
    update(t, dt, input) {
      const p = input.pointer;
      const moving = !ctx.reducedMotion && dt > 0;
      const mdt = moving ? dt : 0;

      // camera: pointer parallax, a little scroll descent, collapse shake
      state.camX += ((p.active ? (p.sx - 0.5) * 0.6 : Math.sin(t * 0.07) * 0.25) - state.camX) * Math.min(1, dt * 2);
      const sp = Math.min(1, input.scroll.progress || 0);
      state.scrollY += (sp - state.scrollY) * Math.min(1, dt * 3 || 1);
      towers.shake *= Math.exp(-dt * 5);
      const sh = towers.shake;
      camera.position.set(state.camX + Math.sin(t * 61) * sh, 0.25 - state.scrollY * 0.45 + Math.cos(t * 53) * sh, 10);
      look.set(state.camX * 0.4, -state.scrollY * 0.35, 0);
      camera.lookAt(look);
      camera.updateMatrixWorld();

      // wind from scrolling, felt by the bulbs
      const v = input.scroll.velocity || 0;
      state.wind += (Math.max(-2.5, Math.min(2.5, v * 0.05)) - state.wind) * Math.min(1, dt * 4);

      // the visitor's Lantern follows the pointer, or drifts when nobody's pointing
      const tx = p.active ? p.sx : 0.7 + Math.sin(t * 0.21) * 0.09;
      const ty = p.active ? 1 - p.sy : 0.34 + Math.sin(t * 0.29 + 1) * 0.06;
      if (dt > 0) { state.lantern.x += (tx - state.lantern.x) * Math.min(1, dt * 5); state.lantern.y += (ty - state.lantern.y) * Math.min(1, dt * 5); } else state.lantern.set(tx, ty);

      // the match
      battle?.update(t, mdt, camera, { ground: p.active ? groundAt(state.lantern.x, state.lantern.y) : null });

      // watchers in the far ruins
      state.menace += (state.menaceTarget - state.menace) * Math.min(1, dt * 1.5);
      eyes.menace = state.menace;
      eyes.update(t, mdt, camera, p);

      // the proximity rule: steady beyond range, then 2 Hz → 12 Hz as your light nears the Killer
      let dist = 1e9;
      if (battle) dist = Math.hypot((state.lantern.x - battle.killer.screen.x) * state.aspect, state.lantern.y - battle.killer.screen.y);
      for (const pair of eyes.pairs) if (pair.open > 0.5) dist = Math.min(dist, Math.hypot((state.lantern.x - pair.screen.x) * state.aspect, state.lantern.y - pair.screen.y));
      const range = 0.36;
      state.near = Math.max(0, 1 - dist / range);
      if (state.near > 0 && moving) {
        state.rate = 2 + 10 * state.near;
        state.flickPhase += state.rate * dt;
        state.flicker = 1 + 0.17 * Math.sin(state.flickPhase * Math.PI * 2);
      } else { state.rate = 0; state.flicker += (1 - state.flicker) * Math.min(1, dt * 8); }

      // bulbs: a Killer leaping past sets them swinging; a dying bulb sparks back to life
      bulbs.update(t, mdt, camera, { wind: state.wind, pointer: p });
      if (moving && battle && battle.killer.mode === 'leap') {
        bulbs.bulbs.forEach((b, i) => {
          if (Math.hypot((b.screen.x - battle.killer.screen.x) * state.aspect, b.screen.y - battle.killer.screen.y) < 0.14) bulbs.poke(i, Math.sign(battle.killer.vel.x || 1) * 9 * dt);
        });
      }
      if (moving) for (const b of bulbs.bulbs) if (b.sparked) { b.sparked = 0; sparks.burst(b.pos, 16, 1.6, 0.8); }

      // towers break now and then
      if (moving) {
        state.breakIn -= dt;
        if (state.breakIn <= 0) { towers.breakOne(); state.breakIn = 9 + Math.random() * 6; }
        towers.update(dt, t);
        if (towers.light.on) { emberAcc += dt; if (emberAcc > 0.06) { emberAcc = 0; sparks.burst(towers.light.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, 0)), 2, 0.8, 0.3); } }
      }
      dust.update(t, mdt);
      sparks.update(mdt);
      fx.update(t, mdt);

      // the visitor's Lantern in 3D
      const lp = toWorld(state.lantern.x, state.lantern.y, 1.8);
      lanternLight.position.copy(lp);
      lanternLight.intensity = 3.2 * state.flicker;
      lanternGlow.position.copy(lp);
      lanternGlow.scale.setScalar(0.7 * (0.92 + 0.08 * state.flicker));
      lanternGlow.material.opacity = 0.42;
      crackLight.position.copy(towers.light.pos);
      crackLight.intensity = towers.light.on ? towers.light.intensity * 6 : 0;

      // ---------- fog lights (screen space) ----------
      fog.uniforms.uTime.value = t;
      fog.uniforms.uDrift.value.set(state.camX * 0.05, -state.scrollY * 0.25);
      fog.setLight(0, state.lantern.x, state.lantern.y, 0.24, 0.62 * state.flicker, lanternColor);
      bulbs.bulbs.forEach((b, i) => fog.setLight(1 + i, b.screen.x, b.screen.y, 0.17 * (0.6 + 0.4 * b.level), 0.55 * b.level * b.def.base, bulbColor));
      const bl = battle ? battle.lights : [];
      const killerL = bl.find((l) => l.kind === 'killer'), survL = bl.find((l) => l.kind === 'lantern');
      if (killerL) { const s = screenOf(killerL.pos); fog.setLight(5, s.x, s.y, killerL.radius, killerL.intensity, cold); } else fog.setLight(5, 0, 0, 0.1, 0, cold);
      if (survL) { const s = screenOf(survL.pos); fog.setLight(6, s.x, s.y, survL.radius, survL.intensity, survL.color); } else fog.setLight(6, 0, 0, 0.1, 0, lanternColor);
      // the two strongest effects (and the visitor's Burst flash)
      pickLights.length = 0;
      for (const l of fx.lights) pickLights.push(l);
      pickLights.sort((a, b) => b.intensity - a.intensity);
      const slots = [7, 8];
      let used = 0;
      if (state.flash > 0) { fog.setLight(slots[used++], state.flashAt.x, state.flashAt.y, 0.4, 1.05 * state.flash, flashColor); }
      for (const l of pickLights) {
        if (used >= slots.length) break;
        const s = screenOf(l.pos);
        fog.setLight(slots[used++], s.x, s.y, l.radius, l.intensity, l.color);
      }
      while (used < slots.length) fog.setLight(slots[used++], 0, 0, 0.1, 0, flashColor);
      state.flash = Math.max(0, state.flash - dt / 0.35);
      if (pickLights[0]) { fxLight.position.copy(pickLights[0].pos); fxLight.color.copy(pickLights[0].color); fxLight.intensity = 5 * pickLights[0].intensity; } else fxLight.intensity = 0;
      if (towers.light.on) { const s = screenOf(towers.light.pos); fog.setLight(9, s.x, s.y, 0.2, towers.light.intensity, ember); } else fog.setLight(9, 0, 0, 0.1, 0, ember);

      // motes glint near the lights
      const ml = dust.moteUniforms;
      ml.uLightPos.value[0].copy(lp); ml.uLightPow.value[0].set(1.2 * state.flicker, 0.9);
      bulbs.bulbs.forEach((b, i) => { ml.uLightPos.value[1 + i].copy(b.pos); ml.uLightPow.value[1 + i].set(0.8 * b.level, 1.2); });
      if (survL) { ml.uLightPos.value[5].copy(survL.pos); ml.uLightPow.value[5].set(0.9, 1.4); } else ml.uLightPow.value[5].set(0, 1);
    },
    render(target) {
      fog.render(ctx.renderer);
      ctx.renderer.setRenderTarget(target);
      ctx.renderer.render(scene, camera);
    },
    /** For the page: how close the Lantern is to the Killer (0..1) and the flicker rate in Hz. */
    get danger() { return { near: state.near, rate: state.rate }; },
    dispose() {
      offPointer?.();
      fog.dispose(); towers.dispose(); bulbs.dispose(); eyes.dispose(); dust.dispose(); sparks.dispose(); fx.dispose(); battle?.dispose();
      ground.geometry.dispose(); ground.material.dispose(); glowTex.dispose(); lanternGlow.material.dispose();
    },
  };
  return world;
}
