// In-page navigation with world cinematics. Every page is still a real URL with full HTML,
// so direct visits, refreshes and no-JS all work; this only makes moving between them seamless.
import { worlds } from '../worlds/registry.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const fadeTx = {
  async cover(t) { await t.gsap.to('#main, .site-footer', { autoAlpha: 0, duration: 0.18 }); },
  async reveal(t) { await t.gsap.fromTo('#main, .site-footer', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }); },
};

export class Router {
  constructor(app) {
    this.app = app;
    this.cache = new Map();
    this.busy = false;
    this.shown = location.pathname;
    this.base = document.documentElement.dataset.base || '/';
    history.scrollRestoration = 'manual';
    history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, '');
    document.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('popstate', (e) => this.go('__pop__', { push: false, scroll: e.state?.scroll ?? 0 }));
    const prefetch = (e) => {
      const a = e.target.closest?.('a[href]');
      const url = a && this.internal(a);
      if (url) { this.fetch(url.href).catch(() => {}); if (a.dataset.worldTarget) this.app.stage?.prepare(a.dataset.worldTarget); }
    };
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('focusin', prefetch);
    let saveT;
    window.addEventListener('scroll', () => { clearTimeout(saveT); saveT = setTimeout(() => history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, ''), 120); }, { passive: true });
  }

  internal(a) {
    if (a.target && a.target !== '_self') return null;
    if (a.hasAttribute('download') || a.hasAttribute('data-no-router')) return null;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(this.base)) return null;
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !url.pathname.endsWith('.html')) return null;
    return url;
  }

  onClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a) return;
    const url = this.internal(a);
    if (!url) return;
    e.preventDefault();
    if (this.busy) { this.pending = [url.href, { trigger: a }]; return; }
    if (url.pathname === location.pathname) {
      if (url.hash) this.scrollToHash(url.hash, true);
      else this.app.scrollTo(0);
      return;
    }
    this.go(url.href, { trigger: a });
  }

  scrollToHash(hash, push) {
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    if (push) history.pushState({ scroll: window.scrollY }, '', hash);
    this.app.scrollTo(el);
  }

  fetch(url) {
    const key = url.split('#')[0];
    if (!this.cache.has(key)) {
      this.cache.set(key, fetch(key, { credentials: 'same-origin' }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      }).catch((e) => { this.cache.delete(key); throw e; }));
    }
    return this.cache.get(key).then((html) => new DOMParser().parseFromString(html, 'text/html'));
  }

  async loadTransition(world) {
    try { return await worlds[world].transition(); } catch { return fadeTx; }
  }

  async go(href, { push = true, scroll = 0, trigger } = {}) {
    // A click or Back press during a transition is queued (latest wins) and runs right after it.
    if (this.busy) { this.pending = [href, { push, scroll, trigger }]; return; }
    if (href === '__pop__') href = location.href; // Back/Forward: go wherever the URL bar is now
    const url = new URL(href, location.href);
    if (url.pathname === this.shown) return;
    this.busy = true;
    const app = this.app;
    const html = document.documentElement;
    let doc;
    try { doc = await this.fetch(url.href); } catch { location.href = url.href; return; }
    const to = doc.documentElement.dataset.world;
    const from = html.dataset.world;
    const toPage = doc.documentElement.dataset.page;
    const toTitle = (doc.getElementById('main')?.dataset.title || doc.querySelector('.case-title, .about-title')?.textContent || '').trim();
    const project = app.site.projects.find((p) => url.pathname.endsWith(p.url));
    const reduced = !app.motion.enabled;
    const tx = reduced ? fadeTx : await this.loadTransition(to);
    const layer = document.getElementById('transition-layer');
    const t = { app, gsap: app.gsap, layer, from, to, toPage, toTitle, project, reduced, trigger, stage: app.stage };
    layer.classList.add('is-active');
    app.sound.play('whoosh');
    if (push) history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, '');
    const prep = app.stage?.prepare(to);
    try { await tx.cover(t); } catch (e) { console.error('[router] cover failed', e); }
    await Promise.race([prep, wait(4000)]);

    // ---- swap, hidden under the cover ----
    app.unmountPage();
    const next = doc.getElementById('main');
    document.getElementById('main').replaceWith(document.adoptNode(next));
    document.title = doc.title;
    for (const sel of ['meta[name="description"]', 'meta[name="theme-color"]', 'meta[property="og:title"]', 'meta[property="og:description"]']) {
      const n = doc.querySelector(sel), o = document.querySelector(sel);
      if (n && o) o.setAttribute('content', n.getAttribute('content'));
    }
    html.dataset.page = toPage;
    html.dataset.world = to;
    if (push) history.pushState({ scroll: 0 }, '', url.href);
    this.shown = url.pathname;
    app.scrollTo(push ? 0 : scroll, { immediate: true });
    await app.stage?.setWorld(to, { mode: 'instant' });
    app.mountPage({ initial: false });
    if (url.hash) requestAnimationFrame(() => this.scrollToHash(url.hash, false));
    await frame();

    try { await tx.reveal(t); } catch (e) { console.error('[router] reveal failed', e); }
    layer.classList.remove('is-active');
    layer.replaceChildren();
    document.getElementById('main')?.focus({ preventScroll: true });
    const announcer = document.getElementById('announcer');
    if (announcer) announcer.textContent = doc.title;
    this.busy = false;
    if (this.pending) { const [h, o] = this.pending; this.pending = null; this.go(h, o); }
  }
}
