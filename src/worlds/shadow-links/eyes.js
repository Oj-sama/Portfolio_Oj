// Cold white almond eyes in the dark: they open, blink, drift and track the pointer.
// Pair 0 is "the Killer"; the others are decoy clones that appear now and then.
const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uOpen;
uniform float uIntensity;
uniform float uSpread;
uniform vec2 uLook;
uniform vec3 uColor;
float almond(vec2 p, float a, float b) {
  float R = (a * a / b + b) * 0.5;
  float c = (a * a / b - b) * 0.5;
  return max(length(p - vec2(0.0, c)), length(p + vec2(0.0, c))) - R;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(2.0, 1.0) - uLook * 0.035;
  float e = 1e5;
  for (int s = 0; s < 2; s++) {
    float side = s == 0 ? -1.0 : 1.0;
    vec2 q = p - vec2(side * uSpread, 0.0);
    float ang = side * 0.36;
    q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
    q.y /= max(uOpen, 0.035);
    e = min(e, almond(q, 0.15, 0.062) * max(uOpen, 0.035));
  }
  float fill = smoothstep(0.006, -0.002, e);
  float glow = exp(-max(e, 0.0) * 30.0) * 0.4;
  vec3 col = uColor * (fill * 3.2 + glow) * uIntensity;
  gl_FragColor = vec4(col, 1.0);
}`;

export function createEyes(ctx, { spots }) {
  const { THREE } = ctx;
  const color = new THREE.Color('#d9d4bf');
  const pairs = [0, 1, 2].map((i) => {
    const uniforms = { uOpen: { value: 0 }, uIntensity: { value: 0 }, uSpread: { value: 0.2 }, uLook: { value: new THREE.Vector2() }, uColor: { value: color.clone() } };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), mat);
    mesh.renderOrder = 40;
    mesh.frustumCulled = false;
    return {
      i, mesh, uniforms, spot: spots[i % spots.length], scale: i === 0 ? 1.15 : 0.85,
      state: i === 0 ? 'opening' : 'hidden', t: i === 0 ? 0 : 3 + i * 4 + Math.random() * 4, blinkIn: 2 + Math.random() * 3,
      open: 0, intensity: 0, screen: new THREE.Vector2(-1, -1), world: new THREE.Vector3(), wake: 0,
    };
  });
  const group = new THREE.Group();
  pairs.forEach((p) => group.add(p.mesh));
  const proj = new THREE.Vector3();

  const place = (p) => {
    const options = spots.filter((s) => !pairs.some((o) => o !== p && o.spot === s && o.state !== 'hidden'));
    p.spot = options[Math.floor(Math.random() * options.length)] || p.spot;
  };

  return {
    group, pairs,
    /** Main eyes come closer and widen (used while reading combat). */
    menace: 0,
    update(t, dt, camera, pointer) {
      for (const p of pairs) {
        if (dt > 0) {
          p.t -= dt;
          if (p.state === 'hidden' && p.t <= 0) { place(p); p.state = 'opening'; p.t = 0; }
          else if (p.state === 'opening') { p.open = Math.min(1, p.open + dt * 1.6); if (p.open >= 1) { p.state = 'watching'; p.t = (p.i === 0 ? 14 : 6) + Math.random() * 8; } }
          else if (p.state === 'watching') {
            p.blinkIn -= dt;
            if (p.blinkIn <= 0) { p.state = 'blink'; p.bt = 0; }
            if (p.t <= 0) p.state = 'closing';
          } else if (p.state === 'blink') {
            p.bt += dt;
            p.open = Math.abs(1 - Math.min(2, p.bt / 0.075));
            if (p.bt >= 0.15) { p.open = 1; p.state = 'watching'; p.blinkIn = 2.2 + Math.random() * 4; }
          } else if (p.state === 'closing') {
            p.open = Math.max(0, p.open - dt * 2.4);
            if (p.open <= 0) { p.state = 'hidden'; p.t = p.i === 0 ? 1.2 : 5 + Math.random() * 9; if (p.i === 0) place(p); }
          }
        } else if (p.i === 0) { p.open = 1; p.state = 'watching'; }
        const s = p.spot;
        const bob = Math.sin(t * 0.7 + p.i * 2) * 0.04;
        const near = p.i === 0 ? this.menace : 0;
        p.world.set(s.x, s.y + bob, s.z + near * 1.6);
        p.mesh.position.copy(p.world);
        // keep the eyes about the same size on screen wherever they appear (camera at z = 10)
        const sc = p.scale * 0.1 * (10 - p.world.z) * (1 + near * 0.25);
        p.mesh.scale.set(sc, sc, 1);
        // look toward the pointer
        proj.copy(p.world).project(camera);
        p.screen.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5);
        const lx = pointer.active ? (pointer.sx - p.screen.x) * 2 : Math.sin(t * 0.4 + p.i) * 0.5;
        const ly = pointer.active ? ((1 - pointer.sy) - p.screen.y) * 2 : 0;
        p.uniforms.uLook.value.set(Math.max(-1, Math.min(1, lx)), Math.max(-1, Math.min(1, ly)));
        p.uniforms.uOpen.value = p.open;
        p.intensity = (p.i === 0 ? 1.15 : 0.8) * (0.85 + 0.15 * Math.sin(t * 2.1 + p.i)) * (1 + near * 0.4);
        p.uniforms.uIntensity.value = p.intensity * Math.min(1, p.open * 1.4);
      }
    },
    dispose() { pairs.forEach((p) => { p.mesh.geometry.dispose(); p.mesh.material.dispose(); }); },
  };
}
