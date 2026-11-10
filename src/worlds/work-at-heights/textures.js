// Procedural canvas textures for the work site (no image files needed).

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function finish(THREE, c, renderer, { repeat = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

// Draw something at (x, y) and again across the edges so the texture tiles seamlessly.
function wrapDraw(size, x, y, r, fn) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    if (x + dx + r < 0 || x + dx - r > size || y + dy + r < 0 || y + dy - r > size) continue;
    fn(x + dx, y + dy);
  }
}

export function dirtTexture(THREE, renderer) {
  const S = 512;
  const [c, g] = canvas(S, S);
  const r = rng(11);
  g.fillStyle = '#d2b893';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, rad = 18 + r() * 110;
    const dark = r() < 0.55;
    const a = 0.1 + r() * 0.16;
    wrapDraw(S, x, y, rad, (px, py) => {
      const grd = g.createRadialGradient(px, py, 0, px, py, rad);
      grd.addColorStop(0, dark ? `rgba(140,108,74,${a})` : `rgba(240,224,194,${a})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    });
  }
  const specks = ['#9c7f5c', '#7f6649', '#e8d6b6', '#b39a78', '#6f5e4c', '#c9b08a'];
  for (let i = 0; i < 11000; i++) {
    const x = r() * S, y = r() * S, s = r() < 0.92 ? 1 + r() * 1.4 : 2 + r() * 2.6;
    g.globalAlpha = 0.25 + r() * 0.5;
    g.fillStyle = specks[(r() * specks.length) | 0];
    g.fillRect(x, y, s, s * (0.6 + r() * 0.8));
  }
  g.globalAlpha = 1;
  // a few small stones with a highlight
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, s = 1.5 + r() * 3.5;
    wrapDraw(S, x, y, s + 2, (px, py) => {
      g.fillStyle = 'rgba(90,72,55,0.55)';
      g.beginPath(); g.ellipse(px + 0.8, py + 0.8, s, s * 0.75, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(214,198,170,0.95)';
      g.beginPath(); g.ellipse(px, py, s, s * 0.75, 0, 0, Math.PI * 2); g.fill();
    });
  }
  return finish(THREE, c, renderer);
}

// Caution tape: yellow with black borders and repeated text + hazard triangles. Tiles along X.
export function tapeTexture(THREE, renderer, { font = 'Impact, "Arial Black", sans-serif', bg = '#f5c21b', ink = '#17171c', words = ['CAUTION', 'KEEP OUT'] } = {}) {
  const W = 1024, H = 64;
  const [c, g] = canvas(W, H);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = ink;
  g.fillRect(0, 2, W, 5); g.fillRect(0, H - 7, W, 5);
  g.font = `800 34px ${font}`;
  g.textBaseline = 'middle';
  const gap = 26, tri = 26;
  const units = words.map((w) => g.measureText(w).width + gap * 2 + tri);
  const unitW = units.reduce((a, b) => a + b, 0);
  const k = Math.max(1, Math.round(W / unitW));
  const scale = W / (k * unitW);
  g.save();
  g.scale(scale, 1);
  let x = 0;
  for (let i = 0; i < k; i++) {
    words.forEach((w) => {
      g.fillText(w, x + gap, H / 2 + 1);
      x += g.measureText(w).width + gap;
      // hazard triangle with an exclamation mark
      const cx = x + gap / 2 + tri / 2, cy = H / 2;
      g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx + 12, cy + 10); g.lineTo(cx - 12, cy + 10); g.closePath(); g.fill();
      g.fillStyle = bg; g.fillRect(cx - 1.6, cy - 5, 3.2, 8); g.fillRect(cx - 1.6, cy + 5, 3.2, 3); g.fillStyle = ink;
      x += gap + tri;
    });
  }
  g.restore();
  return finish(THREE, c, renderer);
}

export function coneTexture(THREE, renderer) {
  const [c, g] = canvas(32, 128);
  g.fillStyle = '#f0661c'; g.fillRect(0, 0, 32, 128);
  // reflective bands (cone UV: v=1 at the tip in three's ConeGeometry → canvas top)
  g.fillStyle = '#f7f4ee';
  g.fillRect(0, 34, 32, 16);
  g.fillRect(0, 66, 32, 12);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 118, 32, 10);
  return finish(THREE, c, renderer);
}

export function stripeTexture(THREE, renderer, a = '#f5c21b', b = '#1d1d22', bands = 8) {
  const [c, g] = canvas(16, 128);
  for (let i = 0; i < bands; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, (i * 128) / bands, 16, 128 / bands + 1); }
  return finish(THREE, c, renderer);
}

export function corrugatedTexture(THREE, renderer, base = '#b8452e') {
  const [c, g] = canvas(256, 128);
  g.fillStyle = base; g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, 0, 3, 128);
    g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x + 4, 0, 3, 128);
  }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 123, 256, 5);
  // a little rust and dust
  const r = rng(base.length * 31);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,70,40' : '230,215,190'},${0.08 + r() * 0.12})`; g.fillRect(r() * 256, r() * 128, 1 + r() * 3, 1 + r() * 6); }
  return finish(THREE, c, renderer);
}

export function radialTexture(THREE, renderer, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128, mid) {
  const [c, g] = canvas(size, size);
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  if (mid) grd.addColorStop(0.35, mid);
  grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return finish(THREE, c, renderer, { repeat: false });
}

export function netTexture(THREE, renderer) {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(40,120,70,0.75)';
  g.lineWidth = 2;
  for (let i = -128; i < 256; i += 12) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  g.fillStyle = 'rgba(45,130,80,0.22)'; g.fillRect(0, 0, 128, 128);
  return finish(THREE, c, renderer);
}

export function woodTexture(THREE, renderer) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#b8874f'; g.fillRect(0, 0, 64, 64);
  const r = rng(5);
  for (let y = 0; y < 64; y += 2) { g.fillStyle = `rgba(90,55,25,${0.05 + r() * 0.12})`; g.fillRect(0, y, 64, 1); }
  g.fillStyle = 'rgba(60,35,15,0.35)'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 31, 64, 2);
  return finish(THREE, c, renderer);
}

export function fenceTexture(THREE, renderer) {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(170,176,180,0.85)'; g.lineWidth = 1.4;
  for (let i = 0; i <= 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  g.strokeStyle = 'rgba(150,156,160,1)'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
  return finish(THREE, c, renderer);
}

export function signTexture(THREE, renderer, font = 'Impact, "Arial Black", sans-serif') {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#f5c21b'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1d1d22'; g.fillRect(0, 0, 256, 36);
  g.fillStyle = '#f5c21b'; g.font = `800 26px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('DANGER', 128, 19);
  g.fillStyle = '#1d1d22'; g.font = `800 38px ${font}`;
  g.fillText('KEEP OUT', 128, 84);
  g.lineWidth = 6; g.strokeStyle = '#1d1d22'; g.strokeRect(3, 3, 250, 122);
  return finish(THREE, c, renderer, { repeat: false });
}

export function windowTexture(THREE, renderer) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#2f5d7c'; g.fillRect(8, 12, 48, 30);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(10, 14, 18, 8);
  g.fillStyle = '#2f6db5'; g.fillRect(0, 50, 64, 6);
  return finish(THREE, c, renderer);
}
