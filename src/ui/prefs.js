// Visitor preferences: animations (respects prefers-reduced-motion) and sound (off by default).
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function createMotion() {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new Set();
  const stored = read('oj-motion');
  const m = {
    enabled: stored ? stored === 'on' : !mq.matches,
    // 'user' = the visitor chose; 'system' = paused because the device asks for reduced motion.
    get source() { return read('oj-motion') ? 'user' : (mq.matches ? 'system' : 'default'); },
    set(on) {
      m.enabled = on;
      write('oj-motion', on ? 'on' : 'off');
      document.documentElement.dataset.motion = on ? 'on' : 'off';
      listeners.forEach((fn) => fn(on));
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  document.documentElement.dataset.motion = m.enabled ? 'on' : 'off';
  mq.addEventListener?.('change', (e) => { if (!read('oj-motion')) m.set(!e.matches); });
  return m;
}

// Tiny procedural sound kit (no audio files). Worlds can call sound.play(name) or sound.custom(fn).
export function createSound() {
  let ac = null, master = null;
  const s = {
    enabled: read('oj-sound') === 'on',
    set(on) { s.enabled = on; write('oj-sound', on ? 'on' : 'off'); if (on) s.ensure(); },
    ensure() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    },
    get ctx() { return ac; },
    get out() { return master; },
    custom(fn) { if (!s.enabled || !s.ensure()) return; try { fn(ac, master); } catch (e) { /* ignore */ } },
    play(name, o = {}) { s.custom((a, out) => (KIT[name] || KIT.tick)(a, out, o)); },
  };
  return s;
}

function noiseBuffer(a, dur) {
  const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function env(a, g, t0, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}
const KIT = {
  tick(a, out, { pitch = 2400 } = {}) {
    const t = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuffer(a, 0.05); f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 6;
    src.connect(f).connect(g).connect(out); env(a, g, t, 0.5, 0.002, 0.04); src.start(t); src.stop(t + 0.06);
  },
  whoosh(a, out, { dur = 0.7 } = {}) {
    const t = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuffer(a, dur); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2800, t + dur * 0.6); f.frequency.exponentialRampToValueAtTime(500, t + dur);
    src.connect(f).connect(g).connect(out); env(a, g, t, 0.35, dur * 0.4, dur * 0.6); src.start(t); src.stop(t + dur);
  },
  pop(a, out, { pitch = 900 } = {}) {
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * 0.35, t + 0.08);
    o.connect(g).connect(out); env(a, g, t, 0.4, 0.003, 0.09); o.start(t); o.stop(t + 0.12);
  },
  ding(a, out, { pitch = 880 } = {}) {
    const t = a.currentTime;
    [1, 2.01, 3.02].forEach((m, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = pitch * m; o.connect(g).connect(out); env(a, g, t + i * 0.01, 0.25 / (i + 1), 0.005, 0.7); o.start(t); o.stop(t + 0.8); });
  },
  buzz(a, out) {
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = 'square'; o.frequency.value = 110; o.connect(g).connect(out); env(a, g, t, 0.18, 0.01, 0.3); o.start(t); o.stop(t + 0.35);
  },
  coin(a, out) {
    const t = a.currentTime;
    [1318, 1760].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; o.connect(g).connect(out); env(a, g, t + i * 0.07, 0.08, 0.004, 0.12); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.16); });
  },
};
