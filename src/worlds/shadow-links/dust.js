// Two particle systems: ash motes that hang in the air and glint near light,
// and dust puffs kicked up by falling stones and the assassin's feet.
const MOTE_VERT = /* glsl */`
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform vec3 uLightPos[6];
uniform vec2 uLightPow[6];
varying float vGlow;
varying float vSeed;
void main() {
  vec3 p = position;
  float s = aSeed * 6.2831;
  p.x += sin(uTime * 0.13 + s) * 0.6 + uTime * 0.05 * (0.5 + fract(aSeed * 7.0));
  p.y += sin(uTime * 0.21 + s * 1.7) * 0.35 - mod(uTime * 0.06 * (0.3 + fract(aSeed * 3.0)) + aSeed * 9.0, 9.0) + 4.5;
  p.x = mod(p.x + 14.0, 28.0) - 14.0;
  float g = 0.0;
  for (int i = 0; i < 6; i++) {
    float d = distance(p, uLightPos[i]);
    g += uLightPow[i].x / (1.0 + d * d * uLightPow[i].y);
  }
  vGlow = g;
  vSeed = aSeed;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.6 + fract(aSeed * 13.0)) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const MOTE_FRAG = /* glsl */`
precision highp float;
varying float vGlow;
varying float vSeed;
uniform vec3 uColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(c));
  gl_FragColor = vec4(uColor * a * (0.025 + vGlow * 0.9), 1.0);
}`;

const PUFF_VERT = /* glsl */`
attribute float aLife;
attribute float aSize;
uniform float uScale;
varying float vLife;
void main() {
  vLife = aLife;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale * (1.6 - aLife * 0.6) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const PUFF_FRAG = /* glsl */`
precision highp float;
varying float vLife;
uniform vec3 uColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.05, length(c)) * vLife * vLife;
  gl_FragColor = vec4(uColor * a * 0.55, 1.0);
}`;

export function createDust(ctx, { count = 420 }) {
  const { THREE } = ctx;
  // motes
  const n = Math.round(count * (ctx.isMobile ? 0.5 : 1));
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 28;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
    pos[i * 3 + 2] = 3 - Math.random() * 16;
    seed[i] = Math.random();
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  mg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const moteUniforms = {
    uTime: { value: 0 }, uSize: { value: 26 }, uColor: { value: new THREE.Color('#ffe2b0') },
    uLightPos: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, -99, 0)) },
    uLightPow: { value: Array.from({ length: 6 }, () => new THREE.Vector2(0, 1)) },
  };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: moteUniforms, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  motes.frustumCulled = false;
  motes.renderOrder = 55;

  // puffs
  const MAX = 260;
  const ppos = new Float32Array(MAX * 3), plife = new Float32Array(MAX), psize = new Float32Array(MAX);
  const vel = Array.from({ length: MAX }, () => new THREE.Vector3());
  const decay = new Float32Array(MAX);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  pg.setAttribute('aLife', new THREE.BufferAttribute(plife, 1));
  pg.setAttribute('aSize', new THREE.BufferAttribute(psize, 1));
  const puffUniforms = { uScale: { value: 90 }, uColor: { value: new THREE.Color('#566170') } };
  const puffs = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: puffUniforms, vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  puffs.frustumCulled = false;
  puffs.renderOrder = 45;
  let head = 0;

  return {
    motes, puffs, moteUniforms,
    spawn(at, dir = 0, amount = 1) {
      const k = Math.round(10 * amount) + 2;
      for (let j = 0; j < k; j++) {
        const i = head; head = (head + 1) % MAX;
        ppos[i * 3] = at.x + (Math.random() - 0.5) * 0.3;
        ppos[i * 3 + 1] = at.y + Math.random() * 0.15;
        ppos[i * 3 + 2] = at.z + (Math.random() - 0.5) * 0.3;
        vel[i].set(dir * (0.8 + Math.random() * 1.8) + (Math.random() - 0.5) * 1.4, 0.3 + Math.random() * 1.1 * amount, (Math.random() - 0.5) * 0.8);
        plife[i] = 1;
        psize[i] = 0.6 + Math.random() * 1.2 * (0.6 + amount);
        decay[i] = 0.55 + Math.random() * 0.6;
      }
    },
    update(t, dt) {
      moteUniforms.uTime.value = t;
      if (dt <= 0) return;
      for (let i = 0; i < MAX; i++) {
        if (plife[i] <= 0) continue;
        plife[i] = Math.max(0, plife[i] - dt * decay[i]);
        vel[i].multiplyScalar(1 - dt * 1.8);
        vel[i].y += dt * 0.25;
        ppos[i * 3] += vel[i].x * dt; ppos[i * 3 + 1] += vel[i].y * dt; ppos[i * 3 + 2] += vel[i].z * dt;
      }
      pg.attributes.position.needsUpdate = true;
      pg.attributes.aLife.needsUpdate = true;
      pg.attributes.aSize.needsUpdate = true;
    },
    dispose() { mg.dispose(); pg.dispose(); motes.material.dispose(); puffs.material.dispose(); },
  };
}

// Warm sparks: a shower from a bulb that sparks back to life, or embers from a cracking tower.
const SPARK_VERT = /* glsl */`
attribute float aLife;
uniform float uScale;
varying float vLife;
void main() {
  vLife = aLife;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uScale * (0.4 + aLife * 0.8) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const SPARK_FRAG = /* glsl */`
precision highp float;
varying float vLife;
uniform vec3 uColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.0, length(c));
  gl_FragColor = vec4(uColor * a * (0.4 + vLife * 2.2) * vLife, 1.0);
}`;

export function createSparks(ctx, { max = 160 } = {}) {
  const { THREE } = ctx;
  const pos = new Float32Array(max * 3), life = new Float32Array(max);
  const vel = Array.from({ length: max }, () => new THREE.Vector3());
  const decay = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  const uniforms = { uScale: { value: 30 }, uColor: { value: new THREE.Color('#ffb15a') } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  points.frustumCulled = false;
  points.renderOrder = 65;
  let head = 0;
  return {
    points, uniforms,
    burst(at, n = 14, spread = 1.4, up = 1.2) {
      for (let j = 0; j < n; j++) {
        const i = head; head = (head + 1) % max;
        pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
        vel[i].set((Math.random() - 0.5) * spread, Math.random() * up, (Math.random() - 0.5) * spread * 0.6);
        life[i] = 1;
        decay[i] = 0.7 + Math.random() * 0.9;
      }
    },
    update(dt) {
      if (dt <= 0) return;
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        life[i] = Math.max(0, life[i] - dt * decay[i]);
        vel[i].y -= 6 * dt;
        pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
        if (pos[i * 3 + 1] < -2.38) { pos[i * 3 + 1] = -2.38; vel[i].y *= -0.25; vel[i].x *= 0.5; }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aLife.needsUpdate = true;
    },
    dispose() { geo.dispose(); points.material.dispose(); },
  };
}
