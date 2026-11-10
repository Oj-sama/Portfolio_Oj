// Case-page extras for Work at Heights:
// - a fall-protection lifeline down the page edge: one anchor per section, and a carabiner that
//   clips onto each anchor as you read past it (with the altitude the camera has climbed to);
// - the seven-card unlock chain in deep dive 3 unlocks as it scrolls through;
// - tablet photos "capture" with a flash and a verdict chip when you point at them.
import { altitudeFor } from './altitude.js';

const CARABINER = `<svg viewBox="0 0 40 64" aria-hidden="true"><path class="wah-cb-body" d="M20 4c9 0 15 6 15 15v26c0 9-6 15-15 15S5 54 5 45V19C5 10 11 4 20 4z" fill="none" stroke-width="5"/><path class="wah-cb-gate" d="M31 18v24" stroke-width="5" stroke-linecap="round"/><rect class="wah-cb-lock" x="27" y="36" width="8" height="10" rx="2"/></svg>`;

export function mount(app, { root, page }) {
  if (page !== 'case') return () => {};
  const { gsap, ScrollTrigger } = app;
  const offs = [];
  const motion = app.motion.enabled;

  // ---------- lifeline ----------
  const links = [...root.querySelectorAll('.toc a[data-toc]')];
  const sections = links.map((a) => ({ id: a.dataset.toc, label: a.textContent.trim(), el: document.getElementById(a.dataset.toc) })).filter((s) => s.el);
  const hud = document.createElement('nav');
  hud.className = 'wah-life';
  hud.setAttribute('aria-label', 'Lifeline: sections of this page');
  hud.innerHTML = `<div class="wah-life-rope"><div class="wah-life-done"></div></div>
    <ol class="wah-life-anchors">${sections.map((s, i) => `<li><button type="button" class="wah-life-anchor" data-i="${i}" aria-label="Go to ${s.label}" title="${s.label}"><span></span></button></li>`).join('')}</ol>
    <div class="wah-life-clip">${CARABINER}<p class="wah-life-read"><b class="wah-life-alt">2 m</b><span class="wah-life-sec">${sections[0]?.label || ''}</span></p></div>`;
  app.hud.appendChild(hud);
  const anchors = [...hud.querySelectorAll('.wah-life-anchor')];
  const clip = hud.querySelector('.wah-life-clip');
  const done = hud.querySelector('.wah-life-done');
  const altEl = hud.querySelector('.wah-life-alt');
  const secEl = hud.querySelector('.wah-life-sec');
  let ratios = [], clipped = -1, ropeH = 1;

  const measure = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    ratios = sections.map((s) => Math.min(1, Math.max(0, (s.el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45) / max)));
    ropeH = hud.querySelector('.wah-life-rope').getBoundingClientRect().height || 1;
    anchors.forEach((a, i) => { a.parentElement.style.top = `${ratios[i] * 100}%`; });
  };
  const update = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / max));
    clip.style.transform = `translate3d(0, ${p * ropeH}px, 0)`;
    done.style.transform = `scaleY(${p})`;
    altEl.textContent = `${Math.round(altitudeFor(p))} m`;
    let n = -1;
    ratios.forEach((r, i) => { if (p >= r - 0.0005) n = i; });
    if (n !== clipped) {
      const forward = n > clipped;
      clipped = n;
      anchors.forEach((a, i) => a.classList.toggle('is-clipped', i <= n));
      secEl.textContent = sections[Math.max(0, n)]?.label || '';
      if (forward && n >= 0 && motion) {
        gsap.fromTo(clip.querySelector('svg'), { rotate: -18, scale: 1.25 }, { rotate: 0, scale: 1, duration: 0.55, ease: 'back.out(3)' });
        gsap.fromTo(anchors[n], { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)' });
        app.sound.play('tick', { pitch: 2600 });
      }
    }
  };
  hud.addEventListener('click', (e) => {
    const b = e.target.closest('.wah-life-anchor');
    if (b) app.scrollTo(sections[+b.dataset.i].el);
  });
  const onScroll = () => update();
  const onResize = () => { measure(); update(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  const ro = new ResizeObserver(onResize);
  ro.observe(root);
  measure(); update();
  if (motion) gsap.from(hud, { autoAlpha: 0, x: -24, duration: 0.8, ease: 'power3.out', delay: 0.4 });
  offs.push(() => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); ro.disconnect(); hud.remove(); });

  // ---------- title: a strip of caution tape unrolls under it ----------
  const title = root.querySelector('.case-title');
  if (title && !root.querySelector('.wah-title-tape')) {
    const tape = document.createElement('div');
    tape.className = 'wah-title-tape';
    tape.setAttribute('aria-hidden', 'true');
    tape.innerHTML = '<span>CAUTION <i></i> WORK AT HEIGHT <i></i> KEEP OUT <i></i> CAUTION <i></i> WORK AT HEIGHT <i></i> KEEP OUT <i></i></span>';
    title.after(tape);
    if (motion) gsap.fromTo(tape, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power3.inOut', delay: 0.35 });
    offs.push(() => tape.remove());
  }

  // ---------- the unlock chain ----------
  const chain = root.querySelector('[data-wah-chain]');
  if (chain) {
    const cards = [...chain.querySelectorAll('.wah-xp')];
    const count = chain.querySelector('[data-wah-count]');
    const cert = chain.querySelector('[data-wah-cert]');
    let shown = -1;
    const setDone = (k, animate) => {
      if (k === shown) return;
      const opened = k > shown;
      shown = k;
      cards.forEach((c, i) => {
        c.classList.toggle('is-done', i < k);
        c.classList.toggle('is-open', i === k);
        c.classList.toggle('is-locked', i > k);
      });
      count.textContent = String(k);
      chain.classList.toggle('is-complete', k >= cards.length);
      if (animate && opened && motion) {
        const card = cards[k];
        if (card) gsap.fromTo(card, { scale: 0.86 }, { scale: 1, duration: 0.55, ease: 'back.out(3.2)' });
        if (k >= cards.length) gsap.fromTo(cert, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: 'back.out(2.2)' });
        app.sound.play(k >= cards.length ? 'ding' : 'pop', { pitch: 700 + k * 90 });
      }
    };
    if (!motion) setDone(cards.length, false);
    else {
      setDone(1, false);
      const st = ScrollTrigger.create({
        trigger: chain, start: 'top 80%', end: 'bottom 30%',
        onUpdate: (self) => setDone(Math.min(cards.length, 1 + Math.floor(self.progress * cards.length)), true),
      });
      offs.push(() => st.kill());
    }
  }

  // ---------- tablet photos: point at one to "capture" it ----------
  root.querySelectorAll('.wah-tablet-shots .media').forEach((fig) => {
    const frame = fig.querySelector('.media-frame');
    if (!frame) return;
    const label = (fig.querySelector('figcaption')?.textContent || '').split('·')[0].trim();
    const chip = document.createElement('span');
    chip.className = 'wah-shot-chip';
    chip.innerHTML = `<b>Computer Vision identified</b>${label}`;
    frame.appendChild(chip);
    const flash = document.createElement('span');
    flash.className = 'wah-shot-flash';
    frame.appendChild(flash);
    const capture = () => {
      if (fig.classList.contains('is-captured')) return;
      fig.classList.add('is-captured');
      app.sound.play('tick', { pitch: 3200 });
    };
    frame.addEventListener('pointerenter', capture);
    frame.addEventListener('focusin', capture);
    offs.push(() => { frame.removeEventListener('pointerenter', capture); frame.removeEventListener('focusin', capture); chip.remove(); flash.remove(); fig.classList.remove('is-captured'); });
  });

  return () => offs.splice(0).reverse().forEach((f) => f());
}
