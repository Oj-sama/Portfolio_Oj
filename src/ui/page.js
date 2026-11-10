// Mounts everything a page needs, and tears it down again before an in-page navigation.
import { mountReveals } from './reveal.js';
import { mountReel } from './reel.js';
import { mountCompare, mountLightbox, mountToc, mountCopy, mountCharts, mountVideos } from './widgets.js';
import { demos } from '../demos/registry.js';
import { worlds } from '../worlds/registry.js';

export function mountPage(app, { initial }) {
  const root = document.getElementById('main');
  const html = document.documentElement;
  const offs = [];
  const add = (f) => { if (typeof f === 'function') offs.push(f); };

  add(mountReel(app, root, { initial }));
  add(mountReveals(app, root, { initial }));
  add(mountCompare(root));
  add(mountLightbox(root));
  add(mountToc(root));
  add(mountCopy(document.body));
  add(mountCharts(root));
  add(mountVideos(root, app));

  // Demos load when they come near the viewport.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const box = e.target;
      const load = demos[box.dataset.demo];
      if (!load) continue;
      load().then((m) => {
        if (!box.isConnected) return;
        const stage = box.querySelector('[data-demo-stage]');
        const off = m.mount(stage, app, box);
        box.classList.add('is-ready');
        add(off);
      }).catch((err) => console.error('[demo]', box.dataset.demo, err));
    }
  }, { rootMargin: '600px 0px' });
  root.querySelectorAll('[data-demo]').forEach((d) => io.observe(d));
  add(() => io.disconnect());

  // World-specific extras for case pages (HUD, cursor, scroll effects).
  const world = html.dataset.world;
  let worldOff = null, dead = false;
  if (worlds[world]) {
    worlds[world].page().then((m) => {
      if (dead) return;
      worldOff = m.mount?.(app, { root, initial, page: html.dataset.page });
    }).catch((err) => console.error('[world page]', world, err));
  }
  add(() => { dead = true; worldOff?.(); });

  // [ and ] roll to the previous / next project on case pages.
  if (html.dataset.page === 'case') {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = e.key === '[' ? root.querySelector('.pager-prev') : e.key === ']' ? root.querySelector('.pager-next') : null;
      if (a) { e.preventDefault(); a.click(); }
    };
    window.addEventListener('keydown', onKey);
    add(() => window.removeEventListener('keydown', onKey));
    root.querySelector('.pager-prev')?.setAttribute('title', 'Previous project  [');
    root.querySelector('.pager-next')?.setAttribute('title', 'Next project  ]');
  }

  // Nav state
  document.querySelectorAll('.chrome-nav a').forEach((a) => a.removeAttribute('aria-current'));
  const navKey = html.dataset.page === 'about' && location.pathname.includes('/about') ? 'about' : html.dataset.page === 'home' ? 'work' : null;
  if (navKey) document.querySelector(`.chrome-nav [data-nav="${navKey}"]`)?.setAttribute('aria-current', 'page');

  app.ScrollTrigger.refresh();
  return () => {
    offs.splice(0).reverse().forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    app.ScrollTrigger.getAll().forEach((s) => s.kill());
  };
}
