// Entering Cleaning Simulator VR: soap suds flood the screen (cover), then a squeegee wipes it
// clean from left to right and a "+100% cleaner!" stamp lands, like the game's hand-in wipe (reveal).

const FOAM = '#eef8ff';
const FOAM_SHADE = '#cfe6fb';
const OUTLINE = 'rgba(120, 175, 225, 0.55)';

let state = null;

function makeCanvas(layer) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  c.className = 'csv-tx-canvas';
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
  layer.appendChild(c);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  return { c, g, w, h, dpr };
}

// Jittered grid of circles big enough that, once grown, they cover the whole screen.
function makeBubbles(w, h) {
  const cell = Math.max(64, Math.min(w, h) / 7.5);
  const out = [];
  for (let y = -cell * 0.5; y < h + cell; y += cell * 0.86) {
    for (let x = -cell * 0.5; x < w + cell; x += cell) {
      const jx = x + (Math.random() - 0.5) * cell * 0.45 + ((Math.round(y / cell) % 2) * cell) / 2;
      const jy = y + (Math.random() - 0.5) * cell * 0.4;
      // the flood starts in the bottom corners and rises
      const fromBottom = 1 - jy / h;
      const corner = Math.min(Math.hypot(jx, h - jy), Math.hypot(w - jx, h - jy)) / Math.hypot(w, h);
      const delay = Math.max(0, 0.13 + fromBottom * 0.32 + corner * 0.2 + Math.random() * 0.1);
      out.push({ x: jx, y: jy, r: cell * (0.62 + Math.random() * 0.22), delay, seed: Math.random() });
    }
  }
  return out;
}

const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function drawBubble(g, b, s) {
  if (s <= 0) return;
  const r = b.r * s;
  const grad = g.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.1, b.x, b.y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.65, FOAM);
  grad.addColorStop(1, FOAM_SHADE);
  g.fillStyle = grad;
  g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = OUTLINE; g.lineWidth = 1.5;
  g.stroke();
  // a little rainbow rim on some bubbles
  if (b.seed > 0.55) {
    g.strokeStyle = `hsla(${(b.seed * 720) % 360}, 90%, 72%, 0.35)`;
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(b.x, b.y, r * 0.86, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath(); g.ellipse(b.x - r * 0.38, b.y - r * 0.42, r * 0.16, r * 0.09, -0.6, 0, Math.PI * 2); g.fill();
}

function frameLoop(duration, step) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / (duration * 1000));
      step(k, now);
      if (k < 1) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  });
}

function cardHTML(t) {
  const isHome = t.toPage === 'home';
  const kicker = t.project ? 'New job accepted' : isHome ? 'Back to the board' : 'Next stop';
  const title = t.project ? t.project.title : isHome ? 'All five worlds' : (t.toTitle || 'On the way');
  return `<div class="csv-tx-card" role="presentation"><p class="csv-tx-kicker">${kicker}</p><p class="csv-tx-title">${title}</p><div class="csv-tx-bar"><span></span></div></div>`;
}

export async function cover(t) {
  const { layer, gsap } = t;
  const cv = makeCanvas(layer);
  const bubbles = makeBubbles(cv.w, cv.h);
  const wrap = document.createElement('div');
  wrap.className = 'csv-tx';
  wrap.innerHTML = cardHTML(t);
  layer.appendChild(wrap);
  state = { cv, bubbles, wrap };
  const card = wrap.querySelector('.csv-tx-card');
  gsap.set(card, { autoAlpha: 0, y: 30, scale: 0.9 });
  t.app?.sound?.custom?.((ac, out) => {
    // a soft rising fizz
    const n = ac.createBufferSource(); const len = Math.floor(ac.sampleRate * 0.8);
    const b = ac.createBuffer(1, len, ac.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.15);
    n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, ac.currentTime); gn.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + 0.5); gn.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.8);
    n.connect(f).connect(gn).connect(out); n.start();
  });
  const duration = 0.82;
  await frameLoop(duration, (k) => {
    const g = cv.g;
    g.clearRect(0, 0, cv.w, cv.h);
    // water rises first, like a tub filling, with suds piling up on top of it
    const lvl = cv.h * (1 - Math.min(0.66, k * 1.3));
    const grad = g.createLinearGradient(0, lvl, 0, cv.h);
    grad.addColorStop(0, '#5fe0ff'); grad.addColorStop(0.35, '#22b5f5'); grad.addColorStop(1, '#0b6ed9');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(0, cv.h);
    for (let x = 0; x <= cv.w + 24; x += 24) g.lineTo(x, lvl + Math.sin(x * 0.012 + k * 9) * 12 + Math.sin(x * 0.031 - k * 13) * 6);
    g.lineTo(cv.w, cv.h); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.beginPath();
    for (let x = 0; x <= cv.w + 24; x += 24) { const yy = lvl + Math.sin(x * 0.012 + k * 9) * 12 + Math.sin(x * 0.031 - k * 13) * 6; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 26; i++) { const bx = ((i * 97.13) % 1) * cv.w + ((i * 57) % cv.w); const by = cv.h - ((k * 900 + i * 61) % (cv.h - lvl + 1)); g.beginPath(); g.arc(bx % cv.w, by, 2 + (i % 4), 0, Math.PI * 2); g.fill(); }
    // a solid foam base fades in underneath so the end state is fully covered
    const base = Math.max(0, Math.min(1, (k - 0.45) / 0.4));
    if (base > 0) { g.globalAlpha = base; g.fillStyle = FOAM; g.fillRect(0, 0, cv.w, cv.h); g.globalAlpha = 1; }
    const tt = k * duration;
    for (const b of bubbles) {
      const p = Math.max(0, Math.min(1, (tt - b.delay) / 0.32));
      drawBubble(g, b, p > 0 ? easeOutBack(p) : 0);
    }
  });
  // guarantee full coverage on the last frame
  cv.g.globalCompositeOperation = 'destination-over';
  cv.g.fillStyle = FOAM; cv.g.fillRect(0, 0, cv.w, cv.h);
  cv.g.globalCompositeOperation = 'source-over';
  // keep a copy of the foam to wipe away
  const snap = document.createElement('canvas');
  snap.width = cv.c.width; snap.height = cv.c.height;
  snap.getContext('2d').drawImage(cv.c, 0, 0);
  state.snap = snap;
  await gsap.to(card, { autoAlpha: 1, y: 0, scale: 1, duration: 0.28, ease: 'back.out(2)' });
}

export async function reveal(t) {
  const { gsap, layer } = t;
  if (!state) return;
  const { cv, snap, wrap } = state;
  const card = wrap.querySelector('.csv-tx-card');
  const drops = [];
  const tilt = 0.14;
  gsap.to(card, { autoAlpha: 0, x: 80, scale: 0.94, duration: 0.2, ease: 'power2.in' });
  t.app?.sound?.play?.('whoosh', { dur: 0.6 });
  const sweep = 0.68;
  let lastX = -100;
  await frameLoop(sweep, (k) => {
    const g = cv.g;
    const e = easeInOut(k);
    const bx = -cv.w * 0.18 + e * cv.w * 1.36; // blade x at mid-height
    g.clearRect(0, 0, cv.w, cv.h);
    // foam only to the right of the blade
    g.save();
    g.beginPath();
    g.moveTo(bx + tilt * cv.h * 0.5, 0);
    g.lineTo(cv.w + 40, 0); g.lineTo(cv.w + 40, cv.h);
    g.lineTo(bx - tilt * cv.h * 0.5, cv.h);
    g.closePath(); g.clip();
    g.drawImage(snap, 0, 0, cv.w, cv.h);
    g.restore();
    // a thin water sheen just behind the blade
    const sheen = g.createLinearGradient(bx - 60, 0, bx, 0);
    sheen.addColorStop(0, 'rgba(160, 220, 255, 0)');
    sheen.addColorStop(1, 'rgba(200, 236, 255, 0.55)');
    g.save();
    g.beginPath();
    g.moveTo(bx - 60 + tilt * cv.h * 0.5, 0); g.lineTo(bx + tilt * cv.h * 0.5, 0); g.lineTo(bx - tilt * cv.h * 0.5, cv.h); g.lineTo(bx - 60 - tilt * cv.h * 0.5, cv.h);
    g.closePath(); g.fillStyle = sheen; g.fill();
    g.restore();
    // the squeegee: a rubber blade in a metal channel, with a blue handle
    g.save();
    g.translate(bx, cv.h / 2);
    g.rotate(Math.atan(tilt));
    const bh = cv.h * 1.25;
    g.fillStyle = '#111e75'; g.fillRect(-7, -bh / 2, 9, bh);
    g.fillStyle = '#c9d6e6'; g.fillRect(-19, -bh / 2, 12, bh);
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.fillRect(-17, -bh / 2, 3, bh); g.globalAlpha = 1;
    g.fillStyle = '#1887fa'; g.beginPath();
    g.roundRect ? g.roundRect(-150, -18, 132, 36, 18) : g.rect(-150, -18, 132, 36);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-140, -12, 110, 6);
    g.restore();
    // droplets flung off the blade edge
    if (bx - lastX > 6) {
      for (let i = 0; i < 3; i++) {
        const y = Math.random() * cv.h;
        drops.push({ x: bx - tilt * (y - cv.h / 2) + 4, y, vx: 280 + Math.random() * 420, vy: -120 + Math.random() * 160, life: 0.5 + Math.random() * 0.3 });
      }
      lastX = bx;
    }
    g.fillStyle = 'rgba(180, 230, 255, 0.9)';
    for (const d of drops) {
      if (d.life <= 0) continue;
      d.life -= 1 / 60; d.vy += 900 / 60; d.x += d.vx / 60; d.y += d.vy / 60;
      g.globalAlpha = Math.max(0, Math.min(1, d.life * 2));
      g.beginPath(); g.arc(d.x, d.y, 3.2, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
  cv.c.remove();
  // the hand-in stamp
  const isHome = t.toPage === 'home';
  const stamp = document.createElement('div');
  stamp.className = 'csv-tx-stamp';
  stamp.innerHTML = `<span class="csv-tx-stamp-text">${isHome ? 'Spotless!' : '+100% cleaner!'}</span><span class="csv-tx-stars" aria-hidden="true">★★★★★</span>`;
  wrap.appendChild(stamp);
  layer.classList.remove('is-active');
  t.app?.sound?.play?.('ding', { pitch: 1046 });
  const tl = gsap.timeline();
  tl.fromTo(stamp, { autoAlpha: 0, scale: 2.1, rotate: -16 }, { autoAlpha: 1, scale: 1, rotate: -8, duration: 0.3, ease: 'back.out(2.2)' })
    .fromTo(stamp.querySelectorAll('.csv-tx-stars'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.2 }, '-=0.1')
    .to(stamp, { autoAlpha: 0, y: -30, scale: 0.96, duration: 0.32, ease: 'power2.in', delay: 0.3 });
  await tl;
  wrap.remove();
  state = null;
}
