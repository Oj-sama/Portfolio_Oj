// Case-page extras for Cleaning Simulator VR:
// - a "Page 64% clean" HUD in the game's clean-bar colours that fills as you read,
// - five hidden rubber ducks (the game hides 18), with a $1,000 set bonus,
// - images arrive grimy and get squeegeed clean as they scroll in,
// - Mischief leaves muddy pawprints on the background that you can power-wash.

const DUCK_SVG = `<svg viewBox="0 0 64 56" aria-hidden="true" focusable="false">
  <ellipse cx="30" cy="38" rx="25" ry="15" fill="#ffd21f"/>
  <path d="M8 34c-4-4-3-11 1-13 2 6 6 9 10 10z" fill="#ffd21f"/>
  <circle cx="41" cy="20" r="13" fill="#ffd21f"/>
  <path d="M51 20c5-1 10 0 12 3-3 3-8 4-13 3z" fill="#ff8a1f"/>
  <circle cx="45" cy="16" r="2.6" fill="#121212"/><circle cx="45.9" cy="15.2" r=".8" fill="#fff"/>
  <path d="M18 36c6 5 16 6 22 1-5 8-17 8-22-1z" fill="#f2b705"/>
  <ellipse cx="22" cy="30" rx="6" ry="3" fill="#fff" opacity=".55" transform="rotate(-20 22 30)"/>
  <ellipse cx="36" cy="13" rx="4" ry="2.2" fill="#fff" opacity=".7" transform="rotate(-25 36 13)"/>
</svg>`;

const SPOTS = [
  { sel: '#what-i-did .others', cls: 'is-tr' },
  { sel: '#in-60-seconds .pillar:nth-child(2)', cls: 'is-br' },
  { sel: '#dive-feel .decision:nth-child(3)', cls: 'is-tr' },
  { sel: '#jobs .job-board > li:nth-child(10)', cls: 'is-br' }, // the Moon Base card: its duck hides at camp
  { sel: '#results .gallery .media:nth-child(5) .media-frame', cls: 'is-tl' }, // next to the duck-hint picture
];
const FALLBACKS = ['#dive-economy .callout', '#dive-moon .decision:nth-child(2)', '.case-next', '#dive-momiji .stats', '.facts-grid'];

const read = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

function squeak(app) {
  app.sound?.custom?.((ac, out) => {
    const t = ac.currentTime;
    [[0, 1180, 1520], [0.11, 1250, 1650]].forEach(([d, f0, f1]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f0, t + d); o.frequency.exponentialRampToValueAtTime(f1, t + d + 0.06); o.frequency.exponentialRampToValueAtTime(f0 * 0.9, t + d + 0.1);
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.16, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.11);
      o.connect(g).connect(out); o.start(t + d); o.stop(t + d + 0.13);
    });
  });
}

export function mount(app, { root, initial, page }) {
  const offs = [];
  const { gsap, ScrollTrigger } = app;
  const motion = app.motion?.enabled;

  // Subscribe to world events now, or as soon as the WebGL stage has loaded.
  const onStage = (name, fn) => {
    let off = null, dead = false;
    const sub = () => { if (!dead && app.stage && !off) off = app.stage.on(name, fn); };
    if (app.stage) sub(); else window.addEventListener('stage:ready', sub, { once: true });
    offs.push(() => { dead = true; off?.(); window.removeEventListener('stage:ready', sub); });
  };

  // Bubble pops in the world make a soft pop (only if the visitor turned sound on).
  let lastPop = 0;
  onStage('cleaning:pop', ({ r }) => {
    const now = performance.now();
    if (now - lastPop < 110) return;
    lastPop = now;
    app.sound?.play?.('pop', { pitch: 1500 - Math.min(40, r) * 18 });
  });
  // the duck squeaks when it bumps into something; the spray bottle goes psst
  let lastQuack = 0;
  onStage('cleaning:quack', () => { const now = performance.now(); if (now - lastQuack > 1500) { lastQuack = now; squeak(app); } });
  onStage('cleaning:puff', () => app.sound?.custom?.((ac, out) => {
    const len = Math.floor(ac.sampleRate * 0.35);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
    const g = ac.createGain(); g.gain.value = 0.16;
    src.connect(hp).connect(g).connect(out); src.start();
  }));

  // A soft water hiss while the visitor power-washes the background (sound is off unless they enable it).
  let hiss = null;
  const stopHiss = () => {
    if (!hiss) return;
    const { src, gain, ac } = hiss; hiss = null;
    try { gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.06); src.stop(ac.currentTime + 0.3); } catch { /* ignore */ }
  };
  onStage('cleaning:spray', ({ on }) => {
    if (!on) { stopHiss(); return; }
    if (hiss) return;
    app.sound?.custom?.((ac, out) => {
      const len = Math.floor(ac.sampleRate * 1.5);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.7;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
      const gain = ac.createGain(); gain.gain.value = 0.0001;
      src.connect(bp).connect(lp).connect(gain).connect(out);
      src.start();
      gain.gain.setTargetAtTime(0.11, ac.currentTime, 0.05);
      hiss = { src, gain, ac };
    });
  });
  offs.push(stopHiss);

  if (page !== 'case') return () => offs.splice(0).forEach((f) => f());

  const signal = (name, data) => app.stage?.signal(name, data);
  const announcer = document.getElementById('announcer');
  const say = (msg) => { if (announcer) announcer.textContent = msg; };

  // ---------------- HUD
  const hud = document.createElement('div');
  hud.className = 'csv-hud';
  hud.innerHTML = `
    <div class="csv-hud-clean">
      <span class="csv-hud-label">Page</span>
      <span class="csv-hud-bar"><span class="csv-hud-fill"></span><span class="csv-hud-shine"></span></span>
      <span class="csv-hud-pct"><b>0%</b> clean</span>
    </div>
    <div class="csv-hud-ducks" title="Hidden rubber ducks found">${DUCK_SVG}<span><b class="csv-hud-dn">0</b>/5</span></div>
    <p class="csv-hud-tip">Psst: hold the mouse on the blue background to power-wash it.</p>`;
  app.hud?.appendChild(hud);
  offs.push(() => hud.remove());
  const fill = hud.querySelector('.csv-hud-fill');
  const pctEl = hud.querySelector('.csv-hud-pct b');
  const tip = hud.querySelector('.csv-hud-tip');
  const duckCount = hud.querySelector('.csv-hud-dn');
  const showTip = (text, ms = 7000) => {
    tip.textContent = text;
    hud.classList.add('has-tip');
    clearTimeout(showTip.t);
    showTip.t = setTimeout(() => hud.classList.remove('has-tip'), ms);
  };
  offs.push(() => clearTimeout(showTip.t));
  const tipped = read('oj-csv-tip');
  if (motion && !tipped && window.matchMedia('(pointer: fine)').matches) { write('oj-csv-tip', true); const tt = setTimeout(() => showTip(tip.textContent, 6500), 2200); offs.push(() => clearTimeout(tt)); }

  // Reading progress -> page clean %
  let spotless = false;
  const setPct = (p) => {
    const pct = Math.round(p * 100);
    fill.style.width = `${Math.max(3, pct)}%`;
    pctEl.textContent = `${pct}%`;
    hud.style.setProperty('--k', p.toFixed(3));
    hud.classList.toggle('is-spotless', pct >= 99);
    if (pct >= 99 && !spotless) {
      spotless = true;
      pctEl.textContent = '100%';
      const r = hud.getBoundingClientRect();
      signal('sparkle', { x: r.left + r.width * 0.5, y: r.top, n: 10, spread: 50 });
      app.sound?.play?.('ding', { pitch: 1318 });
    } else if (pct < 95) spotless = false;
  };
  const st = ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: (s) => setPct(s.progress) });
  setPct(st.progress || 0);
  offs.push(() => st.kill());

  // ---------------- Hidden ducks
  const found = new Set(read('oj-csv-ducks') || []);
  duckCount.textContent = String(found.size);
  const hosts = [];
  SPOTS.forEach((spot, i) => {
    let host = root.querySelector(spot.sel);
    if (!host) host = root.querySelector(FALLBACKS[i]);
    if (!host) return;
    host.classList.add('csv-duck-host');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `csv-duck ${spot.cls}${found.has(i) ? ' is-found' : ''}`;
    b.setAttribute('aria-label', found.has(i) ? 'Rubber duck, already found' : 'A hidden rubber duck. Find all five.');
    b.innerHTML = DUCK_SVG;
    if (found.has(i)) b.disabled = true;
    b.addEventListener('click', () => {
      if (found.has(i)) return;
      found.add(i);
      write('oj-csv-ducks', [...found]);
      duckCount.textContent = String(found.size);
      b.classList.add('is-found');
      b.disabled = true;
      b.setAttribute('aria-label', 'Rubber duck, found');
      squeak(app);
      const r = b.getBoundingClientRect();
      signal('bubbles', { x: r.left + r.width / 2, y: r.top + r.height / 2, n: 8 });
      signal('sparkle', { x: r.left + r.width / 2, y: r.top + r.height / 2, n: 6, spread: 30 });
      if (motion) gsap.fromTo(b, { scale: 1 }, { scale: 1.6, rotate: 360, y: -26, autoAlpha: 0, duration: 0.7, ease: 'back.in(1.4)' });
      gsap.fromTo(hud.querySelector('.csv-hud-ducks'), { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
      if (found.size === 5) {
        showTip('All 5 ducks! +$1,000 duck bonus', 6000);
        hud.classList.add('is-bonus');
        app.sound?.play?.('coin');
        const hr = hud.getBoundingClientRect();
        signal('sparkle', { x: hr.left + 60, y: hr.top, n: 14, spread: 80 });
        signal('bubbles', { x: window.innerWidth / 2, y: window.innerHeight - 40, n: 20 });
        say('All five rubber ducks found. Plus one thousand dollar duck bonus.');
      } else {
        showTip(`Duck ${found.size} of 5 found.`, 2600);
        say(`Rubber duck found: ${found.size} of 5.`);
      }
    });
    host.appendChild(b);
    hosts.push(b);
  });
  offs.push(() => hosts.forEach((b) => b.remove()));
  if (found.size === 5) hud.classList.add('is-bonus');

  // ---------------- Images arrive grimy and get squeegeed clean
  if (motion) {
    const vh = window.innerHeight;
    root.querySelectorAll('.block .media .media-frame, .block .compare-stage').forEach((frame) => {
      if (initial && frame.getBoundingClientRect().top < vh * 0.9) return;
      const grime = document.createElement('span');
      grime.className = 'csv-grime';
      grime.setAttribute('aria-hidden', 'true');
      grime.innerHTML = '<span class="csv-grime-blade"></span>';
      frame.appendChild(grime);
      const blade = grime.firstChild;
      const tl = gsap.timeline({ paused: true, onComplete: () => grime.remove() });
      tl.fromTo(grime, { '--wipe': '0%' }, { '--wipe': '102%', duration: 0.95, ease: 'power2.inOut' })
        .fromTo(blade, { left: '0%' }, { left: '102%', duration: 0.95, ease: 'power2.inOut' }, 0);
      const s = ScrollTrigger.create({ trigger: frame, start: 'top 78%', once: true, onEnter: () => tl.play() });
      offs.push(() => { s.kill(); tl.kill(); grime.remove(); });
    });
  }

  // ---------------- Sections: a few bubbles rise when a new part starts
  let lastSection = '';
  const onSection = (e) => {
    const id = e.detail?.id;
    if (!id || id === lastSection) return;
    lastSection = id;
    signal('bubbles', { x: window.innerWidth * (0.15 + Math.random() * 0.7), y: window.innerHeight - 30, n: 5 });
  };
  root.addEventListener('section:enter', onSection);
  offs.push(() => root.removeEventListener('section:enter', onSection));

  // ---------------- Mischief's pawprints
  if (motion) {
    onStage('cleaning:pawprints', () => showTip('Mischief left muddy pawprints! Hold the mouse on the background to wash them off.', 7000));
    onStage('cleaning:mud-clean', () => { showTip('Pawprints gone. Spotless!', 3200); app.sound?.play?.('ding', { pitch: 1568 }); });
    const first = setTimeout(() => signal('mischief'), 9000);
    const again = setInterval(() => { if (!document.hidden) signal('mischief'); }, 55000);
    offs.push(() => { clearTimeout(first); clearInterval(again); });
  }

  return () => offs.splice(0).reverse().forEach((f) => { try { f(); } catch { /* ignore */ } });
}
