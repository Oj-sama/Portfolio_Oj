// Case-page extras for Shadow Links:
// - a HUD where the Killer's 1,400 HP (10 segments) drain as you read (gold segments on #26262B);
// - a soft warm Lantern glow that follows the cursor over the page;
// - while you read the combat section, the Killer gets closer: the header glow flickers
//   gently (small, low-contrast) and the eyes in the scene come forward;
// - when a deep dive scrolls into view, the assassin sprints past behind the page.
export function mount(app, { root, page }) {
  if (page !== 'case') return () => {};
  const html = document.documentElement;
  const offs = [];
  const motion = app.motion.enabled;

  // ---------- Killer HP reading progress ----------
  const hud = document.createElement('div');
  hud.className = 'sl-hud is-hidden';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = `<div class="sl-hud-row"><span class="sl-hud-label">Killer <b data-hp>1,400</b> / 1,400 HP</span></div>
    <div class="sl-hud-bar">${'<span class="sl-hud-seg is-on"></span>'.repeat(10)}</div>`;
  (app.hud || document.body).appendChild(hud);
  const segs = [...hud.querySelectorAll('.sl-hud-seg')];
  const hpEl = hud.querySelector('[data-hp]');
  const label = hud.querySelector('.sl-hud-label');
  let hp = 10;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    const next = Math.max(0, 10 - Math.floor(p * 10.02));
    if (next !== hp) {
      const lost = next < hp;
      segs.forEach((sg, i) => { sg.classList.toggle('is-on', i < next); sg.classList.remove('is-hit'); });
      if (lost && motion) { const hit = segs[next]; hit.classList.add('is-hit'); setTimeout(() => hit.classList.remove('is-hit'), 380); }
      hp = next;
      if (hp === 0) label.innerHTML = '<b>Killer down</b> · the sun rises';
      else label.innerHTML = `Killer <b data-hp>${(hp * 140).toLocaleString('en-US')}</b> / 1,400 HP`;
    }
    hud.classList.toggle('is-hidden', scrollY < innerHeight * 0.6);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  offs.push(() => { window.removeEventListener('scroll', onScroll); hud.remove(); });

  // ---------- the Lantern over the page ----------
  if (motion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const glow = document.createElement('div');
    glow.className = 'sl-lantern';
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    let x = innerWidth * 0.5, y = innerHeight * 0.5, tx = x, ty = y, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    const move = (e) => { tx = e.clientX; ty = e.clientY; glow.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop); };
    const leave = () => glow.classList.remove('is-on');
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    offs.push(() => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); glow.remove(); });
  }

  // ---------- reading about the Killer: it gets closer ----------
  let danger = false, flickRaf = 0, phase = 0, lastT = 0;
  const flick = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    phase += 6 * dt; // ~6 Hz on a thin outline: small and low-contrast
    html.style.setProperty('--sl-glow', (0.35 + 0.25 * Math.sin(phase * Math.PI * 2)).toFixed(3));
    flickRaf = danger ? requestAnimationFrame(flick) : 0;
  };
  const setDanger = (on) => {
    if (on === danger) return;
    danger = on;
    app.stage?.signal('menace', on ? 1 : 0);
    if (on && motion) { lastT = performance.now(); flickRaf = requestAnimationFrame(flick); }
    else { cancelAnimationFrame(flickRaf); flickRaf = 0; html.style.setProperty('--sl-glow', on ? '0.4' : '0'); }
  };

  // ---------- section events ----------
  let lastDash = -1e9;
  const onSection = (e) => {
    const id = e.detail?.id || '';
    setDanger(id === 'dive-combat');
    if (motion && id.startsWith('dive-') && performance.now() - lastDash > 7000) {
      lastDash = performance.now();
      app.stage?.signal('dash');
      app.sound?.play('whoosh', { dur: 0.4 });
    }
  };
  root.addEventListener('section:enter', onSection);
  offs.push(() => {
    root.removeEventListener('section:enter', onSection);
    setDanger(false);
    html.style.removeProperty('--sl-glow');
  });

  return () => offs.splice(0).reverse().forEach((f) => f());
}
