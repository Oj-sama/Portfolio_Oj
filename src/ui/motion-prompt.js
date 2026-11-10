// When the device asks for reduced motion (e.g. Windows "Animation effects" off), the site starts paused.
// This prompt tells the visitor why and lets them switch the animated worlds on with one click.
export function mountMotionPrompt(app) {
  const { motion } = app;
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('oj-motion-prompt') === 'dismissed'; } catch { /* ignore */ }
  if (motion.enabled || motion.source !== 'system' || dismissed) return;

  const el = document.createElement('div');
  el.className = 'motion-prompt';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Animations are paused');
  el.innerHTML = `
    <p class="motion-prompt-text"><strong>The animated worlds are paused.</strong> Your device asks websites to reduce motion, so this site starts still.</p>
    <div class="motion-prompt-actions">
      <button type="button" class="btn btn--small" data-act="play"><span class="motion-prompt-play" aria-hidden="true"></span><span>Play animations</span></button>
      <button type="button" class="btn btn--ghost btn--small" data-act="keep"><span>Keep them paused</span></button>
    </div>`;
  document.body.appendChild(el);
  document.querySelector('[data-tool="motion"]')?.classList.add('is-calling');
  requestAnimationFrame(() => el.classList.add('is-in'));

  const close = () => {
    el.classList.remove('is-in');
    document.querySelector('[data-tool="motion"]')?.classList.remove('is-calling');
    setTimeout(() => el.remove(), 400);
  };
  el.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'play') { motion.set(true); close(); }
    if (act === 'keep') { motion.set(false); close(); }
  });
  // Any later toggle from the header button also answers the question.
  const off = motion.onChange(() => { close(); off(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.isConnected) { try { sessionStorage.setItem('oj-motion-prompt', 'dismissed'); } catch { /* ignore */ } close(); }
  });
}
