// The Stage owns one WebGL renderer and draws the active world behind the page.
// Worlds render into an offscreen target; a composite pass tone-maps, dithers and,
// during a world change, blends two worlds through the incoming world's mask shader.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { worlds as registry } from '../worlds/registry.js';
import { NOISE_GLSL } from './glsl.js';

const DEFAULT_MASK = /* glsl */`
float transitionMask(vec2 uv, float p) {
  float n = fbm(uv * 3.0 + 1.7);
  return smoothstep(n - 0.25, n + 0.05, p * 1.3 - 0.15);
}
vec3 transitionEdge(vec2 uv, float p, float m) { return vec3(0.0); }
`;

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = (maskGlsl) => /* glsl */`
precision highp float;
uniform sampler2D tFrom;
uniform sampler2D tTo;
uniform float uProgress;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uToneFrom;
uniform float uToneTo;
uniform float uExpFrom;
uniform float uExpTo;
varying vec2 vUv;
${NOISE_GLSL}
${maskGlsl}
vec3 acesFilm(vec3 x) {
  x *= 0.6;
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec3 a = texture2D(tFrom, vUv).rgb * uExpFrom;
  vec3 b = texture2D(tTo, vUv).rgb * uExpTo;
  a = mix(clamp(a, 0.0, 1.0), acesFilm(a), uToneFrom);
  b = mix(clamp(b, 0.0, 1.0), acesFilm(b), uToneTo);
  float m = uProgress >= 1.0 ? 1.0 : (uProgress <= 0.0 ? 0.0 : clamp(transitionMask(vUv, uProgress), 0.0, 1.0));
  vec3 c = mix(a, b, m);
  if (uProgress > 0.0 && uProgress < 1.0) c += transitionEdge(vUv, uProgress, m);
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export class Stage {
  constructor({ canvas, fxRoot, motion, isMobile }) {
    this.canvas = canvas;
    this.fxRoot = fxRoot;
    this.motion = motion;
    this.isMobile = isMobile;
    this.instances = new Map();   // id -> world instance
    this.loading = new Map();     // id -> promise
    this.current = null;
    this.fade = null;             // { from, to, start, duration, resolve, ease }
    this.time = 0;
    this.listeners = new Map();
    this.input = {
      pointer: { x: 0.5, y: 0.5, px: 0, py: 0, sx: 0.5, sy: 0.5, vx: 0, vy: 0, down: false, active: false, lastMove: 0 },
      scroll: { y: 0, progress: 0, velocity: 0, max: 1 },
    };
    this.ok = this.init();
  }

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
    } catch (e) {
      console.warn('[stage] WebGL unavailable, using CSS fallback.', e);
      return false;
    }
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0x000000, 1);
    const ext = r.extensions;
    this.halfFloat = r.capabilities.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
    this.maxDpr = this.isMobile ? 1.5 : 2;
    this.dprScale = 1;
    this.quality = this.isMobile ? 0.6 : 1;
    this.frameTimes = [];

    const rtOpts = () => ({ type: this.halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true, samples: this.isMobile ? 0 : 4, colorSpace: THREE.LinearSRGBColorSpace });
    this.rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts());
    this.rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts());

    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.materials = new Map();
    this.uniforms = {
      tFrom: { value: null }, tTo: { value: null }, uProgress: { value: 1 }, uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) }, uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uToneFrom: { value: 1 }, uToneTo: { value: 1 }, uExpFrom: { value: 1 }, uExpTo: { value: 1 },
    };

    this.gltf = new GLTFLoader();
    this.gltf.setMeshoptDecoder(MeshoptDecoder);
    this.texLoader = new THREE.TextureLoader();
    this.cache = new Map();

    this.resize();
    window.addEventListener('resize', () => this.resize(), { passive: true });
    this.bindInput();
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.requestFrame(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.requestFrame(); });
    return true;
  }

  // ---------- assets shared by worlds ----------
  base() { return document.documentElement.dataset.base || '/'; }
  url(path) { return this.base().replace(/\/$/, '') + '/' + path.replace(/^\//, ''); }
  loadGLTF(path) {
    const url = this.url(path);
    if (!this.cache.has(url)) this.cache.set(url, this.gltf.loadAsync(url));
    return this.cache.get(url);
  }
  loadTexture(path, { srgb = true } = {}) {
    const url = this.url(path);
    if (!this.cache.has(url)) this.cache.set(url, this.texLoader.loadAsync(url).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }));
    return this.cache.get(url);
  }

  // ---------- input ----------
  bindInput() {
    const p = this.input.pointer;
    const move = (e) => {
      p.px = e.clientX; p.py = e.clientY;
      p.x = e.clientX / window.innerWidth; p.y = e.clientY / window.innerHeight;
      p.active = true; p.lastMove = performance.now();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', (e) => { move(e); p.down = true; this.emit('pointerdown', p); }, { passive: true });
    window.addEventListener('pointerup', () => { p.down = false; this.emit('pointerup', p); }, { passive: true });
    document.addEventListener('pointerleave', () => { p.active = false; });
  }
  setScroll(y, max, velocity) {
    const s = this.input.scroll;
    s.y = y; s.max = Math.max(1, max); s.progress = y / s.max; s.velocity = velocity;
  }

  // ---------- events (world <-> page) ----------
  on(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name).add(fn); return () => this.listeners.get(name).delete(fn); }
  emit(name, data) { this.listeners.get(name)?.forEach((fn) => fn(data)); }
  /** Send an event to the active world (e.g. from its page module). */
  signal(name, data) { this.current?.event?.(name, data); }

  // ---------- sizing ----------
  resize() {
    if (!this.renderer) return;
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr) * this.dprScale;
    this.size = { width: w, height: h, dpr };
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const bw = Math.max(2, Math.floor(w * dpr)), bh = Math.max(2, Math.floor(h * dpr));
    this.rtA.setSize(bw, bh); this.rtB.setSize(bw, bh);
    this.uniforms.uResolution.value.set(bw, bh);
    for (const inst of this.instances.values()) inst.resize?.(w, h, dpr);
    this.requestFrame();
  }

  // ---------- worlds ----------
  ctxFor(id) {
    let layer = this.fxRoot.querySelector(`[data-fx="${id}"]`);
    if (!layer) {
      layer = document.createElement('div');
      layer.dataset.fx = id; layer.hidden = true;
      this.fxRoot.appendChild(layer);
    }
    return {
      id, THREE, stage: this, renderer: this.renderer, input: this.input,
      get size() { return this._stage.size; }, _stage: this,
      get quality() { return this._stage.quality; },
      isMobile: this.isMobile,
      get reducedMotion() { return !this._stage.motion.enabled; },
      fx: layer,
      loadGLTF: (p) => this.loadGLTF(p),
      loadTexture: (p, o) => this.loadTexture(p, o),
      emit: (n, d) => this.emit(n, d),
      url: (p) => this.url(p),
    };
  }

  /** Loads and initialises a world (once). Resolves to the instance or null. */
  prepare(id) {
    if (!this.ok || !registry[id]) return Promise.resolve(null);
    if (this.instances.has(id)) return Promise.resolve(this.instances.get(id));
    if (this.loading.has(id)) return this.loading.get(id);
    const p = (async () => {
      const mod = await registry[id].scene();
      const ctx = this.ctxFor(id);
      const inst = mod.default(ctx);
      inst.id = id;
      inst.crossfade = mod.crossfade || {};
      inst.toneMap = inst.toneMap ?? mod.toneMap ?? false;
      inst.exposure = inst.exposure ?? 1;
      inst.fxLayer = ctx.fx;
      await inst.init?.();
      inst.resize?.(this.size.width, this.size.height, this.size.dpr);
      this.instances.set(id, inst);
      return inst;
    })().catch((e) => { console.error(`[stage] world "${id}" failed`, e); this.loading.delete(id); return null; });
    this.loading.set(id, p);
    return p;
  }

  materialFor(inst) {
    const key = inst ? inst.id : '__default';
    if (!this.materials.has(key)) {
      const mask = inst?.crossfade?.mask || DEFAULT_MASK;
      this.materials.set(key, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag(mask), uniforms: this.uniforms, depthTest: false, depthWrite: false }));
    }
    return this.materials.get(key);
  }

  showFx(inst, on) {
    if (!inst?.fxLayer) return;
    inst.fxLayer.hidden = !on;
  }

  /**
   * Switch worlds. mode 'instant' swaps immediately (used under a page transition cover);
   * mode 'crossfade' blends through the incoming world's mask (used by the home reel).
   */
  async setWorld(id, { mode = 'instant', duration = 0.9 } = {}) {
    this.target = id;
    const inst = await this.prepare(id);
    if (!inst || this.target !== id) return;
    inst.lastUsed = performance.now();
    if (this.current === inst && !this.fade) return;
    let from = this.current;
    if (this.fade) {
      // A new change arrived mid-blend: continue from whichever world dominates the screen.
      const f = this.fade;
      const prog = (performance.now() - f.start) / f.duration;
      if (prog < 0.5 && f.from) {
        this.fade = null;
        if (f.to !== inst) { f.to.onLeave?.(); this.showFx(f.to, false); }
        this.current = f.from;
        f.resolve?.();
        from = f.from;
      } else {
        this.finishFade();
        from = this.current;
      }
      if (from === inst) { this.showFx(inst, true); this.requestFrame(); this.evict(); return; }
    }
    if (!from || mode === 'instant' || !this.motion.enabled) {
      if (from && from !== inst) { from.onLeave?.(); this.showFx(from, false); }
      this.current = inst;
      inst.onEnter?.({ mode: 'instant' });
      this.showFx(inst, true);
      this.live();
      this.requestFrame();
      this.evict();
      return;
    }
    inst.onEnter?.({ mode: 'crossfade' });
    this.showFx(inst, true);
    await new Promise((resolve) => {
      this.fade = { from, to: inst, start: performance.now(), duration: duration * 1000, resolve };
      this.requestFrame();
    });
    this.evict();
  }

  // Phones keep only a few worlds in memory; the least recently used are disposed.
  evict() {
    const max = this.isMobile ? 3 : 6;
    if (this.instances.size <= max) return;
    const keep = new Set([this.current, this.fade?.from, this.fade?.to].filter(Boolean));
    const victims = [...this.instances.values()].filter((i) => !keep.has(i) && i.id !== this.target).sort((a, b) => (a.lastUsed || 0) - (b.lastUsed || 0));
    while (this.instances.size > max && victims.length) {
      const v = victims.shift();
      try { v.dispose?.(); } catch (e) { console.warn('[stage] dispose failed', v.id, e); }
      v.fxLayer?.replaceChildren();
      this.instances.delete(v.id);
      this.loading.delete(v.id);
    }
  }

  finishFade() {
    const f = this.fade;
    if (!f) return;
    this.fade = null;
    if (f.from && f.from !== f.to) { f.from.onLeave?.(); this.showFx(f.from, false); }
    this.current = f.to;
    f.resolve?.();
  }

  live() {
    if (this.isLive) return;
    this.isLive = true;
    requestAnimationFrame(() => this.canvas.parentElement?.classList.add('is-live'));
  }

  // ---------- loop ----------
  start() {
    if (!this.ok || this.running) return;
    if (!this.motion.enabled && this.time === 0) this.time = 4;
    this.running = true;
    this.last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      if (document.hidden || this.lost) { this.last = now; return; }
      if (!this.motion.enabled) { if (this.dirty) this.renderFrame(0, now); this.last = now; return; }
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      this.renderFrame(dt, now);
      this.adapt(now);
    };
    this.raf = requestAnimationFrame(tick);
  }
  requestFrame() { this.dirty = true; }

  renderFrame(dt, now) {
    this.dirty = false;
    const p = this.input.pointer;
    const k = 1 - Math.exp(-dt * 8);
    const ox = p.sx, oy = p.sy;
    p.sx += (p.x - p.sx) * (dt ? k : 1); p.sy += (p.y - p.sy) * (dt ? k : 1);
    p.vx = dt ? (p.sx - ox) / dt : 0; p.vy = dt ? (p.sy - oy) / dt : 0;
    if (p.active && now - p.lastMove > 4000) p.active = false;
    const t = this.time;
    const u = this.uniforms;
    u.uTime.value = t; u.uPointer.value.set(p.sx, 1 - p.sy);
    const r = this.renderer;
    if (this.fade) {
      const f = this.fade;
      let prog = Math.min(1, (now - f.start) / f.duration);
      prog = prog < 0.5 ? 4 * prog ** 3 : 1 - (-2 * prog + 2) ** 3 / 2;
      f.from.update?.(t, dt, this.input);
      f.to.update?.(t, dt, this.input);
      f.from.render(this.rtA);
      f.to.render(this.rtB);
      u.tFrom.value = this.rtA.texture; u.tTo.value = this.rtB.texture;
      u.uToneFrom.value = f.from.toneMap ? 1 : 0; u.uToneTo.value = f.to.toneMap ? 1 : 0;
      u.uExpFrom.value = f.from.exposure; u.uExpTo.value = f.to.exposure;
      u.uProgress.value = prog;
      this.quad.material = this.materialFor(f.to);
      r.setRenderTarget(null);
      r.render(this.quadScene, this.quadCam);
      if (prog >= 1) this.finishFade();
      return;
    }
    const cur = this.current;
    if (!cur) return;
    cur.update?.(t, dt, this.input);
    cur.render(this.rtA);
    u.tFrom.value = this.rtA.texture; u.tTo.value = this.rtA.texture;
    u.uToneFrom.value = u.uToneTo.value = cur.toneMap ? 1 : 0;
    u.uExpFrom.value = u.uExpTo.value = cur.exposure;
    u.uProgress.value = 1;
    this.quad.material = this.materialFor(null);
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }

  // Lower the resolution when frames get slow; raise it again when there is headroom.
  adapt(now) {
    const ft = this.frameTimes;
    ft.push(now);
    if (ft.length < 90) return;
    const avg = (ft[ft.length - 1] - ft[0]) / (ft.length - 1);
    ft.length = 0;
    if (avg > 24 && this.dprScale > 0.5) { this.dprScale = Math.max(0.5, this.dprScale - 0.15); this.quality = Math.max(0.35, this.quality - 0.15); this.resize(); }
    else if (avg < 15 && this.dprScale < 1) { this.dprScale = Math.min(1, this.dprScale + 0.1); this.quality = Math.min(this.isMobile ? 0.7 : 1, this.quality + 0.1); this.resize(); }
  }
}
