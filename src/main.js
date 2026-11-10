// Fonts (self-hosted, only downloaded when a world uses them)
import '@fontsource-variable/dm-sans';
import '@fontsource/jetbrains-mono/400';
import '@fontsource/jetbrains-mono/600';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/fredoka';
import '@fontsource/cinzel/600';
import '@fontsource/cinzel/700';
import '@fontsource/poppins/400';
import '@fontsource/poppins/600';
import '@fontsource/poppins/700';
import '@fontsource/big-shoulders-stencil-display/800';
import '@fontsource/special-elite/400';
import '@fontsource-variable/bitter';
import '@fontsource-variable/nunito';
import './styles/index.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { Router } from './ui/router.js';
import { mountPage } from './ui/page.js';
import { createMotion, createSound } from './ui/prefs.js';
import { mountMotionPrompt } from './ui/motion-prompt.js';
import { mountCvViewer } from './ui/cv-viewer.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const html = document.documentElement;
const isMobile = matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
const motion = createMotion();
const sound = createSound();
const site = JSON.parse(document.getElementById('site-data')?.textContent || '{"projects":[]}');

const app = {
  gsap, ScrollTrigger, SplitText, motion, sound, site, isMobile,
  stage: null, router: null, lenis: null,
  get world() { return html.dataset.world; },
  get page() { return html.dataset.page; },
  hud: document.getElementById('hud'),
  /** Scroll to a y position or an element, smoothly when animations are on. */
  scrollTo(target, { immediate = false, duration = 1.1 } = {}) {
    if (app.lenis && !immediate) {
      app.lenis.scrollTo(target, { duration, offset: typeof target === 'number' ? 0 : -90 });
      return;
    }
    if (app.lenis && immediate) app.lenis.scrollTo(target, { immediate: true, force: true });
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: y, behavior: immediate || !motion.enabled ? 'instant' : 'smooth' });
  },
};
window.__app = app; // handy for debugging in the console

// ---------- smooth scrolling ----------
function startLenis() {
  if (app.lenis || !motion.enabled) return;
  app.lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
  app.lenis.on('scroll', (e) => {
    ScrollTrigger.update();
    app.stage?.setScroll(e.scroll, e.limit, e.velocity);
  });
}
function stopLenis() { app.lenis?.destroy(); app.lenis = null; }
gsap.ticker.add((t) => app.lenis?.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
window.addEventListener('scroll', () => {
  if (!app.lenis) app.stage?.setScroll(window.scrollY, document.documentElement.scrollHeight - window.innerHeight, 0);
}, { passive: true });

// ---------- the animated world (three.js loads after the page is usable) ----------
function startStage() {
  const canvas = document.getElementById('stage-canvas');
  import('./engine/stage.js').then(({ Stage }) => {
    const stage = new Stage({ canvas, fxRoot: document.getElementById('world-fx'), motion, isMobile });
    if (!stage.ok) return;
    app.stage = stage;
    stage.setScroll(window.scrollY, document.documentElement.scrollHeight - window.innerHeight, 0);
    stage.setWorld(html.dataset.world, { mode: 'instant' });
    stage.start();
    window.dispatchEvent(new CustomEvent('stage:ready'));
  }).catch((e) => console.warn('[stage] not available, using the CSS backdrop.', e));
}

// ---------- pages ----------
let unmount = null;
app.mountPage = (opts = {}) => { unmount = mountPage(app, opts); };
app.unmountPage = () => { unmount?.(); unmount = null; };
app.remount = () => { app.unmountPage(); app.mountPage({ initial: true }); };

// ---------- header tools ----------
function bindTools() {
  const mBtn = document.querySelector('[data-tool="motion"]');
  const sBtn = document.querySelector('[data-tool="sound"]');
  const syncM = () => {
    mBtn?.setAttribute('aria-pressed', String(motion.enabled));
    if (mBtn) { mBtn.title = motion.enabled ? 'Pause animations' : 'Play animations'; mBtn.querySelector('.sr-only').textContent = mBtn.title; }
  };
  const syncS = () => {
    sBtn?.setAttribute('aria-pressed', String(sound.enabled));
    if (sBtn) { sBtn.title = sound.enabled ? 'Mute sound effects' : 'Turn on sound effects'; sBtn.querySelector('.sr-only').textContent = sBtn.title; }
  };
  mBtn?.addEventListener('click', () => { motion.set(!motion.enabled); });
  sBtn?.addEventListener('click', () => { sound.set(!sound.enabled); syncS(); if (sound.enabled) sound.play('ding'); });
  motion.onChange((on) => {
    syncM();
    if (on) startLenis(); else stopLenis();
    app.stage?.requestFrame();
    app.remount();
  });
  syncM(); syncS();
}

// ---------- header hides while reading down, returns on the way up ----------
(() => {
  const el = document.getElementById('chrome');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > lastY + 6 && y > 180) el.classList.add('is-hidden');
    else if (y < lastY - 6 || y < 90) el.classList.remove('is-hidden');
    lastY = y;
  }, { passive: true });
})();

// ---------- boot ----------
startLenis();
startStage();
bindTools();
mountMotionPrompt(app);
mountCvViewer(app);
app.router = new Router(app);
app.mountPage({ initial: true });
if (location.hash) requestAnimationFrame(() => app.router.scrollToHash(location.hash, false));
document.fonts?.ready.then(() => ScrollTrigger.refresh());
