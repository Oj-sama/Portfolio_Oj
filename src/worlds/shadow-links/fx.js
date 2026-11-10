// Pooled visual effects for the background battle: ground decals (zones, rows, telegraphs,
// snare sigils), glow sprites (bursts, hits), beams (smite bolts, hook lines), slash arcs,
// the Iron Glow aura, and light requests the scene feeds into the fog.
// Flashes are single, short and mostly small; nothing strobes.
const DECAL_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uShape;
uniform float uProg;
uniform float uTime;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = 0.0;
  if (uShape < 0.5) {            // zone: soft fill and a bright rim
    float rim = smoothstep(0.86, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r));
    float fill = (1.0 - smoothstep(0.0, 1.0, r)) * 0.32;
    float ripple = 0.5 + 0.5 * sin(r * 14.0 - uTime * 3.0);
    a = rim * 1.15 + fill * (0.8 + 0.2 * ripple);
  } else if (uShape < 1.5) {     // row of light (Arrow Barrage, Line Strike lane)
    vec2 q = abs(p);
    float e = max(q.x, q.y);
    a = (1.0 - smoothstep(0.72, 1.0, e)) * (0.55 + 0.45 * (1.0 - q.y));
  } else if (uShape < 2.5) {     // telegraph: a ring that fills inward
    float ring = smoothstep(0.84, 0.92, r) * (1.0 - smoothstep(0.94, 1.0, r));
    a = ring + step(r, uProg) * (1.0 - r) * 0.5;
  } else {                       // snare sigil
    float ring = smoothstep(0.5, 0.58, r) * (1.0 - smoothstep(0.62, 0.7, r));
    float ang = atan(p.y, p.x);
    float spikes = smoothstep(0.82, 1.0, cos(ang * 6.0)) * smoothstep(0.6, 0.7, r) * (1.0 - smoothstep(0.94, 1.0, r));
    a = ring + spikes;
  }
  gl_FragColor = vec4(uColor * a * uAlpha, 1.0);
}`;
const PLAIN_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTail;
void main() {
  float x = abs(vUv.y * 2.0 - 1.0);
  float core = pow(1.0 - x, 3.0);
  float fade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
  if (uTail > 0.0) fade *= smoothstep(0.0, uTail, vUv.x);
  gl_FragColor = vec4(uColor * (core * 1.6 + (1.0 - x) * 0.3) * fade * uAlpha, 1.0);
}`;
const AURA_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
void main() {
  float h = vUv.y;
  float bands = 0.75 + 0.25 * sin(vUv.x * 50.0 + uTime * 4.0) * sin(h * 9.0 - uTime * 3.0);
  float a = (1.0 - h) * (1.0 - h) * bands;
  gl_FragColor = vec4(uColor * a * uAlpha, 1.0);
}`;

export function createFx(ctx, { groundY, glowTexture }) {
  const { THREE } = ctx;
  const group = new THREE.Group();
  const lights = []; // { pos, radius, intensity, color }
  const add = (o, order) => { o.renderOrder = order; o.visible = false; o.frustumCulled = false; group.add(o); return o; };

  // ---------- decals ----------
  const decalGeo = new THREE.PlaneGeometry(1, 1);
  decalGeo.rotateX(-Math.PI / 2);
  const decals = Array.from({ length: ctx.isMobile ? 14 : 24 }, () => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uShape: { value: 0 }, uProg: { value: 0 }, uTime: { value: 0 } },
      vertexShader: PLAIN_VERT, fragmentShader: DECAL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    return { mesh: add(new THREE.Mesh(decalGeo, m), 30), m, life: 0, age: 0 };
  });
  // ---------- glow sprites ----------
  const sprites = Array.from({ length: ctx.isMobile ? 10 : 18 }, () => {
    const m = new THREE.SpriteMaterial({ map: glowTexture, color: new THREE.Color(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    return { mesh: add(new THREE.Sprite(m), 62), m, life: 0, age: 0 };
  });
  // ---------- beams (smite bolts, hook lines) ----------
  const beams = Array.from({ length: 6 }, () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uTail: { value: 0 } }, vertexShader: PLAIN_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    return { mesh: add(new THREE.Mesh(geo, m), 64), m, geo, life: 0, age: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), width: 0.1, grow: 0 };
  });
  // ---------- slash arcs ----------
  const slashGeo = new THREE.RingGeometry(0.42, 0.5, 24, 1, 0, Math.PI * 0.9);
  const slashes = Array.from({ length: 5 }, () => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c9'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    return { mesh: add(new THREE.Mesh(slashGeo, m), 66), m, life: 0, age: 0 };
  });
  // ---------- aura (Iron Glow) ----------
  const auraGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.5, 32, 1, true);
  auraGeo.translate(0, 0.75, 0);
  const auraMat = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color('#66d9cc') }, uAlpha: { value: 0 }, uTime: { value: 0 } }, vertexShader: PLAIN_VERT, fragmentShader: AURA_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const aura = { mesh: add(new THREE.Mesh(auraGeo, auraMat), 58), life: 0, age: 0, follow: null };

  const pick = (pool) => pool.find((p) => p.life <= 0) || pool.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b));
  const env = (age, life, fadeIn = 0.08, fadeOut = 0.25) => {
    const fi = Math.min(1, age / Math.max(0.001, fadeIn));
    const fo = Math.min(1, (life - age) / Math.max(0.001, fadeOut));
    return Math.max(0, Math.min(fi, fo));
  };

  const api = {
    group, lights,
    /** shape: 'zone' | 'row' | 'telegraph' | 'sigil' */
    decal({ shape = 'zone', x, z, y = groundY + 0.02, sx = 1, sz = 1, rot = 0, color = '#ffd88a', alpha = 1, life = 1, fadeIn = 0.1, fadeOut = 0.3, light = null, follow = null }) {
      const d = pick(decals);
      d.life = life; d.age = 0; d.alpha = alpha; d.fadeIn = fadeIn; d.fadeOut = fadeOut; d.follow = follow; d.light = light; d.shape = shape;
      d.m.uniforms.uShape.value = { zone: 0, row: 1, telegraph: 2, sigil: 3 }[shape];
      d.m.uniforms.uColor.value.set(color);
      d.mesh.position.set(x, y, z);
      d.mesh.scale.set(sx, 1, sz);
      d.mesh.rotation.set(0, rot, 0);
      d.mesh.visible = true;
      return d;
    },
    sprite({ pos, scale = 1, grow = 0, color = '#fff5cc', life = 0.35, alpha = 1, light = null, fadeIn = 0.03, fadeOut = 0.3 }) {
      const s = pick(sprites);
      s.life = life; s.age = 0; s.alpha = alpha; s.scale0 = scale; s.grow = grow; s.light = light; s.fadeIn = fadeIn; s.fadeOut = fadeOut;
      s.m.color.set(color);
      s.mesh.position.copy(pos);
      s.mesh.scale.setScalar(scale);
      s.mesh.visible = true;
      return s;
    },
    beam({ a, b, width = 0.12, color = '#b380ff', life = 0.3, alpha = 1, grow = 0, light = null, tail = 0 }) {
      const bm = pick(beams);
      bm.m.uniforms.uTail.value = tail;
      bm.life = life; bm.age = 0; bm.alpha = alpha; bm.width = width; bm.grow = grow; bm.light = light;
      bm.a.copy(a); bm.b.copy(b);
      bm.m.uniforms.uColor.value.set(color);
      bm.mesh.visible = true;
      return bm;
    },
    slash({ pos, dir = 1, color = '#fff1c9', life = 0.22 }) {
      const s = pick(slashes);
      s.life = life; s.age = 0; s.dir = dir;
      s.m.color.set(color);
      s.mesh.position.copy(pos);
      s.mesh.rotation.set(0, 0, dir > 0 ? -0.9 : Math.PI - 0.9 + Math.PI * 0.1);
      s.mesh.scale.setScalar(0.6);
      s.mesh.visible = true;
      return s;
    },
    aura({ follow, life = 5 }) { aura.life = life; aura.age = 0; aura.follow = follow; aura.mesh.visible = true; },
    get auraOn() { return aura.life > 0; },
    /** Every pooled mesh visible at once, so materials can be compiled ahead of time. */
    showAll(on) { [...decals, ...sprites, ...beams, ...slashes, aura].forEach((p) => { p.mesh.visible = on && true; }); },
    update(t, dt) {
      lights.length = 0;
      for (const d of decals) {
        if (d.life <= 0) continue;
        d.age += dt;
        if (d.age >= d.life) { d.life = 0; d.mesh.visible = false; continue; }
        const e = env(d.age, d.life, d.fadeIn, d.fadeOut);
        if (d.follow) d.mesh.position.set(d.follow.x, d.mesh.position.y, d.follow.z);
        d.m.uniforms.uAlpha.value = e * d.alpha;
        d.m.uniforms.uTime.value = t;
        d.m.uniforms.uProg.value = Math.min(1, d.age / d.life);
        if (d.light) lights.push({ pos: d.mesh.position, radius: d.light.radius, intensity: d.light.intensity * e * d.alpha, color: d.m.uniforms.uColor.value });
      }
      for (const s of sprites) {
        if (s.life <= 0) continue;
        s.age += dt;
        if (s.age >= s.life) { s.life = 0; s.mesh.visible = false; continue; }
        const e = env(s.age, s.life, s.fadeIn, s.fadeOut);
        s.m.opacity = e * s.alpha;
        s.mesh.scale.setScalar(s.scale0 + s.grow * (s.age / s.life));
        if (s.light) lights.push({ pos: s.mesh.position, radius: s.light.radius, intensity: s.light.intensity * e, color: s.m.color });
      }
      for (const bm of beams) {
        if (bm.life <= 0) continue;
        bm.age += dt;
        if (bm.age >= bm.life) { bm.life = 0; bm.mesh.visible = false; continue; }
        const e = env(bm.age, bm.life, 0.04, 0.12);
        const g = bm.grow > 0 ? Math.min(1, bm.age / bm.grow) : 1;
        const a = bm.a, b = bm.b;
        const ex = a.x + (b.x - a.x) * g, ey = a.y + (b.y - a.y) * g, ez = a.z + (b.z - a.z) * g;
        let nx = -(ey - a.y), ny = ex - a.x;
        const l = Math.hypot(nx, ny) || 1; nx = (nx / l) * bm.width; ny = (ny / l) * bm.width;
        const p = bm.geo.attributes.position.array;
        p.set([a.x - nx, a.y - ny, a.z, ex - nx, ey - ny, ez, ex + nx, ey + ny, ez, a.x + nx, a.y + ny, a.z]);
        bm.geo.attributes.position.needsUpdate = true;
        bm.geo.computeBoundingSphere();
        bm.m.uniforms.uAlpha.value = e * bm.alpha;
        if (bm.light) lights.push({ pos: b, radius: bm.light.radius, intensity: bm.light.intensity * e, color: bm.m.uniforms.uColor.value });
      }
      for (const s of slashes) {
        if (s.life <= 0) continue;
        s.age += dt;
        if (s.age >= s.life) { s.life = 0; s.mesh.visible = false; continue; }
        const k = s.age / s.life;
        s.m.opacity = (1 - k) * 0.95;
        s.mesh.scale.setScalar(0.55 + k * 0.5);
        s.mesh.rotation.z += dt * 9 * s.dir * -1;
      }
      if (aura.life > 0) {
        aura.age += dt;
        if (aura.age >= aura.life) { aura.life = 0; aura.mesh.visible = false; }
        else {
          const e = env(aura.age, aura.life, 0.25, 0.6);
          if (aura.follow) aura.mesh.position.set(aura.follow.x, groundY, aura.follow.z);
          auraMat.uniforms.uAlpha.value = e * 0.85;
          auraMat.uniforms.uTime.value = t;
          lights.push({ pos: aura.mesh.position.clone().setY(groundY + 0.8), radius: 0.12, intensity: 0.5 * e, color: auraMat.uniforms.uColor.value });
        }
      }
    },
    dispose() {
      decalGeo.dispose(); slashGeo.dispose(); auraGeo.dispose(); auraMat.dispose();
      decals.forEach((d) => d.m.dispose()); sprites.forEach((s) => s.m.dispose()); beams.forEach((b) => { b.geo.dispose(); b.m.dispose(); }); slashes.forEach((s) => s.m.dispose());
    },
  };
  return api;
}
