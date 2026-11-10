// The lobby (About, Credits, 404): a night sky where the five worlds orbit as glowing planets.
import { NOISE_GLSL } from '../../engine/glsl.js';

const WORLD_COLORS = ['#1887fa', '#f08229', '#7354fd', '#d2452f', '#ffd88a'];

export const crossfade = {
  mask: /* glsl */`
  float transitionMask(vec2 uv, float p) {
    vec2 c = uv - 0.5; c.x *= uResolution.x / uResolution.y;
    float r = length(c) + (fbm3(uv * 4.0 + uTime * 0.2) - 0.5) * 0.12;
    return smoothstep(r - 0.02, r + 0.02, p * 1.35);
  }
  vec3 transitionEdge(vec2 uv, float p, float m) {
    return vec3(1.0, 0.82, 0.25) * (m * (1.0 - m)) * 1.6;
  }`,
};

export default function createWorld(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(0, 0, 14);

  // Sky
  const skyU = { uTime: { value: 0 }, uAspect: { value: 1 }, uTop: { value: new THREE.Color('#1a1d2e') }, uBottom: { value: new THREE.Color('#07080b') }, uGlow: { value: new THREE.Color('#2a2440') } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyU, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime, uAspect; uniform vec3 uTop, uBottom, uGlow; ${NOISE_GLSL}
      void main(){
        vec2 p = vec2(vUv.x * uAspect, vUv.y);
        vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.1, vUv.y));
        float n = fbm(p * 1.6 + vec2(uTime * 0.012, 0.0));
        c += uGlow * smoothstep(0.45, 0.9, n) * 0.55;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  // Stars
  const count = Math.round(1400 * Math.max(0.4, ctx.quality));
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 60;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 36;
    pos[i * 3 + 2] = -10 - Math.random() * 40;
    seed[i] = Math.random();
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const starU = { uTime: { value: 0 }, uPx: { value: 1 } };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
    uniforms: starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + seed * 2.0) + seed * 40.0));
        gl_PointSize = (1.0 + seed * 2.2) * uPx; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.96, 0.88), vA * smoothstep(0.5, 0.0, d)); }`,
  }));
  scene.add(stars);

  // Five world planets on a tilted orbit, joined by a faint constellation line
  const group = new THREE.Group();
  group.rotation.x = 0.42;
  scene.add(group);
  const orbs = WORLD_COLORS.map((hex, i) => {
    const color = new THREE.Color(hex);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.2); float l = 0.35 + 0.65 * max(dot(vN, normalize(vec3(-0.4,0.6,0.7))), 0.0); vec3 c = uColor * (0.25 + 0.9 * l) + uColor * f * 1.6; gl_FragColor = vec4(c, 1.0); }',
    }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    halo.scale.setScalar(2.7);
    m.add(halo);
    m.userData = { angle: (i / WORLD_COLORS.length) * Math.PI * 2, bob: Math.random() * 6 };
    group.add(m);
    return m;
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WORLD_COLORS.length * 3), 3));
  const line = new THREE.LineLoop(lineGeo, new THREE.LineBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.18 }));
  group.add(line);

  const place = (t) => {
    const p = lineGeo.attributes.position.array;
    orbs.forEach((o, i) => {
      const a = o.userData.angle + t * 0.07;
      o.position.set(Math.cos(a) * 4.6, Math.sin(t * 0.5 + o.userData.bob) * 0.22, Math.sin(a) * 2.6);
      o.rotation.y = t * 0.3;
      p[i * 3] = o.position.x; p[i * 3 + 1] = o.position.y; p[i * 3 + 2] = o.position.z;
    });
    lineGeo.attributes.position.needsUpdate = true;
  };

  return {
    toneMap: false,
    resize(w, h, dpr) {
      camera.aspect = w / h; camera.updateProjectionMatrix();
      skyU.uAspect.value = w / h; starU.uPx.value = dpr;
      group.position.set(w / h > 1 ? 2.4 : 0, w / h > 1 ? -4.3 : -3.4, -2.5);
      group.scale.setScalar(w / h > 1 ? 0.85 : 0.55);
    },
    update(t, dt, input) {
      skyU.uTime.value = t; starU.uTime.value = t;
      place(t);
      const px = (input.pointer.sx - 0.5), py = (input.pointer.sy - 0.5);
      camera.position.x += (px * 1.4 - camera.position.x) * Math.min(1, dt * 2);
      camera.position.y += (-py * 0.9 - camera.position.y) * Math.min(1, dt * 2);
      camera.position.y -= input.scroll.progress * 0.0;
      camera.lookAt(0, 0, 0);
      stars.rotation.z = t * 0.004;
    },
    render(target) {
      if (ctx.reducedMotion) place(4);
      ctx.renderer.setRenderTarget(target);
      ctx.renderer.render(scene, camera);
    },
    dispose() { scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); },
  };
}

function glowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
