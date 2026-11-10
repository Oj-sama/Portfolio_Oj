// "Hold the light": you are the Lantern in a dark arena while the Killer stalks you.
// Prototype values: the light is steady beyond 7 m and flickers from 2 Hz at 7 m to 12 Hz at contact
// (intensity 0.6×–1.4×); Burst (11 s cooldown) is a 16 m flash for 0.35 s that stuns the nearest
// Killer within 8 m for 2 s, then slows it 40% for 2 s, and reveals snares for 6 s; each repeat stun
// within 90 s is 25% shorter, never below 50%. Snares root for 3 s. Survivors have 3 HP, no revives.
// Only the movement speeds are slowed so the demo is playable in a small arena.
const ARENA_W = 24, ARENA_H = 13.5;
const FLICKER_RANGE = 7, BURST_RANGE = 8, FLASH_RANGE = 16, FLASH_TIME = 0.35;
const STUN = 2, SLOW = 0.4, SLOW_TIME = 2, REVEAL = 6, COOLDOWN = 11, DR_WINDOW = 90, DR_STEP = 0.25, DR_FLOOR = 0.5;
const ROOT_TIME = 3, PLAYER_SPEED = 4.6, KILLER_SPEED = 3.1, CLONE_LIFE = 10;

const fmt = (v, d = 1) => v.toFixed(d);

export function mount(el, app) {
  el.innerHTML = `
  <div class="sld">
    <div class="sld-arena">
      <canvas class="sld-canvas" tabindex="0" aria-label="Hold the light: a dark arena. Move with the mouse or the arrow keys; press Q, Space or click for a Burst."></canvas>
      <div class="sld-veil" data-veil>
        <p class="sld-veil-title">Move your light to begin</p>
        <p class="sld-veil-sub">Mouse or arrow keys to move · Q, Space or click to Burst</p>
      </div>
    </div>
    <div class="sld-panel">
      <div class="sld-read"><span class="sld-k">Killer</span><span class="sld-v" data-dist>—</span></div>
      <div class="sld-read"><span class="sld-k">Your light</span><span class="sld-v" data-light>Steady</span></div>
      <div class="sld-read sld-read--burst"><span class="sld-k">Burst</span><span class="sld-ring" data-ring><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="sld-ring-bg"/><circle cx="18" cy="18" r="15" class="sld-ring-fg" pathLength="1"/></svg><span data-cd>Ready</span></span></div>
      <div class="sld-read"><span class="sld-k">Killer state</span><span class="sld-v" data-state>Hunting</span></div>
      <div class="sld-read sld-read--stuns"><span class="sld-k">Stuns in the last 90 s</span><span class="sld-chips" data-stuns><span class="sld-chip is-next">next 2.0 s</span></span></div>
      <div class="sld-read"><span class="sld-k">Snares</span><span class="sld-v" data-snares>Hidden</span></div>
      <div class="sld-read"><span class="sld-k">Your HP</span><span class="sld-hp" data-hp><i></i><i></i><i></i></span></div>
      <div class="sld-actions">
        <button class="btn btn--small" type="button" data-burst>Burst <kbd>Q</kbd></button>
        <button class="btn btn--ghost btn--small" type="button" data-reset>Restart <kbd>R</kbd></button>
      </div>
      <p class="sld-log" aria-live="polite" data-log></p>
    </div>
  </div>`;

  const canvas = el.querySelector('canvas');
  const g = canvas.getContext('2d');
  const $ = (s) => el.querySelector(s);
  const ui = { dist: $('[data-dist]'), light: $('[data-light]'), cd: $('[data-cd]'), ring: $('[data-ring] .sld-ring-fg'), state: $('[data-state]'), stuns: $('[data-stuns]'), snares: $('[data-snares]'), hp: [...el.querySelectorAll('[data-hp] i')], log: $('[data-log]'), veil: $('[data-veil]'), burst: $('[data-burst]') };

  let W = 0, H = 0, S = 1, dpr = 1;
  let ground = null;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(280, r.width); H = W * (ARENA_H / ARENA_W);
    canvas.style.height = `${H}px`;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    S = W / ARENA_W;
    ground = makeGround(Math.round(W * dpr), Math.round(H * dpr));
    draw();
  };

  // ---------- state ----------
  let s;
  const reset = () => {
    s = {
      t: 0, started: false, over: false,
      p: { x: 4, y: ARENA_H / 2 }, aim: null, keys: new Set(), rooted: 0,
      k: { x: ARENA_W - 3, y: ARENA_H / 2 + 2, stun: 0, slow: 0, hit: 0 },
      clones: [], cloneIn: 7,
      snares: Array.from({ length: 3 }, () => spawnSnare()), reveal: 0,
      flash: 0, cd: 0, stuns: [], hp: 3, phase: 0, flicker: 1, near: 1e9, rate: 0, nearest: 'killer',
    };
    say('');
    ui.veil.hidden = false;
    ui.veil.querySelector('.sld-veil-title').textContent = 'Move your light to begin';
    ui.veil.querySelector('.sld-veil-sub').textContent = 'Mouse or arrow keys to move · Q, Space or click to Burst';
    updatePanel(true);
    draw();
  };
  function spawnSnare() {
    let x, y;
    do { x = 3 + Math.random() * (ARENA_W - 6); y = 2 + Math.random() * (ARENA_H - 4); } while (Math.hypot(x - 4, y - ARENA_H / 2) < 5);
    return { x, y, armed: true, back: 0 };
  }
  const say = (msg) => { ui.log.textContent = msg; };
  const factor = () => {
    const recent = s.stuns.filter((st) => s.t - st.at < DR_WINDOW).length;
    return Math.max(DR_FLOOR, 1 - DR_STEP * recent);
  };

  // ---------- input ----------
  const toArena = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * ARENA_W, y: ((e.clientY - r.top) / r.height) * ARENA_H }; };
  const begin = () => { if (!s.started && !s.over) { s.started = true; ui.veil.hidden = true; start(); } };
  const onMove = (e) => { s.aim = toArena(e); if (e.pointerType === 'mouse' || e.buttons) begin(); };
  const onDown = (e) => { s.aim = toArena(e); if (!s.started) begin(); else burst(); };
  const onLeave = () => { s.aim = null; };
  const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const onKey = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEYS[k]) { e.preventDefault(); s.aim = null; if (e.type === 'keydown') { s.keys.add(k); begin(); } else s.keys.delete(k); return; }
    if (e.type !== 'keydown') return;
    if (k === 'q' || k === ' ') { e.preventDefault(); if (!s.started) begin(); burst(); }
    else if (k === 'r') { e.preventDefault(); reset(); }
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('keyup', onKey);
  ui.burst.addEventListener('click', () => { if (!s.started) begin(); burst(); });
  $('[data-reset]').addEventListener('click', () => { reset(); });
  ui.veil.addEventListener('pointerdown', (e) => { onDown(e); canvas.focus({ preventScroll: true }); });

  // ---------- rules ----------
  function burst() {
    if (s.over || s.cd > 0) return;
    s.cd = COOLDOWN;
    s.flash = FLASH_TIME;
    s.reveal = REVEAL;
    const d = Math.hypot(s.k.x - s.p.x, s.k.y - s.p.y);
    app.sound.custom((ac, out) => {
      const t = ac.currentTime, o = ac.createOscillator(), gn = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.3);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.35, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(gn).connect(out); o.start(t); o.stop(t + 0.45);
    });
    if (d <= BURST_RANGE) {
      const dur = STUN * factor();
      s.stuns.push({ at: s.t, dur });
      s.k.stun = dur;
      s.k.slow = 0;
      say(`Burst: the Killer is stunned for ${fmt(dur)} s, then slowed 40% for 2 s. Snares revealed for 6 s.`);
    } else {
      say(`Burst: the Killer is ${fmt(d)} m away, out of the 8 m stun range. Snares revealed for 6 s.`);
    }
    updatePanel(true);
  }

  function step(dt) {
    s.t += dt;
    // the Lantern moves (unless rooted by a snare)
    if (s.rooted > 0) s.rooted = Math.max(0, s.rooted - dt);
    else {
      let vx = 0, vy = 0;
      if (s.keys.size) { for (const k of s.keys) { vx += KEYS[k][0]; vy += KEYS[k][1]; } }
      else if (s.aim) { vx = s.aim.x - s.p.x; vy = s.aim.y - s.p.y; if (Math.hypot(vx, vy) < 0.05) { vx = vy = 0; } }
      const l = Math.hypot(vx, vy);
      if (l > 0) {
        const sp = Math.min(PLAYER_SPEED, s.keys.size ? PLAYER_SPEED : l * 6);
        s.p.x += (vx / l) * sp * dt; s.p.y += (vy / l) * sp * dt;
      }
      s.p.x = Math.max(0.5, Math.min(ARENA_W - 0.5, s.p.x)); s.p.y = Math.max(0.5, Math.min(ARENA_H - 0.5, s.p.y));
    }
    // the Killer hunts: stunned → slowed 40% → full speed
    const k = s.k;
    if (k.stun > 0) { k.stun = Math.max(0, k.stun - dt); if (k.stun === 0) k.slow = SLOW_TIME; }
    else {
      if (k.slow > 0) k.slow = Math.max(0, k.slow - dt);
      const dx = s.p.x - k.x, dy = s.p.y - k.y, l = Math.hypot(dx, dy) || 1;
      const sp = KILLER_SPEED * (k.slow > 0 ? 1 - SLOW : 1);
      const wob = Math.sin(s.t * 1.7) * 0.35;
      k.x += ((dx / l) - (dy / l) * wob) * sp * dt; k.y += ((dy / l) + (dx / l) * wob) * sp * dt;
      if (l < 0.85 && k.hit <= 0) {
        s.hp -= 1; k.hit = 1.2;
        app.sound.play('buzz');
        if (s.hp <= 0) { gameOver(); return; }
        say(`The Killer’s melee hits: 1 damage. ${s.hp} HP left, and there are no revives.`);
        // it backs off into the dark to hunt again
        const a = Math.random() * Math.PI * 2;
        k.x = Math.max(1, Math.min(ARENA_W - 1, s.p.x + Math.cos(a) * 11)); k.y = Math.max(1, Math.min(ARENA_H - 1, s.p.y + Math.sin(a) * 6));
      }
    }
    if (k.hit > 0) k.hit -= dt;
    // decoy clones walk toward you for 10 s and set off the same warning
    s.cloneIn -= dt;
    if (s.cloneIn <= 0) {
      s.cloneIn = 14 + Math.random() * 6;
      s.clones.push({ x: k.x + (Math.random() - 0.5) * 3, y: k.y + (Math.random() - 0.5) * 3, life: CLONE_LIFE });
      say('A Dark Clone walks out of the dark. Decoys sit on the Killer layer, so your light flickers for them too.');
    }
    s.clones.forEach((c) => { const dx = s.p.x - c.x, dy = s.p.y - c.y, l = Math.hypot(dx, dy) || 1; c.x += (dx / l) * KILLER_SPEED * 0.8 * dt; c.y += (dy / l) * KILLER_SPEED * 0.8 * dt; c.life -= dt; });
    s.clones = s.clones.filter((c) => c.life > 0 && Math.hypot(c.x - s.p.x, c.y - s.p.y) > 0.7);
    // snares: invisible until a Burst reveals them; stepping on one roots you for 3 s
    s.reveal = Math.max(0, s.reveal - dt);
    for (const sn of s.snares) {
      if (!sn.armed) { sn.back -= dt; if (sn.back <= 0) Object.assign(sn, spawnSnare()); continue; }
      if (s.rooted <= 0 && Math.hypot(sn.x - s.p.x, sn.y - s.p.y) < 0.6) {
        sn.armed = false; sn.back = 8; s.rooted = ROOT_TIME;
        app.sound.play('tick', { pitch: 300 });
        say('A Shadow Snare: rooted for 3 s. A Burst would have shown it.');
      }
    }
    // the warning: steady beyond 7 m, then 2 Hz → 12 Hz at contact, intensity 0.6×–1.4×
    let near = Math.hypot(k.x - s.p.x, k.y - s.p.y), what = 'killer';
    for (const c of s.clones) { const d = Math.hypot(c.x - s.p.x, c.y - s.p.y); if (d < near) { near = d; what = 'clone'; } }
    s.near = near; s.nearest = what;
    if (near < FLICKER_RANGE) {
      s.rate = 2 + 10 * (1 - near / FLICKER_RANGE);
      s.phase += s.rate * dt;
      s.flicker = 1 + 0.4 * Math.sin(s.phase * Math.PI * 2);
    } else { s.rate = 0; s.flicker = 1; }
    s.cd = Math.max(0, s.cd - dt);
    s.flash = Math.max(0, s.flash - dt);
  }

  function gameOver() {
    s.over = true;
    stop();
    ui.veil.hidden = false;
    ui.veil.querySelector('.sld-veil-title').textContent = 'Out. There are no revives.';
    ui.veil.querySelector('.sld-veil-sub').textContent = `You held the light for ${fmt(s.t, 0)} s. Press R or click to try again.`;
    say('Every Survivor has 3 HP, and a death is final.');
    ui.veil.addEventListener('pointerdown', () => { reset(); }, { once: true });
    draw(); updatePanel(true);
  }

  // ---------- drawing ----------
  function makeGround(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h);
    const tile = (w / ARENA_W) * 1.5;
    for (let ty = 0; ty < h + tile; ty += tile) {
      for (let tx = (Math.floor(ty / tile) % 2) * tile * 0.5 - tile; tx < w + tile; tx += tile) {
        const v = 22 + Math.floor(Math.random() * 12);
        x.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
        x.fillRect(tx + 1.5, ty + 1.5, tile - 3, tile - 3);
      }
    }
    for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * tile * 0.5, 0, 6.3); x.fill(); }
    return c;
  }

  function eyes(x, y, size, alpha, color = '232,228,214') {
    g.save();
    g.globalAlpha = alpha;
    g.shadowColor = `rgba(${color},.9)`; g.shadowBlur = 12 * dpr;
    g.fillStyle = `rgb(${color})`;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(x + side * size * 0.55, y);
      g.rotate(side * 0.35);
      g.beginPath(); g.ellipse(0, 0, size * 0.42, size * 0.15, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.restore();
  }

  function draw() {
    if (!s || !W) return;
    const px = (v) => v * S * dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(ground, 0, 0);
    // Killer and clones are bodies in the dark: drawn before the darkness so only light shows them
    const body = (x, y, scale) => {
      g.fillStyle = '#060607';
      g.beginPath(); g.ellipse(px(x), px(y), px(0.55 * scale), px(0.62 * scale), 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(px(x - 0.35 * scale), px(y - 0.3 * scale)); g.lineTo(px(x - 0.6 * scale), px(y - 1.0 * scale)); g.lineTo(px(x - 0.12 * scale), px(y - 0.5 * scale)); g.fill();
      g.beginPath(); g.moveTo(px(x + 0.35 * scale), px(y - 0.3 * scale)); g.lineTo(px(x + 0.6 * scale), px(y - 1.0 * scale)); g.lineTo(px(x + 0.12 * scale), px(y - 0.5 * scale)); g.fill();
    };
    s.clones.forEach((c) => body(c.x, c.y, 0.8));
    body(s.k.x, s.k.y, 1);
    // revealed snares
    if (s.reveal > 0) {
      const a = Math.min(1, s.reveal / 0.6);
      for (const sn of s.snares) {
        if (!sn.armed) continue;
        g.strokeStyle = `rgba(214,72,84,${0.85 * a})`; g.lineWidth = 2 * dpr;
        g.beginPath(); g.arc(px(sn.x), px(sn.y), px(0.55), 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 6; i++) { const an = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(px(sn.x + Math.cos(an) * 0.3), px(sn.y + Math.sin(an) * 0.3)); g.lineTo(px(sn.x + Math.cos(an) * 0.75), px(sn.y + Math.sin(an) * 0.75)); g.stroke(); }
      }
    }
    // darkness with a pool of lantern light: radius follows the flicker, but gently on screen
    const vis = 1 + (s.flicker - 1) * 0.35;
    const R = px(9.5) * vis;
    const lx = px(s.p.x), ly = px(s.p.y);
    const dark = g.createRadialGradient(lx, ly, R * 0.06, lx, ly, R);
    dark.addColorStop(0, 'rgba(2,3,4,0)'); dark.addColorStop(0.35, 'rgba(2,3,4,0.35)'); dark.addColorStop(0.7, 'rgba(2,3,4,0.84)'); dark.addColorStop(1, 'rgba(2,3,4,0.975)');
    g.fillStyle = dark; g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = 'lighter';
    const warm = g.createRadialGradient(lx, ly, 0, lx, ly, R * 0.75);
    warm.addColorStop(0, `rgba(255,216,138,${0.28 * vis})`); warm.addColorStop(1, 'rgba(255,216,138,0)');
    g.fillStyle = warm; g.fillRect(0, 0, canvas.width, canvas.height);
    // Burst: one 16 m flash, 0.35 s
    if (s.flash > 0) {
      const f = s.flash / FLASH_TIME;
      const fr = px(FLASH_RANGE) * (1 - f * 0.6);
      const flash = g.createRadialGradient(lx, ly, 0, lx, ly, fr);
      flash.addColorStop(0, `rgba(255,245,204,${0.55 * f})`); flash.addColorStop(1, 'rgba(255,245,204,0)');
      g.fillStyle = flash; g.fillRect(0, 0, canvas.width, canvas.height);
    }
    g.globalCompositeOperation = 'source-over';
    // range rings: 7 m warning, 8 m Burst stun
    g.setLineDash([4 * dpr, 6 * dpr]); g.lineWidth = 1 * dpr;
    g.strokeStyle = 'rgba(255,216,138,.22)'; g.beginPath(); g.arc(lx, ly, px(FLICKER_RANGE), 0, Math.PI * 2); g.stroke();
    if (s.cd <= 0) { g.strokeStyle = 'rgba(255,245,204,.16)'; g.beginPath(); g.arc(lx, ly, px(BURST_RANGE), 0, Math.PI * 2); g.stroke(); }
    g.setLineDash([]);
    // eyes glow in the dark (the Killer's are cold white; clones dimmer)
    s.clones.forEach((c) => eyes(px(c.x), px(c.y - 0.15), px(0.55), 0.55 * Math.min(1, c.life)));
    const stunned = s.k.stun > 0;
    eyes(px(s.k.x), px(s.k.y - 0.15), px(0.62), stunned ? 0.35 : 0.95, stunned ? '180,180,190' : '232,228,214');
    if (stunned) { g.fillStyle = 'rgba(255,245,204,.9)'; g.font = `${12 * dpr}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillText(`stunned ${fmt(s.k.stun)} s`, px(s.k.x), px(s.k.y - 1.25)); }
    else if (s.k.slow > 0) { g.fillStyle = 'rgba(255,209,77,.85)'; g.font = `${12 * dpr}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillText('slowed 40%', px(s.k.x), px(s.k.y - 1.25)); }
    // the Lantern
    g.shadowColor = 'rgba(255,216,138,.9)'; g.shadowBlur = 18 * dpr;
    g.fillStyle = s.rooted > 0 ? '#c9a24e' : '#ffd88a';
    g.beginPath(); g.arc(lx, ly, px(0.32), 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(lx, ly, px(0.42), 0, Math.PI * 2); g.stroke();
    if (s.rooted > 0) { g.fillStyle = 'rgba(214,72,84,.95)'; g.font = `${12 * dpr}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillText(`rooted ${fmt(s.rooted)} s`, lx, ly + px(1.05)); }
  }

  // ---------- panel ----------
  let panelT = 0;
  function updatePanel(force) {
    if (!force && s.t - panelT < 0.1) return;
    panelT = s.t;
    const k = s.nearest === 'clone' ? 'Dark Clone' : 'Killer';
    ui.dist.textContent = s.near < 1e8 ? `${k} ${fmt(s.near)} m away` : '—';
    ui.light.textContent = s.rate > 0 ? `Flickering at ${fmt(s.rate)} Hz (0.6×–1.4×)` : 'Steady (nothing within 7 m)';
    ui.light.classList.toggle('is-warn', s.rate > 0);
    ui.cd.textContent = s.cd > 0 ? `${fmt(s.cd)} s` : 'Ready';
    ui.ring.style.strokeDashoffset = String(s.cd / COOLDOWN);
    ui.burst.disabled = s.cd > 0 || s.over;
    ui.state.textContent = s.k.stun > 0 ? `Stunned ${fmt(s.k.stun)} s` : s.k.slow > 0 ? `Slowed 40% · ${fmt(s.k.slow)} s` : 'Hunting';
    const recent = s.stuns.filter((st) => s.t - st.at < DR_WINDOW);
    ui.stuns.innerHTML = recent.map((st) => `<span class="sld-chip">${fmt(st.dur)} s</span>`).join('<span class="sld-arrow" aria-hidden="true">→</span>') +
      `${recent.length ? '<span class="sld-arrow" aria-hidden="true">→</span>' : ''}<span class="sld-chip is-next">next ${fmt(STUN * factor())} s</span>`;
    ui.snares.textContent = s.reveal > 0 ? `Revealed · ${fmt(s.reveal)} s` : 'Hidden';
    ui.hp.forEach((h, i) => h.classList.toggle('is-on', i < s.hp));
  }

  // ---------- loop ----------
  let raf = 0, last = 0, visible = true, running = false;
  const frame = (now) => {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!s.over) step(dt);
    draw();
    updatePanel(false);
    if (running && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  function start() { if (running) return; running = true; last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && running && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  io.observe(canvas);
  const onVis = () => { if (!document.hidden && running && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => resize());
  ro.observe(el);

  reset();
  resize();
  // With animations off, show a still: the Killer at 4 m, the light flickering at its real rate.
  if (!app.motion.enabled) {
    s.k.x = s.p.x + 4; s.k.y = s.p.y;
    s.near = 4; s.rate = 2 + 10 * (1 - s.near / FLICKER_RANGE); s.flicker = 1;
    s.reveal = REVEAL;
    ui.veil.querySelector('.sld-veil-title').textContent = 'Animations are paused';
    ui.veil.querySelector('.sld-veil-sub').textContent = 'At 4 m the light flickers at 6.3 Hz. Click or press a key to play anyway.';
    draw(); updatePanel(true);
  }

  return () => {
    stop(); io.disconnect(); ro.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    el.innerHTML = '';
  };
}
