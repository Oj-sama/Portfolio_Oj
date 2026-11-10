// Dusk sky dome: indigo zenith, a warm afterglow toward the volcano, twinkling stars,
// a rare shooting star. uNight (0 dusk -> 1 night) deepens it as the visitor reads on.
import { NOISE_GLSL } from '../../engine/glsl.js';

export function createSky(THREE, shared) {
  const uniforms = {
    uTime: { value: 0 },
    uFlash: shared.uFlash,
    uNight: { value: 0 },
    uZenith: { value: new THREE.Color('#0c1130') },
    uZenithNight: { value: new THREE.Color('#05070f') },
    uMid: { value: new THREE.Color('#2a2448') },
    uHorizon: { value: new THREE.Color('#5e3446') },
    uHorizonNight: { value: new THREE.Color('#1a1428') },
    uGlow: { value: new THREE.Color('#d9642c') },
    uLava: { value: new THREE.Color('#ff4a1c') },
    uGlowDir: { value: new THREE.Vector3(0.45, 0, -1).normalize() },
    uVolcanoDir: { value: new THREE.Vector3(0.3, 0, -1).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime, uNight, uFlash;
      uniform vec3 uZenith, uZenithNight, uMid, uHorizon, uHorizonNight, uGlow, uLava, uGlowDir, uVolcanoDir;
      ${NOISE_GLSL}
      float star(vec2 g, float scale, float density, float t) {
        vec2 q = g * scale;
        vec2 id = floor(q), f = fract(q) - 0.5;
        float h = hash12(id);
        if (h < density) return 0.0;
        vec2 o = (hash22(id) - 0.5) * 0.7;
        float d = length(f - o);
        float tw = 0.65 + 0.35 * sin(t * (1.5 + h * 3.0) + h * 40.0);
        float size = mix(0.035, 0.09, fract(h * 17.0));
        return smoothstep(size, 0.0, d) * tw * (0.35 + 0.65 * fract(h * 91.0));
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zen = mix(uZenith, uZenithNight, uNight);
        vec3 hor = mix(uHorizon, uHorizonNight, uNight);
        vec3 mid = mix(uMid, uZenithNight * 1.6, uNight * 0.8);
        float t1 = smoothstep(-0.02, 0.22, h);
        float t2 = smoothstep(0.18, 0.75, h);
        vec3 col = mix(hor, mid, t1);
        col = mix(col, zen, t2);
        vec3 flat_ = normalize(vec3(d.x, 0.0, d.z) + 1e-4);
        float az = max(dot(flat_, uGlowDir), 0.0);
        float glow = pow(az, 5.0) * exp(-max(h, 0.0) * 7.0) * (1.0 - uNight * 0.75);
        col += uGlow * glow * 0.85;
        float vaz = max(dot(flat_, uVolcanoDir), 0.0);
        col += uLava * pow(vaz, 40.0) * exp(-max(h, 0.0) * 14.0) * 0.35 * (1.0 + uFlash * 2.5);
        col += uLava * pow(vaz, 9.0) * exp(-max(h, 0.0) * 4.5) * 0.22 * uFlash;
        // haze band near the horizon
        col += hor * 0.25 * exp(-abs(h) * 30.0);
        // stars, more of them as night falls
        vec2 g = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0)));
        float s = star(g, 48.0, 0.86, uTime) + star(g + 3.1, 95.0, 0.9, uTime * 1.3) * 0.7;
        float starVis = smoothstep(0.06, 0.35, h) * (0.45 + 0.55 * uNight);
        col += vec3(1.0, 0.95, 0.88) * s * starVis;
        // a shooting star every ~11 s
        float cycle = floor(uTime / 11.0);
        float ph = fract(uTime / 11.0);
        if (ph < 0.09) {
          float r = hash12(vec2(cycle, 7.0));
          vec2 a = vec2(mix(-2.6, -0.6, r), mix(0.55, 0.85, fract(r * 13.0)));
          vec2 b = a + vec2(0.55, -0.22);
          vec2 headp = mix(a, b, ph / 0.09);
          vec2 pa = g - a, ba = headp - a;
          float k = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
          float dist = length(pa - ba * k);
          float trail = smoothstep(0.004, 0.0, dist) * k * k;
          col += vec3(1.0, 0.92, 0.8) * trail * (1.0 - ph / 0.09) * 1.6;
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
