// Home page "world reel": scrolling rolls a drum of project titles, and every step
// re-themes the whole site and crossfades the animated world behind it.
const THEME = {
  'cleaning-simulator-vr': '#0b62d4', 'work-at-heights': '#f1e5d1', dafoor: '#6f52f8',
  'eco-rescue': '#1b1713', 'shadow-links': '#030507', lobby: '#0d0e12',
};
const pad2 = (n) => String(n).padStart(2, '0');

export function mountReel(app, root, { initial }) {
  const reel = root.querySelector('.reel');
  if (!reel) return () => {};
  const { gsap, ScrollTrigger } = app;
  const html = document.documentElement;
  const items = [...reel.querySelectorAll('.reel-item')];
  const cards = [...reel.querySelectorAll('.reel-card')];
  const drum = reel.querySelector('.reel-drum');
  const counter = reel.querySelector('.reel-count-now');
  const meta = document.querySelector('meta[name="theme-color"]');
  const N = items.length;
  const STEP = 21; // degrees between titles on the drum
  let R = 360;
  let p = 0, target = 0, index = -1, spinning = false, killed = false;
  let prefetchT;

  const measure = () => {
    // Shrink any title that is wider than the drum column (long names, wide display fonts).
    const avail = drum.clientWidth;
    items.forEach((el) => {
      const t = el.querySelector('.reel-title');
      t.style.fontSize = '';
      if (getComputedStyle(t).whiteSpace !== 'nowrap') return;
      const room = avail - (el.querySelector('.reel-num')?.offsetWidth || 0) - 24;
      if (t.scrollWidth > room) t.style.fontSize = `${(parseFloat(getComputedStyle(t).fontSize) * room) / t.scrollWidth}px`;
    });
    const h = Math.max(...items.map((el) => el.offsetHeight));
    R = (h * 1.18) / Math.sin((STEP * Math.PI) / 180);
    items.forEach((el) => { el.style.transformOrigin = `0 50% ${-R}px`; });
  };
  const layout = (pos) => {
    items.forEach((el, i) => {
      const d = i - pos;
      const ad = Math.abs(d);
      el.style.transform = `translateY(-50%) rotateX(${(-d * STEP).toFixed(3)}deg)`;
      el.style.opacity = ad > 3 ? 0 : (1 - Math.min(1, ad) * 0.5 - Math.max(0, ad - 1) * 0.22).toFixed(3);
      el.style.visibility = ad > 3.2 ? 'hidden' : 'visible';
      el.style.zIndex = String(10 - Math.round(ad));
    });
  };

  const activate = (i, { instant = false } = {}) => {
    if (i === index) return;
    const prev = index;
    index = i;
    const world = items[i].dataset.target;
    items.forEach((el, k) => el.classList.toggle('is-active', k === i));
    html.dataset.world = world;
    if (meta) meta.content = THEME[world] || THEME.lobby;
    if (counter) counter.textContent = pad2(i + 1);
    if (spinning) return;
    app.stage?.setWorld(world, { mode: instant ? 'instant' : 'crossfade', duration: 0.95 });
    // Warm up the next world once this crossfade is done and the browser is idle, so loading never stutters a roll.
    clearTimeout(prefetchT);
    if (items[i + 1]) {
      const nextId = items[i + 1].dataset.target;
      prefetchT = setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 0)))(() => { if (!killed) app.stage?.prepare(nextId); }, { timeout: 2500 }), 1400);
    }
    if (prev >= 0) app.sound.play('tick', { pitch: 1700 + i * 260 });
    const inC = cards[i], outC = prev >= 0 ? cards[prev] : null;
    cards.forEach((c, k) => { if (k !== i && c !== outC) { c.classList.remove('is-active'); gsap.set(c, { clearProps: 'all' }); } });
    inC.classList.add('is-active');
    if (!app.motion.enabled || instant || !outC) { outC?.classList.remove('is-active'); return; }
    const dir = i > prev ? 1 : -1;
    gsap.killTweensOf([inC, outC]);
    gsap.fromTo(outC, { autoAlpha: 1, y: 0, rotateX: 0 }, { autoAlpha: 0, y: -46 * dir, rotateX: 28 * dir, duration: 0.45, ease: 'power2.in', transformPerspective: 900, onComplete: () => outC.classList.remove('is-active') });
    gsap.fromTo(inC, { autoAlpha: 0, y: 56 * dir, rotateX: -32 * dir }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.8, delay: 0.18, ease: 'back.out(1.4)', transformPerspective: 900, clearProps: 'transform' });
  };

  // Scroll position inside the reel -> drum position
  const st = ScrollTrigger.create({
    trigger: reel, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { if (!spinning) target = self.progress * (N - 1); },
  });
  const stepY = (i) => st.start + (i / (N - 1)) * (st.end - st.start);

  const tick = (time, deltaMs) => {
    if (killed) return;
    const dt = Math.min(0.05, (deltaMs || 16) / 1000);
    if (!spinning) {
      p = app.motion.enabled ? p + (target - p) * (1 - Math.exp(-dt * 11)) : target;
      if (Math.abs(target - p) < 0.0005) p = target;
    }
    layout(p);
    const nearest = Math.max(0, Math.min(N - 1, Math.round(p)));
    if (nearest !== index && Math.abs(p - nearest) < 0.38) activate(nearest);
  };
  gsap.ticker.add(tick);

  // Gentle snap to the nearest world when scrolling stops inside the reel.
  let snapT;
  const onScroll = () => {
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      if (spinning || !st.isActive) return;
      const prog = st.progress * (N - 1);
      const i = Math.round(prog);
      if (Math.abs(prog - i) > 0.02 && prog > 0.02 && prog < N - 1.02) app.scrollTo(stepY(i), { duration: 0.55 });
    }, 170);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // Clicking a title that isn't selected rolls to it instead of leaving.
  const onClick = (e) => {
    const li = e.target.closest('.reel-item');
    if (!li) return;
    const i = items.indexOf(li);
    if (i !== index) { e.preventDefault(); app.scrollTo(stepY(i), { duration: 0.8 }); }
  };
  drum.addEventListener('click', onClick);
  const onFocus = (e) => {
    const li = e.target.closest('.reel-item');
    if (li) { const i = items.indexOf(li); if (i !== index) app.scrollTo(stepY(i), { duration: 0.6 }); }
  };
  drum.addEventListener('focusin', onFocus);
  const onKey = (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!st.isActive && !(window.scrollY <= st.start + 2)) return;
    const dir = (e.key === 'ArrowDown' || e.key === 'j') ? 1 : (e.key === 'ArrowUp' || e.key === 'k') ? -1 : 0;
    if (!dir) return;
    const i = Math.max(0, Math.min(N - 1, index + dir));
    if (i === index) return;
    e.preventDefault();
    app.scrollTo(stepY(i), { duration: 0.7 });
  };
  window.addEventListener('keydown', onKey);

  const onResize = () => { measure(); layout(p); };
  window.addEventListener('resize', onResize);
  measure();
  document.fonts?.ready.then(() => { if (!killed) onResize(); });

  // Desktop: once the page has settled, warm up every world one by one in idle time,
  // so rolling fast through the reel never waits for a world to load.
  const warmT = app.isMobile ? null : setTimeout(async () => {
    for (const el of items) {
      if (killed) return;
      await new Promise((res) => (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(res, { timeout: 3000 }));
      if (killed) return;
      await app.stage?.prepare(el.dataset.target);
    }
  }, 3500);

  // Start where the scroll position already is (e.g. coming back to the home page).
  target = p = st.progress * (N - 1);
  layout(p);
  activate(Math.round(p), { instant: true });

  // Spin the drum like a slot reel and land on world `to`. Used by the first-visit intro and the Roll button.
  // While spinning only the titles and colours roll by; the animated world changes once, on landing.
  let spinTl;
  const rollBtn = reel.querySelector('.reel-roll');
  const spinTo = (to, { from = p, path, duration = 1.6, delay = 0 } = {}) => {
    spinTl?.kill();
    spinning = true;
    rollBtn?.classList.add('is-rolling');
    if (cards[index]) gsap.to(cards[index], { autoAlpha: 0, duration: 0.18, overwrite: true });
    const o = { v: from };
    const legs = path || [to];
    spinTl = gsap.timeline({ delay, onComplete: () => {
      spinning = false;
      rollBtn?.classList.remove('is-rolling');
      p = target = to;
      index = -1;
      app.scrollTo(stepY(to), { immediate: true });
      activate(to);
      cards.forEach((c, k) => { if (k !== to) gsap.set(c, { clearProps: 'all' }); });
      gsap.fromTo(cards[to], { autoAlpha: 0, y: 40, rotateX: -24 }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.9, ease: 'back.out(1.5)', transformPerspective: 900, clearProps: 'transform' });
    } });
    let at = from;
    const dist = legs.reduce((s, v) => { const d = Math.abs(v - at); at = v; return s + d; }, 0) || 1;
    at = from;
    legs.forEach((v, k) => {
      const share = Math.abs(v - at) / dist;
      at = v;
      spinTl.to(o, { v, duration: Math.max(0.25, duration * share), ease: k === legs.length - 1 ? 'power3.out' : (k === 0 ? 'power2.in' : 'none'), onUpdate: () => { p = o.v; } });
    });
  };

  // Roll: pick another world, swing to the far end first so the reel passes several titles, then land.
  const onRoll = () => {
    if (spinning) return;
    let to = index;
    while (to === index && N > 1) to = Math.floor(Math.random() * N);
    const far = to > index ? 0 : N - 1;
    const path = (far === index) ? [to] : [far, to];
    if (!app.motion.enabled) { app.scrollTo(stepY(to), { immediate: true }); return; }
    app.sound.play('whoosh', { dur: 1.2 });
    spinTo(to, { path, duration: 1.5 });
  };
  rollBtn?.addEventListener('click', onRoll);

  // First visit: the drum spins through every world once and lands on the first.
  let spun = false;
  try { spun = sessionStorage.getItem('oj-spun') === '1'; sessionStorage.setItem('oj-spun', '1'); } catch { /* ignore */ }
  if (initial && !spun && app.motion.enabled && window.scrollY < 10) {
    p = N - 1 + 0.45;
    spinTo(0, { from: p, duration: 1.9, delay: 0.25 });
    const stop = () => { if (spinTl?.isActive()) spinTl.progress(1); };
    window.addEventListener('wheel', stop, { once: true, passive: true });
    window.addEventListener('touchstart', stop, { once: true, passive: true });
    window.addEventListener('keydown', stop, { once: true });
  }

  return () => {
    killed = true;
    clearTimeout(prefetchT);
    clearTimeout(warmT);
    gsap.ticker.remove(tick);
    spinTl?.kill();
    st.kill();
    clearTimeout(snapT);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    drum.removeEventListener('click', onClick);
    drum.removeEventListener('focusin', onFocus);
    rollBtn?.removeEventListener('click', onRoll);
  };
}
