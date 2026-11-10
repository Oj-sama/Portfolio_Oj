// Page templates. Used by the dev server (rendered per request) and by the build
// (written to dist/ as static HTML). Every page is complete, readable HTML without JS.
import { person, home, about } from './content/site.js';
import { loadProjects } from './content/index.js';
import { renderSection, figure } from './blocks.js';
import { mediaInfo } from './media.js';
import { esc, plain, cx, pad2, resetIds, withBase } from './util.js';

let projects = [];

export async function routes() {
  projects = await loadProjects();
  return ['/', '/about/', '/credits/', ...projects.map((p) => `/work/${p.slug}/`)];
}

export function matchRoute(path) {
  if (path === '/' || path === '/index.html') return { type: 'home' };
  if (path === '/about/') return { type: 'about' };
  if (path === '/credits/') return { type: 'credits' };
  const m = path.match(/^\/work\/([a-z0-9-]+)\/$/);
  if (m && projects.some((p) => p.slug === m[1])) return { type: 'case', slug: m[1] };
  if (path === '/404.html') return { type: '404' };
  return null;
}

const THEME_COLOR = {
  'cleaning-simulator-vr': '#0B63D6',
  'work-at-heights': '#F8F1E6',
  dafoor: '#7354FD',
  'eco-rescue': '#1E1A16',
  'shadow-links': '#05080A',
  lobby: '#0E0F13',
};

function rebase(html, base) {
  if (base === '/') return html;
  const seg = base.replace(/^\/|\/$/g, '');
  return html.replace(new RegExp(`(href|src|action)="/(?!${seg}/)(?!/)`, 'g'), `$1="${base}`);
}

function siteData() {
  return {
    projects: projects.map((p, i) => ({
      slug: p.slug, title: p.title, url: `/work/${p.slug}/`, index: i, pitch: p.pitch, short: p.short || p.title,
    })),
    email: person.email,
  };
}

function layout({ title, description, world, page, body, assets, base, preload = '' }) {
  const css = (assets.css || []).map((h) => `<link rel="stylesheet" href="${h}">`).join('\n');
  const mods = (assets.preload || []).map((h) => `<link rel="modulepreload" href="${h}">`).join('\n');
  return `<!doctype html>
<html lang="en" class="no-js" data-world="${world}" data-page="${page}" data-base="${base}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${THEME_COLOR[world] || '#0E0F13'}">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>(function(){var d=document.documentElement;d.classList.remove('no-js');d.classList.add('js');try{if(localStorage.getItem('oj-motion')==='off'||(!localStorage.getItem('oj-motion')&&matchMedia('(prefers-reduced-motion: reduce)').matches))d.dataset.motion='off';}catch(e){}})();</script>
${css}
${mods}
${preload}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="stage" aria-hidden="true"><canvas class="stage-canvas" id="stage-canvas"></canvas><div class="stage-fallback"></div></div>
<div class="world-fx" id="world-fx" aria-hidden="true"></div>
${chrome()}
${body}
${footer()}
<div class="hud" id="hud" aria-hidden="true"></div>
<div class="transition-layer" id="transition-layer" aria-hidden="true"></div>
<div class="sr-only" id="announcer" aria-live="polite"></div>
<script type="application/json" id="site-data">${JSON.stringify(siteData()).replace(/</g, '\\u003c')}</script>
<script type="module" src="${assets.js}"></script>
</body>
</html>`;
}

function chrome() {
  return `<header class="chrome" id="chrome">
  <a class="brand" href="/" aria-label="${esc(person.name)}, home">
    <span class="brand-mark" aria-hidden="true"><span>O</span><span>J</span></span>
    <span class="brand-text"><span class="brand-name">${esc(person.name)}</span><span class="brand-title">${esc(person.title)}</span></span>
  </a>
  <nav class="chrome-nav" aria-label="Main">
    <a href="/#work" data-nav="work">Work</a>
    <a href="/about/" data-nav="about">About</a>
    <a href="mailto:${person.email}" class="chrome-email" data-nav="email">Email</a>
    ${person.cv ? `<a href="/${person.cv}" data-nav="cv" data-cv data-no-router>CV</a>` : ''}
  </nav>
  <div class="chrome-tools">
    <button class="tool" type="button" data-tool="sound" aria-pressed="false" title="Sound effects">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="tool-ico-on" d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="tool-ico-off" d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/></svg>
      <span class="sr-only">Sound</span>
    </button>
    <button class="tool" type="button" data-tool="motion" aria-pressed="true" title="Animations">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="tool-ico-on" d="M8 5v14M16 5v14"/><path class="tool-ico-off" d="M7 5l12 7-12 7z"/></svg>
      <span class="sr-only">Pause animations</span>
    </button>
  </div>
</header>`;
}

function footer() {
  const links = person.links.map((l) => `<a href="${esc(l.href)}" rel="me noopener" target="_blank">${esc(l.label)}</a>`).join('');
  return `<footer class="site-footer">
  <div class="footer-inner">
    <p class="footer-cta">Want to talk design? <a href="mailto:${person.email}" class="footer-email">${person.email}</a></p>
    <p class="footer-meta"><span>© ${esc(person.name)}</span>${links}<a href="/credits/">Credits</a><span>Last updated ${esc(person.updated)}</span></p>
  </div>
</footer>`;
}

// ---------- pages ----------

function homePage(ctx) {
  const items = projects.map((p, i) => `<li class="reel-item" data-target="${p.slug}" data-font="${p.slug}" data-index="${i}" style="--i:${i}">
      <a class="reel-link" href="/work/${p.slug}/" data-world-target="${p.slug}">
        <span class="reel-num">${pad2(i + 1)}</span>
        <span class="reel-title">${esc(p.title)}</span>
      </a>
    </li>`).join('\n');
  const cards = projects.map((p, i) => `<article class="reel-card" data-world="${p.slug}" data-index="${i}" aria-labelledby="rc-${p.slug}">
      <p class="reel-card-kicker">${p.card.kicker}</p>
      <h2 class="reel-card-title" id="rc-${p.slug}"><a href="/work/${p.slug}/" data-world-target="${p.slug}">${esc(p.title)}</a></h2>
      <p class="reel-card-pitch">${p.pitch}</p>
      <ul class="reel-card-tags">${p.card.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
      <a class="btn btn--enter" href="/work/${p.slug}/" data-world-target="${p.slug}"><span>Enter the world</span><span class="btn-arrow" aria-hidden="true">→</span></a>
    </article>`).join('\n');

  const skills = about.skills.slice(0, 6).map((s) => `<li class="skill"><h3>${s.title}</h3><p>${s.text}</p></li>`).join('');
  return `<main id="main" class="page page--home" tabindex="-1" data-title="Five worlds">
  <section class="reel" id="work" aria-labelledby="reel-h" style="--count:${projects.length}">
    <div class="reel-sticky">
      <div class="reel-intro">
        <p class="eyebrow">${home.eyebrow}</p>
        <h1 class="sr-only" id="reel-h">${esc(person.name)}, ${esc(person.title.toLowerCase())}</h1>
        <ul class="reel-points">${home.points.map((p) => `<li>${p}</li>`).join('')}</ul>
      </div>
      <div class="reel-machine">
        <ol class="reel-drum" aria-label="Projects">${items}</ol>
      </div>
      <div class="reel-cards">${cards}</div>
      <div class="reel-ui">
        <p class="reel-count" aria-hidden="true"><span class="reel-count-now">01</span><span class="reel-count-sep">/</span><span>${pad2(projects.length)}</span></p>
        <button class="reel-roll" type="button" aria-label="Roll to a random world"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="15.5" cy="8.5" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4"/></svg><span>Roll</span></button>
        <p class="reel-hint" aria-hidden="true"><span class="reel-hint-icon"></span>${home.hint}</p>
      </div>
    </div>
    <div class="reel-steps" aria-hidden="true">${projects.map((p, i) => `<div class="reel-step" data-step="${i}"></div>`).join('')}</div>
  </section>
  <section class="home-about" id="about-me" aria-labelledby="ha-h">
    <div class="sheet">
      <div class="home-about-grid">
        <div>
          <img class="home-about-photo" src="${withBase(ctx.base, 'media/about/oussama-jebri-avatar-320.webp')}" srcset="${withBase(ctx.base, 'media/about/oussama-jebri-avatar-320.webp')} 320w, ${withBase(ctx.base, 'media/about/oussama-jebri-avatar-640.webp')} 640w" sizes="112px" width="320" height="320" alt="Oussama Jebri" loading="lazy" decoding="async">
          <p class="block-kicker">About</p>
          <h2 class="block-title" id="ha-h" data-split>One designer, five very different worlds.</h2>
          <p class="lead">${about.lede}</p>
          <p><a class="btn btn--ghost" href="/about/"><span>More about me</span><span class="btn-arrow" aria-hidden="true">→</span></a></p>
        </div>
        <ul class="skills">${skills}</ul>
      </div>
    </div>
  </section>
  ${contactBlock()}
</main>`;
}

function contactBlock() {
  return `<section class="contact" id="contact" aria-labelledby="contact-h">
    <div class="contact-inner">
      <p class="block-kicker">Contact</p>
      <h2 class="contact-title" id="contact-h" data-split>Let’s make something players remember.</h2>
      <p class="contact-line"><a class="contact-email" href="mailto:${person.email}">${person.email}</a>
      <button class="btn btn--ghost btn--small" type="button" data-copy="${person.email}"><span>Copy email</span></button></p>
      <p class="contact-actions">${person.cv ? `<a class="btn" href="/${person.cv}" data-cv data-no-router><span>View my CV</span></a>` : ''}${person.links.map((l) => `<a class="btn btn--ghost" href="${esc(l.href)}" target="_blank" rel="me noopener"><span>${esc(l.label)}</span><span class="btn-arrow" aria-hidden="true">↗</span></a>`).join('')}</p>
    </div>
  </section>`;
}

function casePage(p, ctx) {
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const facts = p.facts.map(([k, v]) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const toc = p.sections.filter((s) => s.toc !== false && s.kind !== 'breather').map((s) => `<li><a href="#${s.id}" data-toc="${s.id}"><span class="toc-dot" aria-hidden="true"></span><span>${s.toc || plain(s.title)}</span></a></li>`).join('');
  const stats = p.stats ? `<section class="case-stats" aria-label="Key numbers"><ul class="stats stats--hero">${p.stats.map((s) => `<li class="stat"><span class="stat-value" data-count>${esc(s.value)}</span><span class="stat-label">${s.label}</span></li>`).join('')}</ul></section>` : '';
  const heroFig = p.hero ? figure({ ...p.hero, eager: true, size: 'hero', sizes: '(min-width: 1100px) 58vw, 100vw', zoom: false, cls: 'case-hero-figure' }, ctx) : '';
  return `<main id="main" class="page page--case" tabindex="-1" data-slug="${p.slug}">
  <nav class="pager" aria-label="Projects">
    <a class="pager-btn pager-prev" href="/work/${prev.slug}/" data-world-target="${prev.slug}" aria-label="Previous project: ${esc(prev.title)}"><span aria-hidden="true">←</span></a>
    <span class="pager-count"><span class="pager-now">${pad2(i + 1)}</span>/${pad2(projects.length)}</span>
    <a class="pager-btn pager-next" href="/work/${next.slug}/" data-world-target="${next.slug}" aria-label="Next project: ${esc(next.title)}"><span aria-hidden="true">→</span></a>
  </nav>
  <header class="case-hero" data-section="top">
    <div class="case-hero-text">
      <p class="case-kicker"><span class="case-num">${pad2(i + 1)}</span><span class="case-kicker-text">${p.kicker}</span>${p.status ? `<span class="status-chip status-chip--${p.statusTone || 'live'}">${p.status}</span>` : ''}</p>
      <h1 class="case-title" data-split>${esc(p.title)}</h1>
      <p class="case-pitch">${p.pitch}</p>
    </div>
    ${heroFig ? `<div class="case-hero-media">${heroFig}</div>` : ''}
    <div class="case-role">
      <p class="case-role-label">My role</p>
      <p class="case-role-text">${p.role}</p>
    </div>
  </header>
  <section class="facts" aria-label="Quick facts"><dl class="facts-grid">${facts}</dl></section>
  ${stats}
  <nav class="toc" aria-label="On this page"><p class="toc-label">On this page</p><ol>${toc}</ol></nav>
  ${p.sections.map((s) => renderSection(s, ctx)).join('\n')}
  <section class="case-end" aria-label="Next project">
    <a class="case-next" href="/work/${next.slug}/" data-world-target="${next.slug}">
      <span class="case-next-label">Roll to the next world</span>
      <span class="case-next-title" data-font="${next.slug}">${esc(next.title)}</span>
      <span class="case-next-pitch">${next.pitch}</span>
      <span class="case-next-arrow" aria-hidden="true">→</span>
    </a>
  </section>
</main>`;
}

function aboutPage(ctx) {
  const skills = about.skills.map((s) => `<li class="skill"><h3>${s.title}</h3><p>${s.text}</p><p class="skill-where">${s.where.map((w) => { const p = projects.find((x) => x.slug === w); return `<a href="/work/${w}/" data-world-target="${w}">${esc(p.title)}</a>`; }).join(' · ')}</p></li>`).join('');
  const src = (w) => withBase(ctx.base, `media/about/oussama-jebri-${w}.webp`);
  return `<main id="main" class="page page--about" tabindex="-1">
  <header class="about-hero about-hero--photo">
    <div class="about-hero-text">
      <p class="eyebrow">About</p>
      <h1 class="about-title" data-split>${esc(person.name)}</h1>
      <p class="about-lede">${about.lede}</p>
    </div>
    <figure class="about-photo"><img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w" sizes="(min-width: 900px) 380px, 80vw" width="1024" height="1536" alt="Portrait of Oussama Jebri" decoding="async" fetchpriority="high"></figure>
  </header>
  <section class="block"><div class="sheet">
    <div class="about-grid">
      <div class="about-bio">${about.bio.map((b) => `<p>${b}</p>`).join('')}</div>
      <aside class="about-side">
        <p class="block-kicker">Tools I build with</p>
        <ul class="chips">${about.tools.map((t) => `<li>${t}</li>`).join('')}</ul>
        <p class="block-kicker">Facts</p>
        <dl class="about-facts">${(about.facts || []).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <p class="block-kicker">Reach me</p>
        <p><a href="mailto:${person.email}">${person.email}</a></p>
        ${person.links.map((l) => `<p><a href="${esc(l.href)}" target="_blank" rel="me noopener">${esc(l.label)} ↗</a></p>`).join('')}
        ${person.cv ? `<p><a href="/${person.cv}" data-cv data-no-router>My CV</a></p>` : ''}
      </aside>
    </div>
  </div></section>
  <section class="block"><div class="sheet">
    <header class="block-head"><p class="block-kicker">What I design</p><h2 class="block-title" data-split>Where to look for what</h2></header>
    <ul class="skills skills--full">${skills}</ul>
  </div></section>
  <section class="block"><div class="sheet">
    <header class="block-head"><p class="block-kicker">The work</p><h2 class="block-title" data-split>Five projects, in one line each</h2></header>
    <ol class="plain-list">${projects.map((p, i) => `<li><a href="/work/${p.slug}/" data-world-target="${p.slug}"><span class="plain-num">${pad2(i + 1)}</span><strong>${esc(p.title)}</strong></a> <span>${p.card.kicker}.</span> ${p.pitch}</li>`).join('')}</ol>
  </div></section>
  ${contactBlock()}
</main>`;
}

function creditsPage() {
  return `<main id="main" class="page page--about" tabindex="-1">
  <header class="about-hero"><p class="eyebrow">Credits</p><h1 class="about-title" data-split>Credits</h1>
  <p class="about-lede">The games on this site were made with teammates, and this site uses other people’s work too. Here is who made what.</p></header>
  <section class="block"><div class="sheet credits">
    <h2>The games</h2>
    <ul>
      ${projects.map((p) => `<li><strong>${esc(p.title)}:</strong> ${p.creditsLine}</li>`).join('')}
    </ul>
    <h2>This website</h2>
    <p>Designed and built by ${esc(person.name)}. The animated worlds are decorative scenes drawn for this site, not footage from the games.</p>
    <h3>3D models</h3>
    <ul>
      <li>Construction workers: Quaternius, “Worker”, CC0 1.0 (via Poly Pizza).</li>
      <li>Deer, wolf, horse, stag and alpaca: Quaternius, CC0 1.0.</li>
      <li>Fox: model by PixelMannen (CC0 1.0); rigging and animation by tomkranis (CC BY 4.0); glTF conversion by AsoboStudio and scurest (CC BY 4.0). Source: Khronos glTF Sample Assets.</li>
      <li>Hooded survivors and the Killer: Kay Lousberg, KayKit Adventurers (Knight, Barbarian, Mage, Ranger, Rogue), CC0 1.0.</li>
      <li>Trophy: Kenney, Mini Arena, CC0 1.0.</li>
    </ul>
    <h3>Fonts</h3>
    <p>Fredoka, Cinzel, Poppins, DM Sans, JetBrains Mono, Big Shoulders Stencil, Special Elite, Bitter, Nunito and Space Grotesk (SIL Open Font License, via Fontsource). Digitalt by gluk (SIL Open Font License).</p>
    <h3>Code</h3>
    <p>three.js (MIT), GSAP (GreenSock standard license), Lenis (MIT), built with Vite.</p>
  </div></section>
</main>`;
}

function notFoundPage() {
  return `<main id="main" class="page page--about" tabindex="-1">
  <header class="about-hero"><p class="eyebrow">404</p><h1 class="about-title" data-split>Lost between worlds</h1>
  <p class="about-lede">This page doesn’t exist. <a href="/">Go back to the five worlds</a>.</p></header>
</main>`;
}

// ---------- entry ----------

export async function renderRoute(path, { base = '/', assets }) {
  projects = await loadProjects();
  resetIds();
  const route = matchRoute(path);
  if (!route) return null;
  const ctx = { base, slug: 'site' };
  let html;
  if (route.type === 'home') {
    html = layout({ title: home.title, description: home.description, world: projects[0].slug, page: 'home', body: homePage(ctx), assets, base });
  } else if (route.type === 'case') {
    const p = projects.find((x) => x.slug === route.slug);
    const pctx = { base, slug: p.slug };
    const hk = p.hero ? (p.hero.src.includes('/') ? p.hero.src : `${p.slug}/${p.hero.src}`) : null;
    const hero = hk ? `<link rel="preload" as="image" imagesrcset="${mediaInfo(hk).widths.map((w) => `${withBase(base, `media/${hk}-${w}.webp`)} ${w}w`).join(', ')}" imagesizes="(min-width: 1100px) 58vw, 100vw" fetchpriority="high">` : '';
    html = layout({ title: `${p.title} — ${person.name}, ${person.title}`, description: plain(`${p.pitch} ${p.role}`), world: p.slug, page: 'case', body: casePage(p, pctx), assets, base, preload: hero });
  } else if (route.type === 'about') {
    html = layout({ title: `About — ${person.name}, ${person.title}`, description: about.description, world: 'lobby', page: 'about', body: aboutPage(ctx), assets, base });
  } else if (route.type === 'credits') {
    html = layout({ title: `Credits — ${person.name}`, description: 'Credits for the games and for this website.', world: 'lobby', page: 'about', body: creditsPage(), assets, base });
  } else {
    html = layout({ title: `Not found — ${person.name}`, description: 'Page not found.', world: 'lobby', page: 'about', body: notFoundPage(), assets, base });
  }
  return rebase(html, base);
}
