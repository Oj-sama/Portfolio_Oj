// Content blocks -> HTML. Content strings are trusted HTML written by us;
// anything that lands in an attribute is escaped.
import { esc, plain, cx, pad2 } from './util.js';
import { mediaImg, mediaUrl } from './media.js';
import { renderDiagram } from './diagram.js';
import { renderChart } from './chart.js';

const key = (src, ctx) => (src.includes('/') ? src : `${ctx.slug}/${src}`);

export function figure(f, ctx) {
  const sizes = f.sizes || ({ full: '100vw', wide: '(min-width: 1100px) 1100px, 100vw', half: '(min-width: 900px) 46vw, 100vw', narrow: '(min-width: 900px) 30vw, 70vw', phone: '(min-width: 900px) 22vw, 60vw' }[f.size] || '(min-width: 1100px) 760px, 100vw');
  const img = mediaImg(ctx.base, key(f.src, ctx), { alt: f.alt ?? '', sizes, eager: f.eager });
  return `<figure class="${cx('media', f.size && `media--${f.size}`, f.frame && 'media--framed', f.cls)}"${f.zoom === false ? '' : ' data-zoom'}>
  <div class="${cx('media-frame', f.frame && `frame--${f.frame}`)}">${img}</div>
  ${f.caption || f.credit ? `<figcaption>${f.caption || ''}${f.credit ? ` <span class="credit">${f.credit}</span>` : ''}</figcaption>` : ''}
</figure>`;
}

function cell(c, tag = 'td') {
  if (c && typeof c === 'object') {
    const style = c.heat != null ? ` style="--heat:${Math.abs(c.heat).toFixed(3)}"` : '';
    const cls = cx(c.heat != null && (c.heat < 0 ? 'heat-neg' : 'heat-pos'), c.heat != null && Math.abs(c.heat) >= 0.62 && 'heat-strong', c.cls, c.hl && 'is-hl');
    return `<${tag}${cls ? ` class="${cls}"` : ''}${style}${c.scope ? ` scope="${c.scope}"` : ''}>${c.v ?? ''}</${tag}>`;
  }
  return `<${tag}>${c ?? ''}</${tag}>`;
}

function table(b) {
  const head = b.head ? `<thead><tr>${b.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>` : '';
  const rows = b.rows.map((r) => `<tr${r.hl ? ' class="is-hl"' : ''}>${(r.cells || r).map((c, i) => (i === 0 && b.rowHead !== false ? cell(c && typeof c === 'object' ? { ...c, scope: 'row' } : { v: c, scope: 'row' }, 'th') : cell(c))).join('')}</tr>`).join('');
  return `<figure class="${cx('table', b.heat && 'table--heat', b.compact && 'table--compact', b.cls)}">
  ${b.caption ? `<figcaption class="table-title">${b.caption}</figcaption>` : ''}
  <div class="table-wrap" data-lenis-prevent tabindex="0"><table>${head}<tbody>${rows}</tbody></table></div>
  ${b.source ? `<p class="table-source">${b.source}</p>` : ''}
</figure>`;
}

const renderers = {
  p: (b) => `<p>${b.html}</p>`,
  lead: (b) => `<p class="lead">${b.html}</p>`,
  note: (b) => `<p class="note">${b.html}</p>`,
  h3: (b) => `<h3${b.id ? ` id="${esc(b.id)}"` : ''}>${b.html ?? esc(b.text)}</h3>`,
  html: (b) => b.html,
  list: (b) => {
    const tag = b.ordered ? 'ol' : 'ul';
    return `<${tag} class="${cx('list', b.cls)}">${b.items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
  },
  kv: (b) => `<dl class="kv">${b.items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`,
  contrib: (b) => {
    const item = (i) => `<li>${i.replace(/^(\S+)/, '<strong class="verb">$1</strong>')}</li>`;
    const groups = b.groups
      ? b.groups.map((g) => `<div class="contrib-group"><h3 class="contrib-group-title">${g.title}</h3><ul class="contrib">${g.items.map(item).join('')}</ul></div>`).join('')
      : `<ul class="contrib">${b.items.map(item).join('')}</ul>`;
    return `<div class="${cx('contribs', b.groups && 'contribs--grouped')}">${groups}</div>`;
  },
  others: (b) => `<aside class="others"><p class="others-title">${b.title || 'Built by others'}</p>${(Array.isArray(b.html) ? b.html : [b.html]).map((h) => `<p>${h}</p>`).join('')}</aside>`,
  pillars: (b) => `<ol class="pillars">${b.items.map((p, i) => `<li class="pillar"><span class="pillar-n">${pad2(i + 1)}</span><h4>${p.title}</h4>${p.html ? `<p>${p.html}</p>` : ''}</li>`).join('')}</ol>`,
  figure: (b, ctx) => figure(b, ctx),
  gallery: (b, ctx) => `<div class="${cx('gallery', `gallery--${b.cols || 3}`, b.cls)}">${b.items.map((f) => figure(f, ctx)).join('')}</div>`,
  compare: (b, ctx) => `<figure class="compare" data-compare>
  <div class="compare-stage">
    <div class="compare-after">${mediaImg(ctx.base, key(b.after.src, ctx), { alt: b.after.alt, sizes: '(min-width: 1100px) 900px, 100vw' })}<span class="compare-tag compare-tag--after">${b.after.label || 'After'}</span></div>
    <div class="compare-before">${mediaImg(ctx.base, key(b.before.src, ctx), { alt: b.before.alt, sizes: '(min-width: 1100px) 900px, 100vw' })}<span class="compare-tag compare-tag--before">${b.before.label || 'Before'}</span></div>
    <input class="compare-range" type="range" min="0" max="100" value="50" aria-label="Drag to compare before and after">
  </div>
  ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}
</figure>`,
  diagram: (b) => renderDiagram(b),
  chart: (b) => renderChart(b),
  table: (b) => table(b),
  callout: (b) => `<aside class="${cx('callout', `callout--${b.kind || 'note'}`)}"><p class="callout-label">${b.label || { decision: 'Decision', rejected: 'Rejected', feedback: 'Feedback', rule: 'Rule', planned: 'Planned', result: 'Result', note: 'Note', brief: 'Brief' }[b.kind || 'note']}</p><div class="callout-body">${(Array.isArray(b.html) ? b.html : [b.html]).map((h) => `<p>${h}</p>`).join('')}</div></aside>`,
  quote: (b) => `<blockquote class="pull"><p>${b.html}</p>${b.cite ? `<cite>${b.cite}</cite>` : ''}</blockquote>`,
  stats: (b) => `<ul class="${cx('stats', b.cls)}">${b.items.map((s) => `<li class="stat"><span class="stat-value" data-count>${esc(s.value)}</span><span class="stat-label">${s.label}</span>${s.note ? `<span class="stat-note">${s.note}</span>` : ''}</li>`).join('')}</ul>`,
  decisions: (b) => `<div class="decisions">${b.items.map((d) => `<article class="decision"><h4>${d.title}</h4><p>${d.html}</p>${d.rejected ? `<p class="decision-rejected"><span>Set aside</span> ${d.rejected}</p>` : ''}</article>`).join('')}</div>`,
  iteration: (b) => table({
    caption: b.caption,
    cls: 'table--iteration',
    head: b.head || ['When', 'What we noticed', 'What changed', 'What happened next'],
    rows: b.rows,
    source: b.source,
  }),
  code: (b) => `<figure class="code"><pre data-lenis-prevent tabindex="0"><code${b.lang ? ` class="lang-${esc(b.lang)}"` : ''}>${esc(b.code.trim())}</code></pre>${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}</figure>`,
  demo: (b) => `<section class="demo" data-demo="${esc(b.id)}" aria-label="${esc(plain(b.title))}">
  <header class="demo-head"><p class="demo-kicker">${b.kicker || 'Play the system'}</p><h3 class="demo-title">${b.title}</h3>${b.intro ? `<p class="demo-intro">${b.intro}</p>` : ''}</header>
  <div class="demo-stage" data-demo-stage><div class="demo-fallback">${b.fallback || '<p>This interactive demo needs JavaScript.</p>'}</div></div>
</section>`,
  cards: (b) => `<ul class="${cx('cards', `cards--${b.cols || 3}`, b.cls)}">${b.items.map((c) => `<li class="${cx('card', c.tone && `card--${c.tone}`)}"${c.data ? Object.entries(c.data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('') : ''}>${c.badge ? `<span class="card-badge">${c.badge}</span>` : ''}${c.meta ? `<p class="card-meta">${c.meta}</p>` : ''}<h4 class="card-title">${c.title}</h4>${c.html ? `<div class="card-body">${c.html}</div>` : ''}${c.foot ? `<p class="card-foot">${c.foot}</p>` : ''}</li>`).join('')}</ul>`,
  devlog: (b) => `<ol class="devlog">${b.entries.map((e) => `<li class="devlog-entry"><p class="devlog-meta"><span class="devlog-n">Update #${e.n}</span><time>${e.date}</time></p><h4 class="devlog-title">${e.title}</h4><ul>${e.items.map((i) => `<li>${i}</li>`).join('')}</ul></li>`).join('')}</ol>`,
  roadmap: (b) => `<ol class="roadmap">${b.items.map((r) => `<li class="${cx('roadmap-item', `is-${r.status}`)}"><span class="roadmap-id">${r.id}</span><span class="roadmap-name">${r.name}</span><span class="roadmap-status">${r.label || { done: 'Done', partial: 'Partly built', planned: 'Planned' }[r.status]}</span></li>`).join('')}</ol>`,
  split: (b, ctx) => `<div class="${cx('split', b.ratio && `split--${b.ratio}`, b.align && `split--${b.align}`)}"><div class="split-a">${renderBlocks(b.a, ctx)}</div><div class="split-b">${renderBlocks(b.b, ctx)}</div></div>`,
  // Muted, looping clip with a pause button. src: path under public/ (e.g. 'video/clean-pass.mp4'); poster: a media key.
  video: (b, ctx) => {
    const poster = b.poster ? mediaUrl(ctx.base, key(b.poster, ctx), 1600) : '';
    const src = '/' + String(b.src).replace(/^\//, '');
    return `<figure class="${cx('media', 'media--video', b.size && `media--${b.size}`)}" data-video>
  <div class="media-frame"><video src="${esc(src)}"${poster ? ` poster="${poster}"` : ''} muted loop playsinline preload="metadata" aria-label="${esc(b.alt || plain(b.caption) || 'Gameplay clip')}"></video>
  <button class="video-toggle" type="button" aria-pressed="false"><span class="sr-only">Play clip</span></button></div>
  ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}
</figure>`;
  },
  chips: (b) => `<ul class="chips">${b.items.map((c) => `<li>${c}</li>`).join('')}</ul>`,
};

export function renderBlocks(blocks = [], ctx) {
  return blocks.map((b) => {
    const r = renderers[b.t];
    if (!r) throw new Error(`Unknown block type "${b.t}" in ${ctx.slug}`);
    return r(b, ctx);
  }).join('\n');
}

export function renderSection(s, ctx) {
  if (s.kind === 'breather') {
    return `<section class="breather${s.cls ? ` ${s.cls}` : ''}" id="${esc(s.id)}" data-section="${esc(s.id)}">
  <div class="breather-inner">
    ${s.kicker ? `<p class="breather-kicker">${s.kicker}</p>` : ''}
    ${s.html ? `<p class="breather-text" data-split>${s.html}</p>` : ''}
    ${s.cite ? `<p class="breather-cite">${s.cite}</p>` : ''}
    ${renderBlocks(s.blocks, ctx)}
  </div>
</section>`;
  }
  const dive = s.kind === 'dive';
  const kicker = dive ? `Deep dive ${pad2(s.n)}` : (s.kicker || '');
  return `<section class="${cx('block', dive && 'block--dive', s.cls)}" id="${esc(s.id)}" data-section="${esc(s.id)}" aria-labelledby="${esc(s.id)}-h">
  <div class="sheet">
    <header class="block-head">
      ${kicker ? `<p class="block-kicker">${kicker}</p>` : ''}
      <h2 class="block-title" id="${esc(s.id)}-h" data-split>${s.title}</h2>
      ${s.goal ? `<p class="block-goal"><span class="block-goal-label">Goal</span> ${s.goal}</p>` : ''}
      ${s.intro ? `<p class="block-intro">${s.intro}</p>` : ''}
      ${s.constraints ? `<div class="constraints"><p class="constraints-label">Constraints</p><ul class="chips">${s.constraints.map((c) => `<li>${c}</li>`).join('')}</ul></div>` : ''}
    </header>
    <div class="block-body">
${renderBlocks(s.blocks, ctx)}
    </div>
  </div>
</section>`;
}
