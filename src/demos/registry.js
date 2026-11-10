// Interactive "play the system" demos, loaded when they scroll near the viewport.
export const demos = {
  'cleaning-dwell': () => import('./cleaning-dwell.js'),
  'wah-aim': () => import('./wah-aim.js'),
  'dafoor-quiz': () => import('./dafoor-quiz.js'),
  'eco-craft': () => import('./eco-craft.js'),
  'shadow-lantern': () => import('./shadow-lantern.js'),
};
