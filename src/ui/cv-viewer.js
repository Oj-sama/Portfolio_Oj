// "View my CV" opens the CV on the page (as a crisp image, so it works on every phone too),
// with a Download PDF button. Without JavaScript the links simply open the PDF.
export function mountCvViewer(app) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-cv]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    openCv(app, a.getAttribute('href'), a);
  }, true); // capture: runs before the page router
}

function openCv(app, pdf, opener) {
  if (document.querySelector('.cv-viewer')) return;
  const base = (document.documentElement.dataset.base || '/').replace(/\/$/, '');
  const img = (w) => `${base}/cv/oussama-jebri-cv-${w}.webp`;
  const el = document.createElement('div');
  el.className = 'cv-viewer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'CV of Oussama Jebri');
  el.innerHTML = `
    <div class="cv-viewer-bar">
      <p class="cv-viewer-title">CV <span>· Oussama Jebri</span></p>
      <a class="btn btn--small" href="${pdf}" download="Oussama-Jebri-CV.pdf"><span>Download PDF</span></a>
      <button class="cv-viewer-close" type="button" aria-label="Close the CV">×</button>
    </div>
    <div class="cv-viewer-scroll" data-lenis-prevent tabindex="0">
      <img src="${img(1600)}" srcset="${img(900)} 900w, ${img(1600)} 1600w" sizes="(min-width: 960px) 900px, 100vw" width="1787" height="2527"
        alt="Oussama Jebri's CV, one page: experience, education, selected projects, skills and languages. The PDF download has the same content as text.">
    </div>`;
  document.body.appendChild(el);
  app.lenis?.stop();
  document.documentElement.classList.add('is-modal-open');

  const focusables = () => [...el.querySelectorAll('a[href], button, [tabindex="0"]')];
  const onKey = (e) => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const f = focusables(); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  function close() {
    document.removeEventListener('keydown', onKey);
    const done = () => { el.remove(); app.lenis?.start(); document.documentElement.classList.remove('is-modal-open'); opener?.focus?.({ preventScroll: true }); };
    if (app.motion.enabled) app.gsap.to(el, { autoAlpha: 0, duration: 0.2, onComplete: done }); else done();
  }
  document.addEventListener('keydown', onKey);
  el.querySelector('.cv-viewer-close').addEventListener('click', close);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.classList.contains('cv-viewer-scroll')) close(); });
  el.querySelector('.cv-viewer-close').focus({ preventScroll: true });
  app.sound.play('pop', { pitch: 700 });
  if (app.motion.enabled) {
    app.gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 });
    app.gsap.fromTo(el.querySelector('.cv-viewer-scroll img'), { y: 48, scale: 0.96 }, { y: 0, scale: 1, duration: 0.6, ease: 'power3.out' });
  }
}
