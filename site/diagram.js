// Renders a diagram spec to inline SVG (themed by CSS, animated by src/ui/diagrams.js).
//
// Spec:
// {
//   w, h,                         viewBox size (default 1000 x 420)
//   title, caption, alt,          alt = one-sentence summary for screen readers
//   nodeW,                        default node width
//   groups: [{ label, x, y, w, h }]                     dashed regions (x, y = top-left)
//   nodes:  [{ id, x, y, label, sub, w, h, shape, tone, step }]
//            x, y = centre. label may contain "\n". shape: box | pill | diamond | circle | db
//            tone: accent | soft | good | warn | bad | planned | dark
//   edges:  [{ from, to, label, sides: 'rl' (from-side + to-side: l r t b), bend, dashed, tone, labelAt, ldx, ldy }]
//   legend: [{ tone, label }]
// }
import { esc, nextId } from './util.js';

const LINE = 19; // label line height (viewBox units)
const SUB = 16;

function measure(n, defaultW) {
  const lines = String(n.label ?? '').split('\n');
  const subLines = n.sub ? String(n.sub).split('\n') : [];
  const shape = n.shape || 'box';
  const longest = Math.max(...lines.map((l) => l.length * 8.4), ...subLines.map((l) => l.length * 6.9), 40);
  let w = n.w || Math.max(defaultW, Math.min(300, longest + 36));
  let h = n.h || 22 + LINE * lines.length + SUB * subLines.length;
  if (shape === 'diamond') { w = n.w || Math.max(w, 150) + 30; h = n.h || Math.max(h + 34, 96); }
  if (shape === 'circle') { const d = n.w || Math.max(w, h) * 0.86; w = d; h = d; }
  if (shape === 'pill') h = n.h || Math.max(h, 52);
  if (shape === 'db') h = n.h || h + 18;
  return { ...n, shape, lines, subLines, w, h };
}

function anchor(n, side) {
  const { x, y, w, h } = n;
  const r = n.shape === 'circle' ? w / 2 : null;
  switch (side) {
    case 'l': return { x: x - (r ?? w / 2), y, nx: -1, ny: 0 };
    case 'r': return { x: x + (r ?? w / 2), y, nx: 1, ny: 0 };
    case 't': return { x, y: y - (r ?? h / 2), nx: 0, ny: -1 };
    default: return { x, y: y + (r ?? h / 2), nx: 0, ny: 1 };
  }
}

function autoSides(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const hx = Math.abs(dx) / ((a.w + b.w) / 2 || 1);
  const hy = Math.abs(dy) / ((a.h + b.h) / 2 || 1);
  if (hx >= hy) return dx >= 0 ? ['r', 'l'] : ['l', 'r'];
  return dy >= 0 ? ['b', 't'] : ['t', 'b'];
}

const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

function nodeShape(n) {
  const { x, y, w, h } = n;
  const L = x - w / 2, T = y - h / 2;
  switch (n.shape) {
    case 'pill': return `<rect class="dg-shape" x="${L}" y="${T}" width="${w}" height="${h}" rx="${h / 2}"/>`;
    case 'diamond': return `<polygon class="dg-shape" points="${x},${T} ${L + w},${y} ${x},${T + h} ${L},${y}"/>`;
    case 'circle': return `<circle class="dg-shape" cx="${x}" cy="${y}" r="${w / 2}"/>`;
    case 'db': {
      const ry = 9;
      return `<path class="dg-shape" d="M${L},${T + ry} a${w / 2},${ry} 0 0 1 ${w},0 v${h - 2 * ry} a${w / 2},${ry} 0 0 1 ${-w},0 z"/>` +
        `<path class="dg-shape-line" d="M${L},${T + ry} a${w / 2},${ry} 0 0 0 ${w},0"/>`;
    }
    default: return `<rect class="dg-shape" x="${L}" y="${T}" width="${w}" height="${h}" rx="12"/>`;
  }
}

function nodeText(n) {
  const total = n.lines.length * LINE + n.subLines.length * SUB;
  let y = n.y - total / 2 + LINE * 0.72;
  let out = '';
  for (const l of n.lines) { out += `<text class="dg-label" x="${n.x}" y="${y.toFixed(1)}">${esc(l)}</text>`; y += LINE; }
  y += 1;
  for (const l of n.subLines) { out += `<text class="dg-sub" x="${n.x}" y="${(y - 3).toFixed(1)}">${esc(l)}</text>`; y += SUB; }
  return out;
}

export function renderDiagram(spec) {
  const id = nextId('dg');
  const W = spec.w || 1000, H = spec.h || 420;
  const nodes = new Map();
  spec.nodes.forEach((n, i) => nodes.set(n.id, { ...measure(n, spec.nodeW || 170), order: i }));

  const groups = (spec.groups || []).map((g) =>
    `<g class="dg-group"><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="18"/><text class="dg-group-label" x="${g.x + 16}" y="${g.y + 24}">${esc(g.label)}</text></g>`
  ).join('');

  const textSteps = [];
  const edges = (spec.edges || []).map((e) => {
    const a = nodes.get(e.from), b = nodes.get(e.to);
    if (!a || !b) throw new Error(`Diagram edge ${e.from} -> ${e.to}: unknown node`);
    const [sa, sb] = e.sides ? e.sides.split('') : autoSides(a, b);
    const p = anchor(a, sa), q = anchor(b, sb);
    const dist = Math.hypot(q.x - p.x, q.y - p.y);
    const k = Math.max(26, Math.min(170, dist * 0.42)) + (e.bend || 0);
    const c1 = { x: p.x + p.nx * k, y: p.y + p.ny * k };
    const c2 = { x: q.x + q.nx * (k + 6), y: q.y + q.ny * (k + 6) };
    // stop a few units short so the arrowhead tip sits on the outline
    const end = { x: q.x + q.nx * 3, y: q.y + q.ny * 3 };
    const d = `M${p.x.toFixed(1)},${p.y.toFixed(1)} C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
    const order = Math.max(a.order, b.order) - 0.5;
    let label = '';
    if (e.label) {
      const t = e.labelAt ?? 0.5;
      const lx = bez(p.x, c1.x, c2.x, end.x, t) + (e.ldx || 0);
      const ly = bez(p.y, c1.y, c2.y, end.y, t) + (e.ldy || 0);
      const lines = String(e.label).split('\n');
      const lw = Math.max(...lines.map((l) => l.length)) * 7.1 + 16;
      const lh = lines.length * 16 + 8;
      label = `<g class="dg-elabel"><rect x="${(lx - lw / 2).toFixed(1)}" y="${(ly - lh / 2).toFixed(1)}" width="${lw.toFixed(1)}" height="${lh}" rx="${Math.min(10, lh / 2)}"/>` +
        lines.map((l, i) => `<text x="${lx.toFixed(1)}" y="${(ly - lh / 2 + 17 + i * 16).toFixed(1)}">${esc(l)}</text>`).join('') + '</g>';
    }
    textSteps.push(`${a.label.replace(/\n/g, ' ')} → ${b.label.replace(/\n/g, ' ')}${e.label ? ` (${e.label.replace(/\n/g, ' ')})` : ''}`);
    return `<g class="dg-edge${e.dashed ? ' dg-edge--dashed' : ''}${e.tone ? ` dg-edge--${e.tone}` : ''}" data-order="${order}"><path d="${d}" pathLength="1" marker-end="url(#${id}-arrow)"/>${label}</g>`;
  }).join('');

  const nodeSvg = [...nodes.values()].map((n) => {
    const step = n.step != null ? `<g class="dg-step"><circle cx="${n.x - n.w / 2 + 2}" cy="${n.y - n.h / 2 + 2}" r="13"/><text x="${n.x - n.w / 2 + 2}" y="${n.y - n.h / 2 + 6.5}">${esc(n.step)}</text></g>` : '';
    return `<g class="dg-node dg-node--${n.shape}${n.tone ? ` dg-node--${n.tone}` : ''}" data-order="${n.order}" style="transform-origin:${n.x}px ${n.y}px">${nodeShape(n)}${nodeText(n)}${step}</g>`;
  }).join('');

  const legend = spec.legend ? `<ul class="dg-legend">${spec.legend.map((l) => `<li><span class="dg-swatch dg-swatch--${l.tone || 'plain'}"></span>${esc(l.label)}</li>`).join('')}</ul>` : '';
  const minW = spec.minWidth || Math.round(W * 0.72);

  return `<figure class="diagram" data-diagram>
  ${spec.title ? `<figcaption class="diagram-title">${esc(spec.title)}</figcaption>` : ''}
  <div class="diagram-scroll" data-lenis-prevent tabindex="0" aria-label="${esc(spec.title || 'Diagram')} (scrolls sideways on small screens)">
    <svg class="dg" viewBox="0 0 ${W} ${H}" style="min-width:${minW}px" role="img" aria-labelledby="${id}-t ${id}-d" preserveAspectRatio="xMidYMid meet">
      <title id="${id}-t">${esc(spec.title || 'Diagram')}</title>
      <desc id="${id}-d">${esc(spec.alt || '')}</desc>
      <defs><marker id="${id}-arrow" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse"><path class="dg-arrow" d="M0,0.8 L9.2,5 L0,9.2 z"/></marker></defs>
      <g class="dg-groups">${groups}</g>
      <g class="dg-edges">${edges}</g>
      <g class="dg-nodes">${nodeSvg}</g>
    </svg>
  </div>
  ${legend}
  ${spec.caption ? `<p class="diagram-caption">${spec.caption}</p>` : ''}
  <details class="as-text"><summary>Read the diagram as text</summary><ul>${textSteps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></details>
</figure>`;
}
