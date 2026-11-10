// Scroll-driven reveals shared by every world: split headings, fade-ups, count-ups,
// diagram drawing and chart growth. Worlds can add their own flavour in page.js.
export function mountReveals(app, root, { initial }) {
  const { gsap, ScrollTrigger, SplitText } = app;
  if (!app.motion.enabled) return () => {};
  const vh = window.innerHeight;
  // On a fresh load, anything already on screen stays put: no intro gate.
  const onScreen = (el) => initial && el.getBoundingClientRect().top < vh * 0.92;
  const splits = [];

  const ctx = gsap.context(() => {
    // Headings: words rise out of their lines.
    root.querySelectorAll('[data-split]').forEach((el) => {
      if (onScreen(el)) return;
      const split = SplitText.create(el, { type: 'lines,words', linesClass: 'split-line', wordsClass: 'split-word', aria: 'auto' });
      splits.push(split);
      const isHero = el.classList.contains('case-title') || el.classList.contains('about-title');
      gsap.from(split.words, {
        yPercent: 115, rotate: isHero ? 4 : 2, duration: isHero ? 1.1 : 0.9, ease: 'power4.out', stagger: isHero ? 0.06 : 0.03,
        delay: !initial && isHero ? 0.45 : 0,
        onComplete: () => split.revert(),
        scrollTrigger: isHero && !initial ? undefined : { trigger: el, start: 'top 88%', once: true },
      });
    });

    // Blocks fade up in batches as they enter.
    const targets = [...root.querySelectorAll('.case-pitch, .case-role, .case-hero-media, .facts-grid, .toc, .block-goal, .block-intro, .constraints, .block-body > *, .breather-kicker, .breather-cite, .reel-intro .eyebrow, .home-about .lead, .skill, .contact-line, .case-next, .about-lede, .about-grid > *, .plain-list li')]
      .filter((el) => !onScreen(el));
    if (targets.length) gsap.set(targets, { autoAlpha: 0, y: 38 });
    ScrollTrigger.batch(targets, {
      start: 'top 92%', once: true,
      onEnter: (els) => {
        // After a long jump (TOC, anchors) a batch can be huge: show off-screen ones at once, stagger only what's visible.
        const vh = window.innerHeight;
        const vis = els.filter((e) => { const b = e.getBoundingClientRect(); return b.bottom > 0 && b.top < vh; });
        const rest = els.filter((e) => !vis.includes(e));
        if (rest.length) gsap.set(rest, { autoAlpha: 1, y: 0, clearProps: 'transform' });
        if (vis.length) gsap.to(vis, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: Math.min(0.07, 0.4 / Math.max(1, vis.length)), overwrite: true, clearProps: 'transform' });
      },
    });

    // Stats count up.
    root.querySelectorAll('.stat-value[data-count]').forEach((el) => {
      const text = el.textContent;
      const nums = text.match(/\d[\d,]*(\.\d+)?/g);
      if (!nums || nums.length !== 1) return;
      const raw = nums[0];
      const target = parseFloat(raw.replace(/,/g, ''));
      if (!target) return;
      const dec = (raw.split('.')[1] || '').length;
      const [pre, post] = text.split(raw);
      const obj = { v: 0 };
      const render = () => { el.textContent = pre + obj.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + post; };
      if (onScreen(el)) return;
      render();
      gsap.to(obj, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: render, onComplete: () => { el.textContent = text; }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // Diagrams draw themselves: nodes pop in order, edges trace.
    root.querySelectorAll('.diagram svg').forEach((svg) => {
      const parts = [...svg.querySelectorAll('.dg-node, .dg-edge')].sort((a, b) => a.dataset.order - b.dataset.order);
      if (!parts.length) return;
      const tl = gsap.timeline({ paused: true });
      parts.forEach((p, i) => {
        const at = i * 0.07;
        if (p.classList.contains('dg-node')) tl.from(p, { opacity: 0, scale: 0.85, duration: 0.5, ease: 'back.out(2)' }, at);
        else {
          const path = p.querySelector('path');
          if (!p.classList.contains('dg-edge--dashed')) tl.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, at);
          tl.from(p, { opacity: 0, duration: 0.35 }, at);
        }
      });
      ScrollTrigger.create({ trigger: svg, start: 'top 85%', once: true, onEnter: () => tl.play() });
    });

    // Charts: lines trace, bars grow.
    root.querySelectorAll('.chart--line .ch-line').forEach((path) => {
      gsap.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset', scrollTrigger: { trigger: path.closest('svg'), start: 'top 85%', once: true } });
    });
    root.querySelectorAll('.bars').forEach((bars) => {
      gsap.from(bars.querySelectorAll('.bar-fill'), { scaleX: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: bars, start: 'top 88%', once: true } });
    });
  }, root);

  return () => { ctx.revert(); splits.forEach((s) => s.revert()); };
}
