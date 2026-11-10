// Default page-change cinematic: a coloured panel sweeps in, the page swaps underneath, it sweeps out.
// t = { layer, gsap, from, to, toTitle, reduced }
export function makePanelTransition({ colors = ['#111', '#333'], label = true } = {}) {
  let el;
  return {
    async cover(t) {
      const { gsap, layer } = t;
      el = document.createElement('div');
      el.className = 'tx-panel';
      el.innerHTML = colors.map((c, i) => `<div class="tx-panel-band" style="background:${c};z-index:${i}"></div>`).join('') + (label && t.toTitle ? `<p class="tx-panel-title">${t.toTitle}</p>` : '');
      layer.appendChild(el);
      const bands = el.querySelectorAll('.tx-panel-band');
      const title = el.querySelector('.tx-panel-title');
      const tl = gsap.timeline();
      tl.fromTo(bands, { yPercent: 101 }, { yPercent: 0, duration: 0.55, ease: 'power3.inOut', stagger: 0.08 });
      if (title) tl.fromTo(title, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, '-=0.2');
      await tl;
    },
    async reveal(t) {
      const { gsap } = t;
      const bands = [...el.querySelectorAll('.tx-panel-band')].reverse();
      const title = el.querySelector('.tx-panel-title');
      const tl = gsap.timeline();
      if (title) tl.to(title, { autoAlpha: 0, y: -20, duration: 0.25, ease: 'power2.in' });
      tl.to(bands, { yPercent: -101, duration: 0.6, ease: 'power3.inOut', stagger: 0.07 }, title ? '-=0.05' : 0);
      await tl;
      el.remove();
    },
  };
}
