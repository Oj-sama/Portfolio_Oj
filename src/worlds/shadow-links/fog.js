// Screen-space fog lit by point lights, rendered at low resolution and upsampled.
// The result is used twice: as the backdrop, and as a thin additive haze over the silhouettes.
import { NOISE_GLSL } from '../../engine/glsl.js';

export const MAX_LIGHTS = 10;

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
uniform float uDensity;
uniform vec2 uDrift;
uniform vec3 uBase;
uniform vec4 uLights[${MAX_LIGHTS}];
uniform vec3 uLightCol[${MAX_LIGHTS}];
${NOISE_GLSL}
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  float t = uTime;
  vec2 q = p * 1.3 + vec2(t * 0.017, -t * 0.005) + uDrift;
  float w = fbm3(q * 0.75 + vec2(-t * 0.028, t * 0.011));
  float f1 = fbm(q + w * 1.5);
  float f2 = fbm3(p * 3.1 + vec2(-t * 0.045, t * 0.01) + uDrift * 1.8 + w);
  float dens = smoothstep(0.30, 0.95, f1) * 0.9 + smoothstep(0.38, 0.98, f2) * 0.5;
  float low = smoothstep(0.66, 0.02, vUv.y);
  dens = (dens * (0.65 + low * 0.95) + low * 0.22) * uDensity;
  vec3 col = uBase * (0.1 + dens * 0.62);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec4 L = uLights[i];
    if (L.w <= 0.0001) continue;
    vec2 d = vec2((vUv.x - L.x) * uAspect, vUv.y - L.y);
    float r = length(d) / L.z;
    float core = 1.0 / (1.0 + r * r * 34.0);
    float halo = exp(-r * r * 2.3);
    float scat = 0.05 + dens * 1.25;
    float rays = 0.72 + 0.28 * noise(vec2(atan(d.y, d.x) * 3.5 + float(i) * 11.0, length(d) * 5.0 - t * 0.45));
    col += uLightCol[i] * L.w * (core * 0.5 + halo * scat * rays);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createFog(ctx) {
  const { THREE } = ctx;
  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uDensity: { value: 1 },
    uDrift: { value: new THREE.Vector2() },
    uBase: { value: new THREE.Color('#0a1017') },
    uLights: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0.1, 0)) },
    uLightCol: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Color(0, 0, 0)) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    type: ctx.stage.halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    colorSpace: THREE.LinearSRGBColorSpace,
  });

  // Backdrop and haze layers that sample the fog texture inside the main scene.
  const layer = (strength, blending, order) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { tFog: { value: rt.texture }, uStrength: { value: strength } },
      vertexShader: VERT,
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D tFog; uniform float uStrength; void main(){ gl_FragColor = vec4(texture2D(tFog, vUv).rgb * uStrength, 1.0); }',
      depthTest: false, depthWrite: false, blending, transparent: blending !== THREE.NoBlending,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    return mesh;
  };
  const backdrop = layer(1, THREE.NoBlending, -100);
  const haze = layer(0.28, THREE.AdditiveBlending, 90);

  return {
    uniforms, rt, backdrop, haze,
    setLight(i, x, y, radius, intensity, color) {
      uniforms.uLights.value[i].set(x, y, radius, Math.max(0, intensity));
      if (color) uniforms.uLightCol.value[i].copy(color);
    },
    resize(w, h) { rt.setSize(Math.max(2, w), Math.max(2, h)); },
    /** The fog's own full-screen pass, for compiling its shader ahead of time. */
    scene, camera,
    render(renderer) { renderer.setRenderTarget(rt); renderer.render(scene, camera); },
    dispose() { rt.dispose(); material.dispose(); quad.geometry.dispose(); backdrop.material.dispose(); haze.material.dispose(); },
  };
}
