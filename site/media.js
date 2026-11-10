// Responsive <img> markup from the media manifest written by scripts/media.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc, withBase } from './util.js';

let manifest = null;
const load = () => {
  if (!manifest) manifest = JSON.parse(readFileSync(join(process.cwd(), 'site', 'media-manifest.json'), 'utf8'));
  return manifest;
};

export function mediaInfo(key) {
  const m = load()[key];
  if (!m) throw new Error(`Unknown media "${key}". Run npm run media, or check the name.`);
  return m;
}

export function mediaUrl(base, key, width) {
  const m = mediaInfo(key);
  const w = width ? m.widths.reduce((best, x) => (x >= width && (best < width || x < best) ? x : best), m.widths[m.widths.length - 1]) : m.widths[m.widths.length - 1];
  return withBase(base, `media/${key}-${w}.webp`);
}

/**
 * key: "<slug>/<file name without extension>"
 * sizes: the CSS sizes attribute. eager: above-the-fold images.
 */
export function mediaImg(base, key, { alt = '', sizes = '(min-width: 1100px) 60vw, 100vw', eager = false, cls = '', fetchpriority } = {}) {
  const m = mediaInfo(key);
  const srcset = m.widths.map((w) => `${withBase(base, `media/${key}-${w}.webp`)} ${w}w`).join(', ');
  const mid = m.widths.find((w) => w >= 960) || m.widths[m.widths.length - 1];
  return `<img src="${withBase(base, `media/${key}-${mid}.webp`)}" srcset="${srcset}" sizes="${esc(sizes)}" width="${m.w}" height="${m.h}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async"${fetchpriority ? ` fetchpriority="${fetchpriority}"` : ''}${cls ? ` class="${esc(cls)}"` : ''}>`;
}
