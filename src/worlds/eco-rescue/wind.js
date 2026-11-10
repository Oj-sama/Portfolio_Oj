// Wind for the island: a slow breeze plus gusts that roll across the scene as travelling
// bands. Grass, pines, smoke, embers and flames all read the same field.
// GLSL needs uniforms uTime (float) and uGust (float, 0..1 envelope) in scope.
export const WIND_GLSL = /* glsl */`
  float gustAt(vec2 xz) {
    float w = 0.5 + 0.5 * sin(xz.x * 0.16 + xz.y * 0.05 - uTime * 1.05 + sin(xz.y * 0.11 + uTime * 0.3) * 1.2);
    return w * w * w * w * w * w * uGust;
  }
`;

// The gust envelope over time: mostly calm, with a strong gust every so often.
export function gustEnvelope(t) {
  const a = 0.5 + 0.5 * Math.sin(t * 0.23 + Math.sin(t * 0.071) * 2.2);
  return 0.2 + 0.8 * a * a * a;
}

export function gustAt(x, z, t, amp) {
  const w = 0.5 + 0.5 * Math.sin(x * 0.16 + z * 0.05 - t * 1.05 + Math.sin(z * 0.11 + t * 0.3) * 1.2);
  return w ** 6 * amp;
}
