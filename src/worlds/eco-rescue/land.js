// The island floor: firelit ground, a ring of jagged blue-grey mountains, grass and pines that
// sway in the wind (gusts roll across as bands), and the merchant's lantern cart.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE_GLSL } from '../../engine/glsl.js';
import { WIND_GLSL } from './wind.js';

export const FIRE_LIGHT = /* glsl */`
  vec3 fireLight(vec3 world) {
    float d = length(world - uFireLight);
    return uFireColor * (uFireStrength * 2.8 / (1.0 + d * d * 0.42));
  }
`;
const BILLBOARD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function createLand(THREE, shared, { quality, isMobile }) {
  const group = new THREE.Group();

  // ---------------- ground ----------------
  const groundMat = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uGrassA: { value: new THREE.Color('#283120') },
      uGrassB: { value: new THREE.Color('#373622') },
      uDirt: { value: new THREE.Color('#4d392a') },
      uSand: { value: new THREE.Color('#4a3c34') },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vWorld;
      uniform float uTime, uNight, uFireStrength;
      uniform vec3 uFirePos, uFireLight, uFireColor, uFog, uMoon, uGrassA, uGrassB, uDirt, uSand;
      ${NOISE_GLSL}
      ${FIRE_LIGHT}
      void main() {
        vec2 p = vWorld.xz;
        float n = fbm3(p * 0.16);
        float n2 = noise(p * 1.6);
        vec3 base = mix(uGrassA, uGrassB, smoothstep(0.3, 0.75, n));
        float camp = smoothstep(3.6, 0.8, length(p - uFirePos.xz) + (n2 - 0.5) * 1.2);
        base = mix(base, uDirt, camp * 0.9);
        base = mix(base, uSand, smoothstep(-30.0, -80.0, p.y) * 0.5);
        base *= 0.85 + 0.3 * n2;
        vec3 lit = base * (uMoon * (0.36 - uNight * 0.1) + fireLight(vWorld));
        float dist = length(vWorld - cameraPosition);
        float fog = 1.0 - exp(-pow(dist * 0.017, 2.0));
        gl_FragColor = vec4(mix(lit, uFog * (1.0 - uNight * 0.4), fog), 1.0);
      }`,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 260, 1, 1), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -100);
  group.add(ground);

  // ---------------- mountain ring: jagged silhouettes ----------------
  const ridgeMat = (o) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      uSeed: { value: o.seed }, uHeight: { value: o.height }, uFreq: { value: o.freq },
      uTop: { value: new THREE.Color(o.top) }, uBottom: { value: new THREE.Color(o.bottom) },
      uRim: { value: new THREE.Color(o.rim) }, uHaze: { value: o.haze }, uWarm: { value: new THREE.Color('#c0452a') }, uWarmX: { value: 30 },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vWorld;
      uniform float uSeed, uHeight, uFreq, uHaze, uNight, uWarmX, uFlash;
      uniform vec3 uTop, uBottom, uRim, uFog, uWarm;
      ${NOISE_GLSL}
      float ridged(float x, float f, float s) { return 1.0 - abs(noise(vec2(x * f + s, s * 1.37)) * 2.0 - 1.0); }
      float heightAt(float x) {
        float base = fbm3(vec2(x * uFreq * 0.5 + uSeed, uSeed));
        float r1 = pow(ridged(x, uFreq * 1.9, uSeed * 3.1), 2.2);
        float r2 = pow(ridged(x, uFreq * 4.7, uSeed * 5.3), 1.6);
        return uHeight * (0.18 + base * 0.45 + r1 * 0.45 + r2 * 0.12);
      }
      void main() {
        float x = vWorld.x;
        float h = heightAt(x);
        float y = vWorld.y + 1.0;
        float aa = fwidth(y) * 1.2;
        float alpha = smoothstep(h + aa, h - aa, y);
        if (alpha <= 0.002) discard;
        float slope = heightAt(x + 0.6) - heightAt(x - 0.6);
        float side = clamp(slope * 0.6 + 0.5, 0.0, 1.0);
        float t = clamp(y / max(h, 0.001), 0.0, 1.0);
        vec3 col = mix(uBottom, uTop, t * (0.55 + 0.45 * side));
        col += uRim * smoothstep(h - 0.35, h, y) * 0.35 * (1.0 - uNight * 0.6);
        // the volcano's red glow on nearby slopes, stronger while it erupts
        col += uWarm * (0.22 + uFlash * 0.55) * exp(-abs(x - uWarmX) * 0.035) * t * (1.0 - side) * (1.0 - uNight * 0.3);
        col *= 0.92 + 0.16 * fbm3(vec2(x * 0.09, y * 0.15) + uSeed);
        col = mix(col, uFog * (1.0 - uNight * 0.4), uHaze);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const ridges = [
    { z: -190, height: 34, freq: 0.016, top: '#4e5683', bottom: '#2b3150', rim: '#9aa6d8', haze: 0.5, seed: 3.1 },
    { z: -122, height: 21, freq: 0.03, top: '#3f4a74', bottom: '#1b2034', rim: '#8a9ad0', haze: 0.22, seed: 8.4 },
    { z: -66, height: 8.5, freq: 0.07, top: '#22283a', bottom: '#11141d', rim: '#2e2a3a', haze: 0.08, seed: 1.9 },
  ].map((o, i) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ridgeMat(o));
    mesh.userData = o;
    mesh.renderOrder = [-52, -49, -45][i];
    group.add(mesh);
    return mesh;
  });

  // ---------------- grass: sways, and gusts roll across it ----------------
  const grassCount = Math.round((isMobile ? 1000 : 3000) * Math.max(0.5, quality));
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.5, 0, 0.32, 0.5, 0, 0, 1, 0], 3));
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const grassGeo = new THREE.InstancedBufferGeometry();
  grassGeo.index = blade.index;
  grassGeo.setAttribute('position', blade.getAttribute('position'));
  const off = new Float32Array(grassCount * 3), sc = new Float32Array(grassCount), rot = new Float32Array(grassCount), ph = new Float32Array(grassCount);
  grassGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 3));
  grassGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(sc, 1));
  grassGeo.setAttribute('aRot', new THREE.InstancedBufferAttribute(rot, 1));
  grassGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1));
  grassGeo.instanceCount = grassCount;
  const grassMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...shared, uBase: { value: new THREE.Color('#121a0e') }, uTip: { value: new THREE.Color('#5c652e') } },
    vertexShader: /* glsl */`
      attribute vec3 aOffset; attribute float aScale; attribute float aRot; attribute float aPhase;
      uniform float uTime, uFireStrength, uGust; uniform vec2 uWind; uniform vec3 uFireLight, uFireColor, uMoon;
      varying float vH; varying vec3 vLight; varying float vDist; varying float vGust;
      ${FIRE_LIGHT}
      ${WIND_GLSL}
      void main() {
        float h = position.y;
        vec3 p = vec3(position.x * 0.07 * aScale, position.y * aScale, 0.0);
        float c = cos(aRot), s = sin(aRot);
        p = vec3(p.x * c, p.y, p.x * s);
        float g = gustAt(aOffset.xz);
        float sway = sin(uTime * 1.6 + aPhase + aOffset.x * 0.35) * 0.1 + sin(uTime * 3.1 + aPhase * 2.0) * 0.03;
        sway += uWind.x * 0.22 + g * 0.75 + sin(uTime * 7.0 + aPhase) * 0.04 * g;
        p.x += sway * h * h * aScale;
        p.y -= abs(sway) * 0.18 * h * h * aScale;
        p.z += sway * 0.25 * h * h * aScale;
        vec3 world = aOffset + p;
        vH = h;
        vGust = g;
        vLight = uMoon * 0.45 + fireLight(world) * 1.2;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying float vH; varying vec3 vLight; varying float vDist; varying float vGust;
      uniform vec3 uBase, uTip, uFog; uniform float uNight;
      void main() {
        vec3 col = mix(uBase, uTip, vH) * vLight;
        col += uTip * vLight * vGust * vH * 0.35;
        float fog = 1.0 - exp(-pow(vDist * 0.017, 2.0));
        gl_FragColor = vec4(mix(col, uFog * (1.0 - uNight * 0.4), fog), 1.0);
      }`,
  });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.frustumCulled = false;
  group.add(grass);

  // ---------------- pine forest (procedural, instanced, swaying) ----------------
  const rndT = mulberry(7);
  const pineGeo = pineGeometry(THREE, rndT);
  const pineMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  pineMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime;
    sh.uniforms.uGust = shared.uGust;
    sh.uniforms.uWind = shared.uWind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime; uniform float uGust; uniform vec2 uWind;\n${WIND_GLSL}`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float hh = max(position.y - 0.45, 0.0);
        float sway = sin(uTime * 0.85 + ip.x * 0.37 + ip.z * 0.21) * 0.03 + gustAt(ip.xz) * 0.11 + uWind.x * 0.02
                   + sin(uTime * 2.3 + ip.x) * 0.012 * gustAt(ip.xz);
        transformed.x += sway * hh * hh;
        transformed.z += sway * 0.3 * hh * hh * sin(ip.x * 1.7);`);
  };
  const placements = [];
  for (let i = 0; i < (isMobile ? 34 : 64); i++) placements.push({ x: (rndT() * 2 - 1) * 78, z: -26 - rndT() * 24, s: 2.0 + rndT() * 2.2, r: rndT() * 6.28 });
  for (let i = 0; i < (isMobile ? 8 : 16); i++) {
    let x = (rndT() * 2 - 1) * 30;
    if (Math.abs(x - 6) < 8) x += x < 6 ? -8 : 8;
    placements.push({ x, z: -11 - rndT() * 10, s: 1.5 + rndT() * 1.3, r: rndT() * 6.28 });
  }
  placements.push({ frame: -0.97, z: -4.5, s: 2.6, r: 0.4 }, { frame: -1.12, z: -7.5, s: 2.2, r: 1.2 }, { frame: 1.02, z: -6, s: 2.5, r: 2.1 });
  const forest = new THREE.InstancedMesh(pineGeo, pineMat, placements.length);
  forest.frustumCulled = false;
  group.add(forest);

  // ---------------- merchant cart with a lantern ----------------
  const cart = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: '#4a3020' });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.9), wood);
  bed.position.y = 0.65;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 12, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#7a5a3a', side: THREE.DoubleSide }));
  canopy.rotation.z = Math.PI / 2; canopy.position.y = 0.9;
  const wheelGeo = new THREE.TorusGeometry(0.32, 0.06, 6, 14);
  const w1 = new THREE.Mesh(wheelGeo, wood); w1.position.set(-0.45, 0.32, 0.48);
  const w2 = w1.clone(); w2.position.z = -0.48;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), wood); pole.position.set(0.95, 0.95, 0.3);
  const lanternGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), glowMaterial(THREE, shared, '#ffb24a', 40, 1.4));
  lanternGlow.position.set(0.95, 1.72, 0.32);
  cart.add(bed, canopy, w1, w2, pole, lanternGlow);
  const cartLight = new THREE.PointLight('#ffa24a', 3, 0, 2);
  cartLight.position.set(0.95, 1.7, 0.6);
  cart.add(cartLight);
  group.add(cart);

  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function layoutForest(camera) {
    placements.forEach((pl, i) => {
      const x = pl.frame ? pl.frame * halfWidth(camera, camera.position.z - pl.z) : pl.x;
      tmpP.set(x, -0.05, pl.z);
      tmpQ.setFromAxisAngle(up, pl.r);
      tmpS.setScalar(pl.s);
      forest.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
    });
    forest.instanceMatrix.needsUpdate = true;
  }

  function layoutGrass(camera, firePos) {
    const rnd = mulberry(21);
    for (let i = 0; i < grassCount; i++) {
      let x, z, tries = 0;
      do {
        z = 7.8 - Math.pow(rnd(), 0.8) * 16.5;
        x = (rnd() * 2 - 1) * (halfWidth(camera, camera.position.z - z) + 1.2);
        tries++;
      } while (Math.hypot(x - firePos.x, z - firePos.z) < 1.15 + (rnd() < 0.75 ? 1.3 : 0) && tries < 8);
      off[i * 3] = x; off[i * 3 + 1] = -0.02; off[i * 3 + 2] = z;
      sc[i] = (0.26 + rnd() * 0.42) * (z > 3 ? 1.15 : 1);
      rot[i] = rnd() * 6.28;
      ph[i] = rnd() * 6.28;
    }
    ['aOffset', 'aScale', 'aRot', 'aPhase'].forEach((n) => { grassGeo.getAttribute(n).needsUpdate = true; });
  }

  function layout(camera, firePos, volcanoX) {
    const portrait = camera.aspect < 1;
    ridges.forEach((m) => {
      const o = m.userData;
      const w = halfWidth(camera, camera.position.z - o.z) * 3 + 60;
      const h = o.height * 1.15 + 4;
      m.scale.set(w, h, 1);
      m.position.set(0, -1 + h / 2, o.z);
      m.material.uniforms.uWarmX.value = volcanoX;
    });
    const cz = -6.5, cd = camera.position.z - cz;
    cart.position.set(halfWidth(camera, cd) * (portrait ? 0.62 : 0.8), 0, cz);
    cart.rotation.y = -0.6;
    layoutForest(camera);
    layoutGrass(camera, firePos);
  }

  return {
    group, ground, cart, cartLight, lanternGlow, layout,
    update(t) { cartLight.intensity = 3 + Math.sin(t * 2.3) * 0.15; },
  };
}

// A soft additive glow that fades to exactly zero at its quad's edges.
export function glowMaterial(THREE, shared, color, power, k, extra = '') {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uBoost: { value: 0 } },
    vertexShader: BILLBOARD_VERT,
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform float uTime, uBoost; uniform vec3 uColor;
      void main(){
        vec2 c = vUv - 0.5;
        float r2 = dot(c, c);
        float win = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float pulse = 0.88 + 0.12 * sin(uTime * 0.6) * sin(uTime * 0.37 + 1.0);
        float g = exp(-r2 * ${power.toFixed(1)}) * ${k.toFixed(2)} * win * pulse * (1.0 + uBoost);
        ${extra}
        gl_FragColor = vec4(uColor * g, 1.0);
      }`,
  });
}

// A low-poly pine: a trunk and four jittered tiers, coloured per vertex.
function pineGeometry(THREE, rnd) {
  const parts = [];
  const tint = (g, hex, vary = 0) => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = 1 - vary / 2 + rnd() * vary;
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const trunk = new THREE.CylinderGeometry(0.06, 0.1, 0.7, 6).toNonIndexed();
  trunk.translate(0, 0.35, 0);
  parts.push(tint(trunk, '#3b2618', 0.2));
  for (let i = 0; i < 4; i++) {
    const r = 0.68 - i * 0.14, hh = 0.78 - i * 0.1;
    const cone = new THREE.ConeGeometry(r, hh, 7, 1).toNonIndexed();
    const pos = cone.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      if (pos.getY(v) < hh / 2 - 0.01) { pos.setX(v, pos.getX(v) * (0.85 + rnd() * 0.3)); pos.setZ(v, pos.getZ(v) * (0.85 + rnd() * 0.3)); pos.setY(v, pos.getY(v) - rnd() * 0.06); }
    }
    cone.translate(0, 0.55 + i * 0.38 + hh / 2, 0);
    parts.push(tint(cone, i % 2 ? '#1d3a31' : '#22433a', 0.25));
  }
  const g = mergeGeometries(parts, false);
  g.computeVertexNormals();
  return g;
}

export function halfWidth(camera, distance) {
  return Math.tan((camera.fov * Math.PI) / 360) * distance * camera.aspect;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
