// Bare bulbs hanging on wires. They swing like pendulums (wind, scroll and the pointer
// push them) and flicker: buzzing, dying, sparking back. Full on/off toggles never
// run faster than 3 per second, and a "dead" bulb only dims, never snaps to black.
const BULBS = [
  { x: -3.9, z: -1.2, len: 1.15, base: 1.0 },
  { x: -0.6, z: 0.4, len: 2.25, base: 1.15 },
  { x: 2.7, z: -0.6, len: 1.75, base: 1.05, lit: true },
  { x: 5.3, z: 0.9, len: 2.6, base: 0.95, lit: true },
];

export function createBulbs(ctx, { topY }) {
  const { THREE } = ctx;
  const group = new THREE.Group();
  const warm = new THREE.Color('#ffc46e');
  const glowTex = makeGlowTexture(THREE);
  const bulbs = BULBS.map((def, i) => {
    const anchor = new THREE.Vector3(def.x, topY, def.z);
    const wireGeo = new THREE.BufferGeometry().setFromPoints([anchor.clone(), anchor.clone()]);
    const wire = new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: new THREE.Color('#2a2622') }));
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 10), new THREE.MeshLambertMaterial({ color: new THREE.Color('#1c1a17') }));
    const glassMat = new THREE.MeshBasicMaterial({ color: warm.clone() });
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), glassMat);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: warm.clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(1.25);
    halo.renderOrder = 60;
    const light = def.lit ? new THREE.PointLight(warm, 0, 18, 1.5) : null;
    group.add(wire, socket, glass, halo);
    if (light) group.add(light);
    return {
      def, anchor, wire, wireGeo, socket, glass, glassMat, halo, light,
      theta: (i % 2 ? 1 : -1) * (0.08 + i * 0.03), omega: 0, phi: 0, phiOmega: 0,
      state: 'steady', stateT: 0, stateDur: 3 + Math.random() * 6, level: 1, seq: [], seqI: 0, seed: Math.random() * 100,
      pos: new THREE.Vector3(), screen: new THREE.Vector2(), sparked: 0, push: 0,
    };
  });

  const noise = (x) => Math.sin(x * 1.7) * 0.5 + Math.sin(x * 3.1 + 1.3) * 0.3 + Math.sin(x * 7.3 + 0.7) * 0.2;
  const proj = new THREE.Vector3();

  function nextState(b) {
    const r = Math.random();
    b.stateT = 0;
    if (b.state === 'steady') {
      if (r < 0.5) { b.state = 'buzz'; b.stateDur = 0.5 + Math.random() * 1.1; }
      else if (r < 0.82) {
        b.state = 'die';
        // on/off pairs no faster than 3 a second: each step lasts at least 0.34 s
        b.seq = [0.32, 0.86, 0.24, 0.62, 0.12, 0.36, 0.05];
        b.seqI = 0; b.stateDur = b.seq.length * 0.36;
      } else { b.state = 'steady'; b.stateDur = 1.2 + Math.random() * 2.8; }
    } else if (b.state === 'die') { b.state = 'dark'; b.stateDur = 0.8 + Math.random() * 1.6; }
    else if (b.state === 'dark') { b.state = 'spark'; b.stateDur = 0.42; b.sparked = 1; }
    else if (b.state === 'spark') { b.state = 'recover'; b.stateDur = 0.7; }
    else { b.state = 'steady'; b.stateDur = 1.5 + Math.random() * 3.5; }
  }

  return {
    group, bulbs,
    /** Shove a bulb (a Killer leaping past, a blast of light nearby). */
    poke(i, impulse) { if (bulbs[i]) bulbs[i].push += impulse; },
    /** A Burst makes steady bulbs buzz in sympathy. */
    buzzAll() { for (const b of bulbs) if (b.state === 'steady') { b.state = 'buzz'; b.stateT = 0; b.stateDur = 0.5 + Math.random() * 0.6; } },
    /** Called each frame. wind: horizontal push; poke(screenX, screenY, vx) nudges bulbs near the pointer. */
    update(t, dt, camera, { wind = 0, pointer }) {
      for (const b of bulbs) {
        if (dt > 0) {
          // pendulum: theta'' = -(g/L) sin(theta) - damping * omega + forcing
          const g = 9.8, L = b.def.len;
          let force = wind * 1.2 + noise(t * 0.37 + b.seed) * 0.32 + Math.sin(t * 0.52 + b.seed) * 0.22 + b.push;
          b.push *= Math.exp(-dt * 6);
          if (pointer?.active) {
            const dx = (pointer.sx - b.screen.x) * (camera.aspect || 1), dy = (1 - pointer.sy) - b.screen.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.16) force += Math.max(-12, Math.min(12, pointer.vx * 10)) * (1 - dist / 0.16);
          }
          b.omega += (-(g / L) * Math.sin(b.theta) - 0.28 * b.omega + force) * dt;
          b.theta += b.omega * dt;
          b.phiOmega += (-(g / L) * Math.sin(b.phi) - 0.5 * b.phiOmega + noise(t * 0.29 + b.seed * 2) * 0.08) * dt;
          b.phi += b.phiOmega * dt;
          b.stateT += dt;
          if (b.stateT >= b.stateDur) nextState(b);
        }
        // light level from the flicker state
        let lv = 1;
        switch (b.state) {
          case 'steady': lv = 1 + 0.035 * noise(t * 6 + b.seed); break;
          case 'buzz': lv = 0.88 + 0.12 * noise(t * 31 + b.seed); break;
          case 'die': {
            const step = Math.min(b.seq.length - 1, Math.floor(b.stateT / 0.36));
            lv = b.seq[step] + (step % 2 ? 0 : 0.04 * noise(t * 20));
            break;
          }
          case 'dark': lv = 0.06; break;
          case 'spark': lv = b.stateT < 0.08 ? 0.75 : 0.1; break;
          case 'recover': lv = 0.1 + 0.9 * Math.min(1, b.stateT / b.stateDur) * (1 + 0.06 * noise(t * 13)); break;
          default: lv = 1;
        }
        b.level = lv;
        const L = b.def.len;
        b.pos.set(b.anchor.x + Math.sin(b.theta) * L, b.anchor.y - Math.cos(b.theta) * Math.cos(b.phi) * L, b.anchor.z + Math.sin(b.phi) * L * 0.6);
        const arr = b.wireGeo.attributes.position.array;
        arr[3] = b.pos.x; arr[4] = b.pos.y + 0.08; arr[5] = b.pos.z;
        b.wireGeo.attributes.position.needsUpdate = true;
        b.socket.position.set(b.pos.x, b.pos.y + 0.1, b.pos.z);
        b.socket.rotation.z = -b.theta;
        b.glass.position.copy(b.pos);
        b.halo.position.copy(b.pos);
        const k = lv * b.def.base;
        b.glassMat.color.setRGB(1.0 * (0.25 + 1.6 * k), 0.75 * (0.2 + 1.4 * k), 0.38 * (0.15 + 1.2 * k));
        b.halo.material.opacity = Math.min(1, 0.1 + 0.6 * k);
        b.halo.scale.setScalar(0.7 + 0.45 * k);
        if (b.light) { b.light.position.copy(b.pos); b.light.intensity = 1.8 * k; }
        proj.copy(b.pos).project(camera);
        b.screen.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5);
      }
    },
    dispose() {
      glowTex.dispose();
      bulbs.forEach((b) => { b.wireGeo.dispose(); b.wire.material.dispose(); b.socket.geometry.dispose(); b.socket.material.dispose(); b.glass.geometry.dispose(); b.glassMat.dispose(); b.halo.material.dispose(); });
    },
  };
}

export function makeGlowTexture(THREE, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.12, 'rgba(255,255,255,0.55)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.14)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
