// Optimises the intake media into web-ready WebP files and writes a manifest
// the page renderer uses for width/height and srcset.
// Run: npm run media
import { readdir, mkdir, copyFile, writeFile, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const INTAKE = join(root, '..', 'intake');
const OUT = join(root, 'public', 'media');
const SLUGS = ['cleaning-simulator-vr', 'work-at-heights', 'dafoor', 'eco-rescue', 'shadow-links'];
const WIDTHS = [480, 960, 1600, 2400];
const IMAGE = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

const manifest = {};

for (const slug of SLUGS) {
  const dir = join(INTAKE, slug, 'media');
  if (!existsSync(dir)) continue;
  await mkdir(join(OUT, slug), { recursive: true });
  for (const file of (await readdir(dir)).sort()) {
    const ext = extname(file).toLowerCase();
    if (!IMAGE.has(ext)) continue;
    const name = basename(file, extname(file));
    const src = join(dir, file);
    const img = sharp(src, { animated: false });
    const meta = await img.metadata();
    const w = meta.width, h = meta.height;
    const alpha = !!meta.hasAlpha && (await sharp(src).stats()).isOpaque === false;
    const widths = WIDTHS.filter((x) => x < w).concat(w <= 2400 ? [w] : []);
    const uniq = [...new Set(widths.map((x) => Math.min(x, 2400)))].sort((a, b) => a - b);
    for (const width of uniq) {
      const out = join(OUT, slug, `${name}-${width}.webp`);
      if (existsSync(out)) continue;
      await sharp(src, { animated: false })
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: width <= 480 ? 72 : 80, alphaQuality: 90, effort: 5 })
        .toFile(out);
    }
    manifest[`${slug}/${name}`] = { w, h, widths: uniq, alpha };
    process.stdout.write(`${slug}/${name} ${w}x${h} -> ${uniq.join(',')}\n`);
  }
}

await writeFile(join(root, 'site', 'media-manifest.json'), JSON.stringify(manifest, null, 1));

// 3D models (CC0 / CC-BY, credited on the credits page)
const MODELS = join(root, '..', 'site', 'assets', 'models');
await mkdir(join(root, 'public', 'models'), { recursive: true });
for (const m of ['fox', 'deer', 'wolf', 'rogue', 'trophy']) {
  await copyFile(join(MODELS, `${m}.glb`), join(root, 'public', 'models', `${m}.glb`));
}

// Digitalt (Dafoor's display face, SIL OFL) -> woff2
const fontSrc = 'D:/Dafoor/Dafoor-Unity/Assets/fonts/Digitalt.ttf';
const fontOut = join(root, 'public', 'fonts', 'digitalt.woff2');
if (existsSync(fontSrc) && !existsSync(fontOut)) {
  const { compress } = await import('wawoff2');
  await mkdir(dirname(fontOut), { recursive: true });
  const buf = await readFile(fontSrc);
  await writeFile(fontOut, await compress(buf));
  console.log('font', (await stat(fontOut)).size, 'bytes');
}
console.log('done:', Object.keys(manifest).length, 'images');
