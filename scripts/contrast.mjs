// WCAG contrast check on solid panels: text colour vs the nearest opaque background, per page.
// node scripts/contrast.mjs [baseUrl]
import { chromium } from 'playwright-core';

const base = (process.argv[2] || 'http://localhost:5173').replace(/\/$/, '');
const routes = ['/', '/about/', '/work/cleaning-simulator-vr/', '/work/work-at-heights/', '/work/dafoor/', '/work/eco-rescue/', '/work/shadow-links/'];
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
await ctx.addInitScript(() => { try { sessionStorage.setItem('oj-spun', '1'); } catch {} });
let fails = 0;
for (const route of routes) {
  const page = await ctx.newPage();
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const res = await page.evaluate(() => {
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
    const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
    const bgOf = (el) => {
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0.85) return c;
        if (getComputedStyle(n).backgroundImage !== 'none') return null; // gradients/images: can't judge
      }
      return null;
    };
    const sel = 'main .sheet p, main .sheet li, main .sheet h2, main .sheet h3, main .sheet h4, main .sheet td, main .sheet th, main .sheet figcaption, main .fact dt, main .fact dd, main .toc a, main .btn, main .case-role-text, main .reel-card p, main .reel-card h2, main .chips li, main .card-body, main .card-title, main .callout-body p, main .decision p';
    const out = []; const seen = new Set();
    for (const el of document.querySelectorAll(sel)) {
      if (!el.textContent.trim() || el.closest('[hidden], .demo-stage') || getComputedStyle(el).visibility === 'hidden') continue;
      const fg = parse(getComputedStyle(el).color); const bg = bgOf(el);
      if (!fg || !bg || fg.a < 0.5) continue;
      const r = ratio(fg, bg);
      const size = parseFloat(getComputedStyle(el).fontSize); const bold = +getComputedStyle(el).fontWeight >= 700;
      const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      if (r < need) {
        const key = `${el.tagName}.${el.className}|${getComputedStyle(el).color}|${JSON.stringify(bg)}`;
        if (seen.has(key)) continue; seen.add(key);
        out.push(`${r.toFixed(2)} < ${need}  <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 40)}"`);
      }
    }
    return out;
  });
  console.log(`${res.length ? '✗' : '✓'} ${route}${res.length ? '\n   ' + res.slice(0, 12).join('\n   ') : ''}`);
  fails += res.length;
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} low-contrast text style(s)` : '\nAll text on solid panels meets WCAG AA');
