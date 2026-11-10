// Dafoor case-page extras. Everything here lives in the margins and gaps, never over the copy:
// - a reading HUD: the 15-second clock as a reading device ("Q 3/8", a ring counting 15→0
//   per section, a ding and confetti when a section is finished);
// - lamps hanging over each sheet that switch on as the section comes into view, and
//   question marks that pop out of the sheet corners;
// - coins that bounce into the stat numbers, bulbs that light up over each decision,
//   a rank ladder that builds itself, heat-table cells that pop in;
// - finishing a deep dive = answering a question right: a "Correct!" toast, confetti,
//   a coin shower and the 3D props cheering.
const Q_TONES = [['#86ef04', '#4ec307'], ['#ffc715', '#ff8413'], ['#00c6ff', '#0a8fc4'], ['#ff5fa2', '#c9306f'], ['#ffffff', '#b9a8ff']];
const qSvg = ([face, lip]) => `<svg viewBox="0 0 48 66" aria-hidden="true"><g transform="translate(0 4)"><path d="M11.5 19C11.5 11 17.5 5.5 25 5.5S38.5 11 38.5 18.5c0 6.5-4.4 9.4-8.4 12.2-3.2 2.3-5.1 4.4-5.1 8.5v2.8" fill="none" stroke="${lip}" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25" cy="56" r="6" fill="${lip}"/></g><path d="M11.5 19C11.5 11 17.5 5.5 25 5.5S38.5 11 38.5 18.5c0 6.5-4.4 9.4-8.4 12.2-3.2 2.3-5.1 4.4-5.1 8.5v2.8" fill="none" stroke="${face}" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25" cy="56" r="6" fill="${face}"/><path d="M15.5 15.5c1.4-3.6 4.6-6 8.8-6.4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/></svg>`;
// A hanging bulb: socket at the top, glass below, the "!" reading upright.
const BULB_SVG = `<svg class="dq-lamp-bulb" viewBox="0 0 26 36" aria-hidden="true"><path class="dq-base" d="M9.5 .8h7V7a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path class="dq-glass" d="M10 8.5h6c0 1.6.9 2.6 2.4 3.6A10.5 10.5 0 1 1 7.6 12.1C9.1 11.1 10 10.1 10 8.5z"/><path class="dq-bang" d="M13 15.5v7M13 26.6v.1" stroke-width="2.6" stroke-linecap="round" fill="none"/><path class="dq-shine" d="M7.4 19.5a6.5 6.5 0 0 1 2.4-4.4" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`;
const DIVE_SCORES = [['Easy', 9], ['Medium', 15], ['Hard', 19], ['Hard', 21]];

export function mount(app, { root, page }) {
  if (page !== 'case' || !root) return () => {};
  const offs = [];
  const motion = () => !!app.motion?.enabled;
  const gsap = app.gsap;
  const base = (document.documentElement.dataset.base || '/').replace(/\/$/, '');
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  offs.push(() => { timers.forEach(clearTimeout); timers.clear(); });
  const injected = [];
  const inject = (el) => { injected.push(el); return el; };
  offs.push(() => injected.forEach((el) => el.remove()));

  // ---------- hero flourish: a fanned second phone and score bubbles that keep changing ----------
  const media = root.querySelector('.case-hero-media');
  if (media && !media.querySelector('.dq-fan')) {
    const fan = inject(document.createElement('div'));
    fan.className = 'dq-fan';
    fan.setAttribute('aria-hidden', 'true');
    fan.innerHTML = `<div class="dq-fan-phone"><img src="${base}/media/dafoor/quiz-answer-selected-480.webp" alt="" width="480" height="1067" decoding="async"></div><span class="dq-fan-bubble">+21</span><span class="dq-fan-bubble dq-fan-bubble--b">HARD · 1.1 S</span>`;
    media.prepend(fan);
    if (motion() && gsap) {
      const [big, small] = fan.querySelectorAll('.dq-fan-bubble');
      const tw = gsap.to([big, small], { y: -12, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.5 });
      offs.push(() => tw.kill());
      const feed = [['+21', 'HARD · 1.1 S', false], ['+9', 'EASY · 1.0 S', false], ['−4', 'EASY · WRONG', true], ['+15', 'MEDIUM · 1.2 S', false], ['+19', 'HARD · 3.1 S', false]];
      let k = 0;
      const id = setInterval(() => {
        if (document.hidden) return;
        k = (k + 1) % feed.length;
        const [b, s, bad] = feed[k];
        gsap.timeline()
          .to([big, small], { scale: 0.4, opacity: 0, duration: 0.18, ease: 'power2.in', stagger: 0.05 })
          .add(() => { big.textContent = b; small.textContent = s; big.classList.toggle('is-bad', bad); })
          .to([big, small], { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2.6)', stagger: 0.06 });
      }, 2600);
      offs.push(() => clearInterval(id));
    }
  }

  // ---------- lamps and corner question marks on every sheet ----------
  const sheets = [...root.querySelectorAll('.block > .sheet')];
  sheets.forEach((sheet, i) => {
    const lamp = inject(document.createElement('span'));
    lamp.className = 'dq-lamp';
    lamp.setAttribute('aria-hidden', 'true');
    lamp.style.setProperty('--sway', `${(i % 3) * -0.9}s`);
    lamp.innerHTML = `<span class="dq-lamp-cord"></span><span class="dq-lamp-glow"></span>${BULB_SVG}`;
    sheet.appendChild(lamp);
    const tone = Q_TONES[i % Q_TONES.length];
    const q = inject(document.createElement('span'));
    q.className = `dq-qpop dq-qpop--${i % 2 ? 'r' : 'l'}${motion() ? ' dq-pre' : ' is-out'}`;
    q.setAttribute('aria-hidden', 'true');
    q.style.setProperty('--tilt', `${i % 2 ? 12 : -14}deg`);
    q.style.setProperty('--wob', `${(i % 4) * -0.7}s`);
    q.innerHTML = qSvg(tone);
    sheet.appendChild(q);
  });
  const sheetIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const sheet = e.target;
      const lamp = sheet.querySelector(':scope > .dq-lamp');
      const q = sheet.querySelector(':scope > .dq-qpop');
      if (e.isIntersecting && e.intersectionRatio > 0.12) {
        if (lamp && !lamp.classList.contains('is-on')) {
          lamp.classList.add('is-on', 'is-switching');
          later(() => lamp.classList.remove('is-switching'), 650);
          app.sound?.play('tick', { pitch: 3200 });
        }
        if (q && !q.classList.contains('is-out')) later(() => q.classList.replace('dq-pre', 'is-out'), 260);
      } else if (!e.isIntersecting && lamp) {
        lamp.classList.remove('is-on');
      }
    }
  }, { threshold: [0, 0.12, 0.3] });
  sheets.forEach((s) => sheetIO.observe(s));
  offs.push(() => sheetIO.disconnect());

  // ---------- coins bounce into the stat numbers ----------
  const statIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      statIO.unobserve(e.target);
      if (!motion() || !gsap) continue;
      const stat = e.target;
      const value = stat.querySelector('.stat-value');
      if (!value) continue;
      const box = document.createElement('span');
      box.className = 'dq-coins';
      box.setAttribute('aria-hidden', 'true');
      const n = 3;
      box.innerHTML = Array.from({ length: n }, () => '<span class="dq-coin"></span>').join('') + '<span class="dq-spark"></span>';
      stat.appendChild(box);
      const coins = box.querySelectorAll('.dq-coin');
      const spark = box.querySelector('.dq-spark');
      const w = Math.max(60, value.offsetWidth);
      const tl = gsap.timeline({ delay: 0.25 + Math.random() * 0.25, onComplete: () => box.remove() });
      coins.forEach((c, k) => {
        const x = (w * (0.2 + 0.3 * k)) - 13;
        gsap.set(c, { x, y: -110 - k * 30, rotation: gsap.utils.random(-90, 90), scaleX: 1 });
        tl.to(c, { y: -8, duration: 0.75, ease: 'bounce.out' }, k * 0.11);
        tl.to(c, { scaleX: 0.15, duration: 0.12, yoyo: true, repeat: 3, ease: 'none' }, k * 0.11);
      });
      tl.add(() => app.sound?.play('coin'), 0.62);
      tl.fromTo(value, { scale: 1 }, { scale: 1.12, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out', transformOrigin: '0% 70%' }, 0.64);
      tl.to(coins, { y: '-=26', scale: 0.2, opacity: 0, duration: 0.3, ease: 'power2.in', stagger: 0.05 }, 1.0);
      tl.fromTo(spark, { scale: 0.2, opacity: 0, x: w * 0.45 - 30 }, { scale: 1.4, opacity: 1, duration: 0.25, ease: 'back.out(3)' }, 0.95).to(spark, { opacity: 0, scale: 1.8, duration: 0.3 });
      offs.push(() => tl.kill());
    }
  }, { threshold: 0.6 });
  root.querySelectorAll('.stat').forEach((s) => statIO.observe(s));
  offs.push(() => statIO.disconnect());

  // ---------- decisions light up one by one; pillars tick; ladder builds; heat cells pop ----------
  const ladder = root.querySelector('.rank-ladder');
  const heat = root.querySelector('.table--heat');
  if (motion()) {
    ladder?.classList.add('dq-pre');
    if (heat) {
      heat.classList.add('dq-pre');
      heat.querySelectorAll('tbody tr').forEach((tr, r) => tr.querySelectorAll('td').forEach((td, c) => td.style.setProperty('--d', `${r * 55 + c * 90}ms`)));
    }
    root.querySelectorAll('.pillars').forEach((p) => p.classList.add('dq-pre'));
  }
  const featureIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      featureIO.unobserve(e.target);
      const el = e.target;
      if (el.classList.contains('decisions')) {
        el.querySelectorAll('.decision').forEach((d, k) => later(() => { d.classList.add('dq-lit'); app.sound?.play('tick', { pitch: 2400 + k * 300 }); }, motion() ? 250 + k * 320 : 0));
      } else {
        el.classList.remove('dq-pre');
        el.classList.add('dq-in');
      }
    }
  }, { threshold: 0.35 });
  [...root.querySelectorAll('.decisions, .pillars'), ladder, heat].filter(Boolean).forEach((el) => featureIO.observe(el));
  offs.push(() => featureIO.disconnect());

  // ---------- the one-line breather gets a live 15-second clock ----------
  const breather = root.querySelector('.breather .breather-kicker');
  if (breather) {
    const ring = inject(document.createElement('span'));
    ring.className = 'dq-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<svg viewBox="0 0 40 40"><circle class="t-track" cx="20" cy="20" r="16"/><circle class="t-fill" cx="20" cy="20" r="16" pathLength="1"/></svg><b>15</b>';
    breather.prepend(ring);
    if (motion()) {
      const num = ring.querySelector('b');
      const t0 = performance.now();
      const id = setInterval(() => { num.textContent = String(15 - (Math.floor((performance.now() - t0) / 1000) % 15)); }, 250);
      offs.push(() => clearInterval(id));
    }
  }

  // ---------- reading HUD ----------
  const links = [...root.querySelectorAll('.toc a[data-toc]')];
  const sections = links.map((a) => ({ id: a.dataset.toc, label: a.textContent.trim(), el: document.getElementById(a.dataset.toc), done: false })).filter((s) => s.el);
  if (!sections.length || !app.hud) return () => offs.splice(0).reverse().forEach((f) => f());
  const n = sections.length;
  const hud = inject(document.createElement('div'));
  hud.className = 'dq-hud is-hidden';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = `<div class="dq-hud-ring"><svg viewBox="0 0 44 44"><circle class="dq-track" cx="22" cy="22" r="18"/><circle class="dq-fill" cx="22" cy="22" r="18" pathLength="1"/></svg><span class="dq-sec">15</span></div><span class="dq-hud-q">Q <b>1</b>/${n}</span><span class="dq-hud-label"></span><span class="dq-hud-bar"><span></span></span>`;
  app.hud.appendChild(hud);
  const fill = hud.querySelector('.dq-fill');
  const sec = hud.querySelector('.dq-sec');
  const qn = hud.querySelector('.dq-hud-q b');
  const label = hud.querySelector('.dq-hud-label');
  const bar = hud.querySelector('.dq-hud-bar span');
  const end = root.querySelector('.case-end');
  let current = -1, raf = 0;
  // On phones the copy runs edge to edge, so the HUD only peeks out for a moment when the section changes.
  const narrow = () => window.innerWidth <= 760;
  let peeking = false, peekT = 0;
  const peek = () => {
    if (!narrow()) return;
    peeking = true;
    hud.classList.remove('is-hidden');
    clearTimeout(peekT);
    peekT = setTimeout(() => { peeking = false; hud.classList.add('is-hidden'); }, 2200);
  };
  offs.push(() => clearTimeout(peekT));

  const toast = (s) => {
    const diveN = [...root.querySelectorAll('.block--dive')].indexOf(s.el);
    const [lvl, pts] = DIVE_SCORES[Math.max(0, diveN) % DIVE_SCORES.length];
    const el = document.createElement('div');
    el.className = 'dq-toast';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="dq-toast-dot"></span><span><b>Correct!</b> Deep dive ${String(diveN + 1).padStart(2, '0')} done</span><span class="dq-toast-pts">${lvl} +${pts}</span>`;
    app.hud.appendChild(el);
    later(() => el.classList.add('is-out'), 2300);
    later(() => el.remove(), 2800);
  };

  const celebrate = (s) => {
    s.done = true;
    peek();
    hud.classList.remove('is-ding'); void hud.offsetWidth; hud.classList.add('is-ding');
    app.sound?.play('ding', { pitch: 990 });
    if (!motion()) return;
    const r = hud.getBoundingClientRect();
    if (s.el.classList.contains('block--dive')) {
      // a deep dive answered right: confetti from both margins, coins rain, props cheer
      app.stage?.signal?.('confetti', { x: 0.05, y: 0.62, n: 90, power: 1.2, z: 3 });
      app.stage?.signal?.('confetti', { x: 0.95, y: 0.62, n: 90, power: 1.2, z: 3 });
      app.stage?.signal?.('coins', { side: 'both' });
      app.stage?.signal?.('cheer');
      app.stage?.signal?.('bulbs');
      toast(s);
    } else {
      app.stage?.signal?.('confetti', { x: (r.left + 22) / window.innerWidth, y: (r.top + 10) / window.innerHeight, n: 45, power: 0.75, z: 3 });
    }
  };

  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    const line = vh * 0.4;
    let idx = -1;
    for (let i = 0; i < n; i++) if (sections[i].el.getBoundingClientRect().top <= line) idx = i;
    const heroGone = window.scrollY > vh * 0.75;
    const atEnd = end ? end.getBoundingClientRect().top < vh * 0.7 : false;
    hud.classList.toggle('is-hidden', !heroGone || atEnd || idx < 0);
    if (idx < 0) return;
    const s = sections[idx];
    const r = s.el.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height - vh * 0.35)));
    fill.style.strokeDashoffset = String((1 - prog).toFixed(3));
    sec.textContent = String(Math.max(0, Math.ceil(15 * (1 - prog))));
    bar.style.height = `${(((idx + prog) / n) * 100).toFixed(1)}%`;
    if (idx !== current) {
      current = idx;
      qn.textContent = String(idx + 1);
      label.textContent = s.label;
      peek();
      for (let i = 0; i < idx; i++) if (!sections[i].done) sections[i].done = true; // skipped ahead: no fanfare
    }
    if (narrow() && !peeking) hud.classList.add('is-hidden');
    if (prog >= 0.995 && !s.done) celebrate(s);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  offs.push(() => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); });

  return () => offs.splice(0).reverse().forEach((f) => { try { f(); } catch { /* ignore */ } });
}
