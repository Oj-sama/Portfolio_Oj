// Shadow Links page change.
// cover:  four bulbs die one by one and their part of the screen goes dark, then two cold eyes open.
// reveal: the eyes lock on and streak across the screen (the Killer's Blackout dash),
//         then the Lantern ignites where you clicked and its light opens up the new page.
// Each zone fades to black once (no strobing); only the small bulbs themselves flicker.
let root = null;

const EYES = `<svg class="slx-eyes-svg" viewBox="0 0 240 70" aria-hidden="true">
  <defs><filter id="slx-glow" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <g filter="url(#slx-glow)" fill="#e9e5d3">
    <path d="M18 40 Q 58 4 98 28 Q 62 52 18 40 Z"/>
    <path d="M222 40 Q 182 4 142 28 Q 178 52 222 40 Z"/>
  </g>
</svg>`;

function build(t) {
  root?.remove();
  root = document.createElement('div');
  root.className = 'slx';
  const r = t.trigger?.getBoundingClientRect?.();
  const x = r && r.width ? ((r.left + r.width / 2) / innerWidth) * 100 : 50;
  const y = r && r.height ? ((r.top + r.height / 2) / innerHeight) * 100 : 50;
  root.style.setProperty('--x', `${x.toFixed(2)}%`);
  root.style.setProperty('--y', `${y.toFixed(2)}%`);
  root.style.setProperty('--r', '-140px');
  root.innerHTML = `
    <div class="slx-dark">${[0, 1, 2, 3].map((i) => `<div class="slx-zone" style="--i:${i}"></div>`).join('')}</div>
    <div class="slx-bulbs">${[0, 1, 2, 3].map((i) => `<div class="slx-bulb" style="--i:${i}"><span class="slx-wire"></span><span class="slx-glass"></span><span class="slx-halo"></span></div>`).join('')}</div>
    <div class="slx-streak"></div>
    <div class="slx-eyes">${EYES}</div>
    <div class="slx-ring"></div>
    ${t.toTitle ? `<p class="slx-title">${t.toTitle}</p>` : ''}`;
  t.layer.appendChild(root);
  return root;
}

export async function cover(t) {
  const { gsap, app } = t;
  const el = build(t);
  const zones = [...el.querySelectorAll('.slx-zone')];
  const bulbs = [...el.querySelectorAll('.slx-bulb')];
  const order = [1, 3, 0, 2]; // not left to right: lights fail at random
  const tl = gsap.timeline();
  tl.fromTo(bulbs, { yPercent: -120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.2, ease: 'power2.out', stagger: 0.03 }, 0);
  order.forEach((zi, k) => {
    const at = 0.16 + k * 0.15;
    const b = bulbs[zi];
    const glass = b.querySelector('.slx-glass'), halo = b.querySelector('.slx-halo');
    // the bulb itself sputters (small area), then dies
    tl.to([glass, halo], { opacity: 0.25, duration: 0.05, ease: 'none' }, at)
      .to([glass, halo], { opacity: 0.9, duration: 0.05, ease: 'none' }, at + 0.06)
      .to([glass, halo], { opacity: 0.04, duration: 0.07, ease: 'none' }, at + 0.12)
      .add(() => app?.sound?.play('tick', { pitch: 420 + k * 70 }), at + 0.12)
      // its zone of the page goes dark once
      .to(zones[zi], { opacity: 1, duration: 0.2, ease: 'power2.in' }, at + 0.06);
  });
  tl.to(bulbs, { opacity: 0, duration: 0.15 }, 0.82);
  tl.fromTo(el.querySelector('.slx-eyes'), { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.24, ease: 'power3.out' }, 0.8);
  await tl;
}

export async function reveal(t) {
  const { gsap, app } = t;
  const el = root;
  if (!el) return;
  const eyes = el.querySelector('.slx-eyes');
  const streak = el.querySelector('.slx-streak');
  const title = el.querySelector('.slx-title');
  const ring = el.querySelector('.slx-ring');
  const diag = Math.hypot(innerWidth, innerHeight);
  const tl = gsap.timeline();
  // lock on: the eyes narrow…
  tl.to(eyes, { scaleY: 0.38, duration: 0.12, ease: 'power2.in' }, 0.05);
  if (title) tl.fromTo(title, { opacity: 0, y: 10 }, { opacity: 0.85, y: 0, duration: 0.2 }, 0.02).to(title, { opacity: 0, duration: 0.15 }, 0.3);
  // …and the Blackout dash streaks across the screen
  tl.add(() => app?.sound?.play('whoosh', { dur: 0.35 }), 0.2);
  tl.to(eyes, { xPercent: 260, scaleX: 1.6, duration: 0.24, ease: 'power3.in' }, 0.2)
    .fromTo(streak, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.24, ease: 'power3.in' }, 0.2)
    .to(eyes, { opacity: 0, duration: 0.06 }, 0.42)
    .to(streak, { opacity: 0, duration: 0.3, ease: 'power1.out' }, 0.44);
  // the Lantern ignites and its light opens the page
  tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.42)
    .to(el, { '--r': `${diag * 1.15}px`, duration: 0.75, ease: 'power2.in' }, 0.45)
    .to(ring, { opacity: 0, duration: 0.25 }, 0.95);
  await tl;
  el.remove();
  root = null;
}
