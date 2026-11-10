// Dafoor page-change cinematic: pill tiles flip in to cover the screen, a question card drops,
// the clock ticks, the right answer lights up lime with a ding, then the card flips away in a
// burst of confetti and the tiles pop open on the Dafoor page (where the 3D confetti carries on).
const QUIZZES = [
  { q: 'Which world is next?', worlds: true },
  { q: 'How long do you get per question?', a: ['5 seconds', '10 seconds', '15 seconds', '30 seconds'], c: 2 },
  { q: 'How many questions in a match?', a: ['5', '10', '15', '20'], c: 1 },
  { q: 'What’s the best score for one answer?', a: ['15 points', '21 points', '25 points', '100 points'], c: 1 },
  { q: 'What’s the top rank called?', a: ['Legend', 'Champion', 'Grandmaster', 'Dafoor'], c: 3 },
];
const LETTERS = 'ABCD';
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let state = null;

function pickQuiz(t) {
  let i = 0;
  try { i = +(sessionStorage.getItem('oj-dq-quiz') || 0); sessionStorage.setItem('oj-dq-quiz', String((i + 1) % QUIZZES.length)); } catch { /* ignore */ }
  const quiz = QUIZZES[i % QUIZZES.length];
  const projects = t.app?.site?.projects || [];
  const target = t.project?.title || t.toTitle || 'Dafoor';
  if (quiz.worlds || !t.project || t.project.slug !== 'dafoor') {
    const others = shuffle(projects.filter((p) => p.title !== target).map((p) => p.title)).slice(0, 3);
    while (others.length < 3) others.push(['The lobby', 'A loading screen', 'Level 13'][others.length]);
    const answers = shuffle([target, ...others]);
    return { q: t.project ? 'Which world is next?' : 'Where are we going?', a: answers, c: answers.indexOf(target), meta: t.project ? `World ${String(t.project.index + 1).padStart(2, '0')}` : 'Next stop' };
  }
  return { q: quiz.q, a: quiz.a, c: quiz.c, meta: 'Dafoor · Q 01/10' };
}

export async function cover(t) {
  const { gsap, layer } = t;
  const quiz = pickQuiz(t);
  const vw = window.innerWidth, vh = window.innerHeight;
  const rows = vh < 560 ? 5 : 6;
  const cols = Math.max(3, Math.round((rows * (vw / vh)) / 1.7));
  const root = document.createElement('div');
  root.className = 'dq-tx';
  const tiles = [];
  let tilesHtml = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c / cols) * 100, y = (r / rows) * 100;
      tilesHtml += `<div class="dq-tx-tile" style="left:calc(${x}% - 1px);top:calc(${y}% - 1px);width:calc(${100 / cols}% + 2px);height:calc(${100 / rows}% + 2px);background-position:${-(c / cols) * vw}px ${-(r / rows) * vh}px"></div>`;
    }
  }
  root.innerHTML = `
    <div class="dq-tx-tiles">${tilesHtml}</div>
    <div class="dq-tx-rays"></div>
    <div class="dq-tx-stage">
      <div class="dq-tx-card" role="presentation">
        <div class="dq-tx-head">
          <span class="dq-tx-meta">${esc(quiz.meta)}</span>
          <span class="dq-tx-timer"><svg viewBox="0 0 40 40"><circle class="t-track" cx="20" cy="20" r="16"/><circle class="t-fill" cx="20" cy="20" r="16" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/></svg><b>15</b></span>
        </div>
        <div class="dq-tx-body">
          <p class="dq-tx-question">${esc(quiz.q)}</p>
          <ol class="dq-tx-answers">
            ${quiz.a.map((a, i) => `<li class="dq-tx-pill" data-i="${i}"><span class="l">${LETTERS[i]}</span><span class="a">${esc(a)}</span><span class="d"></span></li>`).join('')}
          </ol>
        </div>
      </div>
    </div>
    <canvas class="dq-tx-confetti"></canvas>`;
  layer.appendChild(root);
  root.querySelectorAll('.dq-tx-tile').forEach((el) => tiles.push(el));
  const card = root.querySelector('.dq-tx-card');
  const pills = [...root.querySelectorAll('.dq-tx-pill')];
  const fill = root.querySelector('.dq-tx-timer .t-fill');
  const secs = root.querySelector('.dq-tx-timer b');
  const rays = root.querySelector('.dq-tx-rays');

  // tiles flip in from wherever the click happened
  const tr = t.trigger?.getBoundingClientRect?.();
  const ox = tr ? (tr.left + tr.width / 2) / vw : 0.5, oy = tr ? (tr.top + tr.height / 2) / vh : 0.5;
  const from = [Math.min(rows - 1, Math.max(0, Math.floor(oy * rows))), Math.min(cols - 1, Math.max(0, Math.floor(ox * cols)))];

  state = { root, tiles, card, pills, quiz, rows, cols, raf: 0 };

  const tl = gsap.timeline();
  gsap.set(tiles, { scale: 0, borderRadius: '999px' });
  gsap.set(card, { yPercent: -160, rotation: -7, transformPerspective: 1200 });
  gsap.set(pills, { x: (i) => (i % 2 ? 80 : -80), opacity: 0 });
  tl.to(tiles, { scale: 1.04, borderRadius: 0, duration: 0.42, ease: 'back.out(1.5)', stagger: { grid: [rows, cols], from, amount: 0.32 } }, 0);
  tl.to(rays, { opacity: 1, rotation: 25, duration: 1.2, ease: 'none' }, 0.2);
  tl.to(card, { yPercent: 0, rotation: 0, duration: 0.55, ease: 'back.out(1.35)' }, 0.18);
  tl.to(pills, { x: 0, opacity: 1, duration: 0.34, ease: 'back.out(1.8)', stagger: 0.055 }, 0.42);
  // the clock ticks down a few seconds
  const clock = { v: 15 };
  tl.to(clock, { v: 12.2, duration: 0.55, ease: 'none', onUpdate: () => { fill.setAttribute('stroke-dashoffset', String((1 - clock.v / 15).toFixed(3))); const s = Math.ceil(clock.v); if (secs.textContent !== String(s)) { secs.textContent = String(s); t.app?.sound?.play('tick', { pitch: 2200 }); } } }, 0.42);
  // the right answer locks in
  tl.add(() => {
    pills.forEach((p, i) => p.classList.add(i === quiz.c ? 'is-correct' : 'is-wrong'));
    t.app?.sound?.play('ding', { pitch: 880 });
  }, 0.98);
  tl.fromTo(pills[quiz.c], { scale: 1 }, { scale: 1.07, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.98);
  await tl;
}

export async function reveal(t) {
  const { gsap } = t;
  const s = state;
  if (!s) return;
  const { root, tiles, card, pills, quiz, rows, cols } = s;
  const correct = pills[quiz.c];
  const r = correct.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

  // 2D confetti in the overlay; the 3D world below bursts from the same spot as the tiles open
  confetti2d(root.querySelector('.dq-tx-confetti'), cx, cy);
  t.app?.sound?.play('pop', { pitch: 700 });
  t.stage?.signal?.('confetti', { x: cx / window.innerWidth, y: cy / window.innerHeight, n: 130, power: 1.25, z: 2 });

  const tl = gsap.timeline();
  tl.to(pills.filter((p) => p !== correct), { x: (i) => (i % 2 ? 140 : -140), opacity: 0, duration: 0.3, ease: 'power2.in', stagger: 0.03 }, 0.05);
  tl.to(card, { rotationX: 78, yPercent: -30, opacity: 0, duration: 0.42, ease: 'power2.in', transformPerspective: 1200 }, 0.22);
  tl.to(root.querySelector('.dq-tx-rays'), { opacity: 0, duration: 0.3 }, 0.3);
  tl.to(tiles, { scale: 0, borderRadius: '999px', duration: 0.46, ease: 'power2.in', stagger: { grid: [rows, cols], from: 'center', amount: 0.34 } }, 0.38);
  await tl;
  cancelAnimationFrame(s.raf);
  root.remove();
  state = null;
}

function confetti2d(canvas, x, y) {
  if (!canvas || !state) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const colors = ['#86ef04', '#ffc715', '#00c6ff', '#ffffff', '#ff5fa2', '#a584f9', '#ff8413'];
  const parts = Array.from({ length: 150 }, () => {
    const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 12;
    return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, w: 7 + Math.random() * 8, h: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, c: colors[(Math.random() * colors.length) | 0] };
  });
  const t0 = performance.now();
  const step = (now) => {
    const age = (now - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.vy += 0.42; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - age / 1.3);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.5)));
      ctx.restore();
    }
    if (age < 1.3 && state) state.raf = requestAnimationFrame(step);
  };
  state.raf = requestAnimationFrame(step);
}
