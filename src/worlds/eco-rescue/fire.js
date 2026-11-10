// The camp bonfire: stones, crossed logs with glowing ends, a coal bed, eight dancing flame
// tongues that lean with the wind, rising embers, a burst of sparks every few seconds, curling
// smoke puffs and a warm light that sways a little so its pool dances on the ground and logs.
import { NOISE_GLSL } from '../../engine/glsl.js';
import { mulberry } from './land.js';

const BILLBOARD = (lift) => /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 scale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0);
    mv.xy += (position.xy + vec2(0.0, ${lift})) * scale.xy;
    gl_Position = projectionMatrix * mv;
  }`;

export function createFire(THREE, shared, { quality, isMobile }) {
  const group = new THREE.Group();
  const rnd = mulberry(5);

  // stones
  const stoneMat = new THREE.MeshLambertMaterial({ color: '#6e6259', emissive: new THREE.Color('#2a1206') });
  const stoneGeo = new THREE.DodecahedronGeometry(0.12, 0);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + rnd() * 0.2;
    const s = new THREE.Mesh(stoneGeo, stoneMat);
    s.position.set(Math.cos(a) * 0.66, 0.05, Math.sin(a) * 0.66);
    s.scale.set(1 + rnd() * 0.5, 0.55 + rnd() * 0.3, 1 + rnd() * 0.4);
    s.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    group.add(s);
  }

  // logs, glowing where they burn
  const logMat = new THREE.MeshLambertMaterial({ color: '#3b2516', emissive: new THREE.Color('#ff5a10'), emissiveIntensity: 0.0 });
  logMat.onBeforeCompile = (sh) => {
    sh.uniforms.uEmberGlow = shared.uFireStrength;
    sh.uniforms.uTime = shared.uTime;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uEmberGlow; uniform float uTime;\nvarying float vLocalY; varying float vLogX;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float crackle = 0.75 + 0.25 * sin(uTime * 3.1 + vLogX * 9.0) * sin(uTime * 1.7 + vLocalY * 13.0);\n totalEmissiveRadiance = vec3(1.0, 0.32, 0.05) * smoothstep(0.38, 0.85, vLocalY) * 1.9 * uEmberGlow * crackle;');
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLocalY; varying float vLogX;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLocalY = position.y + 0.45; vLogX = position.x + position.z;');
  };
  const logGeo = new THREE.CylinderGeometry(0.06, 0.085, 0.9, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const log = new THREE.Mesh(logGeo, logMat);
    log.position.set(Math.cos(a) * 0.3, 0.25, Math.sin(a) * 0.3);
    log.rotation.set(-Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95);
    group.add(log);
  }

  // a bed of glowing coals
  const coalMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uHot: { value: new THREE.Color('#ff6a1c') }, uAsh: { value: new THREE.Color('#1c1512') } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv; uniform float uTime, uFireStrength; uniform vec3 uHot, uAsh;
      ${NOISE_GLSL}
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float cells = noise(c * 14.0 + 3.0);
        float pulse = 0.6 + 0.4 * noise(c * 6.0 + uTime * 0.7);
        float hot = smoothstep(1.0, 0.2, r) * smoothstep(0.35, 0.75, cells) * pulse;
        gl_FragColor = vec4(mix(uAsh, uHot * (1.4 + 0.5 * uFireStrength), hot), 1.0);
      }`,
  });
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), coalMat);
  coals.rotation.x = -Math.PI / 2;
  coals.position.y = 0.025;
  group.add(coals);

  // curling smoke: puffs rise, grow, turn and drift with the wind
  const nPuff = isMobile ? 9 : 16;
  const puffGeo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  puffGeo.index = quad.index;
  puffGeo.setAttribute('position', quad.getAttribute('position'));
  puffGeo.setAttribute('uv', quad.getAttribute('uv'));
  const puffSeeds = new Float32Array(nPuff * 4);
  for (let i = 0; i < nPuff; i++) puffSeeds.set([rnd(), i / nPuff, rnd(), rnd()], i * 4);
  puffGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(puffSeeds, 4));
  puffGeo.instanceCount = nPuff;
  const smokeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...shared, uLit: { value: new THREE.Color('#d98a52') }, uMid: { value: new THREE.Color('#8a8090') }, uDark: { value: new THREE.Color('#4a4452') } },
    vertexShader: /* glsl */`
      attribute vec4 aSeed;
      uniform float uTime, uFireGust; uniform vec2 uWind;
      varying vec2 vUv; varying float vA; varying float vLow; varying float vSeed; varying float vK;
      void main() {
        float life = mix(4.6, 7.2, aSeed.x);
        float age = mod(uTime + aSeed.y * life, life);
        float k = age / life;
        float w = uWind.x * 0.5 + uFireGust * 1.2;
        vec3 c = vec3(0.0);
        c.y = 1.5 + age * mix(0.5, 0.8, aSeed.z) + age * age * 0.025;
        c.x = (aSeed.w - 0.5) * 0.35 + age * age * (0.05 + w * 0.11) + sin(age * 1.3 + aSeed.x * 6.28) * 0.28 * k;
        c.z = (aSeed.z - 0.5) * 0.35 + cos(age * 1.1 + aSeed.w * 6.28) * 0.22 * k;
        float size = mix(0.6, 3.4, k) * mix(0.8, 1.2, aSeed.w);
        float ang = aSeed.x * 6.28 + age * (aSeed.z - 0.5) * 1.5;
        vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * position.xy;
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        mv.xy += q * size;
        gl_Position = projectionMatrix * mv;
        vUv = uv; vA = smoothstep(0.0, 0.14, k) * (1.0 - k); vLow = 1.0 - smoothstep(0.0, 0.35, k); vSeed = aSeed.x; vK = k;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv; varying float vA; varying float vLow; varying float vSeed; varying float vK;
      uniform float uTime, uNight; uniform vec3 uLit, uMid, uDark;
      ${NOISE_GLSL}
      void main() {
        vec2 p = vUv - 0.5;
        vec2 warp = vec2(fbm3(p * 3.0 + vSeed * 7.0), fbm3(p * 3.0 + vSeed * 13.0 + 4.0)) - 0.5;
        float n = fbm(p * 2.6 + warp * 1.7 + vec2(0.0, -uTime * 0.12));
        float puff = smoothstep(0.5, 0.12, length(p) + (n - 0.5) * 0.38);
        float a = puff * vA * (0.5 + 0.5 * n) * 0.5;
        // lit warm from the fire below, a moonlit grey higher up, darker as it thins out
        vec3 col = mix(uMid, uDark, smoothstep(0.45, 1.0, vK));
        col = mix(col, uLit, vLow * 0.9) * (0.75 + 0.5 * n) * (1.0 - uNight * 0.25);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const smoke = new THREE.Mesh(puffGeo, smokeMat);
  smoke.frustumCulled = false;
  smoke.renderOrder = 18;
  group.add(smoke);

  // flames: eight tongues, each dancing on its own rhythm
  const flameMat = (seed, k, core) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      ...shared,
      uSeed: { value: seed }, uCore: { value: core ? 1 : 0 }, uIntensity: { value: k }, uPop: { value: 0 },
      uC1: { value: new THREE.Color('#7a1404') }, uC2: { value: new THREE.Color('#ff5a12') },
      uC3: { value: new THREE.Color('#ffb03a') }, uC4: { value: new THREE.Color('#fff2c8') },
    },
    vertexShader: BILLBOARD('0.5'),
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uSeed, uCore, uIntensity, uFireStrength, uFireGust, uPop;
      uniform vec2 uWind;
      uniform vec3 uC1, uC2, uC3, uC4;
      ${NOISE_GLSL}
      void main() {
        vec2 uv = vUv;
        float t = uTime * 1.9 + uSeed * 10.0;
        float n1 = fbm(vec2(uv.x * 2.4 + uSeed, uv.y * 1.9 - t * 1.35));
        float n2 = fbm3(vec2(uv.x * 5.0 - uSeed, uv.y * 4.2 - t * 2.4));
        float x = uv.x - 0.5;
        x += (n1 - 0.5) * 0.5 * uv.y + sin(uv.y * 6.0 - t * 2.6 + uSeed * 10.0) * 0.05 * uv.y;
        x -= (uWind.x * 0.2 + uFireGust * 0.32) * uv.y * uv.y;
        float width = mix(uCore > 0.5 ? 0.2 : 0.38, 0.0, pow(uv.y, 0.8));
        float shape = smoothstep(width, width * 0.2, abs(x));
        shape *= smoothstep(1.0, 0.42, uv.y + (n2 - 0.5) * 0.55);
        shape *= smoothstep(0.0, 0.1, uv.y);
        float wisp = smoothstep(0.6, 0.82, n2) * smoothstep(0.35, 0.72, uv.y) * smoothstep(1.0, 0.68, uv.y) * smoothstep(0.17, 0.0, abs(x));
        float heat = max(shape, wisp * 0.7) * (0.6 + 0.75 * n2);
        vec3 col = mix(uC1, uC2, smoothstep(0.08, 0.42, heat));
        col = mix(col, uC3, smoothstep(0.42, 0.72, heat));
        col = mix(col, uC4, smoothstep(0.7, 1.0, heat) * (1.0 - uv.y * 0.8) * (uCore > 0.5 ? 1.0 : 0.4));
        gl_FragColor = vec4(col * heat * uIntensity * (0.8 + 0.25 * uFireStrength) * (1.0 + uPop * 0.18), 1.0);
      }`,
  });
  const flameDefs = [
    { w: 1.75, h: 2.7, seed: 0.13, k: 0.95, x: 0, z: 0 },
    { w: 1.2, h: 2.05, seed: 0.71, k: 0.82, x: 0.26, z: 0.05 },
    { w: 1.15, h: 1.95, seed: 0.42, k: 0.78, x: -0.25, z: -0.04 },
    { w: 1.0, h: 1.75, seed: 0.27, k: 0.7, x: 0.12, z: -0.12 },
    { w: 0.95, h: 1.6, seed: 0.58, k: 0.7, x: -0.1, z: 0.1 },
    { w: 0.62, h: 1.15, seed: 0.84, k: 0.75, x: 0.42, z: 0.0 },
    { w: 0.6, h: 1.05, seed: 0.36, k: 0.72, x: -0.4, z: 0.02 },
    { w: 0.85, h: 1.6, seed: 0.93, k: 1.25, x: 0.02, z: 0.12, core: true },
  ];
  const flames = flameDefs.map((f, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flameMat(f.seed, f.k, f.core));
    m.scale.set(f.w, f.h, 1);
    m.position.set(f.x, 0.06, f.z);
    m.frustumCulled = false;
    m.renderOrder = 20;
    m.userData = { ...f, r1: 2.2 + rnd() * 2.2, r2: 4.5 + rnd() * 3, ph: rnd() * 6.28 };
    group.add(m);
    return m;
  });

  // glow around the fire (no depth test: it lights the grass in front, never cuts off)
  const glowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uColor: { value: new THREE.Color('#ff7a2a') }, uPop: { value: 0 } },
    vertexShader: BILLBOARD('0.0'),
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform vec3 uColor; uniform float uFireStrength, uPop;
      void main() {
        vec2 c = vUv - 0.5; c.y *= 1.25;
        float d = dot(c, c);
        float win = smoothstep(0.5, 0.18, length(vUv - 0.5));
        float g = (exp(-d * 10.0) * 0.22 + exp(-d * 45.0) * 0.38) * win;
        gl_FragColor = vec4(uColor * g * uFireStrength * (1.0 + uPop * 0.12), 1.0);
      }`,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
  glow.scale.set(5.6, 5.6, 1);
  glow.position.set(0, 0.85, 0.2);
  glow.frustumCulled = false;
  glow.renderOrder = 19;
  group.add(glow);

  // embers rising all the time
  const count = Math.round((isMobile ? 160 : 420) * Math.max(0.5, quality));
  const eGeo = new THREE.BufferGeometry();
  const seeds = new Float32Array(count), lifes = new Float32Array(count), offs = new Float32Array(count);
  for (let i = 0; i < count; i++) { seeds[i] = rnd(); lifes[i] = 2.2 + rnd() * 3.8; offs[i] = rnd() * 10; }
  eGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  eGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  eGeo.setAttribute('aLife', new THREE.BufferAttribute(lifes, 1));
  eGeo.setAttribute('aOffset', new THREE.BufferAttribute(offs, 1));
  const emberMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uScale: { value: 60 }, uBurst: { value: 0 }, uHot: { value: new THREE.Color('#ffd27a') }, uCool: { value: new THREE.Color('#ff3c0a') } },
    vertexShader: /* glsl */`
      attribute float aSeed; attribute float aLife; attribute float aOffset;
      uniform float uTime, uScale, uBurst, uFireGust; uniform vec2 uWind;
      varying float vFade; varying float vHeat;
      void main() {
        float age = mod(uTime + aOffset, aLife);
        float k = age / aLife;
        float r1 = fract(aSeed * 13.17), r2 = fract(aSeed * 71.3), r3 = fract(aSeed * 5.91);
        vec3 p = vec3((r2 - 0.5) * 0.7, 0.35, (r3 - 0.5) * 0.6);
        float rise = 0.75 + r1 * 1.05 + uBurst * 1.5;
        p.y += age * rise - age * age * 0.03;
        p.x += sin(age * (1.4 + r3 * 2.2) + aSeed * 6.28) * 0.32 * k + (uWind.x * 0.32 + uFireGust * 0.55) * age * age + 0.05 * age;
        p.z += cos(age * (1.2 + r1 * 2.0) + aSeed * 3.0) * 0.3 * k;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 - k * 0.7) * (0.55 + r2 * 0.9) * uScale / max(-mv.z, 0.5);
        vFade = smoothstep(0.0, 0.06, k) * (1.0 - k) * (0.55 + 0.45 * sin(uTime * (6.0 + r1 * 8.0) + aSeed * 20.0));
        vHeat = 1.0 - k;
      }`,
    fragmentShader: /* glsl */`
      varying float vFade; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vFade * 1.8, 1.0);
      }`,
  });
  const embers = new THREE.Points(eGeo, emberMat);
  embers.frustumCulled = false;
  embers.renderOrder = 21;
  group.add(embers);

  // a burst of sparks every few seconds (three overlapping slots)
  const perBurst = Math.round((isMobile ? 36 : 70) * Math.max(0.5, quality));
  const sGeo = new THREE.BufferGeometry();
  const sSeeds = new Float32Array(perBurst * 3 * 4), sSlots = new Float32Array(perBurst * 3);
  for (let i = 0; i < perBurst * 3; i++) { sSeeds.set([rnd(), rnd(), rnd(), rnd()], i * 4); sSlots[i] = Math.floor(i / perBurst); }
  sGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(perBurst * 3 * 3), 3));
  sGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeeds, 4));
  sGeo.setAttribute('aSlot', new THREE.BufferAttribute(sSlots, 1));
  const burstStarts = new THREE.Vector3(-100, -100, -100);
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uBursts: { value: burstStarts }, uScale: { value: 60 }, uHot: { value: new THREE.Color('#fff1b8') }, uCool: { value: new THREE.Color('#ff4a12') } },
    vertexShader: /* glsl */`
      attribute vec4 aSeed; attribute float aSlot;
      uniform float uTime, uScale, uFireGust; uniform vec3 uBursts; uniform vec2 uWind;
      varying float vFade; varying float vHeat;
      void main() {
        float start = aSlot < 0.5 ? uBursts.x : (aSlot < 1.5 ? uBursts.y : uBursts.z);
        float age = uTime - start - aSeed.w * 0.12;
        float life = mix(0.9, 2.0, aSeed.x);
        float alive = step(0.0, age) * step(age, life);
        float ang = aSeed.y * 6.2832;
        float spd = mix(0.8, 2.6, aSeed.z);
        vec3 v = vec3(cos(ang) * spd * 0.6, mix(2.6, 6.4, aSeed.z), sin(ang) * spd * 0.45);
        vec3 p = vec3(0.0, 0.7, 0.0) + v * age + vec3((uWind.x * 0.4 + uFireGust * 0.7) * age * age, -2.4 * age * age, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float k = clamp(age / life, 0.0, 1.0);
        gl_PointSize = alive * mix(0.7, 1.5, aSeed.x) * (1.0 - k * 0.6) * uScale / max(-mv.z, 0.5);
        vFade = alive * (1.0 - k) * (0.65 + 0.35 * sin(uTime * 24.0 + aSeed.x * 50.0));
        vHeat = 1.0 - k;
      }`,
    fragmentShader: /* glsl */`
      varying float vFade; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vFade * 2.0, 1.0);
      }`,
  });
  const sparks = new THREE.Points(sGeo, sparkMat);
  sparks.frustumCulled = false;
  sparks.renderOrder = 22;
  group.add(sparks);

  // the light it throws, swaying a little
  const light = new THREE.PointLight('#ff7a2e', 18, 0, 2);
  light.position.set(0, 0.9, 0.15);
  group.add(light);

  let burst = 0, nextBurst = 1.5, slot = 0, lastBurst = -100;
  return {
    group, light, flames, embers,
    burst() { burst = 1; nextBurst = 0; },
    resize(h, dpr) {
      const s = 26 * dpr * (h / 900) * 2.2;
      emberMat.uniforms.uScale.value = s;
      sparkMat.uniforms.uScale.value = s * 1.1;
    },
    update(t, dt) {
      if (dt > 0 && t >= nextBurst) {
        slot = (slot + 1) % 3;
        burstStarts.setComponent(slot, t);
        lastBurst = t;
        nextBurst = t + 2.2 + Math.random() * 2.8;
      }
      const pop = Math.exp(-Math.max(0, t - lastBurst) * 6);
      // gentle flicker: mostly slow, a little quick shimmer (safe on large areas)
      const f = 1 + 0.07 * Math.sin(t * 2.1) * Math.sin(t * 3.3 + 1.2) + 0.035 * Math.sin(t * 5.7 + Math.sin(t * 1.3)) + 0.06 * pop;
      shared.uFireStrength.value = f;
      light.intensity = 18 * f;
      light.position.set(Math.sin(t * 1.7) * 0.14 + Math.sin(t * 4.1) * 0.04, 0.9 + Math.sin(t * 2.6) * 0.08, 0.15 + Math.cos(t * 1.3) * 0.1);
      group.updateMatrixWorld();
      shared.uFireLight.value.setFromMatrixPosition(light.matrixWorld);
      burst = Math.max(0, burst - dt * 0.6);
      emberMat.uniforms.uBurst.value = burst;
      glowMat.uniforms.uPop.value = pop;
      glow.scale.setScalar(5.6 * (0.97 + 0.03 * f));
      flames.forEach((m) => {
        const d = m.userData;
        m.material.uniforms.uPop.value = pop;
        m.scale.y = d.h * (1 + 0.1 * Math.sin(t * d.r1 + d.ph) + 0.06 * Math.sin(t * d.r2 + d.ph * 2) + pop * 0.14);
        m.scale.x = d.w * (1 + 0.05 * Math.sin(t * d.r1 * 1.3 + d.ph));
        m.position.x = d.x + Math.sin(t * 0.9 + d.ph) * 0.03;
      });
    },
  };
}
