// Screenshots through the system's Edge (or Chrome) for visual checks.
// node scripts/shot.mjs <url> <outPrefix> [--w 1440] [--h 900] [--wait 2500] [--at 0,900,1800] [--mobile] [--full] [--reduced] [--eval "js"] [--click "selector"]
import { chromium } from 'playwright-core';

const argv = process.argv.slice(2);
const url = argv[0];
const out = argv[1] || 'shot';
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i > -1 ? argv[i + 1] : d; };
const flag = (k) => argv.includes(`--${k}`);
const mobile = flag('mobile');
const w = +opt('w', mobile ? 390 : 1440), h = +opt('h', mobile ? 844 : 900);
const wait = +opt('wait', 2500);
const at = opt('at', '0').split(',').map(Number);

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11'],
});
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: flag('reduced') ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
if (flag('nospin')) await page.addInitScript(() => { try { sessionStorage.setItem('oj-spun', '1'); } catch {} });
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(wait);
const click = opt('click');
if (click) { await page.click(click); await page.waitForTimeout(+opt('after', 2500)); }
const js = opt('eval');
if (js) { console.log('eval:', JSON.stringify(await page.evaluate(js))); }
let i = 0;
for (const y of at) {
  if (y) {
    await page.evaluate((yy) => (window.__app?.scrollTo ? window.__app.scrollTo(yy, { immediate: true }) : window.scrollTo(0, yy)), y);
    await page.waitForTimeout(+opt('settle', 1400));
  }
  const file = `${out}-${i++}.png`;
  await page.screenshot({ path: file, fullPage: flag('full') });
  console.log('saved', file);
}
const info = await page.evaluate(() => ({ world: document.documentElement.dataset.world, live: document.querySelector('.stage')?.classList.contains('is-live'), h: document.documentElement.scrollHeight, gl: !!window.__app?.stage }));
console.log('info', JSON.stringify(info));
console.log(logs.length ? logs.slice(0, 30).join('\n') : 'no console errors');
await browser.close();
