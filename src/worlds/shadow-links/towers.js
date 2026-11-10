// Ruined towers built from stone blocks. Every so often one cracks with an ember glow,
// its top breaks off and tumbles, the rubble settles and sinks into the fog, and the
// tower slowly rebuilds itself in the dark.
const G = 9.8;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const DEFS = [
  // The Bell Tower stands closest, on the right, so its collapse reads clearly; only its spire breaks.
  { x: 4.6, z: -7.5, w: 2.0, h: 8.2, d: 1.6, window: [0.5, 0.68], winW: 0.27, seed: 11, bell: true, slope: -0.18, notch: [0.45, 0.35, 0.9], crack: [0.72, 0.8] },
  { x: 9.8, z: -15, w: 3.8, h: 6.4, d: 2.2, arch: true, seed: 23, slope: 0.32, notch: [-0.6, 0.5, 1.6], crack: [0.5, 0.62] },
  { x: -8.8, z: -16, w: 3.4, h: 7.0, d: 1.8, arch: true, seed: 37, slope: -0.4, notch: [0.9, 0.4, 2.2], crack: [0.5, 0.62] },
  { x: -1.2, z: -28, w: 1.5, h: 11, d: 1.4, window: [0.62, 0.74], winW: 0.2, seed: 41, slope: 0.5, crack: [0.6, 0.7] },
  { x: 15.5, z: -26, w: 2.4, h: 9.4, d: 2.0, window: [0.45, 0.6], winW: 0.2, seed: 53, slope: -0.3, crack: [0.6, 0.7] },
];

export function createTowers(ctx, { groundY }) {
  const { THREE } = ctx;
  const towers = [];
  const blocks = [];
  for (const def of DEFS) {
    const rnd = mulberry(def.seed);
    const tower = { def, blocks: [], phase: 'intact', t: 0, crackY: 0, fall: 1 };
    let y = groundY;
    let row = 0;
    // broken, slanted top with a notch, plus erosion that eats the upper edges
    const jag = (x) => def.h * (0.86 + (def.slope || 0) * (x / def.w)) - (def.notch && Math.abs(x - def.notch[0]) < def.notch[1] ? def.notch[2] : 0) + Math.sin(x * 7.3 + def.seed) * 0.18;
    while (y < groundY + def.h) {
      const rh = 0.38 + rnd() * 0.2;
      const taper = 1 - ((y - groundY) / def.h) * 0.14;
      const half = (def.w * taper) / 2;
      let x = -half - (row % 2 ? 0.22 : 0);
      while (x < half - 0.05) {
        const bw = Math.min(0.42 + rnd() * 0.55, half - x);
        const cx = x + bw / 2;
        const ly = (y - groundY) / def.h;
        x += bw;
        if (bw < 0.12) continue;
        if (y - groundY + rh > jag(cx)) continue; // the broken top
        const edge = Math.abs(cx) / Math.max(0.3, half);
        if (ly > 0.5 && rnd() < (ly - 0.5) * 0.9 * edge * edge) continue; // eroded edges
        if (def.window && ly > def.window[0] && Math.abs(cx) < def.w * (def.winW || 0.2) && ly < def.window[1] + 0.05 * Math.sqrt(Math.max(0, 1 - (cx / (def.w * (def.winW || 0.2))) ** 2))) continue;
        if (def.arch) {
          const ax = cx / (def.w * 0.26);
          const top = 0.42 + 0.12 * Math.sqrt(Math.max(0, 1 - ax * ax));
          if (Math.abs(ax) < 1 && ly < top) continue;
        }
        const b = {
          tower,
          size: new THREE.Vector3(bw * 0.95, rh * 0.94, def.d * (0.88 + rnd() * 0.18)),
          rest: new THREE.Vector3(def.x + cx, y + rh / 2, def.z + (rnd() - 0.5) * 0.12),
          restRot: new THREE.Euler(0, 0, (rnd() - 0.5) * 0.04),
          pos: new THREE.Vector3(), rot: new THREE.Euler(), vel: new THREE.Vector3(), spin: new THREE.Vector3(),
          loose: false, resting: false, delay: 0,
        };
        b.pos.copy(b.rest); b.rot.copy(b.restRot);
        tower.blocks.push(b);
        blocks.push(b);
      }
      y += rh;
      row++;
    }
    // A bell hanging in the Bell Tower's window
    towers.push(tower);
  }

  // The Resonance Bell hangs in the Bell Tower's chamber.
  const bt = DEFS[0];
  const bellProfile = [[0, 0.42], [0.06, 0.41], [0.1, 0.36], [0.13, 0.22], [0.16, 0.06], [0.23, -0.02], [0.25, -0.06], [0.0, -0.06]].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellProfile, 20), new THREE.MeshPhongMaterial({ color: new THREE.Color('#3a2914'), specular: new THREE.Color('#6b5030'), shininess: 40 }));
  bell.scale.setScalar(1.55);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(bt.x, groundY + bt.h * (bt.window[1] + 0.02), bt.z);
  bell.position.set(0, -0.72, 0);
  bellPivot.add(bell);

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#14161b') });
  const mesh = new THREE.InstancedMesh(geo, mat, blocks.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const write = () => {
    blocks.forEach((b, i) => {
      q.setFromEuler(b.rot);
      m4.compose(b.pos, q, b.size);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  write();

  // Ember crack: a jagged glowing strip across the front of a tower.
  const crackMat = new THREE.ShaderMaterial({
    uniforms: { uReveal: { value: 0 }, uGlow: { value: 0 }, uColor: { value: new THREE.Color('#ff5a1f') } },
    vertexShader: 'attribute float aU; varying float vU; void main(){ vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vU; uniform float uReveal; uniform float uGlow; uniform vec3 uColor; void main(){ float a = step(abs(vU), uReveal) * (1.0 - abs(vU) * 0.55); gl_FragColor = vec4(uColor * uGlow * a * 1.1, 1.0); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const crack = new THREE.Mesh(new THREE.BufferGeometry(), crackMat);
  crack.visible = false;
  crack.renderOrder = 20;
  const buildCrack = (tower, y) => {
    const d = tower.def;
    const pts = [];
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      pts.push([d.x - d.w * 0.42 + f * d.w * 0.84, y + (Math.random() - 0.5) * 0.36 + Math.sin(f * 9) * 0.05]);
    }
    const pos = [], u = [];
    const z = d.z + d.d / 2 + 0.02;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const th = 0.018 + 0.012 * Math.sin((i / n) * Math.PI);
      const u0 = (i / n) * 2 - 1, u1 = ((i + 1) / n) * 2 - 1;
      pos.push(x0, y0 - th, z, x1, y1 - th, z, x1, y1 + th, z, x0, y0 - th, z, x1, y1 + th, z, x0, y0 + th, z);
      u.push(u0, u1, u1, u0, u1, u0);
    }
    crack.geometry.dispose();
    crack.geometry = new THREE.BufferGeometry();
    crack.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    crack.geometry.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1));
  };

  let active = null;
  const order = [0, 2, 1, 3, 0, 4, 2];
  let turn = 0;
  const api = {
    mesh, crack, towers, bellPivot,
    light: { on: false, pos: new THREE.Vector3(), intensity: 0 },
    shake: 0,
    onImpact: null,
    /** Start breaking a tower (the nearest by default). */
    breakOne(index) {
      if (active) return false;
      const tower = towers[index ?? order[turn++ % order.length]];
      if (!tower || tower.phase !== 'intact') return false;
      const d = tower.def;
      const cr = d.crack || [0.45, 0.6];
      tower.crackY = groundY + d.h * (cr[0] + Math.random() * (cr[1] - cr[0]));
      tower.phase = 'cracking';
      tower.t = 0;
      tower.dir = Math.random() < 0.5 ? -1 : 1;
      buildCrack(tower, tower.crackY);
      crack.visible = true;
      active = tower;
      return true;
    },
    update(dt, t = 0) {
      bellPivot.rotation.z = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.3) * 0.015;
      if (!active) return;
      const tw = active;
      const d = tw.def;
      tw.t += dt;
      if (tw.phase === 'cracking') {
        const k = Math.min(1, tw.t / 0.9);
        crackMat.uniforms.uReveal.value = k * 1.05;
        crackMat.uniforms.uGlow.value = 0.6 + 0.4 * Math.sin(tw.t * 23) * 0.3 + k * 0.6;
        api.light.on = true;
        api.light.pos.set(d.x, tw.crackY, d.z + d.d);
        api.light.intensity = 0.35 + k * 0.5;
        api.shake = Math.max(api.shake, 0.015 * k);
        if (tw.t >= 0.9) {
          tw.phase = 'falling'; tw.t = 0;
          for (const b of tw.blocks) {
            if (b.rest.y < tw.crackY) continue;
            b.loose = true; b.resting = false;
            const h = (b.rest.y - tw.crackY) / Math.max(0.5, d.h);
            const out = (b.rest.x - d.x) / Math.max(0.3, d.w);
            b.vel.set(tw.dir * (0.6 + h * 2.4 + Math.random() * 0.8) + out * 1.6, 0.8 + Math.random() * 1.6, (Math.random() - 0.3) * 1.4);
            b.spin.set((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, -tw.dir * (0.8 + Math.random() * 2.6));
            b.delay = h * 0.18 * Math.random();
          }
          api.shake = 0.05;
          api.onImpact?.(new THREE.Vector3(d.x, tw.crackY, d.z + d.d / 2), 1.2);
        }
      } else if (tw.phase === 'falling' || tw.phase === 'rubble') {
        crackMat.uniforms.uGlow.value *= Math.exp(-dt * 3);
        api.light.intensity *= Math.exp(-dt * 2.2);
        let moving = 0;
        for (const b of tw.blocks) {
          if (!b.loose || b.resting) continue;
          if (b.delay > 0) { b.delay -= dt; moving++; continue; }
          b.vel.y -= G * dt;
          b.pos.addScaledVector(b.vel, dt);
          b.rot.x += b.spin.x * dt; b.rot.y += b.spin.y * dt; b.rot.z += b.spin.z * dt;
          const bottom = b.pos.y - b.size.y * 0.5;
          if (bottom < groundY) {
            b.pos.y = groundY + b.size.y * 0.5;
            const hit = Math.abs(b.vel.y);
            if (hit > 3) api.onImpact?.(b.pos.clone(), Math.min(1, hit / 9));
            b.vel.y = hit * 0.22;
            b.vel.x *= 0.55; b.vel.z *= 0.55;
            b.spin.multiplyScalar(0.45);
            if (hit < 1.2) { b.resting = true; b.rot.x = Math.round(b.rot.x / (Math.PI / 2)) * (Math.PI / 2); b.rot.y *= 0.6; }
            api.shake = Math.max(api.shake, Math.min(0.035, hit * 0.004));
          }
          moving++;
        }
        if (tw.phase === 'falling' && (moving === 0 || tw.t > 5)) { tw.phase = 'rubble'; tw.t = 0; crack.visible = false; api.light.on = false; }
        if (tw.phase === 'rubble' && tw.t > 4.5) { tw.phase = 'sinking'; tw.t = 0; }
      } else if (tw.phase === 'sinking') {
        for (const b of tw.blocks) if (b.loose) b.pos.y -= dt * 0.55;
        if (tw.t > 3.2) {
          tw.phase = 'rising'; tw.t = 0;
          for (const b of tw.blocks) if (b.loose) { b.pos.set(b.rest.x, b.rest.y - (d.h + 2), b.rest.z); b.rot.copy(b.restRot); }
        }
      } else if (tw.phase === 'rising') {
        const k = Math.min(1, tw.t / 5.5);
        const e = 1 - (1 - k) ** 3;
        for (const b of tw.blocks) if (b.loose) b.pos.y = b.rest.y - (d.h + 2) * (1 - e);
        if (k >= 1) {
          for (const b of tw.blocks) { b.loose = false; b.resting = false; b.pos.copy(b.rest); b.rot.copy(b.restRot); }
          tw.phase = 'intact'; active = null;
        }
      }
      write();
    },
    /** A broken tower lying in rubble, for the still (reduced-motion) frame. */
    preBreak(index) {
      const tw = towers[index];
      const d = tw.def;
      const cy = groundY + d.h * 0.55;
      const rnd = mulberry(99);
      for (const b of tw.blocks) {
        if (b.rest.y < cy) continue;
        b.pos.set(d.x + 0.6 + (b.rest.y - cy) * 0.9 + (rnd() - 0.5) * 1.4, groundY + b.size.y * 0.5 + (rnd() < 0.25 ? b.size.y : 0), d.z + 0.5 + (rnd() - 0.5) * 1.6);
        b.rot.set(0, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.3);
        b.loose = true; b.resting = true;
      }
      // if animations come back on, this rubble sinks and the tower rebuilds like any other
      tw.phase = 'rubble'; tw.t = 0; active = tw;
      write();
    },
    dispose() { geo.dispose(); mat.dispose(); crack.geometry.dispose(); crackMat.dispose(); bell.geometry.dispose(); bell.material.dispose(); },
  };
  return api;
}

