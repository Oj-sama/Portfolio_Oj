// A live 4v1 match running behind the page.
// Survivors (Lantern, Fighter, Mage, Strongman) move as a group around the Lantern, the warm light
// of the scene, run from side to side, scatter when the Killer lands, and use their kits:
// Burst, Beacon, Smite, Arrow Barrage, Hook, Iron Glow, Line Strike and Heavy Strikes.
// The Killer leaps between ruined pillars, drops in to Blackout-dash a Survivor, plants snares,
// sends a decoy, gets stunned (stuns shrink 25% per repeat within 90 s, never below half) and flees.
// The visitor's cursor is a Lantern too: Survivors drift toward it, the Killer avoids or stalks it,
// and a click is a Burst that stuns the Killer when it's close.
import { loadTemplate, createActor } from './actors.js';

const ROLES = [
  { id: 'lantern', model: 'ranger', height: 0.95, rim: '#c88a34', eye: '#ffe7a6' },
  { id: 'fighter', model: 'knight', height: 0.98, rim: '#b07a44', eye: '#ffdf9e' },
  { id: 'mage', model: 'mage', height: 0.96, rim: '#9a74d6', eye: '#efe2ff' },
  { id: 'strongman', model: 'barbarian', height: 1.1, rim: '#46aa9f', eye: '#d6fff7' },
];
const SLOTS = { lantern: [0, 0], fighter: [0.95, 0.12], mage: [-0.8, -0.32], strongman: [-0.35, 0.5] };
const KILLER = { model: 'rogue', height: 1.14, rim: '#8aa2bf', eye: '#f0f5fa' };
const PERCHES = [
  { fx: -0.9, z: -5.4, h: 1.9, w: 1.0, d: 0.9, seed: 3 },
  { fx: 0.9, z: -5.0, h: 1.35, w: 1.4, d: 0.9, seed: 7 },
  { fx: 0.16, z: -8.8, h: 2.8, w: 1.2, d: 1.0, seed: 13 },
];
const Z_NEAR = -2.75, Z_FAR = -4.55;
const CURSOR_R = 1.5;
const TRAIL = 22;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export async function createBattle(ctx, { scene, fx, groundY, glowTexture, hooks = {} }) {
  const { THREE } = ctx;
  const V3 = THREE.Vector3;
  const lite = ctx.isMobile || ctx.quality < 0.55;
  const roles = ctx.isMobile ? ROLES.slice(0, 3) : ROLES;
  const names = [...new Set([...roles.map((r) => r.model), KILLER.model])];
  const tpls = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadTemplate(ctx, n)])));
  const group = new THREE.Group();
  scene.add(group);

  // ---------- ruined pillars the Killer leaps between ----------
  const stoneMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#15171c') });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new V3(), pv = new V3(), eu = new THREE.Euler();
  const perches = PERCHES.map((def) => {
    const rnd = mulberry(def.seed);
    const blocks = [];
    let y = 0, row = 0;
    while (y < def.h - 0.04) {
      const rh = Math.min(0.28 + rnd() * 0.12, def.h - y);
      let x = -def.w / 2 - (row % 2 ? 0.1 : 0);
      while (x < def.w / 2 - 0.04) {
        const bw = Math.min(0.3 + rnd() * 0.32, def.w / 2 - x);
        if (bw > 0.1) blocks.push([x + bw / 2, y + rh / 2, bw * 0.95, rh * 0.94, def.d * (0.82 + rnd() * 0.22), (rnd() - 0.5) * 0.06]);
        x += bw;
      }
      y += rh; row++;
    }
    blocks.push([0, def.h + 0.05, def.w * 1.12, 0.1, def.d * 1.08, 0]);
    const mesh = new THREE.InstancedMesh(boxGeo, stoneMat, blocks.length);
    blocks.forEach(([bx, by, bw, bh, bd, rz], i) => { m4.compose(pv.set(bx, by, 0), q.setFromEuler(eu.set(0, 0, rz)), sv.set(bw, bh, bd)); mesh.setMatrixAt(i, m4); });
    mesh.frustumCulled = false;
    const g = new THREE.Group();
    g.add(mesh);
    group.add(g);
    return { def, group: g, top: new V3() };
  });

  // ---------- actors (one per frame, so loading never freezes the page) ----------
  const nextFrame = () => new Promise((res) => requestAnimationFrame(() => res()));
  const survivors = [];
  for (const [i, r] of roles.entries()) {
    await nextFrame();
    const actor = createActor(ctx, tpls[r.model], { height: r.height, rim: r.rim, eye: r.eye });
    actor.group.position.set(-0.6 + i * 0.5, groundY, -3.6 + (i % 2) * 0.4);
    group.add(actor.group);
    survivors.push({
      i, id: r.id, actor, pos: actor.group.position, vel: new V3(), target: actor.group.position.clone(),
      mode: 'group', modeT: 0, wanderT: 1.5, wob: Math.random() * 10, rooted: 0, stagger: 0, immune: 0, strikeT: 0,
      cd: { burst: rand(1.5, 3), beacon: rand(5, 9), smite: rand(1, 2.5), barrage: rand(5, 9), hook: rand(3, 6), iron: rand(6, 10), line: rand(3, 6) },
    });
  }
  await nextFrame();
  const S = Object.fromEntries(survivors.map((s) => [s.id, s]));
  const kActor = createActor(ctx, tpls[KILLER.model], { height: KILLER.height, rim: KILLER.rim, eye: KILLER.eye, runRef: 3 });
  group.add(kActor.group);
  const k = {
    actor: kActor, pos: kActor.group.position, vel: new V3(), mode: 'perch', t: 0, dur: 1.8, perch: 0,
    from: new V3(), to: new V3(), arc: 1, toPerch: -1, target: null, stuns: [], flinch: 0, slow: 0, pullFrom: new V3(), pullTo: new V3(), hookBeam: null,
    screen: new THREE.Vector2(-1, -1), hist: Array.from({ length: 12 }, () => new V3()), dashT: 0,
  };
  // afterimages for the Blackout dash (desktop)
  await nextFrame();
  const ghosts = lite ? [] : [0.38, 0.2].map((o) => {
    const a = createActor(ctx, tpls[KILLER.model], { height: KILLER.height, rim: '#5a7090', eye: KILLER.eye, opacity: o, order: 8 });
    a.group.visible = false;
    group.add(a.group);
    return a;
  });
  // a decoy (Dark Clone)
  const decoy = { actor: createActor(ctx, tpls[KILLER.model], { height: KILLER.height * 0.96, rim: '#4c5d74', eye: '#c9d2dc', opacity: 0.55, order: 9 }), on: false, life: 0, vel: new V3() };
  decoy.actor.group.visible = false;
  group.add(decoy.actor.group);
  // dazed sparkles while stunned
  const dazed = [0, 1, 2].map(() => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: new THREE.Color('#ffd959'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    sp.scale.setScalar(0.16); sp.renderOrder = 66; group.add(sp);
    return sp;
  });
  // the Killer's eye trail during a Blackout
  const rPos = new Float32Array(TRAIL * 6), rA = new Float32Array(TRAIL * 2);
  const ribbonGeo = new THREE.BufferGeometry();
  const idx = [];
  for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  ribbonGeo.setIndex(idx);
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  ribbonGeo.setAttribute('aAlpha', new THREE.BufferAttribute(rA, 1));
  const ribbonMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffd0d6') }, uFade: { value: 0 } },
    vertexShader: 'attribute float aAlpha; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; uniform vec3 uColor; uniform float uFade; void main(){ gl_FragColor = vec4(uColor * vA * vA * vA * 1.8 * uFade, 1.0); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.frustumCulled = false; ribbon.renderOrder = 68; ribbon.visible = false;
  group.add(ribbon);
  const trail = Array.from({ length: TRAIL }, () => new V3());

  // the Lantern's own light: the warm light of the whole scene
  const lanternLight = new THREE.PointLight(new THREE.Color('#ffd28a'), 0, 9, 1.35);
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffb85c') }, uAlpha: { value: 0.5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp float; varying vec2 vUv; uniform vec3 uColor; uniform float uAlpha; void main(){ float r = length(vUv * 2.0 - 1.0); float a = pow(max(0.0, 1.0 - r), 2.2); gl_FragColor = vec4(uColor * a * uAlpha, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.scale.set(5.2, 1, 5.2);
  pool.renderOrder = 28;
  pool.frustumCulled = false;
  group.add(pool);
  group.add(lanternLight);
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: new THREE.Color('#ffd88a'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
  lanternGlow.scale.setScalar(0.42); lanternGlow.renderOrder = 63;
  group.add(lanternGlow);

  // ---------- shared state ----------
  let A = 6; // arena half width, set in resize
  let clock = 0;
  const beacons = []; // { x, z, r, life }
  const snares = []; // { x, z, decal, armed }
  const timers = []; // { at, fn }
  let globalCd = 0;
  const later = (delay, fn) => timers.push({ at: clock + delay, fn });
  const lightsOut = [];
  const proj = new V3();
  const cursorG = new V3();
  let cursorOn = false;

  const groundDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const inBeacon = (x, z) => beacons.some((b) => Math.hypot(x - b.x, z - b.z) < b.r);
  const onGround = () => ['stalk', 'stalkCursor', 'watch', 'blackout', 'recover', 'snare', 'stunned', 'slowed', 'pulled', 'land'].includes(k.mode) && k.toPerch < 0;
  const chest = (actor, out) => out.copy(actor.group.position).setY(actor.group.position.y + actor.height * 0.55);

  function clampArena(v) { v.x = clamp(v.x, -A, A); v.z = clamp(v.z, Z_FAR, Z_NEAR); return v; }

  function steer(ent, target, maxSpeed, dt, accel = 11) {
    const dx = target.x - ent.pos.x, dz = target.z - ent.pos.z;
    const d = Math.hypot(dx, dz);
    const want = d > 0.04 ? Math.min(maxSpeed, d * 2.4) : 0;
    const tx = d > 0.001 ? (dx / d) * want : 0, tz = d > 0.001 ? (dz / d) * want : 0;
    ent.vel.x += clamp(tx - ent.vel.x, -accel * dt, accel * dt);
    ent.vel.z += clamp(tz - ent.vel.z, -accel * dt, accel * dt);
  }

  function face(actor, vx, vz, lookAt) {
    const sp = Math.hypot(vx, vz);
    if (sp > 0.15) actor.yawTarget = actor.yaw + wrap(Math.atan2(vx, vz) - actor.yaw);
    else if (lookAt) actor.yawTarget = actor.yaw + wrap(Math.atan2(lookAt.x - actor.group.position.x, (lookAt.z - actor.group.position.z) + 2.5) - actor.yaw);
  }

  // ---------- Killer actions ----------
  function farthestPerch() {
    let best = 0, bd = -1;
    perches.forEach((p, i) => { const d = Math.abs(p.top.x - k.pos.x) + (i === k.perch ? -99 : 0); if (d > bd) { bd = d; best = i; } });
    return best;
  }
  function groundSpotNear(center) {
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2, r = rand(1.4, 2.5);
      const x = clamp(center.x + Math.cos(ang) * r, -A, A), z = clamp(center.z + Math.sin(ang) * r * 0.45, Z_FAR, Z_NEAR);
      if (inBeacon(x, z)) continue;
      if (cursorOn && Math.hypot(x - cursorG.x, z - cursorG.z) < CURSOR_R + 0.4) continue;
      return new V3(x, groundY, z);
    }
    return null;
  }
  function leap(to, perchIndex = -1) {
    k.mode = 'crouch'; k.t = 0;
    k.from.copy(k.pos); k.to.copy(to); k.toPerch = perchIndex;
    const dist = k.from.distanceTo(k.to);
    k.dur = 0.58 + dist * 0.05;
    k.arc = 0.9 + dist * 0.17;
  }
  function escape() { const i = farthestPerch(); leap(perches[i].top, i); }
  function startDash(target) {
    k.mode = 'blackout'; k.t = 0; k.target = target; k.dashT = 0;
    ribbon.visible = true;
    trail.forEach((v) => v.copy(k.actor.eyeWorld));
    ghosts.forEach((g, i) => { g.group.visible = true; g.group.position.copy(k.pos); });
    // the others scatter
    survivors.forEach((s) => { if (s !== target && groundDist(s.pos, k.pos) < 3.2) flee(s, 0.8); });
  }
  function stun(base) {
    if (['crouch', 'leap'].includes(k.mode)) return false;
    k.stuns = k.stuns.filter((t) => clock - t < 90);
    const f = Math.max(0.5, 1 - 0.25 * k.stuns.length);
    k.stuns.push(clock);
    k.mode = 'stunned'; k.t = 0; k.dur = base * f;
    k.vel.set(0, 0, 0);
    endDash();
    hooks.shake?.(0.015);
    return true;
  }
  function endDash() {
    ribbon.visible = false; ribbonMat.uniforms.uFade.value = 0;
    ghosts.forEach((g) => { g.group.visible = false; });
  }
  function flee(s, time = 0.9) {
    if (s.rooted > 0 || s.stagger > 0) return;
    const away = Math.sign(s.pos.x - k.pos.x) || (Math.random() < 0.5 ? -1 : 1);
    s.mode = 'flee'; s.modeT = time;
    s.target.set(s.pos.x + away * rand(1.8, 2.8), groundY, s.pos.z + rand(-0.6, 0.6));
    clampArena(s.target);
  }

  // ---------- Survivor abilities ----------
  const warm = '#ffd88a';
  function burstFrom(pos, { stunRange = 3.4, scale = 1 } = {}) {
    fx.sprite({ pos, scale: 0.5 * scale, grow: 3.6 * scale, color: '#fff5cc', life: 0.42, alpha: 0.85, light: { radius: 0.3 * scale, intensity: 1.05 } });
    fx.decal({ shape: 'zone', x: pos.x, z: clamp(pos.z, Z_FAR - 4, Z_NEAR + 2), sx: 5.6 * scale, sz: 5.6 * scale, color: '#ffe3a0', alpha: 0.55, life: 0.5, fadeIn: 0.03, fadeOut: 0.4 });
    revealSnares(6);
    hooks.burst?.();
    if (groundDist(pos, k.pos) < stunRange && stun(2)) return true;
    return false;
  }
  function revealSnares(sec) { snares.forEach((sn) => { if (sn.armed) sn.reveal = sec; }); }
  function smite(mage) {
    const at = new V3(k.pos.x, k.pos.y, k.pos.z);
    fx.decal({ shape: 'telegraph', x: at.x, z: at.z, y: at.y + 0.03, sx: 1.3, sz: 1.3, color: '#b380ff', alpha: 1, life: 0.55, fadeIn: 0.05, fadeOut: 0.12 });
    mage.actor.anim = null;
    later(0.5, () => {
      fx.beam({ a: new V3(at.x, at.y + 4.6, at.z), b: at.clone().setY(at.y + 0.05), width: 0.1, color: '#cfb2ff', life: 0.3, grow: 0.07, tail: 0.62, light: { radius: 0.2, intensity: 0.85 } });
      fx.sprite({ pos: at.clone().setY(at.y + 0.2), scale: 0.35, grow: 1.3, color: '#d8c4ff', life: 0.3, alpha: 0.9 });
      hooks.sparks?.(at.clone().setY(at.y + 0.1), 10, 2, 1.2);
      if (groundDist(at, k.pos) < 0.8 && Math.abs(at.y - k.pos.y) < 0.5) k.flinch = 0.28;
    });
  }
  function barrage(mage) {
    const dx = k.pos.x - mage.pos.x, dz = k.pos.z - mage.pos.z, l = Math.hypot(dx, dz) || 1;
    const ux = dx / l, uz = dz / l, rot = Math.atan2(-uz, ux);
    for (let i = 0; i < 6; i++) {
      later(0.12 + i * 0.15, () => {
        const cx = mage.pos.x + ux * (0.9 + i * 0.62), cz = mage.pos.z + uz * (0.9 + i * 0.62);
        fx.decal({ shape: 'row', x: cx, z: cz, sx: 0.46, sz: 1.3, rot, color: '#66ccff', alpha: 0.95, life: 0.5, fadeIn: 0.03, fadeOut: 0.4, light: { radius: 0.09, intensity: 0.35 } });
        fx.beam({ a: new V3(cx, groundY + 2.4, cz), b: new V3(cx, groundY + 0.05, cz), width: 0.022, color: '#bfe8ff', life: 0.14, grow: 0.1, tail: 0.5 });
        if (Math.hypot(k.pos.x - cx, k.pos.z - cz) < 0.7 && onGround()) k.flinch = 0.22;
      });
    }
  }
  function hook(strong) {
    const a = strong.actor.handWorld.clone(), b = chest(k.actor, new V3());
    k.hookBeam = fx.beam({ a, b, width: 0.032, color: '#f0b878', life: 0.62, grow: 0.12 });
    later(0.12, () => {
      if (!onGround() || k.mode === 'stunned') return;
      const dx = strong.pos.x - k.pos.x, dz = strong.pos.z - k.pos.z, l = Math.hypot(dx, dz) || 1;
      k.mode = 'pulled'; k.t = 0;
      k.pullFrom.copy(k.pos);
      k.pullTo.set(strong.pos.x - (dx / l) * 0.9, groundY, strong.pos.z - (dz / l) * 0.9);
      endDash();
    });
  }
  function lineStrike(fighter) {
    const dx = k.pos.x - fighter.pos.x, dz = k.pos.z - fighter.pos.z, l = Math.hypot(dx, dz) || 1;
    const ux = dx / l, uz = dz / l, len = 5;
    fx.decal({ shape: 'row', x: fighter.pos.x + ux * len / 2, z: fighter.pos.z + uz * len / 2, sx: len, sz: 0.42, rot: Math.atan2(-uz, ux), color: '#7399ff', alpha: 0.9, life: 0.45, fadeIn: 0.03, fadeOut: 0.35 });
    const a = chest(fighter.actor, new V3());
    fx.beam({ a, b: new V3(a.x + ux * len, a.y, a.z + uz * len), width: 0.07, color: '#a9c2ff', life: 0.32, grow: 0.07, light: { radius: 0.14, intensity: 0.6 } });
    const px = k.pos.x - fighter.pos.x, pz = k.pos.z - fighter.pos.z;
    const along = px * ux + pz * uz, across = Math.abs(px * uz - pz * ux);
    if (along > 0 && along < len && across < 0.55 && onGround()) { k.flinch = 0.25; hooks.sparks?.(chest(k.actor, new V3()), 8, 1.6, 1); }
  }
  function heavyStrike(fighter) {
    const at = chest(k.actor, new V3());
    fx.slash({ pos: at, dir: Math.sign(k.pos.x - fighter.pos.x) || 1 });
    hooks.sparks?.(at, 8, 1.8, 1.1);
    k.flinch = 0.2;
  }

  // ---------- visitor ----------
  function burstAt(sx, sy, ground) {
    let stunned = false;
    const near = Math.hypot((k.screen.x - sx) * (ctx.size.width / ctx.size.height), k.screen.y - sy) < 0.2;
    if (near || (ground && groundDist(ground, k.pos) < 2.4)) stunned = stun(2);
    revealSnares(6);
    if (stunned) survivors.forEach((s) => { if (s.mode === 'flee') s.mode = 'group'; });
    return stunned;
  }

  // ---------- resize: pillars follow the visible width ----------
  function resize(camera) {
    const d = 10 - (Z_NEAR + Z_FAR) / 2;
    const halfH = d * Math.tan((camera.fov * Math.PI) / 360);
    A = Math.min(7.8, halfH * camera.aspect * 0.97);
    // On a phone the reading column fills the middle, so every pillar moves out to the edges
    // (the deep one a little further in, so it doesn't stand behind a front one).
    const narrow = camera.aspect < 0.8, tanH = Math.tan((camera.fov * Math.PI) / 360);
    perches.forEach((p) => {
      const deep = p.def.z < -7;
      const x = narrow ? Math.sign(p.def.fx) * (deep ? 0.66 : 0.86) * (10 - p.def.z) * tanH * camera.aspect : p.def.fx * A * 1.05;
      p.group.position.set(x, groundY, p.def.z);
      p.top.set(p.group.position.x, groundY + p.def.h + 0.1, p.def.z);
    });
    if (k.mode === 'perch') k.pos.copy(perches[k.perch].top);
  }

  // ---------- the still frame (animations off) ----------
  function pose() {
    const xs = [0.9, 1.8, 0.2, 0.55], zs = [-3.7, -3.35, -4.15, -3.05];
    survivors.forEach((s, i) => { s.pos.set(xs[i] * Math.min(1, A / 6), groundY, zs[i]); s.actor.yawTarget = s.actor.yaw = -0.7; s.vel.set(0, 0, 0); });
    k.mode = 'perch'; k.perch = 0; k.pos.copy(perches[0].top); kActor.yaw = kActor.yawTarget = 0.9; kActor.squash = 0.9;
  }

  const tmpV = new V3(), tmpW = new V3();
  function update(t, dt, camera, cursor) {
    cursorOn = !!cursor.ground;
    if (cursorOn) cursorG.copy(cursor.ground);
    lightsOut.length = 0;
    if (dt > 0) {
      clock += dt;
      globalCd = Math.max(0, globalCd - dt);
      for (let i = timers.length - 1; i >= 0; i--) if (clock >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); }
      for (let i = beacons.length - 1; i >= 0; i--) { beacons[i].life -= dt; if (beacons[i].life <= 0) beacons.splice(i, 1); }
      updateKiller(dt);
      updateSurvivors(t, dt);
      updateDecoy(dt);
      updateSnares(dt);
    }
    // actors
    survivors.forEach((s) => { s.actor.speed = Math.hypot(s.vel.x, s.vel.z); s.actor.update(dt); });
    kActor.speed = k.mode === 'leap' ? 2.2 : Math.hypot(k.vel.x, k.vel.z);
    kActor.update(dt);
    if (decoy.on) decoy.actor.update(dt);
    ghosts.forEach((g, i) => {
      if (!g.group.visible) return;
      g.group.position.copy(k.hist[Math.min(k.hist.length - 1, 2 + i * 3)]);
      g.yaw = g.yawTarget = kActor.yaw; g.lean = kActor.lean; g.speed = 3; g.update(dt);
    });
    // the Lantern's light
    const L = S.lantern.actor;
    tmpV.copy(L.handWorld);
    tmpV.y = Math.max(tmpV.y, S.lantern.pos.y + L.height * 0.45);
    tmpV.z += 0.08;
    lanternGlow.position.copy(tmpV);
    lanternLight.position.copy(tmpV);
    const flick = 1 + 0.05 * Math.sin(t * 9.3) * Math.sin(t * 3.1);
    lanternLight.intensity = 7 * flick;
    pool.position.set(S.lantern.pos.x, groundY + 0.015, S.lantern.pos.z);
    poolMat.uniforms.uAlpha.value = 0.42 * flick;
    lanternGlow.scale.setScalar(0.4 * flick);
    lightsOut.push({ pos: tmpV.clone(), radius: 0.16, intensity: 0.55 * flick, color: lanternGlow.material.color, kind: 'lantern' });
    // Killer's screen position (for the cursor's flicker rule) and eyes light
    proj.copy(kActor.eyeWorld).project(camera);
    k.screen.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5);
    kActor.eyeLevel = k.mode === 'stunned' ? 0.3 + 0.15 * Math.sin(t * 20) : 1;
    lightsOut.push({ pos: kActor.eyeWorld.clone(), radius: 0.07, intensity: k.mode === 'stunned' ? 0.08 : 0.26, color: kActor.eyeColor, kind: 'killer' });
    // dazed sparkles
    dazed.forEach((sp, i) => {
      const on = k.mode === 'stunned';
      sp.material.opacity += ((on ? 0.9 : 0) - sp.material.opacity) * Math.min(1, dt * 10 || 1);
      const a = t * 4 + (i * Math.PI * 2) / 3;
      sp.position.set(k.pos.x + Math.cos(a) * 0.3, k.pos.y + KILLER.height * 1.06, k.pos.z + Math.sin(a) * 0.3);
    });
  }

  function updateKiller(dt) {
    k.t += dt;
    k.hist.pop(); k.hist.unshift(k.pos.clone());
    if (k.flinch > 0) k.flinch -= dt;
    let lean = 0, tilt = k.flinch > 0 ? Math.sin(k.flinch * 40) * 0.18 : 0, squash = 1;
    const target = k.target;
    switch (k.mode) {
      case 'perch': {
        squash = 0.9;
        kActor.anim = 'idle';
        k.vel.set(0, 0, 0);
        k.pos.copy(perches[k.perch].top);
        kActor.yawTarget = Math.sign(S.lantern.pos.x - k.pos.x) * 0.9;
        if (k.t > k.dur) {
          if (Math.random() < 0.45) {
            const spot = groundSpotNear(S.lantern.pos);
            if (spot) { leap(spot, -1); break; }
          }
          let i = Math.floor(Math.random() * perches.length);
          if (i === k.perch) i = (i + 1 + Math.floor(Math.random() * 2)) % perches.length;
          leap(perches[i].top, i);
        }
        break;
      }
      case 'crouch': {
        squash = 0.78;
        kActor.yawTarget = Math.sign(k.to.x - k.from.x || 1) * Math.PI / 2;
        if (k.t > 0.13) { k.mode = 'leap'; k.t = 0; hooks.dust?.(k.from.clone(), 0.35); }
        break;
      }
      case 'leap': {
        const u = Math.min(1, k.t / k.dur);
        k.pos.lerpVectors(k.from, k.to, u);
        k.pos.y += 4 * k.arc * u * (1 - u);
        k.vel.set((k.to.x - k.from.x) / k.dur, 0, (k.to.z - k.from.z) / k.dur);
        kActor.anim = 'run'; kActor.animScale = 0.55;
        lean = 0.35;
        squash = u < 0.2 ? 1.12 : 1;
        if (u >= 1) {
          k.mode = 'land'; k.t = 0; kActor.animScale = 1;
          if (k.toPerch >= 0) { k.perch = k.toPerch; }
          hooks.dust?.(k.pos.clone(), 0.8);
          hooks.shake?.(0.012);
          hooks.landed?.(k.pos);
          if (k.toPerch < 0) survivors.forEach((s) => { if (groundDist(s.pos, k.pos) < 2.2) flee(s); });
        }
        break;
      }
      case 'land': {
        squash = 0.72 + Math.min(1, k.t / 0.24) * 0.28;
        kActor.anim = 'idle'; k.vel.set(0, 0, 0);
        if (k.t > 0.24) {
          if (k.toPerch >= 0) { k.mode = 'perch'; k.t = 0; k.dur = rand(1.1, 2.3); k.toPerch = -1; break; }
          k.toPerch = -1;
          const r = Math.random();
          const nearest = survivors.reduce((a, b) => (groundDist(a.pos, k.pos) < groundDist(b.pos, k.pos) ? a : b));
          k.target = nearest;
          if (cursorOn && Math.random() < 0.35) { k.mode = 'stalkCursor'; k.t = 0; k.dur = 2.4; }
          else if (r < 0.42) startDash(nearest);
          else if (r < 0.6) { k.mode = 'snare'; k.t = 0; }
          else if (r < 0.78 && !decoy.on) { spawnDecoy(); escape(); }
          else { k.mode = 'stalk'; k.t = 0; k.dur = rand(1.2, 2); }
        }
        break;
      }
      case 'stalk': {
        const slow = inBeacon(k.pos.x, k.pos.z) ? 0.65 : 1;
        steer(k, target?.pos || S.lantern.pos, 1.25 * slow, dt);
        kActor.anim = null;
        if (k.t > k.dur || (target && groundDist(target.pos, k.pos) < 1.6)) startDash(target || S.lantern);
        break;
      }
      case 'stalkCursor': {
        if (!cursorOn) { escape(); break; }
        const dx = k.pos.x - cursorG.x, dz = k.pos.z - cursorG.z, l = Math.hypot(dx, dz) || 1;
        tmpW.set(cursorG.x + (dx / l) * 2.1, groundY, cursorG.z + (dz / l) * 2.1);
        clampArena(tmpW);
        steer(k, tmpW, 1.2, dt);
        kActor.anim = null;
        if (l < CURSOR_R) { escape(); break; } // your light is too close: it backs off
        if (groundDist(k.pos, tmpW) < 0.15) { k.mode = 'watch'; k.t = 0; k.dur = 1.6; }
        if (k.t > k.dur + 1.5) escape();
        break;
      }
      case 'watch': {
        k.vel.multiplyScalar(0.8);
        kActor.anim = 'idle';
        if (cursorOn) kActor.yawTarget = kActor.yaw + wrap(Math.atan2(cursorG.x - k.pos.x, cursorG.z - k.pos.z) - kActor.yaw);
        if (cursorOn && groundDist(k.pos, cursorG) < CURSOR_R) { escape(); break; }
        if (k.t > k.dur) { const n = survivors.reduce((a, b) => (groundDist(a.pos, k.pos) < groundDist(b.pos, k.pos) ? a : b)); startDash(n); }
        break;
      }
      case 'blackout': {
        k.dashT += dt;
        const tp = target?.pos || S.lantern.pos;
        const dx = tp.x - k.pos.x, dz = tp.z - k.pos.z, l = Math.hypot(dx, dz) || 1;
        const sp = 11 * (inBeacon(k.pos.x, k.pos.z) ? 0.65 : 1);
        k.vel.set((dx / l) * sp, 0, (dz / l) * sp);
        lean = 0.45;
        kActor.anim = 'run'; kActor.animScale = 1.6;
        // eye trail
        for (let i = TRAIL - 1; i > 0; i--) trail[i].lerp(trail[i - 1], 0.6);
        trail[0].copy(kActor.eyeWorld);
        ribbonMat.uniforms.uFade.value = 1;
        if (l < 0.5 || k.dashT > 0.6) {
          kActor.animScale = 1;
          if (target && l < 0.9) hit(target);
          k.mode = 'recover'; k.t = 0; k.vel.multiplyScalar(0.2);
        }
        break;
      }
      case 'recover': {
        k.vel.multiplyScalar(Math.exp(-dt * 8));
        ribbonMat.uniforms.uFade.value = Math.max(0, 1 - k.t / 0.3);
        if (k.t > 0.34) { endDash(); escape(); }
        break;
      }
      case 'snare': {
        k.vel.multiplyScalar(0.7); kActor.anim = 'idle'; squash = 0.86;
        if (k.t > 0.5) {
          dropSnare(k.pos.x, k.pos.z);
          if (Math.random() < 0.5) { k.mode = 'stalk'; k.t = 0; k.dur = rand(0.8, 1.4); } else escape();
        }
        break;
      }
      case 'pulled': {
        const u = Math.min(1, k.t / 0.28);
        k.pos.lerpVectors(k.pullFrom, k.pullTo, u * (2 - u));
        k.vel.set(0, 0, 0);
        if (k.hookBeam && k.hookBeam.life > 0) { k.hookBeam.b.copy(chest(kActor, tmpW)); k.hookBeam.a.copy(S.strongman ? S.strongman.actor.handWorld : k.hookBeam.a); }
        tilt = -0.25 * (1 - u);
        if (u >= 1) stun(1);
        break;
      }
      case 'stunned': {
        k.vel.set(0, 0, 0);
        kActor.anim = 'idle'; kActor.animScale = 0.35;
        tilt = Math.sin(k.t * 7) * 0.24 * Math.max(0.3, 1 - k.t / k.dur);
        squash = 0.92;
        if (k.t > k.dur) { kActor.animScale = 1; k.mode = 'slowed'; k.t = 0; k.slow = 1; }
        break;
      }
      case 'slowed': {
        const away = Math.sign(k.pos.x - S.lantern.pos.x) || 1;
        tmpW.set(k.pos.x + away * 2, groundY, k.pos.z);
        clampArena(tmpW);
        steer(k, tmpW, 1.1 * 0.6, dt);
        kActor.anim = null;
        if (k.t > 0.8) escape();
        break;
      }
      default: break;
    }
    if (['stalk', 'stalkCursor', 'watch', 'blackout', 'recover', 'slowed'].includes(k.mode)) {
      k.pos.x += k.vel.x * dt; k.pos.z += k.vel.z * dt; k.pos.y = groundY;
      clampArena(k.pos);
      face(kActor, k.vel.x, k.vel.z, S.lantern.pos);
      // fear of the visitor's light: a Killer on foot backs away from it
      if (cursorOn && k.mode !== 'blackout' && k.mode !== 'stalkCursor' && k.mode !== 'watch' && groundDist(k.pos, cursorG) < CURSOR_R * 0.85) escape();
    } else if (k.mode === 'leap') face(kActor, k.vel.x, k.vel.z);
    kActor.lean += (lean - kActor.lean) * Math.min(1, dt * 10);
    kActor.tilt = tilt;
    kActor.squash += (squash - kActor.squash) * Math.min(1, dt * 18);
    // dash trail ribbon
    if (ribbon.visible) {
      for (let i = 0; i < TRAIL; i++) {
        const w = 0.016 * (1 - i / TRAIL) + 0.004;
        rPos.set([trail[i].x, trail[i].y + w, trail[i].z, trail[i].x, trail[i].y - w, trail[i].z], i * 6);
        rA[i * 2] = rA[i * 2 + 1] = 1 - i / TRAIL;
      }
      ribbonGeo.attributes.position.needsUpdate = true;
      ribbonGeo.attributes.aAlpha.needsUpdate = true;
    }
  }

  function hit(s) {
    const at = chest(s.actor, new V3());
    if (s.immune > 0) {
      fx.sprite({ pos: at, scale: 0.5, grow: 1.1, color: '#9df5ea', life: 0.3, alpha: 0.9, light: { radius: 0.12, intensity: 0.6 } });
      return;
    }
    fx.sprite({ pos: at, scale: 0.45, grow: 1.2, color: '#ff6b78', life: 0.32, alpha: 0.9, light: { radius: 0.12, intensity: 0.65 } });
    hooks.sparks?.(at, 8, 1.6, 1);
    const away = Math.sign(s.pos.x - k.pos.x) || 1;
    s.vel.set(away * 3.4, 0, rand(-0.6, 0.6));
    s.stagger = 0.85; s.mode = 'stagger'; s.modeT = 0.85;
    hooks.shake?.(0.02);
  }

  function dropSnare(x, z) {
    if (snares.length >= 3) { const old = snares.shift(); old.decal.life = 0.001; }
    const decal = fx.decal({ shape: 'sigil', x, z, sx: 0.9, sz: 0.9, color: '#d64854', alpha: 0.85, life: 1e9, fadeIn: 0.2, fadeOut: 0.3 });
    snares.push({ x, z, decal, armed: true, reveal: 0.5 });
  }
  function updateSnares(dt) {
    for (const sn of snares) {
      sn.reveal = Math.max(0, sn.reveal - dt);
      sn.decal.alpha = sn.armed ? (sn.reveal > 0 ? Math.min(1, sn.reveal * 2) * 0.85 : 0.04) : sn.decal.alpha * Math.exp(-dt * 3);
    }
  }

  function spawnDecoy() {
    decoy.on = true; decoy.life = 4.2;
    decoy.actor.group.visible = true;
    decoy.actor.group.position.set(clamp(k.pos.x + Math.sign(S.lantern.pos.x - k.pos.x) * 0.6, -A, A), groundY, k.pos.z);
    decoy.actor.setOpacity(0.55);
    hooks.dust?.(decoy.actor.group.position.clone(), 0.4);
  }
  function updateDecoy(dt) {
    if (!decoy.on) return;
    decoy.life -= dt;
    const p = decoy.actor.group.position;
    const tp = S.lantern.pos;
    const dx = tp.x - p.x, dz = tp.z - p.z, l = Math.hypot(dx, dz) || 1;
    decoy.vel.set((dx / l) * 1.3, 0, (dz / l) * 1.3);
    if (l > 0.8) { p.x += decoy.vel.x * dt; p.z += decoy.vel.z * dt; } else decoy.vel.set(0, 0, 0);
    decoy.actor.speed = l > 0.8 ? 1.3 : 0;
    face(decoy.actor, decoy.vel.x, decoy.vel.z, tp);
    decoy.actor.setOpacity(0.55 * Math.min(1, decoy.life / 0.6));
    if (decoy.life <= 0) { decoy.on = false; decoy.actor.group.visible = false; hooks.dust?.(p.clone(), 0.3); }
  }

  function updateSurvivors(t, dt) {
    const lantern = S.lantern;
    const front = Math.sign(k.pos.x - lantern.pos.x) || 1;
    const kGround = onGround();
    for (const s of survivors) {
      for (const key in s.cd) s.cd[key] = Math.max(0, s.cd[key] - dt);
      s.immune = Math.max(0, s.immune - dt);
      s.modeT -= dt;
      // snares
      for (const sn of snares) {
        if (sn.armed && Math.hypot(s.pos.x - sn.x, s.pos.z - sn.z) < 0.34 && s.rooted <= 0) {
          sn.armed = false; sn.decal.alpha = 1; sn.reveal = 0;
          s.rooted = 1.6; s.mode = 'rooted';
          fx.decal({ shape: 'zone', x: sn.x, z: sn.z, sx: 1.4, sz: 1.4, color: '#ff5a66', alpha: 0.8, life: 0.6, fadeIn: 0.03, fadeOut: 0.5 });
          hooks.sparks?.(s.pos.clone().setY(groundY + 0.1), 6, 1, 0.6);
        }
      }
      let speed = 1.1;
      if (s.mode === 'rooted') {
        s.rooted -= dt; s.vel.multiplyScalar(Math.exp(-dt * 12));
        s.actor.eyeLevel = 0.75 + 0.25 * Math.sin(t * 16);
        if (s.rooted <= 0) { s.mode = 'group'; s.actor.eyeLevel = 1; }
      } else if (s.mode === 'stagger') {
        s.stagger -= dt; s.vel.multiplyScalar(Math.exp(-dt * 4));
        s.actor.tilt = Math.sign(s.vel.x) * 0.3 * Math.max(0, s.stagger);
        s.actor.lean = -0.25 * Math.max(0, s.stagger);
        if (s.stagger <= 0) { s.actor.tilt = 0; s.actor.lean = 0; flee(s, 0.7); }
      } else if (s.mode === 'flee') {
        steer(s, s.target, 3.0, dt); speed = 3;
        if (s.modeT <= 0) s.mode = 'group';
      } else if (s.mode === 'engage') {
        const side = Math.sign(s.pos.x - k.pos.x) || 1;
        tmpW.set(k.pos.x + side * 0.6, groundY, k.pos.z);
        steer(s, tmpW, 3.2, dt);
        s.strikeT -= dt;
        if (groundDist(s.pos, tmpW) < 0.35 && s.strikeT <= 0 && k.mode === 'stunned') { s.strikeT = 0.45; heavyStrike(s); }
        if (k.mode !== 'stunned') s.mode = 'group';
      } else {
        // group: the Lantern leads, the others hold their slots around it
        if (s === lantern) {
          s.wanderT -= dt;
          if (s.wanderT <= 0) {
            s.wanderT = rand(3.2, 5.6);
            let x;
            if (cursorOn && Math.random() < 0.6) x = clamp(cursorG.x + rand(-1.2, 1.2), -A, A);
            else x = -(Math.sign(s.pos.x) || 1) * rand(0.62, 0.95) * A; // gutter to gutter, behind the reading column
            s.target.set(x, groundY, rand(Z_FAR + 0.25, Z_NEAR - 0.2));
          }
        } else {
          const [f, lat] = SLOTS[s.id];
          const wob = Math.sin(t * 0.8 + s.wob) * 0.18;
          s.target.set(lantern.pos.x + front * f + wob, groundY, lantern.pos.z + lat + Math.cos(t * 0.6 + s.wob) * 0.1);
          clampArena(s.target);
        }
        const d = groundDist(s.pos, s.target);
        speed = d > 1.1 ? 2.8 : 1.15;
        steer(s, s.target, speed, dt);
      }
      // separation
      for (const o of survivors) {
        if (o === s) continue;
        const dx = s.pos.x - o.pos.x, dz = s.pos.z - o.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.55 && d > 0.0001) { s.pos.x += (dx / d) * (0.55 - d) * 0.5; s.pos.z += (dz / d) * (0.55 - d) * 0.5; }
      }
      if (s.mode !== 'rooted') { s.pos.x += s.vel.x * dt; s.pos.z += s.vel.z * dt; }
      s.pos.y = groundY;
      clampArena(s.pos);
      if (s.mode !== 'stagger') face(s.actor, s.vel.x, s.vel.z, k.pos);
      if (s.mode !== 'stagger') { s.actor.lean += ((Math.hypot(s.vel.x, s.vel.z) > 2 ? 0.18 : 0) - s.actor.lean) * Math.min(1, dt * 8); s.actor.tilt *= 0.9; }
    }

    // ---------- abilities (one at a time, so each one reads) ----------
    if (globalCd > 0) return;
    const dL = groundDist(lantern.pos, k.pos);
    const act = (s, key, cd, fn) => { s.cd[key] = cd; globalCd = 0.55; fn(); return true; };
    if (S.fighter && k.mode === 'stunned' && S.fighter.mode !== 'engage' && S.fighter.mode !== 'stagger') { S.fighter.mode = 'engage'; S.fighter.strikeT = 0.15; return; }
    if (kGround && k.mode !== 'stunned' && dL < 3.4 && lantern.cd.burst <= 0 && lantern.mode !== 'stagger') {
      act(lantern, 'burst', 6, () => burstFrom(lantern.actor.handWorld.clone()));
      return;
    }
    if (!kGround && lantern.cd.beacon <= 0 && !beacons.length && lantern.mode === 'group') {
      act(lantern, 'beacon', 14, () => {
        beacons.push({ x: lantern.pos.x, z: lantern.pos.z, r: 2, life: 6 });
        fx.decal({ shape: 'zone', x: lantern.pos.x, z: lantern.pos.z, sx: 4, sz: 4, color: '#ffb34d', alpha: 0.7, life: 6, fadeIn: 0.25, fadeOut: 0.8, light: { radius: 0.14, intensity: 0.32 } });
      });
      return;
    }
    if (S.mage && S.mage.cd.smite <= 0 && k.mode !== 'leap' && k.mode !== 'crouch' && S.mage.mode !== 'stagger') { act(S.mage, 'smite', 4.2, () => smite(S.mage)); return; }
    if (S.mage && kGround && k.mode !== 'stunned' && S.mage.cd.barrage <= 0 && groundDist(S.mage.pos, k.pos) < 7) { act(S.mage, 'barrage', 10, () => barrage(S.mage)); return; }
    if (S.strongman && kGround && !['stunned', 'pulled', 'blackout'].includes(k.mode) && S.strongman.cd.hook <= 0 && groundDist(S.strongman.pos, k.pos) < 5.5 && groundDist(S.strongman.pos, k.pos) > 1.4) {
      act(S.strongman, 'hook', 8, () => hook(S.strongman));
      return;
    }
    if (S.strongman && S.strongman.cd.iron <= 0 && kGround && groundDist(S.strongman.pos, k.pos) < 3) {
      act(S.strongman, 'iron', 13, () => { S.strongman.immune = 5; fx.aura({ follow: S.strongman.pos, life: 5 }); fx.decal({ shape: 'zone', x: S.strongman.pos.x, z: S.strongman.pos.z, sx: 1.6, sz: 1.6, color: '#66d9cc', alpha: 0.8, life: 5, fadeIn: 0.2, fadeOut: 0.6, follow: S.strongman.pos }); });
      return;
    }
    if (S.fighter && kGround && k.mode !== 'stunned' && S.fighter.cd.line <= 0 && groundDist(S.fighter.pos, k.pos) < 6 && S.fighter.mode === 'group') {
      act(S.fighter, 'line', 9, () => lineStrike(S.fighter));
    }
  }

  // ---------- public ----------
  const api = {
    group, survivors, killer: k, lanternLight, lights: lightsOut,
    /** Each character's root, for warming them up one at a time. */
    get heavy() { return [...survivors.map((s) => s.actor.group), kActor.group, ...ghosts.map((g) => g.group), decoy.actor.group]; },
    get arenaHalf() { return A; },
    resize, update, pose, burstAt,
    /** For visual checks: fire one ability on demand. */
    test(name) {
      const m = { burst: () => burstFrom(S.lantern.actor.handWorld.clone()), smite: () => S.mage && smite(S.mage), barrage: () => S.mage && barrage(S.mage), hook: () => S.strongman && hook(S.strongman), line: () => S.fighter && lineStrike(S.fighter), iron: () => S.strongman && (S.strongman.immune = 5, fx.aura({ follow: S.strongman.pos, life: 5 })), beacon: () => fx.decal({ shape: 'zone', x: S.lantern.pos.x, z: S.lantern.pos.z, sx: 4, sz: 4, color: '#ffb34d', alpha: 0.7, life: 6, fadeIn: 0.25, fadeOut: 0.8 }), snare: () => dropSnare(k.pos.x, k.pos.z), decoy: () => spawnDecoy(), dash: () => startDash(S.lantern), stun: () => stun(2) };
      m[name]?.();
    },
    dash() { if (onGround() && ['stalk', 'watch', 'stalkCursor', 'land'].includes(k.mode)) startDash(k.target || S.lantern); else if (k.mode === 'perch') { const spot = groundSpotNear(S.lantern.pos); if (spot) leap(spot, -1); } },
    /** Make everything that is normally hidden visible, for precompiling materials. */
    showAll(on) {
      ghosts.forEach((g) => { g.group.visible = on; });
      decoy.actor.group.visible = on || decoy.on;
      ribbon.visible = on;
    },
    dispose() {
      boxGeo.dispose(); stoneMat.dispose(); ribbonGeo.dispose(); ribbonMat.dispose();
      [...survivors.map((s) => s.actor), kActor, decoy.actor, ...ghosts].forEach((a) => a.dispose());
      lanternGlow.material.dispose(); dazed.forEach((d) => d.material.dispose()); poolGeo.dispose(); poolMat.dispose();
    },
  };
  k.pos.copy(new V3(0, groundY, -5));
  return api;
}
