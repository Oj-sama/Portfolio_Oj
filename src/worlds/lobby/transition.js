// Lobby cinematic: five bands in the five worlds' colours fold down over the page, then lift away.
const COLORS = ['#0b62d4', '#f08229', '#6f52f8', '#c0643a', '#0b0d10'];
let el;

export async function cover(t) {
  el = document.createElement('div');
  el.className = 'tx-lobby';
  el.innerHTML = COLORS.map((c, i) => `<i style="background:${c};left:${i * 20}%"></i>`).join('') +
    `<p class="tx-lobby-title">${(t.toTitle || 'Oussama Jebri').replace(/</g, '&lt;')}</p>`;
  t.layer.appendChild(el);
  const bands = el.querySelectorAll('i');
  const title = el.querySelector('.tx-lobby-title');
  const tl = t.gsap.timeline();
  tl.fromTo(bands, { yPercent: -101 }, { yPercent: 0, duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.06, from: 'center' } });
  tl.fromTo(title, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, '-=0.25');
  await tl;
}

export async function reveal(t) {
  const bands = el.querySelectorAll('i');
  const title = el.querySelector('.tx-lobby-title');
  const tl = t.gsap.timeline();
  tl.to(title, { autoAlpha: 0, y: -16, duration: 0.22, ease: 'power2.in' });
  tl.to(bands, { yPercent: 101, duration: 0.6, ease: 'power3.inOut', stagger: { each: 0.06, from: 'edges' } }, '-=0.05');
  await tl;
  el.remove();
}
