// Project order on the site: strongest and most relevant first, work in progress last.
// Each file loads on its own, so a mistake in one project never breaks the other pages.
const files = {
  'cleaning-simulator-vr': () => import('./projects/cleaning-simulator-vr.js'),
  'work-at-heights': () => import('./projects/work-at-heights.js'),
  dafoor: () => import('./projects/dafoor.js'),
  'eco-rescue': () => import('./projects/eco-rescue.js'),
  'shadow-links': () => import('./projects/shadow-links.js'),
};

function fallback(slug, err) {
  const title = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    slug, title, kicker: 'Project', pitch: 'This page is being updated.', role: '',
    card: { kicker: 'Being updated', tags: [] }, creditsLine: '', facts: [], sections: [
      { id: 'error', title: 'Content error', blocks: [{ t: 'p', html: `This project's content file failed to load: <code>${String(err?.message || err).replace(/</g, '&lt;')}</code>` }] },
    ],
  };
}

export async function loadProjects() {
  const out = [];
  for (const [slug, load] of Object.entries(files)) {
    try {
      const mod = await load();
      out.push(mod.default);
    } catch (err) {
      console.error(`[content] ${slug} failed to load:`, err);
      out.push(fallback(slug, err));
    }
  }
  return out;
}
