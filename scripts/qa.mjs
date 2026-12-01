// Site-wide checks: console errors, broken images, missing alt text, headings and internal links.
// node scripts/qa.mjs [baseUrl]   (default http://localhost:5173)
import { chromium } from 'playwright-core';

const base = (process.argv[2] || 'http://localhost:5173').replace(/\/$/, '');
const routes = ['/', '/about/', '/credits/', '/work/cleaning-simulator-vr/', '/work/work-at-heights/', '/work/dafoor/', '/work/eco-rescue/', '/work/shadow-links/'];
const modes = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'reduced', viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' },
];

const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true, args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const linkStatus = new Map();
let problems = 0;

for (const mode of modes) {
  const ctx = await browser.newContext({ viewport: mode.viewport, isMobile: mode.isMobile, hasTouch: mode.hasTouch, reducedMotion: mode.reducedMotion || 'no-preference' });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('oj-spun', '1'); } catch {} });
  for (const route of routes) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => {
      // Browsers cancel media range requests as a matter of course; only a real error counts.
      if (r.resourceType() === 'media' && /ERR_ABORTED/.test(r.failure()?.errorText || '')) return;
      if (!r.url().includes('favicon')) errors.push(`failed: ${r.url()} (${r.failure()?.errorText || ''})`);
    });
    await page.goto(base + route, { waitUntil: 'networkidle', timeout: 60000 });
    // scroll through so lazy images and demos load
    await page.evaluate(async () => {
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y < h; y += Math.round(innerHeight * 0.8)) { window.__app?.scrollTo ? window.__app.scrollTo(y, { immediate: true }) : scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    });
    await page.waitForTimeout(1200);
    const report = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('main img')];
      return {
        noAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
        broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
        h1: document.querySelectorAll('main h1').length,
        links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('/') && !h.startsWith('//')),
        overflowX: document.documentElement.scrollWidth > innerWidth + 1,
        contentError: !!document.querySelector('#error'),
      };
    });
    for (const l of report.links) if (!linkStatus.has(l.split('#')[0])) linkStatus.set(l.split('#')[0], null);
    const issues = [];
    if (errors.length) issues.push(`console: ${[...new Set(errors)].slice(0, 6).join(' | ')}`);
    if (report.noAlt.length) issues.push(`img without alt: ${report.noAlt.length}`);
    if (report.broken.length) issues.push(`broken images: ${report.broken.slice(0, 3).join(', ')}`);
    if (report.h1 !== 1) issues.push(`h1 count ${report.h1}`);
    if (report.overflowX) issues.push('page scrolls sideways');
    if (report.contentError) issues.push('content error section');
    console.log(`${issues.length ? '✗' : '✓'} ${mode.name.padEnd(8)} ${route}${issues.length ? '\n    ' + issues.join('\n    ') : ''}`);
    problems += issues.length;
    await page.close();
  }
  await ctx.close();
}

for (const href of linkStatus.keys()) {
  const url = href.startsWith('http') ? href : base + href;
  try { const r = await fetch(url, { method: 'GET' }); linkStatus.set(href, r.status); } catch { linkStatus.set(href, 'ERR'); }
}
const bad = [...linkStatus].filter(([, s]) => s !== 200);
console.log(bad.length ? `✗ links: ${bad.map(([h, s]) => `${h} ${s}`).join(', ')}` : `✓ ${linkStatus.size} internal links OK`);
problems += bad.length;
await browser.close();
console.log(problems ? `\n${problems} problem(s)` : '\nAll checks passed');
process.exit(problems ? 1 : 0);
