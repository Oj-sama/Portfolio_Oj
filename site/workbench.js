// "Workbench" blocks: the designer's working files, drawn as app windows
// (task board, whiteboard, spreadsheet, release timeline, playtest loop, GDD page).
// They are rebuilt from each project's real data; the window badge says so.
import { esc, plain, cx } from './util.js';

const TAGS = 6;
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const tagCls = (t) => `wb-tag--${hash(t) % TAGS}`;

const ICONS = {
  board: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2" width="3.6" height="12" rx="1"/><rect x="6.2" y="2" width="3.6" height="8" rx="1"/><rect x="10.9" y="2" width="3.6" height="10" rx="1"/></svg>',
  whiteboard: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="6" height="6" rx="1"/><rect x="8.5" y="8.5" width="6" height="6" rx="1"/><path d="M7.5 4.5h3a1.5 1.5 0 0 1 1.5 1.5v2.5" fill="none"/></svg>',
  sheet: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="1.5" fill="none"/><path d="M1.5 6h13M1.5 10.5h13M6 1.5v13" fill="none"/></svg>',
  versions: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="4" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="8" r="2"/><path d="M4 6v4M6 4c4 0 6 1 6 2" fill="none"/></svg>',
  doc: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h6.5L13 5v9.5H3z" fill="none"/><path d="M5.5 8h5M5.5 10.5h5M5.5 5.5h2.5" fill="none"/></svg>',
};
const APP = { board: 'Tasks', whiteboard: 'Whiteboard', sheet: 'Sheet', versions: 'Releases', doc: 'Docs' };

export const avatar = (id, people = []) => {
  const p = people.find((x) => x.id === id);
  return `<span class="wb-av${p?.me ? ' wb-av--me' : ''}" title="${esc(p ? p.name : id)}">${esc(id)}</span>`;
};

// App-window chrome shared by every workbench block.
function win(kind, b, body, extraBar = '') {
  const badge = b.badge === false ? '' : `<span class="wb-badge">${b.badge || 'Rebuilt from project data'}</span>`;
  const tabs = b.tabs ? `<div class="wb-tabs" aria-hidden="true">${b.tabs.map((t, i) => `<span class="${i === (b.active || 0) ? 'is-on' : ''}">${t}</span>`).join('')}</div>` : '';
  return `<figure class="${cx('wb', `wb--${kind}`, b.cls)}">
  <div class="wb-win">
    <div class="wb-bar"><span class="wb-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="wb-app">${ICONS[kind]}${APP[kind]}</span><span class="wb-path">${b.title || ''}</span>${extraBar}${badge}</div>
    ${tabs}
    <div class="wb-body" data-lenis-prevent tabindex="0">${body}</div>
  </div>
  ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}
</figure>`;
}

const people = (list = []) => (list.length ? `<span class="wb-people">${list.map((p) => avatar(p.id, list)).join('')}</span>` : '');
const legend = (list = []) => (list.length ? `<p class="wb-legend">${list.map((p) => `${avatar(p.id, list)} ${p.name}`).join('<span aria-hidden="true">·</span>')}</p>` : '');

// Kanban task board. columns: [{ name, tone, items: [{ t, tag, v, who, date, note }] }]
function board(b) {
  const col = (c) => `<section class="${cx('wb-col', c.tone && `wb-col--${c.tone}`)}" aria-label="${esc(plain(c.name))}">
    <header class="wb-col-head"><span class="wb-col-dot" aria-hidden="true"></span>${c.name}<span class="wb-col-n">${c.items.length}</span></header>
    <ul class="wb-cards">${c.items.map((i) => `<li class="wb-card">
      ${i.tag ? `<span class="wb-tag ${tagCls(i.tag)}">${i.tag}</span>` : ''}
      <p class="wb-card-t">${i.t}</p>
      ${i.note ? `<p class="wb-card-note">${i.note}</p>` : ''}
      <p class="wb-card-foot">${i.v ? `<span class="wb-ver">v${i.v}</span>` : ''}${i.date ? `<span class="wb-date">${i.date}</span>` : ''}${i.who ? avatar(i.who, b.people) : ''}</p>
    </li>`).join('')}</ul>
  </section>`;
  const body = `<div class="wb-cols" style="--cols:${b.columns.length}">${b.columns.map(col).join('')}</div>`;
  return win('board', { ...b, caption: [legend(b.people), b.caption].filter(Boolean).join(' ') || undefined }, body, people(b.people));
}

// Whiteboard: sticky notes on a dotted canvas, hand-drawn arrows, frames.
// Coordinates are in a W×H space (default 1000 wide); notes are centred on x,y.
function whiteboard(b) {
  const W = b.w || 1000, H = b.h || 560;
  const byId = Object.fromEntries((b.notes || []).map((n) => [n.id, { w: 170, h: 84, ...n }]));
  const edge = (n, dx, dy) => {
    const hw = n.w / 2 + 6, hh = n.h / 2 + 6;
    const t = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6));
    return [n.x + dx * t, n.y + dy * t];
  };
  const arrows = (b.arrows || []).map((a, i) => {
    const f = byId[a.from], t = byId[a.to];
    if (!f || !t) throw new Error(`whiteboard arrow ${a.from}→${a.to}: unknown note`);
    const dx = t.x - f.x, dy = t.y - f.y;
    const [x1, y1] = edge(f, dx, dy);
    const [x2, y2] = edge(t, -dx, -dy);
    const bend = a.bend ?? 0.14;
    const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
    const lx = (x1 + 2 * mx + x2) / 4, ly = (y1 + 2 * my + y2) / 4;
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="${cx('wb-arrow', a.dashed && 'is-dashed')}" marker-end="url(#wbhead-${b.uid})" style="--i:${i}"/>`
      + (a.label ? `<text x="${(lx + (a.ldx || 0)).toFixed(1)}" y="${(ly + (a.ldy || 0) - 6).toFixed(1)}" class="wb-arrow-label">${esc(a.label)}</text>` : '');
  }).join('');
  const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;
  const frames = (b.frames || []).map((f) => `<div class="${cx('wb-frame', f.tone && `wb-frame--${f.tone}`, f.labelRight && 'wb-frame--lr')}" style="left:${pct(f.x, W)};top:${pct(f.y, H)};width:${pct(f.w, W)};height:${pct(f.h, H)}"><span>${f.label}</span></div>`).join('');
  const notes = Object.values(byId).map((n, i) => `<div class="${cx('wb-note', `wb-note--${n.c || 'y'}`, n.shape && `wb-note--${n.shape}`)}" style="left:${pct(n.x - n.w / 2, W)};top:${pct(n.y - n.h / 2, H)};width:${pct(n.w, W)};height:${pct(n.h, H)};--r:${n.r ?? ((hash(n.id) % 5) - 2) * 0.7}deg;--i:${i}">${n.k ? `<span class="wb-note-k">${n.k}</span>` : ''}<span class="wb-note-t">${n.text}</span></div>`).join('');
  const scribbles = (b.scribbles || []).map((s) => `<p class="wb-scribble" style="left:${pct(s.x, W)};top:${pct(s.y, H)};--r:${s.r ?? -3}deg${s.w ? `;width:${pct(s.w, W)}` : ''}">${s.text}</p>`).join('');
  const body = `<div class="wb-canvas" style="aspect-ratio:${W}/${H};--minw:${b.minw || 760}px" role="img" aria-label="${esc(b.alt || plain(b.title))}">
    ${frames}
    <svg class="wb-arrows" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><marker id="wbhead-${b.uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none"/></marker></defs>${arrows}</svg>
    ${notes}${scribbles}
    <div class="wb-cursor" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M2 1l11 6-5 1.4L6 14z"/></svg><span>${b.cursor || 'me'}</span></div>
  </div>`;
  return win('whiteboard', b, body);
}

// Spreadsheet: column letters, row numbers, a formula bar, highlighted cells.
// rows[0] is the header row. hl: ['r,c', …] (0-based over rows). comments: { 'r,c': 'text' }.
function sheet(b) {
  const L = (i) => String.fromCharCode(65 + i);
  const hl = new Set(b.hl || []);
  const isNum = (v) => /^[−\-+$×≈~]?[\d.,]+(\s?[%×sm]|k)?$|^[\d.,]+\s?(%|s|m|XP)$/.test(plain(v).trim());
  const cell = (v, r, c) => {
    const k = `${r},${c}`;
    const note = b.comments?.[k];
    const cls = cx(r === 0 && 'is-head', isNum(v) && 'is-num', hl.has(k) && 'is-hl', note && 'has-note', b.formula?.at === k && 'is-sel');
    return `<td${cls ? ` class="${cls}"` : ''}${note ? ` title="${esc(note)}"` : ''}>${v ?? ''}</td>`;
  };
  const n = Math.max(...b.rows.map((r) => r.length));
  const table = `<table class="wb-grid"><thead><tr><th class="wb-corner"></th>${Array.from({ length: n }, (_, i) => `<th>${L(i)}</th>`).join('')}</tr></thead>
  <tbody>${b.rows.map((row, r) => `<tr><th>${r + 1}</th>${Array.from({ length: n }, (_, c) => cell(row[c], r, c)).join('')}</tr>`).join('')}</tbody></table>`;
  const fx = b.formula ? `<div class="wb-fx"><span class="wb-fx-ref">${esc(b.formula.ref)}</span><span class="wb-fx-f">fx</span><code>${esc(b.formula.f)}</code></div>` : '';
  const notes = b.comments ? `<ul class="wb-sheet-notes">${Object.entries(b.comments).map(([k, v]) => { const [r, c] = k.split(','); return `<li><span>${L(+c)}${+r + 1}</span>${v}</li>`; }).join('')}</ul>` : '';
  return win('sheet', b, `${fx}<div class="wb-grid-wrap">${table}</div>${notes}`);
}

// Release timeline. items: [{ v, date, title, points: [], tone: 'major'|'next' }]
function versions(b) {
  const body = `<ol class="wb-rel">${b.items.map((r) => `<li class="${cx('wb-rel-item', r.tone && `is-${r.tone}`)}">
    <span class="wb-rel-node" aria-hidden="true"></span>
    <p class="wb-rel-v">${r.v}</p>
    <p class="wb-rel-date">${r.date || ''}</p>
    <p class="wb-rel-title">${r.title}</p>
    ${r.points ? `<ul>${r.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}
  </li>`).join('')}</ol>`;
  return win('versions', b, body);
}

// GDD page with margin comments. html: page body; comments: [{ who, text }]
function doc(b) {
  const body = `<div class="wb-doc">
    <article class="wb-page"><p class="wb-page-sec">${b.section || ''}</p>${b.html}</article>
    ${b.comments ? `<aside class="wb-comments">${b.comments.map((c) => `<div class="wb-comment">${avatar(c.who, b.people)}<p>${c.text}</p></div>`).join('')}</aside>` : ''}
  </div>`;
  return win('doc', b, body, people(b.people));
}

// Playtest loop: what I heard → what I changed → what happened. Not a window: a strip of cards.
function loop(b) {
  const [kh, kd, kr] = b.labels || ['Heard', 'I changed', 'Result'];
  return `<div class="${cx('wb-loop', b.cls)}">
  ${b.title ? `<p class="wb-loop-title">${b.title}</p>` : ''}
  <ol>${b.items.map((i) => `<li class="wb-loop-row">
    <div class="wb-loop-cell wb-loop-heard"><span class="wb-loop-k">${i.who || kh}${i.when ? ` · ${i.when}` : ''}</span><p>${i.heard}</p></div>
    <span class="wb-loop-arrow" aria-hidden="true">→</span>
    <div class="wb-loop-cell wb-loop-did"><span class="wb-loop-k">${kd}</span><p>${i.did}</p></div>
    <span class="wb-loop-arrow" aria-hidden="true">→</span>
    <div class="wb-loop-cell wb-loop-res"><span class="wb-loop-k">${kr}</span><p>${i.result}</p></div>
  </li>`).join('')}</ol>
</div>`;
}

// What I owned + who else was on the team.
function role(b) {
  const own = `<ul class="wb-own">${b.own.map((o, i) => `<li><span class="wb-own-n">${String(i + 1).padStart(2, '0')}</span><h4>${o.title}</h4>${o.line ? `<p>${o.line}</p>` : ''}</li>`).join('')}</ul>`;
  const team = b.team ? `<div class="wb-team"><p class="wb-team-title">${b.teamTitle || 'The team'}</p><ul>${b.team.map((p) => `<li class="${p.me ? 'is-me' : ''}">${avatar(p.id, b.team)}<span><strong>${p.name}</strong>${p.did ? `<span>${p.did}</span>` : ''}</span></li>`).join('')}</ul></div>` : '';
  return `<div class="wb-role">${own}${team}</div>`;
}

function tools(b) {
  return `<dl class="wb-tools">${b.groups.map((g) => `<div><dt>${g.label}</dt><dd><ul>${g.items.map((t) => `<li>${t}</li>`).join('')}</ul></dd></div>`).join('')}</dl>`;
}

// A slot for media still to come (gameplay clip, capture).
function placeholder(b) {
  return `<figure class="${cx('wb-ph', b.size && `media--${b.size}`)}" style="--ratio:${b.ratio || '16/9'}">
  <div class="wb-ph-frame"><span class="wb-ph-icon" aria-hidden="true">${b.kind === 'image' ? '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>'}</span>
  <p class="wb-ph-label">${b.label}</p><p class="wb-ph-soon">${b.soon || (b.kind === 'image' ? 'Capture coming soon' : 'Gameplay clip coming soon')}</p></div>
  ${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}
</figure>`;
}

let wbUid = 0;
export const workbench = {
  board,
  whiteboard: (b) => whiteboard({ ...b, uid: ++wbUid }),
  sheet,
  versions,
  doc,
  loop,
  role,
  tools,
  placeholder,
};
