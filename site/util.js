// Small HTML helpers shared by the page renderer.
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Strips tags for alt text, titles and meta descriptions.
export const plain = (html) => String(html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export const cx = (...c) => c.flat().filter(Boolean).join(' ');

export const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join('');

let uid = 0;
export const nextId = (p = 'u') => `${p}${++uid}`;
export const resetIds = () => { uid = 0; };

export const pad2 = (n) => String(n).padStart(2, '0');

// Joins the site base ("/" or "/repo/") with an absolute site path.
export const withBase = (base, path) => {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  return base.replace(/\/$/, '') + '/' + String(path).replace(/^\//, '');
};
