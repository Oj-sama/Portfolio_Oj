// Small, accessible charts rendered on the server.
// Line: { kind:'line', title, subtitle, caption, alt, x:{label, values, ticks, fmt}, y:{label, min, max, ticks, fmt}, series:[{name, values}], marks:[{series, index, label}] }
// Bars: { kind:'bars', title, subtitle, caption, items:[{label, value, display, note}], max, highlight }
import { esc, nextId } from './util.js';

const fmtv = (v, f) => {
  if (v == null) return '–';
  if (f === 'pct') return `${(v * 100).toFixed(v * 100 % 1 ? 1 : 0)}%`;
  if (f === 'pct100') return `${v}%`;
  if (f === 'money') return `$${Number(v).toLocaleString('en-US')}`;
  return Number(v).toLocaleString('en-US');
};

function line(spec) {
  const id = nextId('ch');
  const W = 760, H = 340, m = { l: 58, r: 120, t: 18, b: 52 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const xs = spec.x.values;
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const { min: ymin, max: ymax } = spec.y;
  const X = (v) => m.l + ((v - xmin) / (xmax - xmin || 1)) * pw;
  const Y = (v) => m.t + (1 - (v - ymin) / (ymax - ymin || 1)) * ph;

  const grid = spec.y.ticks.map((t) => `<line class="ch-grid" x1="${m.l}" x2="${m.l + pw}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text class="ch-tick ch-tick--y" x="${m.l - 10}" y="${(Y(t) + 4).toFixed(1)}">${esc(fmtv(t, spec.y.fmt))}</text>`).join('');
  const xt = (spec.x.ticks || xs).map((t) => `<text class="ch-tick ch-tick--x" x="${X(t).toFixed(1)}" y="${m.t + ph + 22}">${esc(fmtv(t, spec.x.fmt))}</text>`).join('');

  const ends = spec.series.map((s, si) => ({ si, y: Y(s.values[s.values.length - 1]) }));
  const collide = ends.some((a, i) => ends.some((b, j) => i < j && Math.abs(a.y - b.y) < 20));

  const series = spec.series.map((s, si) => {
    const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    const lastI = s.values.length - 1;
    const endDot = `<circle class="ch-dot" cx="${X(xs[lastI]).toFixed(1)}" cy="${Y(s.values[lastI]).toFixed(1)}" r="4.5"/>`;
    const endLabel = collide ? '' : `<text class="ch-endlabel" x="${(X(xs[lastI]) + 10).toFixed(1)}" y="${(Y(s.values[lastI]) + 4).toFixed(1)}">${esc(s.short || s.name)}</text>`;
    return `<g class="ch-series ch-series--${si + 1}"><path class="ch-line" d="${d}" pathLength="1" vector-effect="non-scaling-stroke"/>${endDot}${endLabel}</g>`;
  }).join('');

  const marks = (spec.marks || []).map((mk) => {
    const s = spec.series[mk.series];
    const x = X(xs[mk.index]), y = Y(s.values[mk.index]);
    return `<g class="ch-mark ch-series--${mk.series + 1}"><circle class="ch-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><text class="ch-marklabel" x="${x.toFixed(1)}" y="${(y - 14).toFixed(1)}">${esc(mk.label)}</text></g>`;
  }).join('');

  const legend = spec.series.length > 1
    ? `<ul class="ch-legend">${spec.series.map((s, i) => `<li><span class="ch-key ch-series--${i + 1}"></span>${esc(s.name)}</li>`).join('')}</ul>` : '';

  const data = { x: xs, xfmt: spec.x.fmt, yfmt: spec.y.fmt, xlabel: spec.x.label, series: spec.series.map((s) => ({ name: s.short || s.name, values: s.values })), box: { l: m.l, t: m.t, w: pw, h: ph, W, H, xmin, xmax, ymin, ymax } };
  const table = `<details class="as-text"><summary>Show the data</summary><div class="table-wrap" data-lenis-prevent><table><thead><tr><th scope="col">${esc(spec.x.label)}</th>${spec.series.map((s) => `<th scope="col">${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${xs.map((x, i) => `<tr><th scope="row">${esc(fmtv(x, spec.x.fmt))}</th>${spec.series.map((s) => `<td>${esc(fmtv(s.values[i], spec.y.fmt))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

  return `<figure class="chart chart--line" data-chart='${esc(JSON.stringify(data))}'>
  ${spec.title ? `<figcaption class="chart-head"><span class="chart-title">${esc(spec.title)}</span>${spec.subtitle ? `<span class="chart-sub">${esc(spec.subtitle)}</span>` : ''}</figcaption>` : ''}
  ${legend}
  <div class="chart-plot">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t ${id}-d">
      <title id="${id}-t">${esc(spec.title || 'Chart')}</title><desc id="${id}-d">${esc(spec.alt || '')}</desc>
      <g class="ch-axes">${grid}${xt}<line class="ch-base" x1="${m.l}" x2="${m.l + pw}" y1="${m.t + ph}" y2="${m.t + ph}"/>
      <text class="ch-axislabel" x="${m.l + pw / 2}" y="${H - 8}">${esc(spec.x.label)}</text>
      ${spec.y.label ? `<text class="ch-axislabel ch-axislabel--y" transform="translate(14 ${m.t + ph / 2}) rotate(-90)">${esc(spec.y.label)}</text>` : ''}</g>
      ${series}${marks}
      <g class="ch-hover" aria-hidden="true"><line class="ch-cross" x1="0" x2="0" y1="${m.t}" y2="${m.t + ph}"/></g>
      <rect class="ch-hit" x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="transparent"/>
    </svg>
    <div class="ch-tip" hidden></div>
  </div>
  ${spec.caption ? `<p class="chart-caption">${spec.caption}</p>` : ''}
  ${table}
</figure>`;
}

function bars(spec) {
  const max = spec.max ?? Math.max(...spec.items.map((i) => i.value));
  const rows = spec.items.map((it, i) => {
    const pct = Math.max(0, Math.min(100, (it.value / max) * 100));
    return `<li class="bar-row${spec.highlight === i ? ' is-hl' : ''}" tabindex="0" title="${esc(`${it.label}: ${it.display ?? fmtv(it.value, spec.fmt)}`)}">
      <span class="bar-label">${esc(it.label)}</span>
      <span class="bar-track"><span class="bar-fill" style="--w:${pct.toFixed(2)}%"></span><span class="bar-value">${esc(it.display ?? fmtv(it.value, spec.fmt))}</span></span>
      ${it.note ? `<span class="bar-note">${esc(it.note)}</span>` : ''}
    </li>`;
  }).join('');
  return `<figure class="chart chart--bars" data-bars>
  ${spec.title ? `<figcaption class="chart-head"><span class="chart-title">${esc(spec.title)}</span>${spec.subtitle ? `<span class="chart-sub">${esc(spec.subtitle)}</span>` : ''}</figcaption>` : ''}
  <ol class="bars" aria-label="${esc(spec.title || 'Bar chart')}">${rows}</ol>
  ${spec.caption ? `<p class="chart-caption">${spec.caption}</p>` : ''}
</figure>`;
}

export function renderChart(spec) {
  if (spec.kind === 'line') return line(spec);
  if (spec.kind === 'bars') return bars(spec);
  throw new Error(`Unknown chart kind ${spec.kind}`);
}
