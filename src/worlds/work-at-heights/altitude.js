// Shared by the scene (camera height) and the page HUD (altitude readout):
// on a case page, reading down the page means climbing the site.
export const GROUND_EYE = 1.75;
export const CLIMB = 32;

export function altitudeFor(progress) {
  const p = Math.max(0, Math.min(1, progress || 0));
  return GROUND_EYE + Math.pow(p, 1.15) * CLIMB;
}
