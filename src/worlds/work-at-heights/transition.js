// Page-change cinematic into Work at Heights:
// cover  — caution tapes whip across the screen at angles, the site board fills in behind them,
//          and a forklift drives in carrying the page title on its pallet;
// reveal — the forklift drives off and every tape tears in the middle and falls away.
const TAPE_TEXT = {
  caution: 'CAUTION <i></i> KEEP OUT <i></i> CAUTION <i></i> DO NOT CROSS <i></i> ',
  keep: 'KEEP OUT <i></i> WORK AT HEIGHT <i></i> KEEP OUT <i></i> HARD HAT AREA <i></i> ',
};
const ANGLES = [-15, 10, -6, 17, -11, 5, -18, 12, -8];

let root = null;

function forklift(title) {
  const words = String(title || 'Work at Heights').toUpperCase().split(' ');
  const mid = Math.ceil(words.length / 2);
  const l1 = words.slice(0, mid).join(' '), l2 = words.slice(mid).join(' ');
  return `<svg class="wah-tx-forklift" viewBox="0 0 720 300" aria-hidden="true">
  <g class="wah-tx-fl-load">
    <rect x="404" y="226" width="300" height="9" rx="2" fill="#8f6436"/>
    <rect x="410" y="236" width="18" height="10" fill="#7a5530"/><rect x="545" y="236" width="18" height="10" fill="#7a5530"/><rect x="680" y="236" width="18" height="10" fill="#7a5530"/>
    <rect x="404" y="96" width="300" height="130" rx="6" fill="#fdf8f0" stroke="#2b2b33" stroke-width="4"/>
    <rect x="410" y="102" width="288" height="12" fill="url(#wahTxStripes)"/>
    <rect x="410" y="208" width="288" height="12" fill="url(#wahTxStripes)"/>
    <text x="554" y="${l2 ? 158 : 178}" text-anchor="middle" class="wah-tx-sign">${l1}</text>
    ${l2 ? `<text x="554" y="200" text-anchor="middle" class="wah-tx-sign">${l2}</text>` : ''}
  </g>
  <defs><pattern id="wahTxStripes" width="20" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><rect width="10" height="12" fill="#f5c21b"/><rect x="10" width="10" height="12" fill="#1d1d22"/></pattern></defs>
  <rect x="392" y="40" width="9" height="212" rx="2" fill="#3a3d45"/><rect x="378" y="40" width="9" height="212" rx="2" fill="#4a4e57"/>
  <rect x="396" y="246" width="128" height="7" rx="2" fill="#2b2b33"/>
  <path d="M58 236 L58 170 Q58 150 78 150 L120 150 L120 236 Z" fill="#3a3d45"/>
  <path d="M110 236 L110 176 Q110 168 118 168 L360 168 Q372 168 372 180 L372 236 Z" fill="#f08229"/>
  <rect x="110" y="196" width="262" height="8" fill="#e5701a"/>
  <path d="M168 168 L176 62 M330 168 L322 62" stroke="#2b2b33" stroke-width="8" stroke-linecap="round" fill="none"/>
  <rect x="160" y="52" width="178" height="12" rx="4" fill="#2b2b33"/>
  <path d="M190 64 L190 70 M220 64 L220 70 M250 64 L250 70 M280 64 L280 70 M310 64 L310 70" stroke="#2b2b33" stroke-width="3"/>
  <circle class="wah-tx-beacon-glow" cx="250" cy="44" r="22" fill="#ffb347"/>
  <path d="M240 52 Q240 34 250 34 Q260 34 260 52 Z" fill="#ffae3a"/>
  <rect x="196" y="128" width="40" height="40" rx="8" fill="#f2722a"/><rect x="196" y="140" width="40" height="5" fill="#f4f1e6"/>
  <circle cx="218" cy="112" r="13" fill="#b07a58"/><path d="M203 110 Q203 94 218 94 Q233 94 233 110 Z" fill="#f6c42c"/><rect x="200" y="108" width="36" height="4" rx="2" fill="#f6c42c"/>
  <path d="M236 150 L300 150 L310 168 L236 168 Z" fill="#2b2b33"/>
  <g class="wah-tx-wheel"><circle cx="150" cy="240" r="34" fill="#26262b"/><circle cx="150" cy="240" r="14" fill="#9aa0a6"/><rect x="146" y="210" width="8" height="12" fill="#3d3d44"/><rect x="146" y="258" width="8" height="12" fill="#3d3d44"/></g>
  <g class="wah-tx-wheel"><circle cx="330" cy="236" r="38" fill="#26262b"/><circle cx="330" cy="236" r="16" fill="#9aa0a6"/><rect x="326" y="202" width="8" height="12" fill="#3d3d44"/><rect x="326" y="258" width="8" height="12" fill="#3d3d44"/></g>
  <ellipse cx="300" cy="282" rx="300" ry="9" fill="rgba(43,43,51,0.18)"/>
</svg>`;
}

function beepBeep(app) {
  app?.sound?.custom((ac, out) => {
    const t0 = ac.currentTime + 0.02;
    [0, 0.22].forEach((d) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = 1150;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.07, t0 + d + 0.01);
      g.gain.setValueAtTime(0.07, t0 + d + 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.14);
      o.connect(g).connect(out); o.start(t0 + d); o.stop(t0 + d + 0.16);
    });
  });
}

export async function cover(t) {
  const { gsap, layer } = t;
  root?.remove();
  root = document.createElement('div');
  root.className = 'wah-tx';
  const vw = window.innerWidth, vh = window.innerHeight;
  const n = vh > vw ? 7 : 8;
  let html = '<div class="wah-tx-ground"><div class="wah-tx-grid"></div></div>';
  for (let i = 0; i < n; i++) {
    const kind = i % 3 === 1 ? 'keep' : 'caution';
    const text = TAPE_TEXT[kind].repeat(4);
    const split = 22 + ((i * 37) % 56);
    html += `<div class="wah-tx-tape wah-tx-tape--${kind}" data-i="${i}" style="--split:${split}%"><div class="wah-tx-half wah-tx-l"><span>${text}</span></div><div class="wah-tx-half wah-tx-r"><span>${text}</span></div></div>`;
  }
  html += forklift(t.toTitle);
  root.innerHTML = html;
  layer.appendChild(root);

  const tapes = [...root.querySelectorAll('.wah-tx-tape')];
  const ground = root.querySelector('.wah-tx-ground');
  const fl = root.querySelector('.wah-tx-forklift');
  tapes.forEach((el, i) => {
    gsap.set(el, { top: `${((i + 0.5) / n) * 100}%`, xPercent: -50, yPercent: -50, rotation: ANGLES[i % ANGLES.length], x: (i % 2 ? 1 : -1) * vw * 1.25 });
  });
  const fw = fl.getBoundingClientRect().width || Math.min(vw * 0.72, 760);
  gsap.set(fl, { x: -fw - 40 });

  const tl = gsap.timeline();
  tl.to(tapes, { x: 0, duration: 0.5, ease: 'power4.out', stagger: { each: 0.045, from: 'random' } }, 0);
  tl.fromTo(tapes, { rotation: (i) => ANGLES[i % ANGLES.length] * 1.6 }, { rotation: (i) => ANGLES[i % ANGLES.length], duration: 0.7, ease: 'elastic.out(1, 0.45)', stagger: { each: 0.045, from: 'random' } }, 0.05);
  tl.fromTo(ground, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.42, ease: 'power2.inOut' }, 0.24);
  tl.to(fl, { x: (vw - fw) / 2, duration: 0.62, ease: 'power3.out', onStart: () => beepBeep(t.app) }, 0.3);
  await tl;
}

export async function reveal(t) {
  const { gsap } = t;
  if (!root) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const lefts = [...root.querySelectorAll('.wah-tx-l')];
  const rights = [...root.querySelectorAll('.wah-tx-r')];
  const ground = root.querySelector('.wah-tx-ground');
  const fl = root.querySelector('.wah-tx-forklift');
  const tl = gsap.timeline();
  tl.to(fl, { x: vw + 60, duration: 0.55, ease: 'power2.in' }, 0);
  tl.to(ground, { clipPath: 'inset(100% 0 0% 0)', duration: 0.5, ease: 'power3.inOut' }, 0.12);
  tl.to(lefts, { rotation: (i) => 24 + (i % 3) * 9, y: vh * 0.95, duration: 0.72, ease: 'power2.in', stagger: { each: 0.03, from: 'random' } }, 0.05);
  tl.to(rights, { rotation: (i) => -(22 + (i % 4) * 8), y: vh * 0.95, duration: 0.72, ease: 'power2.in', stagger: { each: 0.03, from: 'random' } }, 0.08);
  await tl;
  root.remove();
  root = null;
}
