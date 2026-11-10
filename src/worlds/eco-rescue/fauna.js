// Animals around the camp: small herds (deer with a stag, horses, alpacas) walking through the
// midground behind the fire, stopping to graze, galloping off together when the pointer comes
// close; a wolf and a fox on their own; procedural rabbits hopping nearer the camp. Clicking an
// animal loots it like the game does (4 random drops; only rabbits pay: 4 loot points x 200).
// The broken helicopter on the left flies away once all four parts are found.
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { rollDrops, ITEM_ART } from './bank.js';
import { halfWidth, mulberry } from './land.js';

const SPECIES = {
  deer: { file: 'models/deer.glb', height: 1.5, walk: 'Walk', run: 'Gallop', idle: 'Idle', walkSpeed: 1.1, runSpeed: 6.6, walkRate: 0.95, runRate: 1.15 },
  stag: { file: 'models/stag.glb', height: 1.95, walk: 'Walk', run: 'Gallop', idle: 'Idle', walkSpeed: 1.1, runSpeed: 6.4, walkRate: 0.9, runRate: 1.1 },
  horse: { file: 'models/horse.glb', height: 1.75, walk: 'Walk', run: 'Gallop', idle: 'Idle', walkSpeed: 1.3, runSpeed: 7.6, walkRate: 0.95, runRate: 1.1 },
  alpaca: { file: 'models/alpaca.glb', height: 1.6, walk: 'Walk', run: 'Gallop', idle: 'Idle', walkSpeed: 0.95, runSpeed: 5.2, walkRate: 1.0, runRate: 1.15 },
  wolf: { file: 'models/wolf.glb', height: 0.95, walk: 'Walk', run: 'Gallop', idle: 'Idle', walkSpeed: 1.35, runSpeed: 6.8, walkRate: 1.0, runRate: 1.2 },
  fox: { file: 'models/fox.glb', height: 0.6, walk: 'Walk', run: 'Run', idle: 'Survey', walkSpeed: 1.0, runSpeed: 5.0, walkRate: 1.0, runRate: 1.1 },
};
const HERDS = {
  desktop: [
    { kinds: ['deer', 'deer', 'stag'], band: [-2.2, -4.4], gap: 1.8 },
    { kinds: ['horse', 'horse', 'horse'], band: [-4.8, -7.6], gap: 2.5 },
    { kinds: ['alpaca', 'alpaca'], band: [-0.6, -2.4], gap: 1.7 },
    { kinds: ['wolf'], band: [-1.5, -6] },
    { kinds: ['fox'], band: [0.4, -3] },
  ],
  mobile: [
    { kinds: ['deer', 'stag'], band: [-2.2, -4.4], gap: 1.8 },
    { kinds: ['horse', 'horse'], band: [-4.8, -7.6], gap: 2.5 },
    { kinds: ['fox'], band: [0.4, -3] },
  ],
};
const BLOCK = 'a, button, input, select, textarea, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .sheet, .reel-card, .reel-drum, .chrome, .pager, .hud, .demo, .case-role, .facts, .toc, figure, p, h1, h2, h3, h4, li, dd, dt, table, .stat, .case-next, .site-footer, .lightbox, .eco-hud';

export function createFauna(THREE, ctx, shared, { isMobile, quality }) {
  const group = new THREE.Group();
  const herds = [];
  const rabbits = [];
  const rnd = mulberry(11);
  let camera = null, active = false, lootNoteShown = false;
  const tmpV = new THREE.Vector3();

  const project = (x, y, z) => {
    tmpV.set(x, y, z).project(camera);
    return { x: (tmpV.x * 0.5 + 0.5) * window.innerWidth, y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight, z: tmpV.z };
  };
  // how far off-screen animals turn up and vanish (a narrow phone view wastes less time out there)
  const bound = (z) => halfWidth(camera, camera.position.z - z) + (camera.aspect < 1 ? 2.5 : 4);
  const inView = (x, z) => Math.abs(x) < halfWidth(camera, camera.position.z - z) - 1;
  const lerpBand = ([a, b]) => a + (b - a) * rnd();

  // ---------- skinned GLB animals ----------
  const sources = {};
  async function loadSpecies(kind) {
    if (sources[kind]) return sources[kind];
    const spec = SPECIES[kind];
    sources[kind] = ctx.loadGLTF(spec.file).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const scale = spec.height / Math.max(size.y, 1e-4);
      return { gltf, scale, lift: -box.min.y * scale, facesZ: size.z >= size.x };
    });
    return sources[kind];
  }

  function makeMember(kind, src) {
    const spec = SPECIES[kind];
    const model = cloneSkinned(src.gltf.scene);
    model.scale.setScalar(src.scale);
    model.position.y = src.lift;
    if (!src.facesZ) model.rotation.y = -Math.PI / 2;
    model.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if ('metalness' in m) { m.metalness = 0; m.roughness = 0.85; } });
      }
    });
    const root = new THREE.Group();
    root.add(model);
    group.add(root);
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    src.gltf.animations.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    const m = { kind, spec, root, mixer, actions, current: null, x: 0, z: 0, yaw: Math.PI / 2, height: spec.height, looted: false, ox: 0, oz: 0 };
    m.play = (name, rate = 1, fade = 0.35) => {
      const next = actions[name];
      if (!next) return;
      next.timeScale = rate;
      if (m.current === next) return;
      next.reset().setEffectiveWeight(1).fadeIn(fade).play();
      if (name === spec.idle) next.time = Math.random() * next.getClip().duration;
      m.current?.fadeOut(fade);
      m.current = next;
    };
    return m;
  }

  function formation(h) {
    h.members.forEach((m, i) => {
      const rank = i === 0 ? 0 : i;
      m.ox = -h.dir * rank * h.gap * (0.85 + ((i * 0.37) % 0.3));
      m.oz = i === 0 ? 0 : (i % 2 ? 0.6 : -0.6) * Math.ceil(i / 2);
    });
  }

  function placeHerd(h, x, dir, z = lerpBand(h.band)) {
    h.dir = dir;
    h.z = z;
    h.x = x;
    formation(h);
    h.members.forEach((m) => {
      m.x = h.x + m.ox; m.z = h.z + m.oz; m.looted = false;
      m.yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      m.root.visible = true;
      m.root.position.set(m.x, 0, m.z);
      m.root.rotation.y = m.yaw;
    });
  }

  function setHerdState(h, state) {
    h.state = state;
    h.members.forEach((m) => {
      if (state === 'walk') m.play(m.spec.walk, m.spec.walkRate * (h.speed / m.spec.walkSpeed));
      else if (state === 'flee') m.play(m.spec.run, m.spec.runRate, 0.2);
      else if (state === 'graze') m.play(m.spec.idle, 0.8 + Math.random() * 0.4, 0.5);
    });
  }

  // ---------- procedural rabbit ----------
  function makeRabbit() {
    const fur = new THREE.MeshLambertMaterial({ color: '#8d7a66' });
    const pale = new THREE.MeshLambertMaterial({ color: '#d8ccbb' });
    const ink = new THREE.MeshLambertMaterial({ color: '#120d0a' });
    const pink = new THREE.MeshLambertMaterial({ color: '#c79a8e' });
    const sphere = new THREE.SphereGeometry(0.5, 14, 10);
    const body = new THREE.Group();
    const torso = new THREE.Mesh(sphere, fur); torso.scale.set(0.34, 0.3, 0.46); torso.position.set(0, 0.25, -0.02);
    const haunch = new THREE.Mesh(sphere, fur); haunch.scale.set(0.36, 0.3, 0.3); haunch.position.set(0, 0.2, -0.14);
    const head = new THREE.Group(); head.position.set(0, 0.44, 0.2);
    const skull = new THREE.Mesh(sphere, fur); skull.scale.set(0.22, 0.2, 0.26);
    const snout = new THREE.Mesh(sphere, pale); snout.scale.set(0.1, 0.08, 0.08); snout.position.set(0, -0.03, 0.12);
    const eyeL = new THREE.Mesh(sphere, ink); eyeL.scale.setScalar(0.045); eyeL.position.set(0.075, 0.03, 0.07);
    const eyeR = eyeL.clone(); eyeR.position.x = -0.075;
    const earGeo = new THREE.SphereGeometry(0.5, 10, 8);
    const earL = new THREE.Group(); earL.position.set(0.05, 0.08, -0.02); earL.rotation.set(-0.35, 0, -0.18);
    const earLo = new THREE.Mesh(earGeo, fur); earLo.scale.set(0.07, 0.3, 0.04); earLo.position.y = 0.14;
    const earLi = new THREE.Mesh(earGeo, pink); earLi.scale.set(0.04, 0.24, 0.02); earLi.position.set(0, 0.14, 0.015);
    earL.add(earLo, earLi);
    const earR = earL.clone(); earR.position.x = -0.05; earR.rotation.z = 0.18;
    head.add(skull, snout, eyeL, eyeR, earL, earR);
    const tail = new THREE.Mesh(sphere, pale); tail.scale.setScalar(0.12); tail.position.set(0, 0.3, -0.3);
    const footL = new THREE.Mesh(sphere, fur); footL.scale.set(0.09, 0.07, 0.22); footL.position.set(0.11, 0.035, -0.04);
    const footR = footL.clone(); footR.position.x = -0.11;
    body.add(torso, haunch, head, tail, footL, footR);
    body.scale.setScalar(1.15);
    const root = new THREE.Group();
    root.add(body);
    group.add(root);
    return { kind: 'rabbit', root, body, head, earL, earR, height: 0.7, x: 0, z: 1.6, dir: 1, state: 'walk', timer: 0, hop: 0, hops: 0, hopRest: rnd() * 1.5, looted: false, walkSpeed: 1.5, runSpeed: 4.2 };
  }

  function animateRabbit(a, dt, t) {
    const fleeing = a.state === 'flee';
    const moving = a.state === 'walk' || fleeing;
    if (moving && a.hopRest <= 0) {
      a.hop += dt / (fleeing ? 0.32 : 0.42);
      if (a.hop >= 1) {
        a.hop = 0; a.hops += 1;
        if (!fleeing && a.hops >= 3 + Math.floor(rnd() * 3)) { a.hops = 0; a.hopRest = 0.6 + rnd() * 1.8; }
      }
      const s = Math.sin(a.hop * Math.PI);
      a.body.position.y = s * (fleeing ? 0.34 : 0.24);
      a.body.rotation.x = Math.cos(a.hop * Math.PI) * 0.32;
      a.x += a.dir * (fleeing ? a.runSpeed : a.walkSpeed) * dt * 1.6;
      a.body.scale.set(1.15, 1.15 * (1 + s * 0.08), 1.15);
    } else {
      a.hopRest -= dt;
      a.body.position.y *= 0.8;
      a.body.rotation.x *= 0.8;
      a.head.rotation.x = Math.sin(t * 9 + a.z) * 0.05;
      a.earL.rotation.z = -0.18 + Math.sin(t * 3 + a.z) * 0.08;
      a.earR.rotation.z = 0.18 - Math.sin(t * 3.4 + a.z) * 0.08;
    }
  }

  // ---------- helicopter (broken on the beach until the parts are found) ----------
  const heli = new THREE.Group();
  const olive = new THREE.MeshLambertMaterial({ color: '#59634a' });
  const dark = new THREE.MeshLambertMaterial({ color: '#22261c' });
  const glass = new THREE.MeshLambertMaterial({ color: '#1e2a36', emissive: new THREE.Color('#0d1622') });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 1.9, 6, 14), olive); hull.rotation.z = Math.PI / 2; hull.position.y = 1.0;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), glass); nose.scale.set(1.0, 0.75, 0.9); nose.position.set(1.35, 1.12, 0);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 3.0, 8), olive); boom.rotation.z = Math.PI / 2; boom.position.set(-2.55, 1.28, 0);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.07), olive); fin.position.set(-3.92, 1.68, 0); fin.rotation.z = -0.32;
  const skidGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6);
  const skid1 = new THREE.Mesh(skidGeo, dark); skid1.rotation.z = Math.PI / 2; skid1.position.set(0.1, 0.06, 0.62);
  const skid2 = skid1.clone(); skid2.position.z = -0.62;
  const strutGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 5);
  const struts = [[0.7, 0.62], [-0.5, 0.62], [0.7, -0.62], [-0.5, -0.62]].map(([x, z]) => { const s = new THREE.Mesh(strutGeo, dark); s.position.set(x, 0.33, z * 0.85); return s; });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.42, 8), dark); mast.position.set(0, 1.92, 0);
  const rotor = new THREE.Group(); rotor.position.set(0, 2.15, 0);
  const bladeGeo = new THREE.BoxGeometry(4.2, 0.035, 0.2);
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(bladeGeo, dark); b.rotation.y = (i * Math.PI) / 2; rotor.add(b); }
  const tailRotor = new THREE.Group(); tailRotor.position.set(-3.96, 1.7, 0.09);
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.04), dark); b.rotation.x = (i * Math.PI) / 2; tailRotor.add(b); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3020' }));
  beacon.position.set(-4.0, 2.12, 0);
  heli.add(hull, nose, boom, fin, skid1, skid2, ...struts, mast, rotor, tailRotor, beacon);
  group.add(heli);
  const heliState = { mode: 'broken', t: 0, spin: 0, home: new THREE.Vector3(), timer: 0 };
  const setBroken = () => {
    heliState.mode = 'broken'; heliState.t = 0; heliState.spin = 0;
    rotor.visible = false; tailRotor.visible = false; beacon.visible = false;
    heli.position.copy(heliState.home);
    heli.rotation.set(0.04, 0.42, 0.11);
    heli.visible = true;
  };
  function updateHeli(dt) {
    const h = heliState;
    if (h.mode === 'broken') return;
    h.t += dt;
    if (h.mode === 'repair') {
      rotor.visible = true; tailRotor.visible = true; beacon.visible = true;
      const k = Math.min(1, h.t / 1.4);
      rotor.scale.setScalar(0.3 + 0.7 * k);
      h.spin = 26 * k * k;
      heli.rotation.z += (0 - heli.rotation.z) * (1 - Math.exp(-dt * 3));
      heli.rotation.x += (0 - heli.rotation.x) * (1 - Math.exp(-dt * 3));
      if (h.t > 1.5) { h.mode = 'fly'; h.t = 0; }
    } else if (h.mode === 'fly') {
      const k = h.t;
      heli.position.y = h.home.y + Math.min(k, 1.2) ** 2 * 1.2 + Math.max(0, k - 1.2) * 3.2;
      heli.position.x += dt * Math.max(0, k - 1.0) * 6.5;
      heli.position.z -= dt * Math.max(0, k - 1.0) * 5;
      heli.rotation.z += (-0.22 * Math.min(1, Math.max(0, k - 0.9)) - heli.rotation.z) * (1 - Math.exp(-dt * 2));
      heli.rotation.y += (0.1 - heli.rotation.y) * (1 - Math.exp(-dt * 0.8));
      if (k > 9) { h.mode = 'gone'; h.timer = 40; heli.visible = false; }
    } else if (h.mode === 'gone') {
      h.timer -= dt;
      if (h.timer <= 0) setBroken();
    }
    rotor.rotation.y += h.spin * dt;
    tailRotor.rotation.z += h.spin * 1.6 * dt;
    beacon.visible = h.mode !== 'gone' && Math.sin(performance.now() / 500) > 0;
  }

  // ---------- pops in the fx layer ----------
  function pop(html, x, y, delay = 0) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'eco-pop';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.innerHTML = html;
      ctx.fx.appendChild(el);
      setTimeout(() => el.remove(), 1600);
    }, delay);
  }

  // ---------- looting ----------
  function loot(target, herd, screen) {
    target.looted = true;
    const coins = target.kind === 'rabbit' ? 4 * 200 : 0;
    const drops = rollDrops();
    const { x, y } = screen;
    if (coins) for (let i = 0; i < 4; i++) pop('<span class="eco-pop-coin">+200</span>', x + (i - 1.5) * 30, y - 24 - i * 10, i * 140);
    else if (!lootNoteShown) { lootNoteShown = true; pop('<span class="eco-pop-note">No coins: only rabbits pay</span>', x, y - 48, 0); }
    drops.forEach((d, i) => pop(`<span class="eco-pop-item"><img src="${ctx.url(`media/eco-rescue/${ITEM_ART[d]}-480.webp`)}" alt=""></span>`, x + (i - 1.5) * 48, y + 26, 280 + i * 120));
    ctx.emit('loot', { species: target.kind, coins, drops });
    const away = target.x < camera.position.x ? -1 : 1;
    if (herd) { herd.dir = away; herd.timer = 4; setHerdState(herd, 'flee'); }
    else { target.state = 'flee'; target.timer = 4; target.dir = away; }
  }

  // ---------- pointer: shy animals, click to loot ----------
  let hoverTarget = null, lastPointer = { x: -1, y: -1, t: 0 };
  const isEmptyTarget = (el) => !!el && !el.closest?.(BLOCK);
  function allTargets() {
    const out = [];
    herds.forEach((h) => { if (h.state !== 'gone') h.members.forEach((m) => out.push([m, h])); });
    rabbits.forEach((r) => { if (r.state !== 'gone') out.push([r, null]); });
    return out;
  }
  function pick(px, py) {
    let best = null, bestD = Infinity;
    for (const [m, h] of allTargets()) {
      if (m.looted || !m.root.visible) continue;
      const c = project(m.x, m.height * 0.5, m.z);
      if (c.z > 1) continue;
      const topY = project(m.x, m.height, m.z).y;
      const r = Math.max(26, Math.abs(c.y - topY) * 1.35);
      const d = Math.hypot(px - c.x, py - c.y);
      if (d < r && d < bestD) { best = { m, h, s: c }; bestD = d; }
    }
    return best;
  }
  const onDown = (e) => {
    if (!active || !camera || e.button !== 0 || !isEmptyTarget(e.target)) return;
    const hit = pick(e.clientX, e.clientY);
    if (hit) loot(hit.m, hit.h, hit.s);
  };
  const onMove = (e) => { hoverTarget = e.target; lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  const pointerNear = (x, y, z, h) => {
    // within about one body height of the animal on screen
    const c = project(x, h * 0.5, z);
    const tall = Math.abs(project(x, h, z).y - project(x, 0, z).y);
    return Math.hypot(lastPointer.x - c.x, lastPointer.y - c.y) < 25 + tall * 0.75 ? c : null;
  };

  // ---------- herds ----------
  function respawnHerd(h) {
    const dir = rnd() < 0.5 ? -1 : 1;
    const z = lerpBand(h.band);
    placeHerd(h, -dir * (bound(z) + 2), dir, z);
    setHerdState(h, 'walk');
  }

  function updateHerd(h, t, dt, input) {
    if (h.state === 'gone') {
      h.timer -= dt;
      if (h.timer <= 0) respawnHerd(h);
      return;
    }
    // shy: the whole herd gallops off when the pointer comes close and moves
    if (active && h.state !== 'flee' && input.pointer.active && performance.now() - lastPointer.t < 250) {
      for (const m of h.members) {
        const c = pointerNear(m.x, 0, m.z, m.height);
        if (c) {
          h.dir = c.x < lastPointer.x ? -1 : 1;
          h.timer = 3 + rnd();
          setHerdState(h, 'flee');
          break;
        }
      }
    }
    const lim = bound(h.z);
    const onScreen = inView(h.x, h.z);
    if (h.state === 'walk') {
      h.x += h.dir * h.speed * dt;
      if (onScreen && h.grazed < 2 && rnd() < 0.07 * dt) { h.grazed += 1; h.timer = 4 + rnd() * 5; setHerdState(h, 'graze'); }
    } else if (h.state === 'graze') {
      h.timer -= dt;
      if (h.timer <= 0) {
        if (rnd() < 0.2) h.dir = -h.dir;
        setHerdState(h, 'walk');
      }
    } else if (h.state === 'flee') {
      h.x += h.dir * h.run * dt;
      h.timer -= dt;
      if (h.timer <= 0) setHerdState(h, 'walk');
    }
    // members follow their places in the formation, with a little lag
    let allGone = true;
    h.members.forEach((m) => {
      if (h.state !== 'graze') {
        const tx = h.x + m.ox, tz = h.z + m.oz;
        const sp = h.state === 'flee' ? h.run : h.speed;
        m.x += h.dir * sp * dt + (tx - m.x) * Math.min(1, dt * 1.6);
        m.z += (tz - m.z) * Math.min(1, dt * 1.2);
      }
      const want = h.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      m.yaw += (want - m.yaw) * (1 - Math.exp(-dt * (h.state === 'flee' ? 10 : 3)));
      m.root.position.set(m.x, 0, m.z);
      m.root.rotation.y = m.yaw;
      m.mixer.update(dt);
      if ((h.dir > 0 && m.x < lim) || (h.dir < 0 && m.x > -lim)) allGone = false;
    });
    if (allGone) {
      h.state = 'gone';
      h.timer = camera.aspect < 1 ? 0.8 + rnd() * 2.5 : 1.5 + rnd() * 5;
      h.grazed = 0;
      h.members.forEach((m) => { m.root.visible = false; m.looted = false; });
    }
  }

  function updateRabbit(a, t, dt, input) {
    if (a.state === 'gone') {
      a.timer -= dt;
      if (a.timer <= 0) {
        a.dir = rnd() < 0.5 ? -1 : 1;
        a.z = 0.8 + rnd() * 1.8;
        a.x = -a.dir * bound(a.z);
        a.state = 'walk'; a.looted = false; a.root.visible = true;
      }
      return;
    }
    if (active && !a.looted && a.state !== 'flee' && input.pointer.active && performance.now() - lastPointer.t < 250) {
      const c = pointerNear(a.x, 0, a.z, a.height);
      if (c) { a.state = 'flee'; a.timer = 2.4; a.dir = c.x < lastPointer.x ? -1 : 1; }
    }
    animateRabbit(a, dt, t);
    const lim = bound(a.z);
    if (a.state === 'walk' && inView(a.x, a.z) && rnd() < 0.08 * dt) { a.state = 'idle'; a.timer = 1.5 + rnd() * 2.5; }
    else if (a.state === 'idle') { a.timer -= dt; if (a.timer <= 0) { if (rnd() < 0.3) a.dir = -a.dir; a.state = 'walk'; } }
    else if (a.state === 'flee') { a.timer -= dt; if (a.timer <= 0 && !a.looted) a.state = 'walk'; }
    if ((a.dir > 0 && a.x > lim) || (a.dir < 0 && a.x < -lim)) { a.state = 'gone'; a.timer = 1 + rnd() * 4; a.root.visible = false; return; }
    a.root.position.set(a.x, 0, a.z);
    const want = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    a.root.rotation.y += (want - a.root.rotation.y) * (1 - Math.exp(-dt * (a.state === 'flee' ? 12 : 5)));
  }

  return {
    group,
    get animals() { return [...herds.flatMap((h) => h.members), ...rabbits]; },
    herds, rabbits,
    async load(cam, { late } = {}) {
      camera = cam;
      const defs = isMobile ? HERDS.mobile : HERDS.desktop;
      await Promise.all([...new Set(defs.flatMap((d) => d.kinds))].map((k) => loadSpecies(k).catch((e) => { console.warn('[eco] animal failed', k, e); return null; })));
      for (const def of defs) {
        const members = [];
        for (const k of def.kinds) { const src = await sources[k]?.catch?.(() => null); if (src) members.push(makeMember(k, src)); }
        if (!members.length) continue;
        const speed = Math.min(...members.map((m) => m.spec.walkSpeed));
        const run = Math.min(...members.map((m) => m.spec.runSpeed));
        herds.push({ members, band: def.band, gap: def.gap || 2, speed, run, x: 0, z: 0, dir: 1, state: 'walk', timer: 0, grazed: 0 });
      }
      for (let i = 0; i < (isMobile ? 1 : 3); i++) rabbits.push(makeRabbit());
      // Models that arrive after the world is already showing walk in from the edges.
      if (late?.() && !ctx.reducedMotion) {
        herds.forEach((h, i) => { h.state = 'gone'; h.timer = 1.2 + i * 1.4; h.members.forEach((m) => { m.root.visible = false; }); });
        rabbits.forEach((r, i) => { r.state = 'gone'; r.timer = 1.6 + i * 1.7; r.root.visible = false; });
        return;
      }
      // Otherwise spread across the view at once, so the camp is alive straight away (and in the still frame)
      herds.forEach((h, i) => {
        const dir = i % 2 ? -1 : 1;
        const z = lerpBand(h.band);
        const lim = halfWidth(camera, camera.position.z - z) - 1;
        placeHerd(h, ((((i * 0.41) + 0.18) % 1) * 2 - 1) * lim * 0.75, dir, z);
        if (i === 1 || i === 2) { h.timer = 3 + rnd() * 4; h.grazed = 1; setHerdState(h, 'graze'); } else setHerdState(h, 'walk');
        h.members.forEach((m) => m.mixer.update(rnd() * 2));
      });
      rabbits.forEach((r, i) => {
        r.z = 0.9 + i * 0.7;
        r.dir = i % 2 ? 1 : -1;
        r.x = ((i * 0.53 + 0.31) % 1 * 2 - 1) * (halfWidth(camera, camera.position.z - r.z) - 1) * 0.7;
        r.root.position.set(r.x, 0, r.z);
        r.root.rotation.y = r.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      });
      if (late?.()) ctx.stage?.requestFrame?.();
    },
    layout(cam, home) {
      camera = cam;
      heliState.home.copy(home);
      if (heliState.mode === 'broken') setBroken();
    },
    setActive(on) { active = on; if (!on) document.documentElement.classList.remove('eco-loot-hover'); },
    flyaway() { if (heliState.mode === 'broken') { heliState.mode = 'repair'; heliState.t = 0; } },
    update(t, dt, input) {
      herds.forEach((h) => updateHerd(h, t, dt, input));
      rabbits.forEach((r) => updateRabbit(r, t, dt, input));
      updateHeli(dt);
      if (active && hoverTarget && performance.now() - lastPointer.t < 1500) {
        const over = isEmptyTarget(hoverTarget) && !!pick(lastPointer.x, lastPointer.y);
        document.documentElement.classList.toggle('eco-loot-hover', over);
      }
    },
    dispose() {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
    },
  };
}
