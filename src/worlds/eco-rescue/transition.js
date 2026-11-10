// Entering Eco Rescue: the page chars and burns away from the bottom on a glowing edge,
// embers lift off, smoky dusk fills the screen (cover); then the smoke thins away, top first,
// to reveal the island (reveal). One small fullscreen shader on its own canvas.
import { NOISE_GLSL } from '../../engine/glsl.js';

const VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCover, uReveal;
${NOISE_GLSL}
float embers(vec2 p, float t) {
  float acc = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 q = p * (7.0 + fi * 5.0) + vec2(fi * 7.1, -t * (1.1 + fi * 0.55));
    q.x += sin(q.y * 0.6 + fi * 2.0 + t * 0.7) * 0.5;
    vec2 id = floor(q), f = fract(q) - 0.5;
    float h = hash12(id + fi * 31.0);
    vec2 o = (hash22(id) - 0.5) * 0.6;
    acc += step(0.93, h) * smoothstep(0.1, 0.0, length(f - o)) * (0.55 + 0.45 * sin(t * 9.0 + h * 50.0));
  }
  return acc;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y);
  float n = fbm(p * 2.0 + vec2(0.0, -uTime * 0.45));
  float front = uCover * 1.58 - 0.3;
  float d = front - (uv.y + (n - 0.5) * 0.44);
  float covered = smoothstep(-0.006, 0.012, d);
  float s1 = fbm(p * 2.4 + vec2(uTime * 0.05, -uTime * 0.24));
  float s2 = fbm3(p * 5.0 - vec2(uTime * 0.12, uTime * 0.33));
  vec3 smoke = mix(vec3(0.07, 0.05, 0.05), vec3(0.2, 0.13, 0.1), s1) + vec3(0.05, 0.03, 0.045) * s2;
  smoke += vec3(0.62, 0.2, 0.05) * pow(1.0 - uv.y, 2.4) * 0.6 * (1.0 - uReveal * 0.85);
  float rq = (d - 0.012) / 0.017;
  float rim = exp(-rq * rq) * (1.0 - uReveal);
  vec3 edge = vec3(1.0, 0.42, 0.07) * rim * 1.6 + vec3(1.0, 0.86, 0.5) * pow(rim, 5.0);
  float charBand = smoothstep(0.08, 0.0, -d) * (1.0 - covered) * (1.0 - uReveal);
  float rn = fbm(p * 2.2 + vec2(3.7, -uTime * 0.3));
  float cleared = smoothstep(rn - 0.12, rn + 0.12, uReveal * 1.38 - (1.0 - uv.y) * 0.34);
  float alpha = covered * (1.0 - cleared);
  float em = embers(p, uTime) * (covered * 0.7 + rim * 1.5) * (1.0 - uReveal * 0.7);
  vec3 col = smoke * alpha + edge + vec3(1.0, 0.55, 0.15) * em;
  float a = clamp(alpha + charBand * 0.9 + rim * 0.9 + em * 0.5, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
}`;

let st = null;

function setup(layer) {
  const wrap = document.createElement('div');
  wrap.className = 'eco-tx';
  const canvas = document.createElement('canvas');
  wrap.appendChild(canvas);
  layer.appendChild(wrap);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
  const s = { wrap, canvas, gl, cover: 0, reveal: 0, raf: 0, start: performance.now() };
  const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
  canvas.width = Math.max(2, Math.round(window.innerWidth * scale));
  canvas.height = Math.max(2, Math.round(window.innerHeight * scale));
  if (gl) {
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { s.gl = null; }
    else {
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      s.u = { res: gl.getUniformLocation(prog, 'uRes'), time: gl.getUniformLocation(prog, 'uTime'), cover: gl.getUniformLocation(prog, 'uCover'), reveal: gl.getUniformLocation(prog, 'uReveal') };
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
  }
  if (!s.gl) {
    // no WebGL: a smoky panel that rises, with a glowing top edge
    canvas.remove();
    s.panel = document.createElement('div');
    s.panel.style.cssText = 'position:absolute;inset:0;background:linear-gradient(0deg,#4a2010 0%,#1e1612 40%,#140f0d 100%);box-shadow:0 -6px 24px 4px rgba(255,120,40,.85);transform:translateY(102%)';
    wrap.appendChild(s.panel);
  }
  const loop = () => {
    s.raf = requestAnimationFrame(loop);
    if (s.gl) {
      const g = s.gl;
      g.uniform2f(s.u.res, canvas.width, canvas.height);
      g.uniform1f(s.u.time, (performance.now() - s.start) / 1000);
      g.uniform1f(s.u.cover, s.cover);
      g.uniform1f(s.u.reveal, s.reveal);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.TRIANGLES, 0, 3);
    } else if (s.panel) {
      s.panel.style.transform = `translateY(${(1 - s.cover) * 102 - s.reveal * 102}%)`;
    }
  };
  loop();
  return s;
}

function crackle(app) {
  app.sound?.custom((a, out) => {
    const t0 = a.currentTime;
    for (let i = 0; i < 14; i++) {
      const at = t0 + Math.random() * 0.9;
      const len = 0.006 + Math.random() * 0.02;
      const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * len)), a.sampleRate);
      const d = b.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = b; f.type = 'highpass'; f.frequency.value = 900 + Math.random() * 2500;
      g.gain.value = 0.15 + Math.random() * 0.25;
      src.connect(f).connect(g).connect(out);
      src.start(at);
    }
  });
}

export async function cover(t) {
  const { gsap, layer, app } = t;
  st?.wrap.remove();
  st = setup(layer);
  const title = document.createElement('p');
  title.className = 'eco-tx-title';
  title.textContent = t.toTitle || 'Eco Rescue';
  const sub = document.createElement('p');
  sub.className = 'eco-tx-sub';
  sub.textContent = t.project ? `World ${String(t.project.index + 1).padStart(2, '0')} · survive, scavenge, craft` : 'survive, scavenge, craft';
  st.wrap.append(title, sub);
  st.title = title; st.sub = sub;
  crackle(app);
  const s = st;
  const tl = gsap.timeline();
  tl.to(s, { cover: 1, duration: 0.95, ease: 'power2.in' }, 0);
  tl.fromTo([title, sub], { autoAlpha: 0, y: 22, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.32, ease: 'power3.out', stagger: 0.06 }, 0.72);
  await tl;
}

export async function reveal(t) {
  const { gsap } = t;
  const s = st;
  if (!s) return;
  const tl = gsap.timeline();
  tl.to([s.title, s.sub], { autoAlpha: 0, y: -28, duration: 0.35, ease: 'power2.in', stagger: 0.05 }, 0);
  tl.to(s, { reveal: 1, duration: 1.05, ease: 'power2.out' }, 0.12);
  await tl;
  cancelAnimationFrame(s.raf);
  s.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  s.wrap.remove();
  if (st === s) st = null;
}
