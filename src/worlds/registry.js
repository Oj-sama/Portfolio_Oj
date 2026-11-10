// Every world is code-split: scene (WebGL), transition (page-change cinematic), page (case-page extras).
export const worlds = {
  'cleaning-simulator-vr': {
    scene: () => import('./cleaning-simulator-vr/scene.js'),
    transition: () => import('./cleaning-simulator-vr/transition.js'),
    page: () => import('./cleaning-simulator-vr/page.js'),
  },
  'work-at-heights': {
    scene: () => import('./work-at-heights/scene.js'),
    transition: () => import('./work-at-heights/transition.js'),
    page: () => import('./work-at-heights/page.js'),
  },
  dafoor: {
    scene: () => import('./dafoor/scene.js'),
    transition: () => import('./dafoor/transition.js'),
    page: () => import('./dafoor/page.js'),
  },
  'eco-rescue': {
    scene: () => import('./eco-rescue/scene.js'),
    transition: () => import('./eco-rescue/transition.js'),
    page: () => import('./eco-rescue/page.js'),
  },
  'shadow-links': {
    scene: () => import('./shadow-links/scene.js'),
    transition: () => import('./shadow-links/transition.js'),
    page: () => import('./shadow-links/page.js'),
  },
  lobby: {
    scene: () => import('./lobby/scene.js'),
    transition: () => import('./lobby/transition.js'),
    page: () => import('./lobby/page.js'),
  },
};
