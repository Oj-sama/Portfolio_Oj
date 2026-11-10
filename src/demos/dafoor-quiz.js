// "Play a round with the real scoring": five questions, a 15-second clock, one hint per
// question, and Dafoor's exact points table (brief §6.2) against an AI opponent.
const BASE = { easy: 5, medium: 10, hard: 15 };
const PENALTY = { easy: 4, medium: 3, hard: 2 };
// [answer time under (s), speed bonus for easy, medium, hard]
const BANDS = [
  [0.75, '< 0.75 s', [2, 3, 4]],
  [1.5, '0.75–1.5', [4, 5, 6]],
  [2.5, '1.5–2.5', [3, 4, 5]],
  [4, '2.5–4', [2, 3, 4]],
  [5, '4–5', [1, 2, 3]],
  [15, '5–15', [0, 1, 0]],
];
const DIFF = ['easy', 'medium', 'hard'];
const AI_LEVELS = [['Easy', 0.35], ['Medium', 0.6], ['Hard', 0.85]];
const QUESTIONS = [
  { d: 'easy', q: 'In Dafoor, how long do you get per question?', a: ['5 seconds', '10 seconds', '15 seconds', '30 seconds'], c: 2 },
  { d: 'medium', tf: true, q: 'True or false: answering in under 0.75 s earns Dafoor’s biggest speed bonus.', a: ['True', 'False'], c: 1 },
  { d: 'medium', q: 'What does a hint do on a multiple-choice question?', a: ['Hides one wrong answer', 'Shows the right answer', 'Adds five seconds', 'Doubles your points'], c: 0 },
  { d: 'hard', q: 'In Cleaning Simulator VR, what does the first power washer cost?', a: ['$600', '$1,000', '$1,500', '$4,000'], c: 2 },
  { d: 'hard', q: 'In Shadow Links, how close does the Killer get before the lantern flickers?', a: ['3 m', '7 m', '12 m', '16 m'], c: 1 },
];
const LIMIT = 15;
const band = (t) => BANDS.findIndex(([max]) => t < max);
const points = (d, t) => BASE[d] + BANDS[Math.max(0, band(t))][2][DIFF.indexOf(d)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const BULB = '<svg viewBox="0 0 26 34" aria-hidden="true"><path d="M13 1.5a10.5 10.5 0 0 0-6.2 19c1.4 1 2.2 2.4 2.2 4V26h8v-1.5c0-1.6.8-3 2.2-4A10.5 10.5 0 0 0 13 1.5z" fill="#895df8"/><path d="M9 28h8v2.2a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" fill="#5b36f0"/><path d="M13 7v7.5M13 18.2v.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const RING = (cls) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="t-track" cx="20" cy="20" r="16"/><circle class="t-fill ${cls || ''}" cx="20" cy="20" r="16" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/></svg>`;

export function mount(el, app) {
  const reduced = () => !app.motion?.enabled;
  const sound = (n, o) => app.sound?.play(n, o);
  let aiLevel = 1;
  let raf = 0;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };

  el.innerHTML = `
  <div class="dq-demo">
    <div class="dq-phone" data-phone>
      <div class="dq-top">
        <div class="dq-top-row">
          <div class="dq-timer" data-timer>${RING()}<span data-secs>15</span></div>
          <button class="dq-hint" type="button" data-hint disabled title="Use a hint (H)">${BULB}<span data-hint-label>Hint</span></button>
        </div>
        <div class="dq-players">
          <div class="dq-player is-you"><span class="dq-player-name">You</span><span class="dq-player-score" data-you>0</span></div>
          <div class="dq-player"><span class="dq-player-name" data-ai-name>AI · Medium</span><span class="dq-player-score" data-ai>0</span></div>
        </div>
      </div>
      <div class="dq-sheet" data-sheet></div>
      <canvas class="dq-confetti" data-confetti aria-hidden="true"></canvas>
    </div>
    <div class="dq-side">
      <div class="dq-panel">
        <h4>This answer</h4>
        <div class="dq-break" data-break><p class="dq-break-hint">Answer a question to see its points worked out.</p></div>
      </div>
      <div class="dq-panel">
        <h4>Dafoor’s points table</h4>
        <table class="dq-mini" data-mini>
          <thead><tr><th scope="col">Time</th><th scope="col">Easy</th><th scope="col">Medium</th><th scope="col">Hard</th></tr></thead>
          <tbody>
            ${BANDS.map(([, label, bonus], r) => `<tr><th scope="row">${label}</th>${DIFF.map((d, c) => { const v = BASE[d] + bonus[c]; return `<td data-cell="${r}-${c}" style="--h:${(v / 21).toFixed(2)}">${v}</td>`; }).join('')}</tr>`).join('')}
            <tr><th scope="row">Wrong</th>${DIFF.map((d, c) => `<td class="neg" data-cell="w-${c}" style="--h:${(PENALTY[d] / 4 * 0.55).toFixed(2)}">−${PENALTY[d]}</td>`).join('')}</tr>
          </tbody>
        </table>
      </div>
      <div class="dq-panel">
        <h4>Your round</h4>
        <ol class="dq-log" data-log><li><span>Five questions, easy to hard</span><b class="zero">0</b></li></ol>
      </div>
    </div>
    <p class="dq-sr" aria-live="polite" data-live></p>
  </div>`;

  const $ = (s) => el.querySelector(s);
  const sheet = $('[data-sheet]');
  const timerEl = $('[data-timer]');
  const ring = timerEl.querySelector('.t-fill');
  const secsEl = $('[data-secs]');
  const hintBtn = $('[data-hint]');
  const youEl = $('[data-you]');
  const aiEl = $('[data-ai]');
  const breakEl = $('[data-break]');
  const logEl = $('[data-log]');
  const live = $('[data-live]');
  const confettiCanvas = $('[data-confetti]');

  let round = null; // per-round state
  let q = null;     // per-question state

  // ---------- screens ----------
  function startScreen() {
    stopClock();
    clearTimers();
    hintBtn.disabled = true;
    setRing(1); secsEl.textContent = '15'; timerEl.classList.remove('is-low');
    sheet.innerHTML = `<div class="dq-screen">
      <h4>Ready to play?</h4>
      <p>Five questions, 15 seconds each. Difficulty sets the base, speed adds a bonus, and a wrong answer costs points. Pick your opponent:</p>
      <div class="dq-levels" role="group" aria-label="AI opponent level">${AI_LEVELS.map(([n, acc], i) => `<button class="dq-level" type="button" data-level="${i}" aria-pressed="${i === aiLevel}">${n} · ${Math.round(acc * 100)}%</button>`).join('')}</div>
      <button class="dq-btn" type="button" data-start>Start</button>
    </div>`;
    sheet.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => {
      aiLevel = +b.dataset.level;
      sheet.querySelectorAll('[data-level]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('[data-ai-name]').textContent = `AI · ${AI_LEVELS[aiLevel][0]}`;
      sound('tick');
    }));
    sheet.querySelector('[data-start]').addEventListener('click', begin);
  }

  function begin() {
    round = { i: -1, you: 0, ai: 0, log: [] };
    youEl.textContent = '0'; aiEl.textContent = '0';
    logEl.innerHTML = '';
    breakEl.innerHTML = '<p class="dq-break-hint">Answer a question to see its points worked out.</p>';
    clearMini();
    sound('pop');
    if (reduced()) { nextQuestion(); return; }
    let n = 3;
    const step = () => {
      if (n === 0) { nextQuestion(); return; }
      sheet.innerHTML = `<div class="dq-screen"><span class="dq-count" aria-hidden="true">${n}</span><p>Get ready…</p></div>`;
      const c = sheet.querySelector('.dq-count');
      app.gsap?.fromTo(c, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2)' });
      sound('tick', { pitch: 1500 + (3 - n) * 300 });
      n--;
      later(step, 520);
    };
    step();
  }

  function nextQuestion() {
    round.i += 1;
    if (round.i >= QUESTIONS.length) { results(); return; }
    const src = QUESTIONS[round.i];
    const order = src.tf ? src.a.map((_, k) => k) : shuffle(src.a.map((_, k) => k));
    const acc = AI_LEVELS[aiLevel][1];
    q = {
      src, order, start: 0, done: false, hinted: false,
      you: null, // { t, pick, pts }
      ai: { at: 5 + Math.random() * 2, right: Math.random() < acc, done: false },
    };
    sheet.innerHTML = `
      <div class="dq-answered"><span data-ans-count>0/2</span><span class="dq-answered-bar"><span data-ans-bar></span></span></div>
      <div class="dq-qcard">
        <span class="dq-badge dq-badge--${src.d}">${src.d}</span><span class="dq-qnum">Q ${round.i + 1}/${QUESTIONS.length}</span>
        <p class="dq-question" id="dq-q-${round.i}">${src.q}</p>
        <ul class="dq-answers" aria-labelledby="dq-q-${round.i}">
          ${order.map((k, pos) => `<li><button class="dq-answer" type="button" data-pick="${k}"><span class="k">${String.fromCharCode(65 + pos)}</span><span class="t">${src.a[k]}</span><span class="pct" data-pct></span><span class="d" aria-hidden="true"></span></button></li>`).join('')}
        </ul>
      </div>
      <div class="dq-next" data-next-wrap hidden><button class="dq-btn dq-btn--small" type="button" data-next>${round.i === QUESTIONS.length - 1 ? 'See results' : 'Next question'}</button></div>`;
    sheet.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.pick, b)));
    sheet.querySelector('[data-next]').addEventListener('click', advance);
    hintBtn.disabled = false;
    hintBtn.querySelector('[data-hint-label]').textContent = 'Hint';
    if (!reduced()) {
      app.gsap?.fromTo(sheet.querySelectorAll('.dq-badge, .dq-qnum, .dq-question, .dq-answers > li'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'back.out(1.6)', clearProps: 'opacity,transform' });
    }
    live.textContent = `Question ${round.i + 1} of ${QUESTIONS.length}, ${src.d}: ${src.q}`;
    q.start = performance.now();
    startClock();
  }

  // ---------- clock ----------
  function setRing(frac) { ring.setAttribute('stroke-dashoffset', String((1 - frac).toFixed(4))); }
  function startClock() {
    stopClock();
    let lastSec = 15;
    const tick = () => {
      const t = (performance.now() - q.start) / 1000;
      const left = Math.max(0, LIMIT - t);
      setRing(left / LIMIT);
      const s = Math.ceil(left);
      if (s !== lastSec) {
        secsEl.textContent = String(s);
        if (s <= 3 && s > 0) sound('tick', { pitch: 2600 });
        lastSec = s;
      }
      timerEl.classList.toggle('is-low', left <= 5);
      if (!q.ai.done && t >= q.ai.at) aiAnswer();
      if (left <= 0) { timeout(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function stopClock() { cancelAnimationFrame(raf); raf = 0; }

  function setAnswered() {
    const n = (q.you ? 1 : 0) + (q.ai.done ? 1 : 0);
    const c = sheet.querySelector('[data-ans-count]');
    const bar = sheet.querySelector('[data-ans-bar]');
    if (c) c.textContent = `${n}/2`;
    if (bar) bar.style.width = `${n * 50}%`;
  }

  function aiAnswer() {
    if (q.ai.done) return;
    q.ai.done = true;
    q.ai.pts = q.ai.right ? points(q.src.d, q.ai.at) : 0; // the AI answers after 5 s and is never penalised
    round.ai += q.ai.pts;
    aiEl.textContent = String(round.ai);
    if (!reduced()) app.gsap?.fromTo(aiEl, { scale: 1.4 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
    setAnswered();
  }

  // ---------- hint ----------
  function useHint() {
    if (!q || q.hinted || q.you || q.done) return;
    q.hinted = true;
    hintBtn.disabled = true;
    hintBtn.querySelector('[data-hint-label]').textContent = 'Used';
    sound('pop', { pitch: 1200 });
    if (q.src.tf) {
      // true/false: show a 60/40 split, 60% on the right answer
      sheet.querySelectorAll('[data-pick]').forEach((b) => { b.querySelector('[data-pct]').textContent = +b.dataset.pick === q.src.c ? '60%' : '40%'; });
      live.textContent = 'Hint: the split is 60 to 40.';
    } else {
      // multiple choice: hide one wrong option at random
      const wrong = [...sheet.querySelectorAll('[data-pick]')].filter((b) => +b.dataset.pick !== q.src.c && !b.classList.contains('is-hidden'));
      const b = wrong[(Math.random() * wrong.length) | 0];
      b.classList.add('is-hidden'); b.disabled = true; b.setAttribute('aria-hidden', 'true');
      live.textContent = `Hint: ${q.src.a[+b.dataset.pick]} is wrong.`;
    }
  }
  hintBtn.addEventListener('click', useHint);

  // ---------- answering ----------
  function answer(pick, btn) {
    if (!q || q.you || q.done) return;
    const hadFocus = el.contains(document.activeElement);
    const t = (performance.now() - q.start) / 1000;
    if (t >= LIMIT) return;
    const right = pick === q.src.c;
    const pts = right ? points(q.src.d, t) : -PENALTY[q.src.d];
    q.you = { t, pick, pts, right };
    const before = round.you;
    round.you = Math.max(0, round.you + pts); // solo totals never drop below 0
    youEl.textContent = String(round.you);
    hintBtn.disabled = true;
    btn.classList.add('is-picked');
    sheet.querySelectorAll('[data-pick]').forEach((b) => {
      b.disabled = true;
      if (+b.dataset.pick === q.src.c) b.classList.add('is-right');
    });
    if (!right) btn.classList.add('is-bad');
    sound(right ? 'ding' : 'buzz', right ? { pitch: 760 + pts * 18 } : undefined);
    floatPoints(btn, pts);
    showBreak(q.src.d, t, right, pts, before);
    setAnswered();
    // The AI's answer time is fixed at 5–7 s; if you were faster, it resolves now.
    if (!q.ai.done) later(aiAnswer, reduced() ? 0 : 450);
    round.log.push({ n: round.i + 1, d: q.src.d, t, pts, right });
    addLog(round.log[round.log.length - 1]);
    finish(hadFocus);
  }

  function timeout() {
    if (q.you || q.done) return;
    q.you = { t: LIMIT, pick: -1, pts: 0, right: false, none: true };
    secsEl.textContent = '0';
    setRing(0);
    hintBtn.disabled = true;
    sheet.querySelectorAll('[data-pick]').forEach((b) => { b.disabled = true; if (+b.dataset.pick === q.src.c) b.classList.add('is-right'); });
    if (!q.ai.done) aiAnswer();
    sound('buzz');
    breakEl.innerHTML = `<p class="dq-break-line">No answer <span class="eq">→</span> <span class="tot">0</span></p><p class="dq-break-hint">The clock ran out: no points, no penalty.</p>`;
    clearMini();
    round.log.push({ n: round.i + 1, d: q.src.d, t: LIMIT, pts: 0, none: true });
    addLog(round.log[round.log.length - 1]);
    live.textContent = 'Time is up. No points.';
    finish(el.contains(document.activeElement));
  }

  function finish(focusNext) {
    q.done = true;
    stopClock();
    const wrap = sheet.querySelector('[data-next-wrap]');
    wrap.hidden = false;
    if (!reduced()) app.gsap?.fromTo(wrap, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, delay: 0.25, ease: 'back.out(2)', clearProps: 'opacity,transform' });
    if (focusNext) wrap.querySelector('button').focus({ preventScroll: true });
  }

  function advance() {
    if (!q?.done) return;
    q = null;
    nextQuestion();
  }

  // ---------- feedback ----------
  function floatPoints(btn, pts) {
    const f = document.createElement('span');
    f.className = `dq-float ${pts >= 0 ? 'pos' : 'neg'}`;
    f.textContent = fmt(pts);
    btn.appendChild(f);
    if (reduced() || !app.gsap) return;
    app.gsap.fromTo(f, { y: 8, opacity: 0, scale: 0.6 }, { y: -26, opacity: 1, scale: 1.15, duration: 0.5, ease: 'back.out(2.4)' });
    app.gsap.to(f, { opacity: 0, y: -40, duration: 0.4, delay: 1.1 });
  }

  function clearMini() { el.querySelectorAll('.dq-mini td.is-on').forEach((c) => c.classList.remove('is-on')); }

  function showBreak(d, t, right, pts, before) {
    clearMini();
    const col = DIFF.indexOf(d);
    const time = `${t.toFixed(1)} s`;
    let html;
    if (right) {
      const b = band(t);
      const bonus = BANDS[b][2][col];
      el.querySelector(`[data-cell="${b}-${col}"]`)?.classList.add('is-on');
      html = `<p class="dq-break-line">${cap(d)} · ${time} <span class="eq">→</span> ${BASE[d]} + ${bonus} = <span class="tot pos">${pts}</span></p>
        <p class="dq-break-hint">Base ${BASE[d]} for ${d}, plus ${bonus} for answering in the ${BANDS[b][1].replace('< ', 'under ')} band.${b === 0 ? ' Fast, but the bonus peaks a beat later, at 0.75–1.5 s.' : b === 1 ? ' That’s the peak band.' : ''}</p>`;
    } else {
      el.querySelector(`[data-cell="w-${col}"]`)?.classList.add('is-on');
      const floored = before + pts < 0;
      html = `<p class="dq-break-line">${cap(d)} · wrong <span class="eq">→</span> <span class="tot neg">−${PENALTY[d]}</span></p>
        <p class="dq-break-hint">A wrong ${d} answer costs ${PENALTY[d]}.${floored ? ' Your total can’t drop below 0 in solo.' : ''}</p>`;
    }
    breakEl.innerHTML = html;
    if (!reduced()) app.gsap?.fromTo(breakEl.children, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.08, clearProps: 'opacity,transform' });
    live.textContent = right ? `Right. ${BASE[d]} plus ${pts - BASE[d]} for speed: ${pts} points.` : `Wrong. Minus ${PENALTY[d]}.`;
  }

  function addLog(e) {
    const li = document.createElement('li');
    const cls = e.none ? 'zero' : e.pts >= 0 ? 'pos' : 'neg';
    li.innerHTML = `<span>Q${e.n} · ${cap(e.d)} · ${e.none ? 'no answer' : `${e.t.toFixed(1)} s`}</span><b class="${cls}">${e.none ? '0' : fmt(e.pts)}</b>`;
    logEl.appendChild(li);
  }

  // ---------- results ----------
  function results() {
    stopClock();
    hintBtn.disabled = true;
    const you = round.you, ai = round.ai;
    const first = you >= ai;
    const tie = you === ai;
    sheet.innerHTML = `<div class="dq-screen">
      <h4>${tie ? 'A tie!' : first ? 'You win!' : 'The AI wins'}</h4>
      <span class="dq-place">${first ? '1st' : '2nd'}</span>
      <div class="dq-final"><div><b>${you}</b><span>You</span></div><div><b>${ai}</b><span>AI · ${AI_LEVELS[aiLevel][0]}</span></div></div>
      <p>${tie ? 'Dafoor has no tie-break rule; here, a tie shares first place.' : `The best possible round here is 81 points.`}</p>
      <p class="dq-rewards">First place pays 100 coins and +10 trophies, and the XP you earn is your score: <strong>${you}</strong>.</p>
      <button class="dq-btn" type="button" data-again>Play again</button>
    </div>`;
    sheet.querySelector('[data-again]').addEventListener('click', startScreen);
    sound(first ? 'coin' : 'tick');
    live.textContent = `${tie ? 'Tie' : first ? 'You win' : 'The AI wins'}: ${you} to ${ai}.`;
    if (!reduced()) app.gsap?.fromTo(sheet.querySelectorAll('.dq-screen > *'), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'back.out(1.7)', clearProps: 'opacity,transform' });
    if (first && !reduced()) confetti();
  }

  // ---------- confetti ----------
  let confettiRaf = 0;
  function confetti() {
    const c = confettiCanvas;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = r.width * dpr; c.height = r.height * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const colors = ['#86ef04', '#ffc715', '#00c6ff', '#ffffff', '#ff5fa2', '#a584f9'];
    const parts = Array.from({ length: 140 }, () => ({
      x: r.width / 2 + (Math.random() - 0.5) * 60, y: r.height * 0.42,
      vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 11 - 4,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    cancelAnimationFrame(confettiRaf);
    const step = (now) => {
      const age = (now - t0) / 1000;
      ctx.clearRect(0, 0, r.width, r.height);
      for (const p of parts) {
        p.vy += 0.32; p.vx *= 0.99; p.vy *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, 1 - age / 2.6);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.7)));
        ctx.restore();
      }
      if (age < 2.6) confettiRaf = requestAnimationFrame(step); else ctx.clearRect(0, 0, r.width, r.height);
    };
    confettiRaf = requestAnimationFrame(step);
  }

  // ---------- keyboard: 1–4 or A–D to answer, H for a hint ----------
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!q || q.done) return;
    const k = e.key.toLowerCase();
    if (k === 'h') { e.preventDefault(); useHint(); return; }
    const idx = '1234'.indexOf(k) > -1 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
    if (idx < 0) return;
    const btn = sheet.querySelectorAll('[data-pick]')[idx];
    if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
  };
  el.addEventListener('keydown', onKey);

  startScreen();

  return () => {
    stopClock();
    clearTimers();
    cancelAnimationFrame(confettiRaf);
    el.removeEventListener('keydown', onKey);
    el.innerHTML = '';
  };
}
