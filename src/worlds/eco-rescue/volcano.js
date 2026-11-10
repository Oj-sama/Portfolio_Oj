// The volcano and its eruptions. Every 20-40 s (the scene schedules them): the crater glow
// swells once (a soft swell, never a strobe), a lava fountain and glowing bombs arc out and land
// on the slopes, an ash column bursts up and drifts, the lava channels brighten, the ground
// rumbles a little, and embers drift down over the camp afterwards. Now and then it's bigger.
import { NOISE_GLSL } from '../../engine/glsl.js';
import { halfWidth, mulberry, glowMaterial } from './land.js';

const BILLBOARD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export function createVolcano(THREE, shared, { quality, isMobile }) {
  const group = new THREE.Group();
  const rnd = mulberry(31);
  const erupt = { start: -1000, big: 0 };
  const U = { uStart: { value: -1000 }, uBig: { value: 0 } };
  let vx = 0, vw = 100, vh = 42, craterY = 38, vz = -150;

  // ---------------- the cone ----------------
  const volcanoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      uRock: { value: new THREE.Color('#2a2330') },
      uRockHi: { value: new THREE.Color('#4d3f4f') },
      uLava: { value: new THREE.Color('#ff4416') },
      uLavaHot: { value: new THREE.Color('#ffb347') },
    },
    vertexShader: BILLBOARD_VERT,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uNight, uLavaBoost, uFlash;
      uniform vec3 uRock, uRockHi, uLava, uLavaHot, uFog;
      ${NOISE_GLSL}
      void main() {
        float u = vUv.x * 2.0 - 1.0;
        float v = vUv.y;
        float rough = (fbm(vec2(v * 9.0, 2.3)) - 0.5) * 0.08 + (noise(vec2(v * 40.0, 1.0)) - 0.5) * 0.02;
        float halfW = mix(1.0, 0.15, pow(clamp(v / 0.93, 0.0, 1.0), 0.8)) + rough;
        float top = 0.93 + (noise(vec2(u * 14.0, 1.0)) - 0.5) * 0.025;
        float aa = fwidth(u) * 1.5;
        float alpha = smoothstep(halfW + aa, halfW - aa, abs(u)) * smoothstep(top + 0.006, top - 0.006, v);
        if (alpha <= 0.002) discard;
        float lightSide = smoothstep(0.7, -0.7, u);
        vec3 col = mix(uRock, uRockHi, lightSide * smoothstep(0.0, 0.9, v) * 0.75);
        col *= 0.75 + 0.4 * fbm3(vec2(u * 7.0, v * 12.0));
        col *= 0.85 + 0.15 * smoothstep(0.3, 0.7, noise(vec2(u * 18.0 / (0.3 + v), v * 3.0)));
        float pulse = 0.78 + 0.22 * sin(uTime * 0.7);
        float lava = 0.0;
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float gate = i < 3 ? 1.0 : smoothstep(0.05, 0.6, uLavaBoost);
          float cx = (fbm3(vec2(v * 2.4 + fi * 3.7, fi)) - 0.5) * 0.9 * (1.0 - v) + (fi - 2.0) * 0.1 * (1.0 - v);
          float w = (0.014 + 0.018 * (1.0 - v)) * (1.0 + uLavaBoost * 0.5);
          float reach = mix(0.38 + fi * 0.1, 0.12 + fi * 0.06, uLavaBoost);
          float ch = smoothstep(w, 0.0, abs(u - cx)) * smoothstep(reach, 0.92, v) * gate;
          lava += ch * (0.55 + 0.45 * noise(vec2(v * 30.0 - uTime * (0.5 + uLavaBoost), fi * 5.0)));
        }
        float cq = (v - 0.93) / 0.045;
        float crater = exp(-cq * cq) * smoothstep(0.24, 0.0, abs(u)) * 1.5;
        vec3 lavaCol = mix(uLava, uLavaHot, clamp(crater * 0.8 + uLavaBoost * 0.3, 0.0, 1.0));
        col += lavaCol * (lava * (0.85 + uLavaBoost * 1.6) * pulse + crater * pulse * (1.0 + uFlash * 1.6));
        // the whole cone warms during an eruption
        col += uLava * 0.08 * uFlash * smoothstep(0.2, 0.95, v);
        col = mix(col, uFog * (1.0 - uNight * 0.4), 0.14);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const cone = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), volcanoMat);
  cone.renderOrder = -50;
  group.add(cone);

  const craterGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial(THREE, shared, '#ff4a1a', 18, 0.42));
  craterGlow.renderOrder = -48;
  group.add(craterGlow);

  // ---------------- everyday plume, thicker while it erupts ----------------
  const plumeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      ...shared,
      uLit: { value: new THREE.Color('#b8583a') },
      uMidSmoke: { value: new THREE.Color('#5a4a58') },
      uDark: { value: new THREE.Color('#403f52') },
    },
    vertexShader: BILLBOARD_VERT,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uNight, uAsh, uGust;
      uniform vec2 uWind;
      uniform vec3 uLit, uMidSmoke, uDark;
      ${NOISE_GLSL}
      void main() {
        float y = vUv.y;
        float bend = (0.26 + uWind.x * 0.05 + uGust * 0.06) * y * y + sin(y * 3.0 + uTime * 0.05) * 0.03 * y;
        float x = vUv.x - 0.32 - bend;
        float width = mix(0.035, 0.3, pow(y, 0.6)) * (1.0 + uAsh * 0.45);
        float n = fbm(vec2(x * 2.4 / (width + 0.12), y * 3.0 - uTime * (0.07 + uAsh * 0.08)));
        float n2 = fbm3(vec2(x * 6.0 + 3.0, y * 5.0 - uTime * 0.12));
        float body = smoothstep(width, width * 0.1, abs(x + (n - 0.5) * width * 1.4));
        float dens = body * smoothstep(0.0, 0.04, y) * smoothstep(1.0, 0.45 - uAsh * 0.2, y) * (0.4 + 0.8 * n2);
        vec3 col = mix(uLit * (1.0 + uAsh * 0.6), uMidSmoke, smoothstep(0.0, 0.3 + uAsh * 0.15, y));
        col = mix(col, uDark * (1.0 - uAsh * 0.35), smoothstep(0.3, 0.85, y));
        col *= 0.75 + 0.5 * n;
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(col * (1.0 - uNight * 0.25), min(1.0, dens * (0.95 + uAsh * 0.5)) * edge);
      }`,
  });
  const plume = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), plumeMat);
  plume.renderOrder = -47;
  group.add(plume);

  // ---------------- the eruption's ash column ----------------
  const ashMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ...shared, ...U, uAshDark: { value: new THREE.Color('#5d5360') }, uAshMid: { value: new THREE.Color('#8a6a62') }, uAshLit: { value: new THREE.Color('#e0703e') } },
    vertexShader: BILLBOARD_VERT,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uStart, uBig, uNight;
      uniform vec2 uWind;
      uniform vec3 uAshDark, uAshMid, uAshLit;
      ${NOISE_GLSL}
      void main() {
        float a = uTime - uStart;
        if (a < 0.0 || a > 30.0) discard;
        float grow = smoothstep(0.0, 3.0 + uBig * 1.6, a) * (0.72 + uBig * 0.28);
        float fade = 1.0 - smoothstep(7.0 + uBig * 3.0, 20.0 + uBig * 7.0, a);
        float y = vUv.y / max(grow, 0.02);
        if (y > 1.2) discard;
        float drift = (0.1 + uWind.x * 0.04) * vUv.y * vUv.y * smoothstep(2.0, 12.0, a);
        float x = vUv.x - 0.5 - drift;
        float young = smoothstep(0.0, 0.72 + uBig * 0.28, grow);
        float head = smoothstep(0.55, 0.9, y) * (1.0 - smoothstep(0.92, 1.15, y)) * smoothstep(0.35, 0.85, young);
        float w = (mix(0.045, 0.15, y) + head * (0.17 + uBig * 0.1)) * mix(0.3, 1.0, young);
        float n = fbm(vec2(x * 4.0, vUv.y * 3.0 - a * 0.25) + vec2(uStart * 0.37));
        float body = smoothstep(w, w * 0.2, abs(x + (n - 0.5) * w * 1.2)) * smoothstep(1.15, 0.8, y + (n - 0.5) * 0.25);
        float dens = body * fade * (0.6 + 0.6 * n) * smoothstep(0.0, 0.035, vUv.y);
        vec3 col = mix(uAshLit, uAshMid, smoothstep(0.0, 0.22, vUv.y));
        col = mix(col, uAshDark, smoothstep(0.25, 0.8, vUv.y));
        col *= 0.7 + 0.6 * n;
        col += uAshLit * 0.35 * (1.0 - smoothstep(0.0, 6.0, a)) * (1.0 - smoothstep(0.0, 0.6, vUv.y));
        gl_FragColor = vec4(col * (1.0 - uNight * 0.2), min(1.0, dens * 1.05));
      }`,
  });
  const ash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ashMat);
  ash.renderOrder = -46;
  group.add(ash);

  // ---------------- lava fountain + bombs with short trails ----------------
  const nF = Math.round((isMobile ? 90 : 220) * Math.max(0.5, quality));
  const nB = Math.round((isMobile ? 20 : 48) * Math.max(0.5, quality));
  const total = nF + nB * 3;
  const seeds = new Float32Array(total * 4), kinds = new Float32Array(total), trails = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const bomb = i >= nF;
    const bi = bomb ? Math.floor((i - nF) / 3) : i;
    const r = mulberry(bomb ? 1000 + bi : 7 + i);
    seeds.set([r(), r(), r(), r()], i * 4);
    kinds[i] = bomb ? 1 : 0;
    trails[i] = bomb ? (i - nF) % 3 : 0;
  }
  const lavaGeo = new THREE.BufferGeometry();
  lavaGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  lavaGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  lavaGeo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  lavaGeo.setAttribute('aTrail', new THREE.BufferAttribute(trails, 1));
  const lavaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      ...shared, ...U,
      uCrater: { value: new THREE.Vector3() }, uVW: { value: 100 }, uVH: { value: 42 }, uPx: { value: 1 },
      uHot: { value: new THREE.Color('#fff0b0') }, uWarm: { value: new THREE.Color('#ff7a1c') }, uCool: { value: new THREE.Color('#8a1606') },
    },
    vertexShader: /* glsl */`
      attribute vec4 aSeed; attribute float aKind; attribute float aTrail;
      uniform float uTime, uStart, uBig, uVW, uVH, uPx;
      uniform vec3 uCrater;
      varying float vHeat; varying float vAlpha;
      void main() {
        float a = uTime - uStart;
        float bomb = step(0.5, aKind);
        float second = bomb * step(0.5, uBig) * step(0.55, aSeed.w);
        float delay = mix(aSeed.x * (2.6 + uBig * 1.2), aSeed.x * 0.6 + second * 1.15, bomb);
        float age = a - delay - aTrail * 0.045;
        float vy = mix(mix(9.0, 22.0, aSeed.y), mix(16.0, 30.0, aSeed.y), bomb) * (1.0 + uBig * 0.28);
        float vx = (aSeed.z - 0.5) * mix(9.0, 27.0, bomb) * (1.0 + uBig * 0.3);
        float vz = (aSeed.w - 0.5) * 2.0;
        float g = 15.0;
        vec3 p = uCrater + vec3(vx * age, vy * age - 0.5 * g * age * age, vz * age + 0.6);
        float dx = abs(p.x - uCrater.x);
        float surf = -1.0 + uVH * clamp((1.0 - dx / (uVW * 0.5)) * (0.93 / 0.85), 0.0, 0.93);
        float landed = step(p.y, surf - 0.4) * step(0.3, age);
        float life = mix(2.4, 4.6, bomb);
        float alive = step(0.0, age) * step(age, life) * (1.0 - landed);
        float k = clamp(age / life, 0.0, 1.0);
        vHeat = 1.0 - k;
        vAlpha = alive * (1.0 - aTrail * 0.32) * (1.0 - smoothstep(life * 0.65, life, age));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = mix(mix(3.0, 5.6, aSeed.w), mix(7.5, 12.0, aSeed.w), bomb) * (1.0 - aTrail * 0.28) * (0.55 + 0.45 * vHeat);
        gl_PointSize = alive > 0.0 ? size * uPx : 0.0;
      }`,
    fragmentShader: /* glsl */`
      varying float vHeat; varying float vAlpha;
      uniform vec3 uHot, uWarm, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 col = mix(uCool, uWarm, smoothstep(0.0, 0.5, vHeat));
        col = mix(col, uHot, smoothstep(0.6, 1.0, vHeat));
        gl_FragColor = vec4(col * a * vAlpha * 2.0, 1.0);
      }`,
  });
  const lava = new THREE.Points(lavaGeo, lavaMat);
  lava.frustumCulled = false;
  lava.renderOrder = -44;
  group.add(lava);

  // ---------------- embers drifting down over the camp afterwards ----------------
  const nE = Math.round((isMobile ? 50 : 130) * Math.max(0.5, quality));
  const eSeeds = new Float32Array(nE * 4);
  for (let i = 0; i < nE; i++) eSeeds.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  const fallGeo = new THREE.BufferGeometry();
  fallGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nE * 3), 3));
  fallGeo.setAttribute('aSeed', new THREE.BufferAttribute(eSeeds, 4));
  const fallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, ...U, uScale: { value: 60 }, uHot: { value: new THREE.Color('#ffb24a') }, uCool: { value: new THREE.Color('#ff3c0a') } },
    vertexShader: /* glsl */`
      attribute vec4 aSeed;
      uniform float uTime, uStart, uBig, uScale;
      uniform vec2 uWind;
      varying float vA; varying float vHeat;
      void main() {
        float a = uTime - uStart;
        float env = smoothstep(2.0, 5.0, a) * (1.0 - smoothstep(11.0 + uBig * 6.0, 19.0 + uBig * 8.0, a));
        float fall = mix(0.45, 1.15, aSeed.y);
        float span = 15.0;
        float y = 13.5 - mod(a * fall + aSeed.x * span, span);
        float x = (aSeed.z - 0.5) * 36.0 + sin(a * (0.6 + aSeed.w) + aSeed.x * 6.28) * 0.9 + uWind.x * a * 0.35;
        float z = mix(-22.0, 6.5, aSeed.w);
        vec4 mv = viewMatrix * vec4(x, y, z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = env > 0.001 ? mix(0.5, 1.3, aSeed.y) * uScale / max(-mv.z, 1.0) : 0.0;
        vA = env * (0.55 + 0.45 * sin(uTime * (2.5 + aSeed.z * 4.0) + aSeed.x * 20.0));
        vHeat = clamp(y / 13.5, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying float vHeat; uniform vec3 uHot, uCool;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uCool, uHot, vHeat) * a * vA * 1.5, 1.0);
      }`,
  });
  const fall = new THREE.Points(fallGeo, fallMat);
  fall.frustumCulled = false;
  fall.renderOrder = 22;
  group.add(fall);

  function layout(camera, h, dpr) {
    const portrait = camera.aspect < 1;
    vz = -150;
    vx = halfWidth(camera, camera.position.z - vz) * (portrait ? 0.1 : 0.36);
    vh = portrait ? 44 : 42; vw = portrait ? 80 : 104;
    cone.scale.set(vw, vh, 1);
    cone.position.set(vx, -1 + vh / 2, vz);
    craterY = -1 + vh * 0.93;
    craterGlow.scale.set(vw * 0.6, vh * 0.7, 1);
    craterGlow.position.set(vx, craterY + 1.5, vz + 0.5);
    plume.scale.set(vw * 1.3, vh * 2.2, 1);
    plume.position.set(vx + vw * 1.3 * 0.18, craterY + vh * 1.1, vz + 1);
    ash.scale.set(vw * 0.95, vh * 2.1, 1);
    ash.position.set(vx, craterY + vh * 1.05 - 0.5, vz + 1.5);
    lavaMat.uniforms.uCrater.value.set(vx, craterY, vz);
    lavaMat.uniforms.uVW.value = vw;
    lavaMat.uniforms.uVH.value = vh;
    lavaMat.uniforms.uPx.value = Math.max(0.6, (h / 900) * dpr);
    fallMat.uniforms.uScale.value = 30 * dpr * (h / 900) * 2.2;
    return vx;
  }

  return {
    group,
    layout,
    get x() { return vx; },
    erupt(t, big = false) {
      erupt.start = t; erupt.big = big ? 1 : 0;
      U.uStart.value = t; U.uBig.value = erupt.big;
    },
    /** Updates the eruption envelopes; returns the camera-shake amplitude. */
    update(t) {
      const a = t - erupt.start;
      const big = erupt.big;
      let flash = 0, boost = 0, ashK = 0, shake = 0;
      if (a >= 0 && a < 60) {
        const rise = big ? 0.9 : 0.7, decay = big ? 4.5 : 3;
        flash = (a < rise ? smooth(a / rise) : Math.exp(-((a - rise) / decay) * 2.2)) * (big ? 1.35 : 1);
        boost = (a < 1 ? smooth(a) : Math.exp(-((a - 1) / (big ? 20 : 14)) * 2.5)) * (big ? 1.25 : 1);
        ashK = (a < 1.5 ? smooth(a / 1.5) : Math.exp(-((a - 1.5) / 14) * 2.2));
        shake = (a < 0.25 ? a / 0.25 : Math.exp(-((a - 0.25) / (big ? 3.4 : 2.4)) * 3)) * (big ? 0.075 : 0.035);
      }
      shared.uFlash.value = flash;
      shared.uLavaBoost.value = boost;
      shared.uAsh.value = ashK;
      craterGlow.material.uniforms.uBoost.value = flash * 2.2;
      return shake;
    },
  };
}
