// Temporary world: a slow gradient with drifting motes. Real worlds replace this.
import { NOISE_GLSL } from '../../engine/glsl.js';

export function placeholderWorld(ctx, { top = '#222', bottom = '#000', mote = '#fff' } = {}) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uTime: { value: 0 }, uTop: { value: new THREE.Color(top) }, uBottom: { value: new THREE.Color(bottom) },
    uMote: { value: new THREE.Color(mote) }, uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime; uniform vec3 uTop, uBottom, uMote; uniform vec2 uPointer; uniform float uAspect;
      ${NOISE_GLSL}
      void main(){
        vec2 uv = vUv; float n = fbm(vec2(uv.x * uAspect * 1.5, uv.y * 1.5) + uTime * 0.03);
        vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y + (n - 0.5) * 0.25));
        vec2 g = vec2(uv.x * uAspect, uv.y) * 28.0 + vec2(0.0, -uTime * 0.6);
        vec2 id = floor(g); vec2 f = fract(g) - 0.5; float h = hash12(id);
        float m = smoothstep(0.08, 0.0, length(f - (hash22(id) - 0.5) * 0.6)) * step(0.86, h);
        c += uMote * m * 0.5;
        float d = distance(vec2(uv.x * uAspect, uv.y), vec2(uPointer.x * uAspect, uPointer.y));
        c += uMote * 0.06 * smoothstep(0.35, 0.0, d);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  return {
    resize(w, h) { uniforms.uAspect.value = w / h; },
    update(t, dt, input) { uniforms.uTime.value = t; uniforms.uPointer.value.set(input.pointer.sx, 1 - input.pointer.sy); },
    render(target) { ctx.renderer.setRenderTarget(target); ctx.renderer.render(scene, camera); },
    dispose() { mat.dispose(); quad.geometry.dispose(); },
  };
}
