// "Try the dwell rule": a grimy patio you clean with a power-washer nozzle.
// Dirt comes off by how long the water rests on each spot (dwell), so slow passes clean
// more than fast flicks. Calibrated to the game's measurement: one pass at 4 / 8 / 14 / 22 / 35 / 60
// spot-widths per second removes about 100 / 99 / 79 / 64 / 47 / 31 % of the dirt.
// Foam cleans nothing itself, but softens dirt (for up to 60 s) so the rinse works 7x faster.

const TAU = 0.045;          // seconds of dwell for 63% removal on the centre line (fits the table)
const FOAM_BOOST = 7;       // rinse speed on softened dirt (first washer)
const SOFT_SECONDS = 60;    // softening lasts this long after the foam disappears
const FOAM_LIFE = 5;        // visible suds fade over this many seconds
const CELL = 5;             // px per simulation cell

const TABLE = [[4, 100], [8, 99], [14, 79], [22, 64], [35, 47], [60, 31]];

function makeRng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function mount(el, app) {
  const reduced = () => !app.motion?.enabled;
  el.innerHTML = `
  <div class="cdw">
    <div class="cdw-tools" role="group" aria-label="Washer controls">
      <div class="cdw-mode" role="radiogroup" aria-label="Tank">
        <button type="button" class="cdw-chip is-on" data-mode="water" role="radio" aria-checked="true"><span class="cdw-dot cdw-dot--water"></span>Water</button>
        <button type="button" class="cdw-chip" data-mode="foam" role="radio" aria-checked="false"><span class="cdw-dot cdw-dot--foam"></span>Foam</button>
      </div>
      <button type="button" class="cdw-reset">Dirty it again</button>
    </div>
    <div class="cdw-stage">
      <canvas class="cdw-canvas" tabindex="0" aria-label="Grimy patio. Drag across it to power-wash. Keyboard: arrow keys move the nozzle, hold Shift to move fast, hold Space to spray, F switches between water and foam."></canvas>
      <div class="cdw-flash" aria-hidden="true"></div>
      <p class="cdw-hint" aria-hidden="true">Drag across the grime · slow, then fast</p>
      <div class="cdw-stamp" aria-hidden="true"><span>+100% cleaner!</span></div>
    </div>
    <div class="cdw-readouts">
      <div class="cdw-read"><span class="cdw-label">Sweep speed</span><span class="cdw-val"><b class="cdw-speed">0</b> spot-widths/s</span>
        <div class="cdw-meter" aria-hidden="true"><span class="cdw-meter-fill"></span>${TABLE.map(([v]) => `<i style="left:${(v / 64) * 100}%">${v}</i>`).join('')}</div>
      </div>
      <div class="cdw-read"><span class="cdw-label">One pass at this speed removes</span><span class="cdw-val"><b class="cdw-pass">–</b></span><span class="cdw-note cdw-soft-note"></span></div>
      <div class="cdw-read"><span class="cdw-label">Patio clean</span><span class="cdw-val"><b class="cdw-clean">0%</b></span>
        <div class="cdw-bar" aria-hidden="true"><span class="cdw-bar-fill"></span></div>
      </div>
    </div>
    <p class="cdw-live sr-only" aria-live="polite"></p>
  </div>`;

  const root = el.querySelector('.cdw');
  const canvas = root.querySelector('.cdw-canvas');
  const g = canvas.getContext('2d');
  const flash = root.querySelector('.cdw-flash');
  const stamp = root.querySelector('.cdw-stamp');
  const hint = root.querySelector('.cdw-hint');
  const speedEl = root.querySelector('.cdw-speed'), passEl = root.querySelector('.cdw-pass'), cleanEl = root.querySelector('.cdw-clean');
  const meterFill = root.querySelector('.cdw-meter-fill'), barFill = root.querySelector('.cdw-bar-fill');
  const softNote = root.querySelector('.cdw-soft-note');
  const live = root.querySelector('.cdw-live');

  let W = 0, H = 0, DPR = 1, GW = 0, GH = 0, R = 18;
  let dirt, foam, softUntil, wet, initialDirt = 1;
  let wetC, wetG, wetImg, anyWet = false;
  let base, grime, layer, mapC, mapG, mapImg;
  let mode = 'water';
  let nozzle = { x: 0, y: 0 }, last = null, spraying = false, finished = false;
  let speedSm = 0, raf = 0, lastT = performance.now(), dirty = true, clock = 0;
  const keys = new Set();

  // ---- surfaces
  function paintBase() {
    base = document.createElement('canvas'); base.width = W * DPR; base.height = H * DPR;
    const b = base.getContext('2d'); b.scale(DPR, DPR);
    // a warm brick patio, like the stripe shot in the game
    b.fillStyle = '#c9b49a'; b.fillRect(0, 0, W, H);
    const bw = Math.max(46, W / 14), bh = bw * 0.42;
    const rng = makeRng(7);
    for (let y = 0, row = 0; y < H + bh; y += bh, row++) {
      for (let x = -((row % 2) * bw) / 2; x < W + bw; x += bw) {
        const tone = 0.86 + rng() * 0.24;
        b.fillStyle = `rgb(${Math.round(196 * tone)}, ${Math.round(96 * tone)}, ${Math.round(70 * tone)})`;
        b.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        b.fillStyle = 'rgba(255,255,255,0.10)'; b.fillRect(x + 2, y + 2, bw - 4, 3);
      }
    }
  }
  function paintGrime() {
    grime = document.createElement('canvas'); grime.width = W * DPR; grime.height = H * DPR;
    const q = grime.getContext('2d'); q.scale(DPR, DPR);
    q.fillStyle = '#4c5a2a'; q.fillRect(0, 0, W, H);
    const rng = makeRng(11);
    for (let i = 0; i < 900; i++) {
      const x = rng() * W, y = rng() * H, r = 4 + rng() * 26;
      const c = rng();
      q.fillStyle = c < 0.4 ? 'rgba(96, 116, 44, 0.35)' : c < 0.75 ? 'rgba(58, 48, 30, 0.35)' : 'rgba(132, 140, 70, 0.28)';
      q.beginPath(); q.arc(x, y, r, 0, Math.PI * 2); q.fill();
    }
    for (let i = 0; i < 140; i++) { // drips
      const x = rng() * W, y = rng() * H * 0.6;
      q.fillStyle = 'rgba(40, 34, 20, 0.25)'; q.fillRect(x, y, 2 + rng() * 2, 20 + rng() * 60);
    }
  }
  function resetDirt() {
    GW = Math.ceil(W / CELL); GH = Math.ceil(H / CELL);
    dirt = new Float32Array(GW * GH); foam = new Float32Array(GW * GH); softUntil = new Float32Array(GW * GH); wet = new Float32Array(GW * GH);
    const rng = makeRng(3);
    // mostly dirty, heavier in blotches, with a few cleaner gaps so the contrast reads
    const blobs = Array.from({ length: 14 }, () => ({ x: rng() * GW, y: rng() * GH, r: 6 + rng() * 18, a: 0.25 + rng() * 0.35 }));
    let sum = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let v = 0.72 + 0.12 * Math.sin(x * 0.21 + y * 0.13) + 0.08 * Math.sin(x * 0.07 - y * 0.29);
      for (const b of blobs) { const d = Math.hypot(x - b.x, y - b.y) / b.r; if (d < 1) v += b.a * (1 - d * d); }
      v = Math.max(0.35, Math.min(1, v));
      dirt[y * GW + x] = v; sum += v;
    }
    initialDirt = sum;
    finished = false;
    dirty = true;
  }

  function size() {
    const rect = el.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width - 2));
    H = Math.round(Math.max(220, Math.min(380, W * 0.42)));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.height = `${H}px`;
    R = Math.max(14, Math.min(22, W / 46));
    paintBase(); paintGrime();
    layer = document.createElement('canvas'); layer.width = W * DPR; layer.height = H * DPR;
    resetDirt();
    mapC = document.createElement('canvas'); mapC.width = GW; mapC.height = GH;
    mapG = mapC.getContext('2d');
    mapImg = mapG.createImageData(GW, GH);
    wetC = document.createElement('canvas'); wetC.width = GW; wetC.height = GH;
    wetG = wetC.getContext('2d');
    wetImg = wetG.createImageData(GW, GH);
    nozzle = { x: W * 0.5, y: H * 0.5 };
  }

  // ---- simulation
  function applySpray(x0, y0, x1, y1, dt) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(len / (R * 0.3)));
    const sdt = dt / steps;
    const now = clock;
    const rc = R / CELL;
    for (let s = 1; s <= steps; s++) {
      const cx = (x0 + ((x1 - x0) * s) / steps) / CELL, cy = (y0 + ((y1 - y0) * s) / steps) / CELL;
      const xa = Math.max(0, Math.floor(cx - rc)), xb = Math.min(GW - 1, Math.ceil(cx + rc));
      const ya = Math.max(0, Math.floor(cy - rc)), yb = Math.min(GH - 1, Math.ceil(cy + rc));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rc;
        if (d >= 1) continue;
        const w = d < 0.7 ? 1 : 1 - (d - 0.7) / 0.3; // full strength across most of the spot
        const i = y * GW + x;
        if (mode === 'foam') {
          foam[i] = Math.min(1, foam[i] + sdt * 9 * w);
          softUntil[i] = now + FOAM_LIFE + SOFT_SECONDS;
        } else {
          const boost = softUntil[i] > now ? FOAM_BOOST : 1;
          // dwell: the time the jet rests on this cell is what removes dirt
          // A cell on the centre line gets 0.85/v seconds of weighted dwell per pass,
          // so TAU * 0.85 reproduces the measured table exactly on the centre line.
          dirt[i] *= Math.exp((-sdt / (TAU * 0.85)) * w * boost);
          foam[i] = Math.max(0, foam[i] - sdt * 6 * w);
          wet[i] = Math.max(wet[i], w);
        }
      }
    }
    dirty = true;
  }

  const passEstimate = (v, softened) => {
    if (v < 0.5) return null;
    return Math.round(100 * (1 - Math.exp(-(softened ? FOAM_BOOST : 1) / (v * TAU))));
  };

  function remaining() {
    let s = 0;
    for (let i = 0; i < dirt.length; i++) s += dirt[i];
    return s / initialDirt;
  }

  function finish() {
    finished = true;
    const start = dirt.slice();
    const t0 = performance.now();
    app.sound?.play?.('ding', { pitch: 1046 });
    live.textContent = 'Spotless! The patio is clean.';
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 400);
      for (let i = 0; i < dirt.length; i++) dirt[i] = start[i] * (1 - k);
      dirty = true;
      if (k < 1) requestAnimationFrame(step);
    };
    if (reduced()) { dirt.fill(0); dirty = true; } else requestAnimationFrame(step);
    flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on');
    stamp.classList.remove('is-on'); void stamp.offsetWidth; stamp.classList.add('is-on');
    if (!reduced()) { root.classList.remove('is-shake'); void root.offsetWidth; root.classList.add('is-shake'); }
  }

  // ---- drawing
  function draw() {
    // dirt map -> alpha image
    const data = mapImg.data;
    for (let i = 0, j = 0; i < dirt.length; i++, j += 4) {
      const a = Math.min(1, dirt[i] * 1.15);
      data[j] = 255; data[j + 1] = 255; data[j + 2] = 255; data[j + 3] = Math.round(a * 255);
    }
    mapG.putImageData(mapImg, 0, 0);
    const l = layer.getContext('2d');
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, layer.width, layer.height);
    l.imageSmoothingEnabled = true;
    l.drawImage(mapC, 0, 0, layer.width, layer.height);
    l.globalCompositeOperation = 'source-in';
    l.drawImage(grime, 0, 0);
    l.globalCompositeOperation = 'source-over';

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(base, 0, 0);
    // freshly sprayed brick looks darker and wet, then dries
    if (anyWet) {
      const wd = wetImg.data;
      for (let i = 0, j = 0; i < wet.length; i++, j += 4) { wd[j] = 40; wd[j + 1] = 60; wd[j + 2] = 110; wd[j + 3] = Math.round(Math.min(1, wet[i]) * 120); }
      wetG.putImageData(wetImg, 0, 0);
      g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(wetC, 0, 0, canvas.width, canvas.height); g.restore();
    }
    g.drawImage(layer, 0, 0);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    // suds
    let anyFoam = false;
    for (let y = 1; y < GH; y += 2) for (let x = 1; x < GW; x += 2) {
      const f = foam[y * GW + x];
      if (f < 0.05) continue;
      anyFoam = true;
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const jx = ((h & 255) / 255 - 0.5) * CELL * 2.6, jy = (((h >> 8) & 255) / 255 - 0.5) * CELL * 2.6;
      const px = x * CELL + jx, py = y * CELL + jy;
      const r = (3.5 + ((h >> 16) & 7) * 0.9) * (0.55 + f * 0.6);
      g.fillStyle = `rgba(255,255,255,${0.62 + f * 0.36})`;
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(140, 190, 235, ${0.45 * f})`; g.lineWidth = 1; g.stroke();
      if (((h >> 20) & 3) === 0) { g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(px - r * 0.35, py - r * 0.35, r * 0.28, 0, Math.PI * 2); g.fill(); }
    }
    // nozzle and jet
    const showNozzle = spraying || document.activeElement === canvas || hovering;
    if (showNozzle) {
      g.save();
      if (spraying) {
        const jetCol = mode === 'foam' ? 'rgba(255,255,255,0.85)' : 'rgba(140, 225, 255, 0.85)';
        g.strokeStyle = jetCol; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(W * 0.92, H + 30); g.quadraticCurveTo((W * 0.92 + nozzle.x) / 2, (H + nozzle.y) / 2 + 20, nozzle.x, nozzle.y); g.stroke();
        g.fillStyle = mode === 'foam' ? 'rgba(255,255,255,0.35)' : 'rgba(170, 235, 255, 0.35)';
        g.beginPath(); g.arc(nozzle.x, nozzle.y, R * 1.05, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(17, 30, 117, 0.9)'; g.lineWidth = 2;
      g.beginPath(); g.arc(nozzle.x, nozzle.y, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(nozzle.x, nozzle.y, R + 2, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    return anyFoam;
  }

  let hovering = false;
  let lastReadout = 0;
  function readouts(now, force) {
    if (!force && now - lastReadout < 90) return;
    lastReadout = now;
    const v = speedSm;
    speedEl.textContent = v < 0.5 ? '0' : v.toFixed(v < 10 ? 1 : 0);
    meterFill.style.width = `${Math.min(100, (v / 64) * 100)}%`;
    const ci = Math.max(0, Math.min(GW - 1, Math.floor(nozzle.x / CELL))) + Math.max(0, Math.min(GH - 1, Math.floor(nozzle.y / CELL))) * GW;
    const soft = mode === 'water' && softUntil[ci] > clock;
    const est = passEstimate(v, soft);
    passEl.textContent = mode === 'foam' ? 'nothing (foam softens)' : est == null ? '–' : `≈ ${est}%`;
    softNote.textContent = mode === 'foam' ? 'Foam softens dirt for up to 60 s. Switch to water and rinse.' : soft ? 'Softened by foam: rinse works 7× faster.' : '';
    const clean = Math.max(0, Math.min(100, Math.round((1 - remaining()) * 100)));
    cleanEl.textContent = `${clean}%`;
    barFill.style.width = `${clean}%`;
    barFill.style.setProperty('--k', clean / 100);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    clock += dt;
    // keyboard nozzle
    if (keys.size) {
      const sp = (keys.has('Shift') ? 60 : 6) * 2 * R; // spot-widths per second
      let dx = 0, dy = 0;
      if (keys.has('ArrowLeft')) dx -= 1; if (keys.has('ArrowRight')) dx += 1;
      if (keys.has('ArrowUp')) dy -= 1; if (keys.has('ArrowDown')) dy += 1;
      if (dx || dy) {
        const l = Math.hypot(dx, dy);
        const nx = Math.max(0, Math.min(W, nozzle.x + (dx / l) * sp * dt)), ny = Math.max(0, Math.min(H, nozzle.y + (dy / l) * sp * dt));
        moveTo(nx, ny, dt);
      } else if (spraying) moveTo(nozzle.x, nozzle.y, dt);
    } else if (spraying && last && performance.now() - last.t > 30) {
      // holding still still sprays
      moveTo(nozzle.x, nozzle.y, dt);
    }
    // foam fades, speed eases down when idle
    let anyFoam = false;
    for (let i = 0; i < foam.length; i++) if (foam[i] > 0) { foam[i] = Math.max(0, foam[i] - dt / FOAM_LIFE); anyFoam = true; }
    if (anyFoam) dirty = true;
    anyWet = false;
    for (let i = 0; i < wet.length; i++) if (wet[i] > 0) { wet[i] = Math.max(0, wet[i] - dt / 2.6); anyWet = true; }
    if (anyWet) dirty = true;
    if (!spraying && !keys.size) speedSm *= Math.exp(-dt * 4);
    if (dirty) { dirty = false; draw(); }
    readouts(now);
    if (!finished && remaining() < 0.05) finish();
  }

  function moveTo(x, y, dt) {
    const px = nozzle.x, py = nozzle.y;
    nozzle = { x, y };
    if (dt > 0) {
      const v = Math.hypot(x - px, y - py) / dt / (2 * R);
      speedSm += (v - speedSm) * Math.min(1, dt * 10);
    }
    if (spraying && !finished) applySpray(px, py, x, y, dt);
    last = { t: performance.now() };
    dirty = true;
  }

  // ---- input
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  let lastMove = 0;
  const onDown = (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    const p = pos(e);
    nozzle = p; spraying = true; lastMove = performance.now();
    hint.classList.add('is-gone');
    app.sound?.play?.('tick', { pitch: 900 });
    e.preventDefault();
  };
  const onMove = (e) => {
    hovering = true;
    const p = pos(e);
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - lastMove) / 1000));
    lastMove = now;
    if (spraying) moveTo(p.x, p.y, dt); else { nozzle = p; dirty = true; }
  };
  const onUp = () => { spraying = false; dirty = true; };
  const onLeave = () => { hovering = false; dirty = true; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  const onKey = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { keys.add(e.key); e.preventDefault(); hint.classList.add('is-gone'); }
    else if (e.key === 'Shift') keys.add('Shift');
    else if (e.key === ' ' || e.key === 'Enter') { spraying = true; keys.add('spray'); e.preventDefault(); }
    else if (e.key === 'f' || e.key === 'F') setMode(mode === 'water' ? 'foam' : 'water');
  };
  const onKeyUp = (e) => {
    keys.delete(e.key);
    if (e.key === ' ' || e.key === 'Enter') { keys.delete('spray'); spraying = false; dirty = true; }
  };
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('focus', () => { dirty = true; });
  canvas.addEventListener('blur', () => { keys.clear(); spraying = false; dirty = true; });

  const chips = [...root.querySelectorAll('.cdw-chip')];
  function setMode(m) {
    mode = m;
    chips.forEach((c) => { const on = c.dataset.mode === m; c.classList.toggle('is-on', on); c.setAttribute('aria-checked', String(on)); });
    root.classList.toggle('is-foam', m === 'foam');
    live.textContent = m === 'foam' ? 'Foam tank on. Foam softens dirt; it does not clean.' : 'Water on.';
    readouts(performance.now(), true);
  }
  chips.forEach((c) => c.addEventListener('click', () => setMode(c.dataset.mode)));
  root.querySelector('.cdw-reset').addEventListener('click', () => {
    resetDirt(); foam.fill(0); softUntil.fill(0); wet.fill(0);
    stamp.classList.remove('is-on'); flash.classList.remove('is-on');
    hint.classList.remove('is-gone');
    live.textContent = 'The patio is dirty again.';
    draw(); readouts(performance.now(), true);
  });

  const ro = new ResizeObserver(() => {
    const w = Math.round(el.getBoundingClientRect().width - 2);
    if (Math.abs(w - W) > 8) { size(); draw(); readouts(performance.now(), true); }
  });
  size(); draw(); readouts(performance.now(), true);
  ro.observe(el);
  raf = requestAnimationFrame(loop);
  // the demo changes the page height once built: keep scroll-triggered reveals in sync
  const refreshT = setTimeout(() => app.ScrollTrigger?.refresh(), 60);

  return () => {
    clearTimeout(refreshT);
    cancelAnimationFrame(raf);
    ro.disconnect();
    el.innerHTML = '';
  };
}
