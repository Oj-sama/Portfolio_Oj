// "The aim decides, the AI confirms": aim a tablet at the mobile-platform site and capture.
// Rules and numbers from the game: a hazard is credited only if aimed at; the model confirms it
// (green) when its top class is that hazard or it gives it P >= 0.6, otherwise the aim credits it
// (amber); nothing aimed at, or a hazard already fixed, gets red. Confidences: my Unity check.
const IMG = { key: 'work-at-heights/risk1-pirl-hunt-base-hud', w: 929, h: 692, cropTop: 121 };
const THRESHOLD = 0.6;
const HAZARDS = [
  { id: 'worker', name: 'Worker without a hard hat', cls: 'worker', box: [346, 240, 418, 332], model: { top: 'worker', pTop: 0.85, aimed: 'worker', p: 0.85 } },
  { id: 'gate', name: 'Guardrail gate', cls: 'gate', box: [314, 344, 450, 380], model: { top: 'stabiliser', pTop: 0.5, aimed: 'gate', p: 0.45 }, note: 'A real capture where the model was unsure.' },
  { id: 'step', name: 'Deformed step', cls: 'broken_ladder', box: [333, 505, 444, 612], model: { top: 'broken ladder', pTop: 0.84, aimed: 'broken ladder', p: 0.84 } },
  { id: 'foot', name: 'Stabiliser foot', cls: 'stabilization', box: [252, 612, 338, 692], model: { top: 'stabiliser', pTop: 0.95, aimed: 'stabiliser', p: 0.95 } },
  { id: 'light', name: 'Lighting', cls: null, box: [84, 276, 322, 346], model: null },
];
const MSG_TIME = { green: 4500, amber: 4500, red: 2500 };

const pct = (v) => `${Math.round(v * 1000) / 10}%`;

export function mount(el, app) {
  const base = (document.documentElement.dataset.base || '/').replace(/\/$/, '');
  const visH = IMG.h - IMG.cropTop;
  const box = (h) => {
    const [x0, y0, x1, y1] = h.box;
    return `left:${(x0 / IMG.w) * 100}%;top:${((y0 - IMG.cropTop) / visH) * 100}%;width:${((x1 - x0) / IMG.w) * 100}%;height:${((y1 - y0) / visH) * 100}%`;
  };
  el.innerHTML = `<div class="wah-aim">
  <div class="wah-aim-device">
    <div class="wah-aim-status" aria-hidden="true"><span class="wah-aim-led"></span><span>HAZARD HUNT · MOBILE PLATFORM</span><span class="wah-aim-score">Score <b>0</b></span></div>
    <div class="wah-aim-screen" tabindex="0" role="application" aria-roledescription="tablet viewfinder" aria-label="Tablet viewfinder. Move the reticle with the mouse, a finger, or the arrow keys; press Enter or Space to capture.">
      <img src="${base}/media/${IMG.key}-929.webp" alt="The mobile-platform hazard site: a worker without a hard hat on a mobile platform, its steps and feet, and a yellow floodlight tripod." draggable="false" style="top:${-(IMG.cropTop / visH) * 100}%">
      <div class="wah-aim-spots">${HAZARDS.map((h) => `<span class="wah-aim-spot" data-id="${h.id}" style="${box(h)}"><span class="wah-aim-spot-label">${h.name}</span>${h.id === 'worker' ? '<span class="wah-aim-hat" aria-hidden="true"></span>' : ''}<span class="wah-aim-safe" aria-hidden="true">SAFE +20</span></span>`).join('')}</div>
      <div class="wah-aim-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="wah-aim-flash" aria-hidden="true"></div>
      <div class="wah-aim-msg" role="status" aria-live="polite"></div>
    </div>
    <div class="wah-aim-controls">
      <button type="button" class="wah-aim-btn wah-aim-capture"><span class="wah-aim-shutter" aria-hidden="true"></span>Capture</button>
      <button type="button" class="wah-aim-btn wah-aim-show" aria-pressed="false">Show hazards</button>
      <button type="button" class="wah-aim-btn wah-aim-reset">Reset</button>
      <span class="wah-aim-found" aria-live="polite"><b>0</b> / ${HAZARDS.length} found</span>
    </div>
  </div>
  <div class="wah-aim-rule">
    <p class="wah-aim-rule-title">What happened on the last capture</p>
    <ol class="wah-aim-steps">
      <li data-step="aim"><span class="wah-aim-n">1</span><div><p>Aim: what is the tablet pointing at?</p><p class="wah-aim-out">Waiting for a capture</p></div></li>
      <li data-step="model"><span class="wah-aim-n">2</span><div><p>Model: top class = aimed, or P(aimed) ≥ 0.6?</p><p class="wah-aim-out">–</p></div></li>
      <li data-step="credit"><span class="wah-aim-n">3</span><div><p>Credit</p><p class="wah-aim-out">–</p></div></li>
    </ol>
    <div class="wah-aim-probs" hidden>
      <div class="wah-aim-bars"></div>
      <p class="wah-aim-note"></p>
    </div>
  </div>
</div>
<p class="wah-aim-caption">Base content: the mobile-platform site from the original hazard hunt (5 of its 8 hazards are in this shot). Confidences are real readings from the shipped model: my Unity check, and the gate from an unsure capture in play.</p>`;

  const screen = el.querySelector('.wah-aim-screen');
  const reticle = el.querySelector('.wah-aim-reticle');
  const flash = el.querySelector('.wah-aim-flash');
  const msg = el.querySelector('.wah-aim-msg');
  const scoreEl = el.querySelector('.wah-aim-score b');
  const foundEl = el.querySelector('.wah-aim-found b');
  const showBtn = el.querySelector('.wah-aim-show');
  const steps = Object.fromEntries([...el.querySelectorAll('.wah-aim-steps li')].map((li) => [li.dataset.step, li]));
  const probs = el.querySelector('.wah-aim-probs');
  const bars = el.querySelector('.wah-aim-bars');
  const note = el.querySelector('.wah-aim-note');
  const fixed = new Set();
  let aim = { x: 0.47, y: 0.3 };
  let score = 0, msgTimer = 0;

  const place = () => {
    reticle.style.left = `${aim.x * 100}%`;
    reticle.style.top = `${aim.y * 100}%`;
    const h = hazardAt(aim);
    reticle.classList.toggle('is-on', !!h);
  };
  const hazardAt = ({ x, y }) => {
    const px = x * IMG.w, py = IMG.cropTop + y * visH;
    const hits = HAZARDS.filter((h) => px >= h.box[0] && px <= h.box[2] && py >= h.box[1] && py <= h.box[3]);
    hits.sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]));
    return hits[0] || null;
  };
  const setStep = (key, state, text) => {
    const li = steps[key];
    li.dataset.state = state;
    li.querySelector('.wah-aim-out').innerHTML = text;
  };
  const show = (tone, html) => {
    clearTimeout(msgTimer);
    msg.className = `wah-aim-msg is-${tone}`;
    msg.innerHTML = html;
    msgTimer = setTimeout(() => { msg.className = 'wah-aim-msg'; }, MSG_TIME[tone]);
  };
  const bar = (label, v, kind) => `<div class="wah-aim-bar wah-aim-bar--${kind}"><span class="wah-aim-bar-label">${label}</span><span class="wah-aim-bar-track"><span class="wah-aim-bar-fill" style="width:${v * 100}%"></span><span class="wah-aim-bar-mark" style="left:${THRESHOLD * 100}%" title="0.6 threshold"></span></span><span class="wah-aim-bar-v">${pct(v)}</span></div>`;

  const capture = () => {
    if (app.motion.enabled) {
      flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on');
    }
    app.sound.play('tick', { pitch: 3200 });
    const h = hazardAt(aim);
    probs.hidden = true;
    if (!h) {
      setStep('aim', 'no', 'Nothing. Nothing is credited, whatever the model saw.');
      setStep('model', 'skip', 'Not asked');
      setStep('credit', 'red', 'None');
      show('red', '<b>No hazard here</b><span>Aim the tablet at a risk, then press Capture</span>');
      app.sound.play('buzz');
      return;
    }
    if (fixed.has(h.id)) {
      setStep('aim', 'yes', `${h.name}, already fixed`);
      setStep('model', 'skip', 'Not asked');
      setStep('credit', 'red', 'None: it already swapped to its safe version');
      show('red', '<b>No hazard here</b><span>This one is already safe</span>');
      app.sound.play('buzz');
      return;
    }
    setStep('aim', 'yes', `<b>${h.name}</b>`);
    let tone;
    if (!h.model) {
      tone = 'amber';
      setStep('model', 'no', 'No: the model has no class for it');
      note.textContent = `The model never learned “${h.name.toLowerCase()}”, so the aim credits it alone.`;
      bars.innerHTML = '';
      probs.hidden = false;
    } else {
      const m = h.model;
      const topIsAimed = m.top === m.aimed;
      const ok = topIsAimed || m.p >= THRESHOLD;
      tone = ok ? 'green' : 'amber';
      setStep('model', ok ? 'yes' : 'no', ok
        ? `Yes: ${topIsAimed ? 'top class' : `P(aimed) ${pct(m.p)} ≥ 0.6`} (${pct(m.p)})`
        : `No: top class is ${m.top} (${pct(m.pTop)}), aimed ${pct(m.p)} &lt; 0.6`);
      bars.innerHTML = topIsAimed ? bar(`${m.aimed} (aimed, top)`, m.p, 'aimed') : bar(`${m.top} (top)`, m.pTop, 'top') + bar(`${m.aimed} (aimed)`, m.p, 'aimed');
      note.textContent = h.note || 'The dashed line marks the 0.6 bar.';
      probs.hidden = false;
    }
    fixed.add(h.id);
    score += 20;
    scoreEl.textContent = String(score);
    foundEl.textContent = String(fixed.size);
    el.querySelector(`.wah-aim-spot[data-id="${h.id}"]`).classList.add('is-fixed', `is-${tone}`);
    setStep('credit', tone, tone === 'green' ? '+20 · green' : '+20 · amber');
    show(tone, tone === 'green' ? `<b>Computer Vision identified</b><span>${h.name}</span>` : `<b>Raycast identified</b><span>${h.name}</span>`);
    app.sound.play(tone === 'green' ? 'ding' : 'pop');
    if (fixed.size === HAZARDS.length) setTimeout(() => show('green', `<b>All ${HAZARDS.length} hazards found</b><span>Score ${score}</span>`), 1200);
  };

  const fromEvent = (e) => {
    const r = screen.getBoundingClientRect();
    aim = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    place();
  };
  const onMove = (e) => { if (e.pointerType === 'mouse') fromEvent(e); };
  const onDown = (e) => {
    fromEvent(e);
    if (e.pointerType !== 'mouse') return; // touch: aim first, capture on release
    capture();
  };
  const onUp = (e) => { if (e.pointerType !== 'mouse') capture(); };
  const onKey = (e) => {
    const step = e.shiftKey ? 0.06 : 0.02;
    if (e.key === 'ArrowLeft') aim.x = Math.max(0, aim.x - step);
    else if (e.key === 'ArrowRight') aim.x = Math.min(1, aim.x + step);
    else if (e.key === 'ArrowUp') aim.y = Math.max(0, aim.y - step);
    else if (e.key === 'ArrowDown') aim.y = Math.min(1, aim.y + step);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); capture(); return; }
    else return;
    e.preventDefault();
    place();
  };
  screen.addEventListener('pointermove', onMove);
  screen.addEventListener('pointerdown', onDown);
  screen.addEventListener('pointerup', onUp);
  screen.addEventListener('keydown', onKey);
  el.querySelector('.wah-aim-capture').addEventListener('click', capture);
  showBtn.addEventListener('click', () => {
    const on = showBtn.getAttribute('aria-pressed') !== 'true';
    showBtn.setAttribute('aria-pressed', String(on));
    el.querySelector('.wah-aim').classList.toggle('is-showing', on);
  });
  el.querySelector('.wah-aim-reset').addEventListener('click', () => {
    fixed.clear(); score = 0; scoreEl.textContent = '0'; foundEl.textContent = '0';
    el.querySelectorAll('.wah-aim-spot').forEach((s) => { s.className = 'wah-aim-spot'; });
    ['aim', 'model', 'credit'].forEach((k) => setStep(k, '', k === 'aim' ? 'Waiting for a capture' : '–'));
    probs.hidden = true;
    msg.className = 'wah-aim-msg';
  });
  place();

  return () => {
    clearTimeout(msgTimer);
    screen.removeEventListener('pointermove', onMove);
    screen.removeEventListener('pointerdown', onDown);
    screen.removeEventListener('pointerup', onUp);
    screen.removeEventListener('keydown', onKey);
    el.innerHTML = '';
  };
}
