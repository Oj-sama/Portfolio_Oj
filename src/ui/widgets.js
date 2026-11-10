// Interactive page widgets: before/after sliders, image zoom, on-page nav state,
// copy-email buttons and chart tooltips. All work with animations off.

export function mountCompare(root) {
  const offs = [];
  root.querySelectorAll('[data-compare]').forEach((fig) => {
    const stage = fig.querySelector('.compare-stage');
    const range = fig.querySelector('.compare-range');
    const set = () => stage.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', set);
    set();
    offs.push(() => range.removeEventListener('input', set));
  });
  return () => offs.forEach((f) => f());
}

export function mountLightbox(root) {
  const onClick = (e) => {
    const img = e.target.closest('.media[data-zoom] img');
    if (!img) return;
    const fig = img.closest('figure');
    const src = (img.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(' ')[0]).pop() || img.currentSrc;
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', img.alt || 'Image');
    const cap = fig?.querySelector('figcaption')?.innerHTML || '';
    box.innerHTML = `<div><img src="${src}" alt="${img.alt.replace(/"/g, '&quot;')}">${cap ? `<p>${cap}</p>` : ''}</div><button class="lightbox-close" type="button" aria-label="Close">×</button>`;
    const prev = document.activeElement;
    const close = () => { box.remove(); document.removeEventListener('keydown', key); prev?.focus?.({ preventScroll: true }); };
    const key = (ev) => { if (ev.key === 'Escape') close(); };
    box.addEventListener('click', close);
    document.addEventListener('keydown', key);
    document.body.appendChild(box);
    box.querySelector('.lightbox-close').focus();
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

export function mountToc(root) {
  const links = [...root.querySelectorAll('.toc a[data-toc]')];
  if (!links.length) return () => {};
  const byId = new Map(links.map((a) => [a.dataset.toc, a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const a = byId.get(e.target.id);
      if (!a) continue;
      if (e.isIntersecting) {
        links.forEach((l) => l.classList.toggle('is-current', l === a));
        a.classList.add('is-visited');
        root.dispatchEvent(new CustomEvent('section:enter', { detail: { id: e.target.id }, bubbles: true }));
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = document.getElementById(a.dataset.toc); if (s) io.observe(s); });
  return () => io.disconnect();
}

export function mountCopy(root) {
  const onClick = async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const label = b.querySelector('span') || b;
    const old = label.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); label.textContent = 'Copied'; }
    catch { label.textContent = b.dataset.copy; }
    setTimeout(() => { label.textContent = old; }, 1600);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

const fmt = (v, f) => (v == null ? '–' : f === 'pct' ? `${(v * 100).toFixed(1)}%` : f === 'money' ? `$${v.toLocaleString('en-US')}` : v.toLocaleString('en-US'));

export function mountCharts(root) {
  const offs = [];
  root.querySelectorAll('.chart--line[data-chart]').forEach((fig) => {
    const data = JSON.parse(fig.dataset.chart);
    const svg = fig.querySelector('svg');
    const plot = fig.querySelector('.chart-plot');
    const tip = fig.querySelector('.ch-tip');
    const hover = svg.querySelector('.ch-hover');
    const cross = svg.querySelector('.ch-cross');
    const { box } = data;
    const dots = data.series.map((s, i) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', '5'); c.setAttribute('class', `ch-series--${i + 1}`); c.style.fill = `var(--chart-${i + 1})`; c.style.opacity = '0';
      hover.appendChild(c); return c;
    });
    const X = (v) => box.l + ((v - box.xmin) / (box.xmax - box.xmin || 1)) * box.w;
    const Y = (v) => box.t + (1 - (v - box.ymin) / (box.ymax - box.ymin || 1)) * box.h;
    const show = (i) => {
      const x = X(data.x[i]);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x);
      dots.forEach((d, si) => { const v = data.series[si].values[i]; d.setAttribute('cx', x); d.setAttribute('cy', Y(v)); d.style.opacity = '1'; });
      tip.innerHTML = `<b>${data.xlabel} ${data.x[i]}</b><br>` + data.series.map((s, si) => `<span class="k" style="background:var(--chart-${si + 1})"></span>${s.name}: <b>${fmt(s.values[i], data.yfmt)}</b>`).join('<br>');
      const r = svg.getBoundingClientRect();
      const top = Math.min(...data.series.map((s) => Y(s.values[i])));
      tip.style.left = `${(x / box.W) * r.width}px`;
      tip.style.top = `${(top / box.H) * r.height - 8}px`;
      tip.hidden = false;
      plot.classList.add('is-hover');
    };
    const hide = () => { tip.hidden = true; plot.classList.remove('is-hover'); dots.forEach((d) => { d.style.opacity = '0'; }); };
    const move = (e) => {
      const r = svg.getBoundingClientRect();
      const vx = ((e.clientX - r.left) / r.width) * box.W;
      const v = box.xmin + ((vx - box.l) / box.w) * (box.xmax - box.xmin);
      let best = 0;
      data.x.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(data.x[best] - v)) best = i; });
      show(best);
    };
    let kb = data.x.length - 1;
    const key = (e) => {
      if (e.key === 'ArrowRight') kb = Math.min(data.x.length - 1, kb + 1);
      else if (e.key === 'ArrowLeft') kb = Math.max(0, kb - 1);
      else return;
      e.preventDefault(); show(kb);
    };
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('keydown', key);
    svg.addEventListener('focus', () => show(kb));
    svg.addEventListener('blur', hide);
    offs.push(() => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerleave', hide); svg.removeEventListener('keydown', key); });
  });
  return () => offs.forEach((f) => f());
}

// Clips play muted while on screen (if animations are on); the button always gives control.
export function mountVideos(root, app) {
  const vids = [...root.querySelectorAll('[data-video]')];
  if (!vids.length) return () => {};
  const offs = [];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target.querySelector('video');
      if (e.isIntersecting && app.motion.enabled && !e.target.dataset.userPaused) v.play().catch(() => {});
      else v.pause();
    }
  }, { threshold: 0.35 });
  vids.forEach((fig) => {
    const v = fig.querySelector('video');
    const btn = fig.querySelector('.video-toggle');
    const sync = () => {
      const playing = !v.paused;
      btn.setAttribute('aria-pressed', String(playing));
      btn.querySelector('.sr-only').textContent = playing ? 'Pause clip' : 'Play clip';
      fig.classList.toggle('is-playing', playing);
    };
    const click = () => {
      if (v.paused) { delete fig.dataset.userPaused; v.play().catch(() => {}); }
      else { fig.dataset.userPaused = '1'; v.pause(); }
    };
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    btn.addEventListener('click', click);
    io.observe(fig);
    sync();
    offs.push(() => { btn.removeEventListener('click', click); v.pause(); });
  });
  return () => { io.disconnect(); offs.forEach((f) => f()); };
}
