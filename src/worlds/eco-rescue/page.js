// Eco Rescue case page: the Bank HUD. Looting animals in the scene (only rabbits pay) and
// buying in the "Craft it" demo move the same balance; finding all four helicopter parts
// sends the helicopter flying off the island.
import { bank, PART_IDS, ITEM_ART, ITEM_NAME } from './bank.js';

const SATCHEL = `<svg class="eco-hud-bag" viewBox="0 0 48 48" aria-hidden="true">
  <path d="M11 19c0-6 6-10 13-10s13 4 13 10" fill="none" stroke="#2c1a0c" stroke-width="3.2" stroke-linecap="round"/>
  <rect x="6.5" y="17" width="35" height="25" rx="6" fill="#b07a42" stroke="#2c1a0c" stroke-width="2"/>
  <path d="M6.5 22.5h35v3.5c0 4.4-3.6 8-8 8h-19c-4.4 0-8-3.6-8-8z" fill="#8a5a2c" stroke="#2c1a0c" stroke-width="1.5"/>
  <path d="M10 21h28" stroke="rgba(255,228,186,.6)" stroke-width="1" stroke-dasharray="2 2"/>
  <rect x="20.5" y="28" width="7" height="8" rx="1.6" fill="#e9b949" stroke="#2c1a0c" stroke-width="1.4"/>
</svg>`;

export function mount(app, { page }) {
  if (page !== 'case') return () => {};
  const { gsap } = app;
  const base = (document.documentElement.dataset.base || '/').replace(/\/$/, '');
  const hud = document.createElement('div');
  hud.className = 'eco-hud';
  hud.innerHTML = `${SATCHEL}
    <div class="eco-hud-money"><span class="eco-hud-label">Bank</span><span class="eco-hud-value">${bank.money.toLocaleString('en-US')}</span></div>
    <div class="eco-hud-parts" title="Helicopter parts found">${PART_IDS.map((p) => `<span class="eco-hud-part${bank.parts[p] ? ' is-found' : ''}" data-part="${p}" title="${ITEM_NAME[p]}"><img src="${base}/media/eco-rescue/${ITEM_ART[p]}-480.webp" alt="" width="30" height="30" loading="lazy"></span>`).join('')}</div>
    <div class="eco-hud-hintwrap"><p class="eco-hud-hint">Click the <b>animals</b> to loot them. Only rabbits pay.</p></div>`;
  app.hud.appendChild(hud);
  const valueEl = hud.querySelector('.eco-hud-value');
  const hint = hud.querySelector('.eco-hud-hint');
  const shown = { v: bank.money };
  const render = () => { valueEl.textContent = Math.round(shown.v).toLocaleString('en-US'); };
  // the hint shows for a while, then the HUD tucks into a compact bar (hover brings it back)
  const compactT = setTimeout(() => hud.classList.add('is-compact'), 9000);

  const toast = (html, ms = 3200) => {
    const el = document.createElement('div');
    el.className = 'eco-toast';
    el.setAttribute('role', 'status');
    el.innerHTML = html;
    app.hud.appendChild(el);
    if (app.motion.enabled) gsap.from(el, { y: 30, autoAlpha: 0, duration: 0.45, ease: 'back.out(1.8)' });
    setTimeout(() => {
      if (app.motion.enabled) gsap.to(el, { autoAlpha: 0, y: -10, duration: 0.3, onComplete: () => el.remove() });
      else el.remove();
    }, ms);
  };

  const off = bank.subscribe((e) => {
    if (e.type === 'money') {
      gsap.killTweensOf(shown);
      if (app.motion.enabled) gsap.to(shown, { v: bank.money, duration: 0.9, ease: 'power2.out', onUpdate: render });
      else { shown.v = bank.money; render(); }
      valueEl.classList.remove('is-bump'); void valueEl.offsetWidth; valueEl.classList.add('is-bump');
    } else if (e.type === 'part') {
      hud.querySelector(`[data-part="${e.part}"]`)?.classList.add('is-found');
    } else if (e.type === 'complete') {
      app.sound.play('ding', { pitch: 660 });
      toast('All four parts found. <b>The helicopter can fly.</b>', 4200);
      app.stage?.signal('flyaway');
      setTimeout(() => {
        bank.resetParts();
        hud.querySelectorAll('.eco-hud-part').forEach((el) => el.classList.remove('is-found'));
      }, 6000);
    }
  });

  // Loot from the scene (the stage loads after the page, so wait for it if needed).
  let offLoot = null, offErupt = null;
  // a low rumble when the volcano erupts (only if the visitor turned sound on)
  const onErupt = ({ big }) => app.sound.custom((a, out) => {
    const t0 = a.currentTime, dur = big ? 3.6 : 2.6;
    const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = last; }
    const src = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = b; lp.type = 'lowpass'; lp.frequency.value = big ? 110 : 85;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(big ? 1.4 : 0.9, t0 + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(lp).connect(g).connect(out);
    src.start(t0); src.stop(t0 + dur);
  });
  let firstLoot = true;
  const onLoot = ({ coins, drops, species }) => {
    if (coins) { bank.add(coins, 'loot'); app.sound.play('coin'); }
    else app.sound.play('pop', { pitch: 520 });
    drops.forEach((d) => { if (d !== 'meat') bank.find(d); });
    hud.classList.remove('is-compact');
    clearTimeout(hud._ct); hud._ct = setTimeout(() => hud.classList.add('is-compact'), 6000);
    if (firstLoot) {
      firstLoot = false;
      hint.innerHTML = species === 'rabbit' ? '<b>+800</b>: 4 loot points × 200. Find all 4 helicopter parts.' : 'No coins: only <b>rabbits</b> pay. Parts drop 20% of the time.';
    }
  };
  const attach = () => {
    if (!offLoot && app.stage) offLoot = app.stage.on('loot', onLoot);
    if (!offErupt && app.stage) offErupt = app.stage.on('eruption', onErupt);
  };
  attach();
  window.addEventListener('stage:ready', attach);

  // Tuck the HUD away over the footer.
  const footer = document.querySelector('.site-footer');
  const io = footer ? new IntersectionObserver(([en]) => hud.classList.toggle('is-hidden', en.isIntersecting), { threshold: 0.1 }) : null;
  io?.observe(footer);

  return () => {
    off();
    offLoot?.();
    offErupt?.();
    window.removeEventListener('stage:ready', attach);
    io?.disconnect();
    clearTimeout(compactT); clearTimeout(hud._ct);
    gsap.killTweensOf(shown);
    hud.remove();
    app.hud.querySelectorAll('.eco-toast').forEach((el) => el.remove());
  };
}
