// Cleaning Simulator VR: a sunny soap-and-water world that feels like being inside the game.
//
// Back to front: a water-lit wall (caustics, wet streaks running down, Mischief's muddy pawprints),
// glints, a hose that swings in and arcs water now and then, the water body (a real 1D wave
// simulation with caustics and rising micro-bubbles), floating things riding the waves (rubber duck,
// soap bars, a sponge that squeezes out bubbles, a spray bottle that puffs mist), the water's
// surface layer (foam on the crests, foam clumps, the underwater tint), soap bubbles that drift in
// from the edges, bump into each other and rush past when you scroll, then droplets, mist and pops.
//
// Interaction: touch or click a bubble to pop it (big ones pay out, like Clean Rush), move the
// pointer across the water to make ripples, and hold the mouse on empty background to power-wash.
import { NOISE_GLSL } from '../../engine/glsl.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- crossfade (home reel -> this world)
// A squeegee sweeps left to right; a band of suds rides just ahead of the blade.
export const crossfade = {
  mask: /* glsl */`
float sqX(vec2 uv) { return uv.x + (uv.y - 0.5) * 0.16; }
float sqEdge(vec2 uv, float p) {
  float wob = (fbm3(vec2(uv.y * 5.0, p * 2.0 + 3.0)) - 0.5) * 0.07;
  return mix(-0.34, 1.34, p) + wob;
}
float transitionMask(vec2 uv, float p) {
  float d = sqX(uv) - sqEdge(uv, p);
  return 1.0 - smoothstep(-0.012, 0.012, d);
}
vec3 transitionEdge(vec2 uv, float p, float m) {
  float d = sqX(uv) - sqEdge(uv, p);
  float aspect = uResolution.x / max(1.0, uResolution.y);
  float band = smoothstep(0.11, 0.0, d) * smoothstep(-0.006, 0.01, d);
  vec2 g = vec2(uv.x * aspect, uv.y) * 26.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5 - (hash22(id) - 0.5) * 0.45;
  float r = 0.16 + 0.24 * hash12(id + 4.7);
  float l = length(f);
  float ring = smoothstep(0.07, 0.0, abs(l - r)) + smoothstep(r, 0.0, l) * 0.35;
  float foam = band * (0.45 + 0.75 * ring) * (0.6 + 0.4 * fbm3(uv * 14.0));
  float blade = smoothstep(0.0045, 0.0, abs(d + 0.002));
  float sheen = smoothstep(0.03, 0.0, -d) * smoothstep(-0.05, -0.004, d) * 0.25;
  return vec3(0.82, 0.94, 1.0) * foam + vec3(-0.25, -0.18, -0.08) * blade + vec3(0.55, 0.8, 1.0) * sheen;
}
`,
};

// ---------------------------------------------------------------- shared shader pieces
const N_SIM = 128; // water columns in the wave simulation

const CAUSTIC_GLSL = /* glsl */`
float caustic(vec2 uv, float t) {
  // the classic pool-caustic iteration needs coordinates far from the origin to stay in range
  vec2 p = uv * 6.2831 - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.6);
}`;

// The water surface height in px from the bottom: a level, three travelling waves and the simulation.
const SURFACE_GLSL = /* glsl */`
uniform float uSim[${N_SIM}];
uniform float uLevel;
uniform float uTilt;
uniform float uW;
uniform float uH;
uniform float uTime;
uniform vec3 uWA;
uniform vec3 uWK;
uniform vec3 uWS;
float simAt(float x) {
  float f = clamp(x / uW, 0.0, 1.0) * ${N_SIM - 1}.0;
  int i = int(floor(f));
  int j = min(i + 1, ${N_SIM - 1});
  return mix(uSim[i], uSim[j], fract(f));
}
float surfaceY(float x) {
  return uLevel + uTilt * (x / uW - 0.5)
    + uWA.x * sin(uWK.x * x + uWS.x * uTime)
    + uWA.y * sin(uWK.y * x - uWS.y * uTime + 1.3)
    + uWA.z * sin(uWK.z * x + uWS.z * uTime + 2.1)
    + simAt(x);
}`;

const FULL_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BAND_VERT = /* glsl */`
varying vec2 vUv;
uniform float uBand;
void main(){ vUv = uv; gl_Position = vec4(position.x, -1.0 + uv.y * uBand * 2.0, 0.0, 1.0); }`;

// ---------------------------------------------------------------- the wall
const BG_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
uniform float uLevelN;
uniform vec3 uTop, uMid, uBottom, uSun, uCaustic, uMud;
uniform sampler2D uFX;
${NOISE_GLSL}
${CAUSTIC_GLSL}
void main() {
  vec2 uv = vUv;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  float g = clamp(uv.y + 0.10 * (uv.x - 0.5), 0.0, 1.0);
  vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.6, g));
  col = mix(col, uTop, smoothstep(0.5, 1.0, g));
  // sun glow and soft shafts from the upper right
  vec2 sunP = vec2(uAspect * 0.9, 1.14);
  float sd = distance(p, sunP);
  col += uSun * (0.34 * exp(-sd * 3.2) + 0.02 * exp(-sd * 1.3));
  vec2 dd = p - sunP;
  float ang = atan(dd.y, dd.x);
  float shafts = (sin(ang * 23.0 + uTime * 0.12) * 0.5 + 0.5) * (sin(ang * 11.0 - uTime * 0.07 + 1.3) * 0.5 + 0.5);
  col += uSun * shafts * 0.075 * smoothstep(1.7, 0.0, sd) * smoothstep(0.05, 0.6, uv.y);
  // pool light on the wall; quieter in the top-left where the headline sits
  float c1 = caustic(p * 0.42 + vec2(uTime * 0.004, -uTime * 0.003), uTime * 0.33 + 23.0);
  float c2 = caustic(p * 0.7 + vec2(-uTime * 0.003, uTime * 0.004) + 3.1, uTime * 0.27 + 7.0);
  float caus = max(0.0, c1 * 0.7 + c2 * 0.45 - 0.12) * 1.5;
  float calm = 1.0 - 0.7 * smoothstep(0.62, 0.05, uv.x) * smoothstep(0.38, 0.85, uv.y);
  col += uCaustic * caus * (0.03 + 0.075 * smoothstep(0.1, 1.0, uv.y)) * calm;
  // light bouncing off the water dances on the wall just above it
  float above = uv.y - uLevelN;
  if (above > -0.01 && above < 0.21) {
    float bounce = caustic(vec2(p.x * 1.6, above * 3.2) + vec2(uTime * 0.02, 0.0), uTime * 0.9 + 11.0);
    col += uCaustic * bounce * 0.22 * smoothstep(-0.005, 0.02, above) * smoothstep(0.2, 0.0, above);
  }
  // wet streaks and mud from the FX buffer
  vec4 fx = texture2D(uFX, uv);
  float mud = clamp(fx.r, 0.0, 1.0);
  float wet = clamp(fx.g, 0.0, 1.0);
  col = mix(col, col * vec3(0.62, 0.78, 0.96), wet * 0.62);
  col += uSun * wet * (0.06 + 0.3 * caus);
  float grit = noise(p * 70.0) * 0.6 + noise(p * 19.0) * 0.4;
  col = mix(col, uMud * (0.62 + 0.6 * grit), clamp(mud * 1.1, 0.0, 0.92));
  col *= 1.0 - 0.16 * smoothstep(0.55, 1.2, length((uv - 0.5) * vec2(1.0, 1.25)));
  gl_FragColor = vec4(col, 1.0);
}`;

// ---------------------------------------------------------------- the water
const WATER_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uBand;
uniform vec3 uDeep, uShallow, uLight;
${NOISE_GLSL}
${CAUSTIC_GLSL}
${SURFACE_GLSL}
void main() {
  float x = vUv.x * uW;
  float y = vUv.y * uBand * uH;
  float s = surfaceY(x);
  float d = s - y;
  if (d < -1.5) discard;
  float a = smoothstep(-1.5, 0.8, d);
  float depthK = clamp(d / max(s, 1.0), 0.0, 1.0);
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 0.9, depthK));
  // sunlight through the water: caustics and slow rays
  vec2 cp = vec2(x, y) / uH;
  float c = caustic(cp * 3.2 + vec2(uTime * 0.03, uTime * 0.01), uTime * 0.5 + 3.0);
  col += uLight * max(0.0, c - 0.06) * 0.6 * (1.0 - depthK * 0.55);
  float rays = (sin(x * 0.011 + uTime * 0.3) * sin(x * 0.029 - uTime * 0.21)) * 0.5 + 0.5;
  col += uLight * rays * 0.07 * (1.0 - depthK);
  // rising micro-bubbles
  vec2 gq = vec2(x, y - uTime * 30.0) / 10.0;
  vec2 id = floor(gq);
  vec2 f = fract(gq) - 0.5 - (hash22(id) - 0.5) * 0.5;
  float rnd = hash12(id);
  float ring = smoothstep(0.08, 0.0, abs(length(f) - 0.16)) * step(0.955, rnd) * smoothstep(0.0, 8.0, d);
  col += uLight * ring * 0.55;
  // a slightly darker band just under the surface gives the water a lip
  col *= 1.0 - 0.14 * smoothstep(7.0, 2.0, d) * step(0.0, d);
  float alpha = a * mix(0.9, 0.97, depthK);
  gl_FragColor = vec4(col * alpha, alpha);
}`;

// Drawn after the floating things: underwater tint, foam riding the waves, foam clumps, the meniscus.
const WATERTOP_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uBand;
uniform vec3 uTint, uFoam, uFoamShade;
uniform vec4 uClumps[8];
${NOISE_GLSL}
${SURFACE_GLSL}
void main() {
  float x = vUv.x * uW;
  float y = vUv.y * uBand * uH;
  float s = surfaceY(x);
  float d = s - y;
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  // submerged parts of the floating things read as underwater
  float under = smoothstep(-0.5, 2.5, d);
  col = uTint * under * 0.36;
  alpha = under * 0.36;
  // foam riding the surface, thicker on the crests
  float crest = clamp((s - uLevel) / 9.0, -1.0, 1.0);
  float top = s + 1.5 + 4.5 * fbm3(vec2(x * 0.05 - uTime * 0.45, uTime * 0.2)) * (0.45 + max(0.0, crest));
  float bottom = s - (2.5 + 6.5 * fbm3(vec2(x * 0.028 + 7.0, uTime * 0.17)));
  float inFoam = smoothstep(top + 0.9, top - 0.9, y) * smoothstep(bottom - 1.6, bottom + 1.6, y);
  float lace = fbm3(vec2(x * 0.085 - uTime * 0.55, y * 0.28 + uTime * 0.2));
  inFoam *= smoothstep(0.3, 0.46, lace + 0.3 * smoothstep(5.0, 0.0, abs(y - s)));
  // foam clumps drifting on the water
  for (int k = 0; k < 8; k++) {
    vec4 cl = uClumps[k];
    if (cl.w < 0.01) continue;
    float cs = surfaceY(cl.x);
    vec2 q = vec2(x - cl.x, y - (cs + cl.y * 0.12));
    if (abs(q.x) > cl.y * 1.6 || abs(q.y) > cl.y) continue;
    float best = 9.0;
    for (int j = 0; j < 5; j++) {
      float fj = float(j);
      vec2 o = vec2(sin(cl.z * 7.0 + fj * 2.3) * 0.75, cos(cl.z * 5.0 + fj * 1.7) * 0.28 + 0.1) * cl.y;
      float rr = cl.y * (0.32 + 0.16 * fract(sin(cl.z * 13.0 + fj * 4.1) * 43758.5));
      best = min(best, length(q - o) - rr);
    }
    float m = smoothstep(1.2, -1.2, best) * cl.w;
    inFoam = max(inFoam, m);
  }
  if (inFoam > 0.0) {
    float sh = smoothstep(s + 6.0, s - 8.0, y);
    vec2 g = vec2(x, y) / 4.0;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5 - (hash22(id) - 0.5) * 0.4;
    float bub = smoothstep(0.07, 0.0, abs(length(f) - 0.22)) * step(0.5, hash12(id));
    vec3 fc = mix(uFoam, uFoamShade, sh * 0.55 + bub * 0.25);
    col = mix(col, fc * inFoam, inFoam);
    alpha = mix(alpha, inFoam, inFoam);
  }
  // the bright meniscus line wraps around anything floating
  float men = smoothstep(1.6, 0.0, abs(d - 0.4));
  col += uFoam * men * 0.5;
  alpha = max(alpha, men * 0.5);
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col, alpha);
}`;

// ---------------------------------------------------------------- bubbles, sprites, glints, jets, brushes
const BUBBLE_VERT = /* glsl */`
attribute vec4 iBub;   // x, y (px), radius (px), seed
attribute vec2 iDyn;   // alpha, stretch
uniform float uTime;
varying vec2 vUv;
varying float vSeed;
varying float vAlpha;
void main() {
  vUv = position.xy * 2.0;
  vSeed = iBub.w;
  vAlpha = iDyn.x;
  float sq = 1.0 + 0.04 * sin(uTime * 2.1 + iBub.w * 30.0);
  float st = 1.0 + iDyn.y;
  vec2 p = iBub.xy + position.xy * iBub.z * 2.08 * vec2(sq / sqrt(st), (2.0 - sq) * st);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 0.0, 1.0);
}`;

const BUBBLE_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
varying float vSeed;
varying float vAlpha;
uniform float uTime;
void main() {
  float a = atan(vUv.y, vUv.x);
  float wob = 0.03 * sin(a * 3.0 + uTime * 1.7 + vSeed * 6.28) + 0.02 * sin(a * 5.0 - uTime * 2.3 + vSeed * 12.0);
  vec2 q = vUv / (1.0 + wob);
  float r = length(q);
  if (r > 1.0) discard;
  float z = sqrt(max(0.0, 1.0 - r * r));
  float fres = pow(1.0 - z, 2.4);
  // thin-film interference: colour from film thickness and viewing angle; the film drains over time
  float th = 0.6 + 0.32 * sin(q.y * 3.0 + uTime * 0.55 + vSeed * 9.0) + 0.22 * q.x + 0.12 * sin(uTime * 0.8 + a * 2.0 + vSeed * 4.0);
  th += 0.18 * sin(q.y * 7.0 - uTime * 1.3 + vSeed * 3.0) * smoothstep(-0.2, 0.9, q.y);
  float path = th * (1.15 + 1.5 * (1.0 - z));
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (path + vec3(0.0, 0.33, 0.67)));
  film = pow(film, vec3(2.0));
  float rim = smoothstep(0.78, 0.98, r) * (1.0 - smoothstep(0.985, 1.0, r) * 0.5);
  vec3 col = film * (0.55 * fres + 0.6 * rim);
  vec2 h1p = (vUv - vec2(-0.36, 0.40)) * vec2(1.0, 1.5);
  float h1 = smoothstep(0.24, 0.05, length(h1p)) * 0.9;
  float h2 = smoothstep(0.10, 0.0, length(vUv - vec2(0.34, -0.33))) * 0.45;
  float hl = h1 + h2;
  float alpha = clamp(0.06 + fres * 0.22 + rim * 0.22, 0.0, 1.0);
  gl_FragColor = vec4((col + vec3(hl)) * vAlpha, alpha * vAlpha);
}`;

// droplets (0), pop rings (1), mist (2), sparkles (3), foam puffs (4)
const SPRITE_VERT = /* glsl */`
attribute vec4 aData;  // size (px), alpha, kind, progress
uniform float uDpr;
varying float vAlpha;
varying float vKind;
varying float vProg;
void main() {
  vAlpha = aData.y; vKind = aData.z; vProg = aData.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0);
  gl_PointSize = aData.x * uDpr;
  if (aData.y <= 0.001) gl_PointSize = 0.0;
}`;
const SPRITE_FRAG = /* glsl */`
precision highp float;
varying float vAlpha;
varying float vKind;
varying float vProg;
uniform vec3 uWater, uWhite, uGold;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  float r = length(c);
  vec3 col; float a;
  if (vKind < 0.5) {
    a = smoothstep(1.0, 0.72, r);
    float hl = smoothstep(0.45, 0.0, length(c - vec2(-0.3, 0.32)));
    col = mix(uWater, uWhite, 0.35 + hl * 0.65);
  } else if (vKind < 1.5) {
    float rad = 0.25 + 0.7 * vProg;
    a = smoothstep(0.09, 0.0, abs(r - rad)) * (1.0 - vProg);
    col = mix(uWhite, uWater, 0.3);
  } else if (vKind < 2.5) {
    a = smoothstep(1.0, 0.0, r) * 0.5;
    col = uWhite;
  } else if (vKind < 3.5) {
    float star = max(smoothstep(0.18, 0.0, abs(c.x)) * smoothstep(1.0, 0.0, abs(c.y)), smoothstep(0.18, 0.0, abs(c.y)) * smoothstep(1.0, 0.0, abs(c.x)));
    a = max(star, smoothstep(0.35, 0.0, r));
    col = mix(uWhite, uGold, 0.45);
  } else {
    // a little clump of suds: a few packed bubbles, white on top, blue-grey underneath
    float m = 0.0, edge = 0.0, hl = 0.0;
    vec3 P[6];
    P[0] = vec3(-0.35, -0.12, 0.42); P[1] = vec3(0.22, -0.18, 0.46); P[2] = vec3(-0.02, 0.28, 0.36);
    P[3] = vec3(0.52, 0.22, 0.26); P[4] = vec3(-0.6, 0.3, 0.22); P[5] = vec3(0.1, -0.55, 0.2);
    for (int k = 0; k < 6; k++) {
      float dk = length(c - P[k].xy) - P[k].z;
      m = max(m, smoothstep(0.06, -0.04, dk));
      edge = max(edge, smoothstep(0.05, 0.0, abs(dk + 0.03)) * smoothstep(0.06, -0.04, dk));
      hl = max(hl, smoothstep(0.14, 0.0, length(c - P[k].xy - vec2(-0.35, 0.35) * P[k].z)));
    }
    a = m;
    col = mix(uWhite, uWater, 0.12 + smoothstep(0.1, -0.7, c.y) * 0.3 + edge * 0.35) + uWhite * hl * 0.3;
  }
  a *= vAlpha;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(col * a, a);
}`;

const GLINT_VERT = /* glsl */`
attribute vec3 aGlint;
uniform float uTime, uDpr;
varying float vA;
void main() {
  float tw = pow(max(0.0, sin(uTime * aGlint.z + aGlint.y)), 6.0);
  vA = tw;
  gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0);
  gl_PointSize = aGlint.x * uDpr * (0.4 + 0.6 * tw);
}`;
const GLINT_FRAG = /* glsl */`
precision highp float;
varying float vA;
uniform vec3 uCol;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float star = max(smoothstep(0.14, 0.0, abs(c.x)) * smoothstep(1.0, 0.1, abs(c.y)), smoothstep(0.14, 0.0, abs(c.y)) * smoothstep(1.0, 0.1, abs(c.x)));
  float a = max(star, smoothstep(0.3, 0.0, length(c)) * 0.8) * vA;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(uCol * a, a);
}`;

const JET_VERT = /* glsl */`
attribute vec2 aJet;
varying vec2 vJ;
void main() { vJ = aJet; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0); }`;
const JET_FRAG = /* glsl */`
precision highp float;
varying vec2 vJ;
uniform float uTime, uBreak, uOn;
uniform vec3 uCore, uEdge;
${NOISE_GLSL}
void main() {
  float across = abs(vJ.y);
  float flow = noise(vec2(vJ.x * 38.0 - uTime * 26.0, vJ.y * 3.0)) * 0.6 + noise(vec2(vJ.x * 90.0 - uTime * 40.0, vJ.y * 7.0)) * 0.4;
  float core = smoothstep(1.0, 0.0, across);
  float body = smoothstep(1.0, 0.55 - 0.3 * flow, across);
  float breakup = mix(1.0, step(0.42, flow), uBreak * smoothstep(0.35, 1.0, vJ.x));
  float a = body * breakup * smoothstep(0.0, 0.04, vJ.x) * (1.0 - smoothstep(0.93, 1.0, vJ.x) * 0.6) * uOn;
  vec3 col = mix(uEdge, uCore, core * 0.85 + flow * 0.2);
  gl_FragColor = vec4(col * a * 0.95, a * 0.9);
}`;

const BRUSH_VERT = /* glsl */`
varying vec2 vP;
uniform vec4 uRect;
uniform float uAngle;
void main() {
  vP = position.xy * 2.0;
  float c = cos(uAngle), s = sin(uAngle);
  vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * 2.0;
  gl_Position = vec4((uRect.xy + q * uRect.zw) * 2.0 - 1.0, 0.0, 1.0);
}`;
const DECAY_FRAG = /* glsl */`precision highp float; uniform vec4 uMul; void main(){ gl_FragColor = uMul; }`;
const ERASE_FRAG = /* glsl */`
precision highp float; varying vec2 vP; uniform float uKeep;
void main(){ float f = smoothstep(1.0, 0.35, length(vP)); gl_FragColor = vec4(mix(1.0, uKeep, f), 1.0, 1.0, 1.0); }`;
const WET_FRAG = /* glsl */`
precision highp float; varying vec2 vP; uniform float uAmt;
void main(){ float f = smoothstep(1.0, 0.2, length(vP)); gl_FragColor = vec4(0.0, f * uAmt, 0.0, 0.0); }`;
const PAW_FRAG = /* glsl */`
precision highp float; varying vec2 vP; uniform float uAmt; uniform float uSeed;
${NOISE_GLSL}
float ell(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
void main(){
  vec2 p = vP;
  float pad = ell(p, vec2(0.0, -0.22), vec2(0.42, 0.34));
  float t1 = ell(p, vec2(-0.40, 0.20), vec2(0.13, 0.16));
  float t2 = ell(p, vec2(-0.14, 0.42), vec2(0.13, 0.17));
  float t3 = ell(p, vec2(0.14, 0.42), vec2(0.13, 0.17));
  float t4 = ell(p, vec2(0.40, 0.20), vec2(0.13, 0.16));
  float d = min(pad, min(min(t1, t2), min(t3, t4)));
  float grit = noise(p * 6.0 + uSeed * 13.0);
  float shape = smoothstep(1.05, 0.8, d + (grit - 0.5) * 0.25);
  gl_FragColor = vec4(shape * uAmt * (0.75 + 0.35 * grit), 0.0, 0.0, 0.0);
}`;

// ---------------------------------------------------------------- the world
export default function createWorld(ctx) {
  const { THREE, renderer } = ctx;
  const mobile = ctx.isMobile;
  const col = (hex) => new THREE.Color(hex);
  const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const Q = clamp(ctx.quality ?? 1, 0.35, 1);

  let W = window.innerWidth, H = window.innerHeight;
  let active = false;
  let time = 4;
  let calm = 1;          // how strongly the hero area is kept quiet (0..1)
  let page = 'home';

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, W, H, 0, -1000, 1000);
  camera.position.z = 100;
  const quad = new THREE.PlaneGeometry(1, 1);
  const blend = (src, dst) => ({ blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: src, blendDst: dst, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
  const PREMUL = () => blend(THREE.OneFactor, THREE.OneMinusSrcAlphaFactor);

  // ------------------------------------------------ the water state (CPU mirror of the shader)
  const waveA = new THREE.Vector3(mobile ? 3 : 4.2, mobile ? 2 : 2.6, 1.4);
  const waveK = new THREE.Vector3(2 * Math.PI / 430, 2 * Math.PI / 240, 2 * Math.PI / 125);
  const waveS = new THREE.Vector3(0.9, 1.35, 2.2);
  const simH = new Float32Array(N_SIM), simV = new Float32Array(N_SIM), simU = new Float32Array(N_SIM);
  let baseLevel = 0, level = 0, slosh = 0, sloshV = 0, tilt = 0;
  const simAt = (x) => {
    const f = clamp(x / W, 0, 1) * (N_SIM - 1);
    const i = Math.floor(f), j = Math.min(i + 1, N_SIM - 1);
    return simH[i] + (simH[j] - simH[i]) * (f - i);
  };
  const surfaceY = (x) => level + slosh + tilt * (x / W - 0.5)
    + waveA.x * Math.sin(waveK.x * x + waveS.x * time)
    + waveA.y * Math.sin(waveK.y * x - waveS.y * time + 1.3)
    + waveA.z * Math.sin(waveK.z * x + waveS.z * time + 2.1)
    + simAt(x);
  const slopeAt = (x) => (surfaceY(x + 8) - surfaceY(x - 8)) / 16;
  const disturb = (x, amount, width = 26) => {
    const dx = W / (N_SIM - 1);
    const c = x / dx;
    const span = Math.ceil((width * 1.5) / dx) + 1;
    for (let i = Math.max(0, Math.floor(c - span)); i <= Math.min(N_SIM - 1, Math.ceil(c + span)); i++) {
      const dist = (i - c) * dx;
      simV[i] -= amount * Math.exp(-(dist * dist) / (2 * width * width * 0.36));
    }
  };
  const stepSim = (dt) => {
    const dx = W / (N_SIM - 1);
    const c = mobile ? 210 : 270;
    const sub = Math.min(10, Math.max(1, Math.ceil((c * dt) / (0.55 * dx))));
    const sdt = dt / sub;
    const k = (c * c) / (dx * dx);
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N_SIM; i++) {
        const l = simH[i > 0 ? i - 1 : 1], r = simH[i < N_SIM - 1 ? i + 1 : N_SIM - 2];
        simV[i] += ((l + r - 2 * simH[i]) * k - simH[i] * 5) * sdt;
        simV[i] *= Math.exp(-1.7 * sdt);
      }
      for (let i = 0; i < N_SIM; i++) simH[i] += simV[i] * sdt;
    }
    for (let i = 0; i < N_SIM; i++) simU[i] = clamp(simH[i], -45, 45);
  };

  const surfU = {
    uSim: { value: simU }, uLevel: { value: 0 }, uTilt: { value: 0 }, uW: { value: W }, uH: { value: H }, uTime: { value: 0 },
    uWA: { value: waveA }, uWK: { value: waveK }, uWS: { value: waveS }, uBand: { value: 0.3 },
  };

  // ------------------------------------------------ FX buffer: mud (R) + wetness (G)
  const half = !!ctx.stage?.halfFloat;
  const fxRT = new THREE.WebGLRenderTarget(4, 4, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, colorSpace: THREE.LinearSRGBColorSpace });
  const fxScene = new THREE.Scene();
  const fxCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fxBlend = (src, dst) => ({ ...blend(src, dst) });
  const mkBrush = (frag, uniforms, bl, order) => {
    const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: BRUSH_VERT, fragmentShader: frag, uniforms: { uRect: { value: new THREE.Vector4(0.5, 0.5, 0.5, 0.5) }, uAngle: { value: 0 }, ...uniforms }, ...bl }));
    m.frustumCulled = false; m.renderOrder = order; m.visible = false; fxScene.add(m); return m;
  };
  const decay = mkBrush(DECAY_FRAG, { uMul: { value: new THREE.Vector4(1, 1, 1, 1) } }, fxBlend(THREE.ZeroFactor, THREE.SrcColorFactor), 0);
  const eraser = mkBrush(ERASE_FRAG, { uKeep: { value: 1 } }, fxBlend(THREE.ZeroFactor, THREE.SrcColorFactor), 1);
  const wetter = mkBrush(WET_FRAG, { uAmt: { value: 0 } }, fxBlend(THREE.OneFactor, THREE.OneFactor), 2);
  const NDRIP = mobile ? 8 : 16;
  const dripBrushes = Array.from({ length: NDRIP }, (_, i) => mkBrush(WET_FRAG, { uAmt: { value: 0 } }, fxBlend(THREE.OneFactor, THREE.OneFactor), 3 + i));
  const pawPool = Array.from({ length: 6 }, (_, i) => mkBrush(PAW_FRAG, { uAmt: { value: 0.95 }, uSeed: { value: Math.random() } }, fxBlend(THREE.OneFactor, THREE.OneFactor), 40 + i));

  // ------------------------------------------------ wall
  const bgU = {
    uTime: { value: 0 }, uAspect: { value: W / H }, uLevelN: { value: 0.1 },
    uTop: { value: col('#1677e3') }, uMid: { value: col('#0d67d6') }, uBottom: { value: col('#064fb9') },
    uSun: { value: col('#fff3cf') }, uCaustic: { value: col('#c9f4ff') }, uMud: { value: col('#7a5230') },
    uFX: { value: fxRT.texture },
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: BG_FRAG, uniforms: bgU, depthTest: false, depthWrite: false }));
  bg.frustumCulled = false; bg.renderOrder = -10;
  scene.add(bg);

  // ------------------------------------------------ glints
  const NG = Math.round((mobile ? 16 : 28) + 24 * Q);
  const glintPos = new Float32Array(NG * 3), glintAttr = new Float32Array(NG * 3);
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
  glintGeo.setAttribute('aGlint', new THREE.BufferAttribute(glintAttr, 3));
  const glintU = { uTime: { value: 0 }, uDpr: { value: 1 }, uCol: { value: col('#ffffff') } };
  const glints = new THREE.Points(glintGeo, new THREE.ShaderMaterial({ vertexShader: GLINT_VERT, fragmentShader: GLINT_FRAG, uniforms: glintU, ...PREMUL() }));
  glints.frustumCulled = false; glints.renderOrder = 1;
  scene.add(glints);
  const placeGlints = () => {
    for (let i = 0; i < NG; i++) {
      const u = Math.random() < 0.55 ? rand(0.45, 1) : rand(0, 1);
      glintPos[i * 3] = u * W; glintPos[i * 3 + 1] = rand(0.22, 1) * H;
      glintAttr[i * 3] = rand(8, 20); glintAttr[i * 3 + 1] = rand(0, 6.28); glintAttr[i * 3 + 2] = rand(0.4, 1.4);
    }
    glintGeo.attributes.position.needsUpdate = true; glintGeo.attributes.aGlint.needsUpdate = true;
  };

  // ------------------------------------------------ lights + materials for the 3D props
  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x2a5fb0, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-0.4, 1, 1.2);
  scene.add(sun);
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();
  } catch { /* plain lighting is fine */ }
  const T = { transparent: true, depthWrite: true, depthTest: true };
  const phys = (hex, o = {}) => new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.1, ...T, ...o });
  const setOrder = (obj, order) => obj.traverse((m) => { if (m.isMesh) m.renderOrder = order; });

  // ------------------------------------------------ the hose that swings in from the right
  const hose = new THREE.Group();
  {
    const green = phys('#2fb86b', { roughness: 0.35 });
    const gold = phys('#ffc800', { roughness: 0.2, metalness: 0.2 });
    const dark = phys('#1d2a4a', { roughness: 0.5, clearcoat: 0.2 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 520, 18), green);
    tube.rotation.z = Math.PI / 2; tube.position.x = -260;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 10, 50, 22), gold);
    body.rotation.z = -Math.PI / 2; body.position.x = 25;
    const grip = new THREE.Mesh(new THREE.TorusGeometry(10, 3, 10, 26), dark);
    grip.rotation.y = Math.PI / 2; grip.position.x = 6;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6, 12, 18), dark);
    tip.rotation.z = -Math.PI / 2; tip.position.x = 55;
    const lever = new THREE.Mesh(new RoundedBoxGeometry(26, 7, 7, 2, 3), dark);
    lever.position.set(18, -12, 0); lever.rotation.z = -0.35;
    hose.add(tube, body, grip, tip, lever);
  }
  setOrder(hose, 2);
  hose.visible = false;
  scene.add(hose);
  const HOSE_TIP = 61;

  // ------------------------------------------------ the water meshes
  const waterU = { ...surfU, uDeep: { value: col('#0757c4') }, uShallow: { value: col('#38dcff') }, uLight: { value: col('#e8fbff') } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.ShaderMaterial({ vertexShader: BAND_VERT, fragmentShader: WATER_FRAG, uniforms: waterU, ...PREMUL() }));
  water.frustumCulled = false; water.renderOrder = 3;
  scene.add(water);
  const clumpData = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));
  const topU = { ...surfU, uTint: { value: col('#0e8fe0') }, uFoam: { value: col('#ffffff') }, uFoamShade: { value: col('#9fd2f6') }, uClumps: { value: clumpData } };
  const waterTop = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.ShaderMaterial({ vertexShader: BAND_VERT, fragmentShader: WATERTOP_FRAG, uniforms: topU, ...PREMUL() }));
  waterTop.frustumCulled = false; waterTop.renderOrder = 6;
  scene.add(waterTop);
  const clumps = Array.from({ length: mobile ? 4 : 7 }, (_, i) => ({ x: rand(0, 1), size: rand(9, 18), seed: Math.random() * 10, vx: rand(6, 16) * (Math.random() < 0.5 ? -1 : 1), a: 1, i }));

  // ------------------------------------------------ floating things
  const floaters = [];
  const addFloater = (kind, group, { hw, yOff, z, scale }) => {
    group.scale.setScalar(scale);
    group.position.z = z;
    setOrder(group, 5);
    scene.add(group);
    const f = { kind, group, hw, yOff, x: 0, vx: rand(-14, 14), target: rand(-16, 16), retarget: rand(2, 6), phase: Math.random() * 10, scale, squeeze: 0, next: rand(3, 6), facing: 1, spin: 0, bounce: 0 };
    floaters.push(f);
    return f;
  };
  // rubber duck
  {
    const g = new THREE.Group();
    const yellow = phys('#ffd21f', { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
    const orange = phys('#ff8a1f', { roughness: 0.3 });
    const black = phys('#121212', { roughness: 0.12, clearcoat: 1 });
    const white = new THREE.MeshBasicMaterial({ color: col('#ffffff'), ...T });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), yellow); body.scale.set(1.25, 0.82, 0.95);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 24), yellow); tail.position.set(-1.2, 0.35, 0); tail.rotation.z = Math.PI * 0.62;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 36, 26), yellow); head.position.set(0.62, 0.95, 0);
    const beak = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), orange); beak.scale.set(1.2, 0.42, 0.8); beak.position.set(1.18, 0.82, 0);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), yellow); wing.scale.set(1.0, 0.55, 0.35); wing.position.set(-0.15, 0.15, 0.78); wing.rotation.z = -0.25;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), black); eyeL.position.set(0.95, 1.12, 0.36);
    const eyeR = eyeL.clone(); eyeR.position.z = -0.36;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), white); glint.position.set(1.0, 1.16, 0.43);
    const inner = new THREE.Group(); inner.add(body, tail, head, beak, wing, eyeL, eyeR, glint);
    g.add(inner);
    const s = mobile ? 24 : 36;
    const f = addFloater('duck', g, { hw: s * 1.3, yOff: s * 0.2, z: 60, scale: s });
    f.inner = inner;
  }
  // soap bars
  const soapGeo = new RoundedBoxGeometry(2.6, 1.0, 1.5, 3, 0.38);
  const soapCols = mobile ? ['#ff8fc0'] : ['#ff8fc0', '#7ee8c8'];
  soapCols.forEach((hex, i) => {
    const g = new THREE.Group();
    const mat = phys(hex, { roughness: 0.32, clearcoat: 0.7, sheen: 0.6, sheenColor: col('#ffffff') });
    const bar = new THREE.Mesh(soapGeo, mat);
    const tiltG = new THREE.Group(); tiltG.rotation.x = 0.5;
    const inset = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.18, 0.9, 2, 0.08), phys(hex, { roughness: 0.5, clearcoat: 0.3, color: col(hex).offsetHSL(0, 0.05, 0.06) }));
    inset.position.y = 0.48;
    tiltG.add(bar, inset);
    tiltG.rotation.y = -0.4 + i * 0.7;
    g.add(tiltG);
    const s = (mobile ? 17 : 23) - i * 2;
    addFloater('soap', g, { hw: s * 1.4, yOff: s * 0.32, z: 30 + i * 6, scale: s });
  });
  // sponge
  {
    const g = new THREE.Group();
    const tex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'); x.fillStyle = '#ffd23e'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(190, 130, 10, ${0.25 + Math.random() * 0.35})`; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 4, 0, Math.PI * 2); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    })();
    const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.25, 1.9, 3, 0.28), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.85, clearcoat: 0.1, ...T }));
    const scrub = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.38, 1.9, 2, 0.12), phys('#2fa35a', { roughness: 0.7, clearcoat: 0.15 }));
    scrub.position.y = 0.8;
    const inner = new THREE.Group(); inner.add(body, scrub);
    inner.rotation.set(0.5, 0.3, 0);
    g.add(inner);
    const s = mobile ? 17 : 23;
    const f = addFloater('sponge', g, { hw: s * 1.75, yOff: s * 0.3, z: 20, scale: s });
    f.inner = inner;
  }
  // spray bottle
  if (!mobile) {
    const g = new THREE.Group();
    const pts = [[0, -1.3], [0.82, -1.3], [0.88, -1.15], [0.88, 0.45], [0.72, 0.78], [0.4, 0.98], [0.38, 1.3], [0, 1.3]].map(([r, y]) => new THREE.Vector2(r, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), phys('#7fdcff', { roughness: 0.1, clearcoat: 1, opacity: 0.86 }));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.62, 32, 1, true), phys('#1887fa', { roughness: 0.3, side: THREE.DoubleSide }));
    band.position.y = -0.3;
    const head = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.55, 0.7, 2, 0.15), phys('#ffffff', { roughness: 0.3 }));
    head.position.set(0.25, 1.55, 0);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 14), phys('#1d2a4a', { roughness: 0.4 }));
    nozzle.rotation.z = Math.PI / 2; nozzle.position.set(1.05, 1.58, 0);
    const trigger = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.75, 0.38, 2, 0.08), phys('#1887fa', { roughness: 0.3 }));
    trigger.geometry.translate(0, -0.37, 0);
    trigger.position.set(0.6, 1.3, 0); trigger.rotation.z = 0.25;
    const inner = new THREE.Group(); inner.add(body, band, head, nozzle, trigger);
    g.add(inner);
    const s = 26;
    const f = addFloater('bottle', g, { hw: s * 1.5, yOff: s * 0.62, z: 45, scale: s });
    f.inner = inner; f.trigger = trigger;
    f.tipLocal = new THREE.Vector3(1.35, 1.58, 0);
  }

  // ------------------------------------------------ soap bubbles
  const NB = Math.round((mobile ? 22 : 46) + (mobile ? 18 : 44) * Q);
  const bub = {
    on: new Uint8Array(NB), hero: new Uint8Array(NB), x: new Float32Array(NB), y: new Float32Array(NB), r: new Float32Array(NB),
    vx: new Float32Array(NB), vy: new Float32Array(NB), rise: new Float32Array(NB), amp: new Float32Array(NB), freq: new Float32Array(NB),
    seed: new Float32Array(NB), drag: new Float32Array(NB), pop: new Float32Array(NB), age: new Float32Array(NB), life: new Float32Array(NB), fade: new Float32Array(NB),
  };
  const bubGeo = new THREE.InstancedBufferGeometry();
  bubGeo.index = quad.index; bubGeo.attributes.position = quad.attributes.position; bubGeo.attributes.uv = quad.attributes.uv;
  const bubData = new Float32Array(NB * 4), bubDyn = new Float32Array(NB * 2);
  bubGeo.setAttribute('iBub', new THREE.InstancedBufferAttribute(bubData, 4));
  bubGeo.setAttribute('iDyn', new THREE.InstancedBufferAttribute(bubDyn, 2));
  bubGeo.instanceCount = NB;
  const bubU = { uTime: { value: 0 } };
  const bubbles = new THREE.Mesh(bubGeo, new THREE.ShaderMaterial({ vertexShader: BUBBLE_VERT, fragmentShader: BUBBLE_FRAG, uniforms: bubU, ...PREMUL() }));
  bubbles.frustumCulled = false; bubbles.renderOrder = 7;
  scene.add(bubbles);
  const freeBubble = (allowSteal) => {
    for (let i = 0; i < NB; i++) if (!bub.on[i]) return i;
    if (!allowSteal) return -1;
    let best = -1, oldest = -1;
    for (let i = 0; i < NB; i++) if (!bub.hero[i] && bub.pop[i] === 0 && bub.age[i] > oldest) { oldest = bub.age[i]; best = i; }
    return best;
  };
  const spawnBubble = ({ x, y, r, vx = 0, vy = 0, hero = false, steal = false, drag = 0.55 }) => {
    const i = freeBubble(steal);
    if (i < 0) return -1;
    bub.on[i] = 1; bub.hero[i] = hero ? 1 : 0;
    bub.x[i] = x; bub.y[i] = y; bub.r[i] = r; bub.vx[i] = vx; bub.vy[i] = vy;
    bub.rise[i] = hero ? rand(4, 12) : 18 + rand(0, 26) + r * 0.35;
    bub.amp[i] = hero ? rand(8, 16) : rand(10, 34); bub.freq[i] = rand(0.3, 0.9); bub.seed[i] = Math.random();
    bub.drag[i] = hero ? 0.12 : drag;
    bub.pop[i] = 0; bub.age[i] = 0; bub.life[i] = hero ? rand(26, 40) : rand(7, 18); bub.fade[i] = 0;
    return i;
  };
  const smallR = () => (mobile ? 7 : 8) + (mobile ? 26 : 34) * Math.pow(Math.random(), 2.2);

  // ------------------------------------------------ sprites
  const NS = mobile ? 380 : 720;
  const sp = { x: new Float32Array(NS), y: new Float32Array(NS), vx: new Float32Array(NS), vy: new Float32Array(NS), life: new Float32Array(NS), max: new Float32Array(NS), size: new Float32Array(NS), grow: new Float32Array(NS), kind: new Uint8Array(NS), g: new Float32Array(NS), wet: new Uint8Array(NS) };
  let spHead = 0;
  const spPos = new Float32Array(NS * 3), spData = new Float32Array(NS * 4);
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('aData', new THREE.BufferAttribute(spData, 4));
  const spU = { uDpr: { value: 1 }, uWater: { value: col('#8fe6ff') }, uWhite: { value: col('#ffffff') }, uGold: { value: col('#ffe066') } };
  const spMat = new THREE.ShaderMaterial({ vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG, uniforms: spU, ...PREMUL() });
  const sprites = new THREE.Points(spGeo, spMat);
  sprites.frustumCulled = false; sprites.renderOrder = 8;
  scene.add(sprites);
  const emit = (kind, x, y, vx, vy, size, life, grow = 0, g = 900, splashOnWater = kind === 0) => {
    const i = spHead; spHead = (spHead + 1) % NS;
    sp.kind[i] = kind; sp.x[i] = x; sp.y[i] = y; sp.vx[i] = vx; sp.vy[i] = vy; sp.size[i] = size; sp.life[i] = life; sp.max[i] = life; sp.grow[i] = grow; sp.g[i] = g; sp.wet[i] = splashOnWater ? 1 : 0;
  };
  const splash = (x, y, n = 8, speed = 200, up = 0) => {
    for (let k = 0; k < n; k++) {
      const a = rand(0, Math.PI * 2), s = rand(0.35, 1) * speed;
      emit(0, x, y, Math.cos(a) * s, Math.sin(a) * s + up, rand(3, 7), rand(0.35, 0.8));
    }
  };
  const waterSplash = (x, n = 6, power = 1) => {
    const y = surfaceY(x);
    for (let k = 0; k < n; k++) emit(0, x + rand(-6, 6), y + 2, rand(-90, 90) * power, rand(120, 320) * power, rand(2.5, 6), rand(0.4, 0.8));
    if (Math.random() < 0.6) emit(4, x + rand(-8, 8), y + 3, rand(-12, 12), rand(6, 22), rand(14, 26) * power, rand(0.6, 1.2), 8, 0, false);
  };
  const sparkle = (x, y, n = 6, spread = 60) => {
    for (let k = 0; k < n; k++) emit(3, x + rand(-spread, spread), y + rand(-spread, spread), rand(-20, 20), rand(10, 50), rand(12, 26), rand(0.5, 1.1), -6, 0, false);
  };

  // drip beads (the drops that run down the wall)
  const beadPos = new Float32Array(NDRIP * 3), beadData = new Float32Array(NDRIP * 4);
  const beadGeo = new THREE.BufferGeometry();
  beadGeo.setAttribute('position', new THREE.BufferAttribute(beadPos, 3));
  beadGeo.setAttribute('aData', new THREE.BufferAttribute(beadData, 4));
  const beads = new THREE.Points(beadGeo, spMat);
  beads.frustumCulled = false; beads.renderOrder = 1;
  scene.add(beads);
  const drips = Array.from({ length: NDRIP }, () => ({ on: false, x: 0, y: 0, v: 0, stick: 0, size: 6, seed: 0 }));
  const spawnDrip = (x, y, size = rand(5, 8)) => {
    const d = drips.find((q) => !q.on);
    if (!d) return;
    Object.assign(d, { on: true, x, y, v: rand(0, 20), stick: rand(0, 0.4), size, seed: Math.random() * 10 });
  };

  // ------------------------------------------------ the user's power-washer jet
  const SEG = 36;
  const makeRibbon = (segments) => {
    const pos = new Float32Array((segments + 1) * 2 * 3), attr = new Float32Array((segments + 1) * 2 * 2);
    const idx = [];
    for (let i = 0; i < segments; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (let i = 0; i <= segments; i++) { attr[i * 4] = i / segments; attr[i * 4 + 1] = -1; attr[i * 4 + 2] = i / segments; attr[i * 4 + 3] = 1; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aJet', new THREE.BufferAttribute(attr, 2));
    geo.setIndex(idx);
    const u = { uTime: { value: 0 }, uBreak: { value: 0 }, uOn: { value: 0 }, uCore: { value: col('#ffffff') }, uEdge: { value: col('#7fdcff') } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: JET_VERT, fragmentShader: JET_FRAG, uniforms: u, ...PREMUL() }));
    mesh.frustumCulled = false; mesh.visible = false;
    return { mesh, pos, attr, u, geo, segments };
  };
  const jet = makeRibbon(SEG);
  jet.mesh.renderOrder = 9;
  scene.add(jet.mesh);
  const spray = { held: false, since: 0, on: 0, ox: 0, oy: 0, lastTx: 0, lastTy: 0, loud: false, dripT: 0 };

  // the hose's stream: a chain of particles drawn as a ribbon
  const STREAM_MAX = 54;
  const stream = makeRibbon(STREAM_MAX - 1);
  stream.mesh.renderOrder = 4;
  scene.add(stream.mesh);
  const hoseState = { phase: 'idle', t: 0, next: rand(3, 6), dur: 0, y0: 0, ang: 0, speed: 0, emit: 0, parts: [] };

  // ------------------------------------------------ Mischief's muddy pawprints (case page)
  const pawQueue = [];
  const paws = [];
  let pawClock = 0;
  let mudReported = true;
  const startTrail = () => {
    const size = Math.min(W, H) * (mobile ? 0.055 : 0.05);
    const margin = (W - 1240) / 2;
    const kinds = ['across'];
    if (margin > size * 1.6) kinds.push('left', 'right');
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const pts = [];
    if (kind === 'across') {
      const fromLeft = Math.random() < 0.5;
      const lo = baseLevel / H + 0.035;
      const y0 = rand(lo, lo + 0.05), y1 = rand(lo, lo + 0.07);
      const n = Math.ceil((W * 1.06) / (size * 0.95));
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        pts.push([(fromLeft ? -0.03 + u * 1.06 : 1.03 - u * 1.06) * W, (y0 + (y1 - y0) * u + Math.sin(u * 6 + y0 * 9) * 0.018) * H]);
      }
    } else {
      const cx = kind === 'left' ? margin * 0.5 : W - margin * 0.5;
      const n = Math.ceil((H * 0.74) / (size * 0.95));
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        pts.push([cx + Math.sin(u * 5 + cx) * margin * 0.18, (0.2 + u * 0.74) * H]);
      }
    }
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)];
      const [px, py] = pts[Math.max(0, i - 1)];
      const ang = Math.atan2(ny - py, nx - px) - Math.PI / 2;
      const side = i % 2 ? 1 : -1;
      const ox = Math.cos(ang) * side * size * 0.38, oy = Math.sin(ang) * side * size * 0.38;
      pawQueue.push({ t: pawClock + i * 0.12, x: (x + ox) / W, y: (y + oy) / H, a: ang, s: size });
    }
    mudReported = false;
    ctx.emit('cleaning:pawprints', { count: pts.length });
  };

  // ------------------------------------------------ pointer: hold on empty background to spray, click a bubble to pop it
  const BLOCK = 'a,button,input,select,textarea,label,summary,details,[role="button"],[tabindex]:not([tabindex="-1"]),h1,h2,h3,h4,p,li,dt,dd,figure,blockquote,table,.sheet,.facts,.case-role,.reel-card,.reel-drum,.reel-intro,.chrome,.pager,.toc,.demo,.case-next,.site-footer,.hud,.lightbox,.transition-layer,.contact-inner';
  const isBackground = (e) => !(e.target && e.target.closest && e.target.closest(BLOCK));
  let click = null;
  const onDown = (e) => {
    if (!active || ctx.reducedMotion) return;
    click = { x: e.clientX, y: H - e.clientY, t: performance.now() };
    if (e.pointerType === 'touch' || e.button > 0 || !isBackground(e)) return;
    spray.held = true; spray.since = performance.now();
  };
  const onMouseDown = (e) => { if (active && !ctx.reducedMotion && e.button === 0 && isBackground(e)) e.preventDefault(); };
  const onUp = () => { spray.held = false; };

  // ------------------------------------------------ helpers for the money pop-ups (Clean Rush pays per object)
  let lastMoney = 0;
  const money = (x, y, amount) => {
    const now = performance.now();
    if (now - lastMoney < 260 || !ctx.fx) return;
    lastMoney = now;
    const el = document.createElement('span');
    el.className = 'csv-money';
    el.textContent = `+$${amount}`;
    el.style.left = `${x}px`; el.style.top = `${H - y}px`;
    ctx.fx.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  };

  // ------------------------------------------------ calm zone (where the headline and reel titles sit)
  const calmAt = (x, y) => {
    if (calm <= 0.01) return 0;
    const nx = x / W, ny = y / H;
    if (mobile || W < 760) return calm * smooth(0.36, 0.46, ny) * (1 - smooth(0.9, 0.97, ny));
    return calm * (1 - smooth(0.52, 0.62, nx)) * smooth(0.17, 0.26, ny) * (1 - smooth(0.9, 0.97, ny));
  };

  // ------------------------------------------------ per-frame systems
  let scrollV = 0, lastScroll = 0, lastScrollV = 0;
  const timers = { surface: 0, stream: rand(0.5, 1.5), streamLeft: 0, streamSide: 1, hero: rand(4, 8), drip: rand(0.5, 1.5) };

  function popBubble(i, pay) {
    if (!bub.on[i] || bub.pop[i] > 0) return;
    bub.pop[i] = 0.0001;
    const r = bub.r[i], x = bub.x[i], y = bub.y[i];
    emit(1, x, y, 0, 0, r * 3.2, 0.32, 0, 0, false);
    splash(x, y, 5 + Math.round(r / 6), 110 + r * 3, 50);
    if (r > 40) for (let k = 0; k < 4; k++) emit(2, x + rand(-r, r) * 0.5, y + rand(-r, r) * 0.5, rand(-30, 30), rand(-10, 30), r * 0.8, rand(0.4, 0.7), 40, 0, false);
    if (y - r < surfaceY(x) + 30) disturb(x, 60 + r * 2);
    if (pay && (bub.hero[i] || r > 30)) money(x, y + r * 0.6, bub.hero[i] ? 40 : r > 36 ? 25 : 10);
    ctx.emit('cleaning:pop', { r });
  }

  function updateScroll(dt, input) {
    const raw = dt ? (input.scroll.y - lastScroll) / dt : 0;
    lastScroll = input.scroll.y;
    scrollV += (clamp(raw, -4000, 4000) - scrollV) * (1 - Math.exp(-dt * 12));
    const accel = scrollV - lastScrollV;
    lastScrollV = scrollV;
    // the water sloshes when the page starts or stops moving
    sloshV += (-slosh * 10 - sloshV * 2.6) * dt + clamp(accel, -600, 600) * 0.012;
    slosh += sloshV * dt;
    slosh = clamp(slosh, -26, 26);
    tilt += (clamp(sloshV * 0.35, -22, 22) - tilt) * (1 - Math.exp(-dt * 6));
    // fast scrolling chops the surface
    const sv = Math.abs(scrollV);
    if (sv > 250 && Math.random() < dt * (sv / 400)) disturb(rand(0, W), Math.min(160, sv * 0.06), rand(20, 40));
    page = document.documentElement.dataset.page || 'home';
    calm = page === 'case' ? 1 - smooth(0, H * 0.85, input.scroll.y) : page === 'home' ? 1 : 0.6;
    const progressRise = page === 'case' ? input.scroll.progress * H * 0.02 : 0;
    level = baseLevel + progressRise;
  }

  function updatePointerWater(dt, input) {
    if (!input.pointer.active || !dt) return;
    const px = input.pointer.x * W, py = (1 - input.pointer.y) * H;
    const s = surfaceY(px);
    const speed = Math.hypot(input.pointer.vx * W, input.pointer.vy * H);
    if (Math.abs(py - s) < 46 && speed > 30) disturb(px, Math.min(140, speed * 0.07), 22);
  }

  function updateFloaters(t, dt, impact) {
    const minX = mobile || W < 900 ? 0 : W * 0.52;
    for (const f of floaters) {
      if (dt) {
        f.retarget -= dt;
        if (f.retarget < 0) { f.retarget = rand(3, 7); f.target = rand(-20, 20); }
        const sl = slopeAt(f.x);
        f.vx += ((f.target - f.vx) * 0.5 - sl * 90) * dt;
        if (impact && Math.abs(impact.x - f.x) < f.hw + 60 && impact.y < surfaceY(f.x) + 90) {
          f.vx += Math.sign(f.x - impact.x || 1) * 260 * dt;
          f.bounce = Math.min(1, f.bounce + dt * 4);
          f.spin += dt * 5 * (f.kind === 'duck' ? 1 : 0.3);
        }
        f.vx = clamp(f.vx, -140, 140);
        f.x += f.vx * dt;
        if (f.x < minX + f.hw) { f.x = minX + f.hw; f.vx = Math.abs(f.vx) * 0.6; }
        if (f.x > W - f.hw - 14) { f.x = W - f.hw - 14; f.vx = -Math.abs(f.vx) * 0.6; }
        f.bounce *= Math.exp(-dt * 3);
        f.spin *= Math.exp(-dt * 1.5);
        f.phase += dt;
      }
    }
    // gentle bumps between floating things
    if (dt) {
      const sorted = floaters.slice().sort((a, b) => a.x - b.x);
      for (let k = 0; k < sorted.length - 1; k++) {
        const a = sorted[k], b = sorted[k + 1];
        const overlap = a.hw + b.hw - (b.x - a.x);
        if (overlap > 0) {
          a.x -= overlap / 2; b.x += overlap / 2;
          const rel = b.vx - a.vx;
          if (rel < 0) {
            const imp = (-rel * 1.5) / 2;
            a.vx -= imp; b.vx += imp;
            if (-rel > 12) {
              disturb((a.x + b.x) / 2, 40 + -rel * 0.8);
              a.bounce = Math.min(1, a.bounce + 0.5); b.bounce = Math.min(1, b.bounce + 0.5);
              if (a.kind === 'duck' || b.kind === 'duck') ctx.emit('cleaning:quack', {});
            }
          }
        }
      }
    }
    for (const f of floaters) {
      const s = surfaceY(f.x);
      const sl = slopeAt(f.x);
      const bob = Math.sin(f.phase * 1.7 + f.x * 0.01) * 1.5 + f.bounce * 7 * Math.abs(Math.sin(t * 9));
      f.group.position.x = f.x;
      f.group.position.y = s + f.yOff + bob;
      f.group.rotation.z = Math.atan(sl) * 0.9 + Math.sin(f.phase * 1.3) * 0.04 + f.bounce * 0.15 * Math.sin(t * 7);
      if (f.kind === 'duck') {
        if (Math.abs(f.vx) > 4) f.facing = Math.sign(f.vx);
        const targetY = (f.facing > 0 ? -0.55 : Math.PI + 0.55) + f.spin;
        f.inner.rotation.y += (targetY - f.inner.rotation.y) * Math.min(1, (dt || 0.016) * 3);
      }
      if (f.kind === 'sponge') {
        if (dt) {
          f.next -= dt;
          if (f.next < 0 && f.squeeze <= 0) { f.squeeze = 0.0001; f.next = rand(5, 9); }
          if (f.squeeze > 0) {
            const before = f.squeeze;
            f.squeeze += dt / 0.7;
            if (before < 0.45 && f.squeeze >= 0.45) {
              const top = s + f.yOff + f.scale * 1.2;
              const n = mobile ? 6 : 11;
              for (let k = 0; k < n; k++) spawnBubble({ x: f.x + rand(-f.hw, f.hw) * 0.7, y: top + rand(0, 10), r: 6 + 20 * Math.pow(Math.random(), 2), vx: rand(-40, 40), vy: rand(50, 140), steal: true });
              for (let k = 0; k < 5; k++) emit(4, f.x + rand(-f.hw, f.hw) * 0.8, top, rand(-30, 30), rand(10, 40), rand(14, 26), rand(0.7, 1.3), 10, 0, false);
              disturb(f.x, 160, 34);
              ctx.emit('cleaning:squeeze', {});
            }
            if (f.squeeze >= 1) f.squeeze = 0;
          }
        }
        const k = f.squeeze > 0 ? Math.sin(Math.PI * f.squeeze) : 0;
        f.inner.scale.set(1 + 0.12 * k, 1 - 0.32 * k, 1 + 0.08 * k);
      }
      if (f.kind === 'bottle') {
        if (dt) {
          f.next -= dt;
          if (f.next < 0 && f.squeeze <= 0) { f.squeeze = 0.0001; f.next = rand(6, 10); }
          if (f.squeeze > 0) {
            const before = f.squeeze;
            f.squeeze += dt / 0.55;
            if (before < 0.3 && f.squeeze >= 0.3) puff(f);
            if (f.squeeze >= 1) f.squeeze = 0;
          }
        }
        const k = f.squeeze > 0 ? Math.sin(Math.PI * Math.min(1, f.squeeze * 1.6)) : 0;
        f.trigger.rotation.z = 0.25 + 0.55 * k;
        f.inner.rotation.y = Math.PI; // nozzle faces left, toward the page
      }
    }
  }

  function puff(f) {
    f.group.updateMatrixWorld(true);
    const tip = f.tipLocal.clone();
    f.inner.localToWorld(tip);
    const dir = Math.PI - 0.35 + rand(-0.06, 0.06);
    for (let k = 0; k < 9; k++) {
      const a = dir + rand(-0.25, 0.25), s = rand(60, 170);
      emit(2, tip.x, tip.y, Math.cos(a) * s, Math.sin(a) * s, rand(16, 30), rand(0.8, 1.5), 48, -12, false);
    }
    for (let k = 0; k < 16; k++) {
      const a = dir + rand(-0.3, 0.3), s = rand(160, 380);
      emit(0, tip.x, tip.y, Math.cos(a) * s, Math.sin(a) * s, rand(1.8, 3.4), rand(0.5, 1.1), 0, 520);
    }
    ctx.emit('cleaning:puff', {});
  }

  function updateHose(t, dt) {
    const hs = hoseState;
    if (!dt) return;
    if (hs.phase === 'idle') {
      hs.next -= dt;
      if (hs.next <= 0 && active) {
        hs.phase = 'in'; hs.t = 0;
        const margin = (W - 1240) / 2;
        // reading below the hero on a wide screen: sometimes a tap pours down the right margin instead
        hs.tap = margin > 90 && page === 'case' && lastScroll > H && Math.random() < 0.55;
        hs.tapX = W - margin * 0.5;
        hs.y0 = baseLevel + H * rand(mobile ? 0.12 : 0.1, mobile ? 0.17 : 0.15);
        hs.ang = Math.PI - rand(0.4, 0.62);
        hs.speed = clamp(W * rand(0.28, 0.34), 190, 520);
        hs.dur = rand(1.8, 2.8);
      }
    }
    if (hs.phase !== 'idle') {
      hs.t += dt;
      let slide = 1;
      if (hs.phase === 'in') { slide = smooth(0, 0.5, hs.t); if (hs.t >= 0.5) { hs.phase = 'spray'; hs.t = 0; } }
      else if (hs.phase === 'spray') { slide = 1; if (hs.t >= hs.dur) { hs.phase = 'out'; hs.t = 0; } }
      else if (hs.phase === 'out') { slide = 1 - smooth(0, 0.55, hs.t); if (hs.t >= 0.6) { hs.phase = 'idle'; hs.next = rand(mobile ? 13 : 8, mobile ? 20 : 14); } }
      const swing = Math.sin(t * 1.3) * 0.05;
      const ang = hs.ang + swing;
      const base = { x: W + 70 - slide * (70 + 26), y: hs.y0 };
      hose.visible = slide > 0.01 && !hs.tap;
      hose.position.set(base.x, base.y, 10);
      hose.rotation.z = ang;
      if (hs.phase === 'spray' && hs.t > 0.05) {
        hs.emit += dt * 64;
        const tipX = hs.tap ? hs.tapX + Math.sin(t * 2.3) * 3 : base.x + Math.cos(ang) * HOSE_TIP;
        const tipY = hs.tap ? H + 8 : base.y + Math.sin(ang) * HOSE_TIP;
        while (hs.emit >= 1) {
          hs.emit -= 1;
          const sp2 = hs.speed * rand(0.97, 1.03);
          if (hs.tap) hs.parts.push({ x: tipX + rand(-1, 1), y: tipY, vx: rand(-6, 6), vy: -rand(40, 70), on: true });
          else hs.parts.push({ x: tipX, y: tipY, vx: Math.cos(ang) * sp2, vy: Math.sin(ang) * sp2, on: true });
        }
        if (!hs.tap && Math.random() < dt * 8) emit(2, tipX, tipY, Math.cos(ang) * 40, Math.sin(ang) * 40, rand(14, 24), 0.4, 40, 0, false);
      }
    }
    // stream particles
    const parts = hs.parts;
    for (const p of parts) {
      if (!p.on) continue;
      p.vy -= 1150 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const s = surfaceY(p.x);
      if (p.y <= s) {
        p.on = false;
        disturb(p.x, 95, 22);
        if (Math.random() < 0.55) waterSplash(p.x, 3, 1.1);
        if (Math.random() < 0.12) emit(1, p.x, s + 2, 0, 0, rand(24, 44), 0.4, 0, 0, false);
      } else if (p.x < -60 || p.y < -60) p.on = false;
      else if (Math.random() < dt * 3) emit(0, p.x, p.y, p.vx * 0.8 + rand(-40, 40), p.vy * 0.8 + rand(-40, 40), rand(2, 4), rand(0.3, 0.6));
    }
    while (parts.length && !parts[0].on) parts.shift();
    if (parts.length > STREAM_MAX) parts.splice(0, parts.length - STREAM_MAX);
    // ribbon through the live particles, newest at the nozzle
    const live = [];
    for (let k = parts.length - 1; k >= 0; k--) { if (parts[k].on) live.push(parts[k]); else break; }
    if (live.length < 2) { stream.mesh.visible = false; return; }
    stream.mesh.visible = true;
    const n = STREAM_MAX;
    for (let i = 0; i < n; i++) {
      const p = live[Math.min(i, live.length - 1)];
      const q = live[Math.min(i + 1, live.length - 1)];
      const pp = live[Math.min(Math.max(0, i - 1), live.length - 1)];
      const dx = q.x - pp.x, dy = q.y - pp.y;
      const dl = Math.hypot(dx, dy) || 1;
      const u = Math.min(1, i / Math.max(1, live.length - 1));
      const w = (2.6 + 4.2 * Math.min(1, i / 14)) * (i >= live.length - 1 ? 0.5 : 1);
      const ox = (-dy / dl) * w, oy = (dx / dl) * w;
      stream.pos[i * 6] = p.x + ox; stream.pos[i * 6 + 1] = p.y + oy;
      stream.pos[i * 6 + 3] = p.x - ox; stream.pos[i * 6 + 4] = p.y - oy;
      stream.attr[i * 4] = u; stream.attr[i * 4 + 2] = u;
    }
    stream.u.uOn.value = 1;
    stream.u.uBreak.value = 0.55;
    stream.geo.attributes.position.needsUpdate = true;
  }

  function updateJet(dt, input) {
    const p = { x: input.pointer.x * W, y: (1 - input.pointer.y) * H };
    const want = spray.held && performance.now() - spray.since > 90 && active;
    spray.on += ((want ? 1 : 0) - spray.on) * Math.min(1, dt * (want ? 14 : 10));
    if (spray.on > 0.3 !== spray.loud) { spray.loud = spray.on > 0.3; ctx.emit('cleaning:spray', { on: spray.loud }); }
    if (spray.on < 0.02) { jet.mesh.visible = false; spray.lastTx = p.x; spray.lastTy = p.y; return null; }
    jet.mesh.visible = true;
    jet.u.uOn.value = spray.on;
    const nx = W * 0.8, ny = -50;
    const tx = p.x, ty = p.y;
    const chordX = tx - nx, chordY = ty - ny;
    const len = Math.hypot(chordX, chordY) || 1;
    const tvx = dt ? (tx - spray.lastTx) / dt : 0, tvy = dt ? (ty - spray.lastTy) / dt : 0;
    spray.lastTx = tx; spray.lastTy = ty;
    const k = 1 - Math.exp(-dt * 9);
    spray.ox += (-tvx * 0.045 * 0.6 - spray.ox) * k;
    spray.oy += (-tvy * 0.045 * 0.6 - spray.oy) * k;
    const px = -chordY / len, py = chordX / len;
    let off = spray.ox * px + spray.oy * py;
    const cap = Math.tan((12 * Math.PI) / 180) * len * 0.5;
    off = clamp(off, -cap, cap);
    const bendDeg = (Math.atan(Math.abs(off) / (len * 0.5)) * 180) / Math.PI;
    jet.u.uBreak.value = clamp((bendDeg - 2.5) / 7.5, 0, 1);
    const cx = (nx + tx) / 2 + px * off * 2, cy = (ny + ty) / 2 + py * off * 2;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, iu = 1 - u;
      const x = iu * iu * nx + 2 * iu * u * cx + u * u * tx;
      const y = iu * iu * ny + 2 * iu * u * cy + u * u * ty;
      const dx = 2 * iu * (cx - nx) + 2 * u * (tx - cx), dy = 2 * iu * (cy - ny) + 2 * u * (ty - cy);
      const dl = Math.hypot(dx, dy) || 1;
      const w = (2.2 + 9 * u * u) * (0.7 + 0.3 * spray.on);
      const ox = (-dy / dl) * w, oy = (dx / dl) * w;
      jet.pos[i * 6] = x + ox; jet.pos[i * 6 + 1] = y + oy; jet.pos[i * 6 + 3] = x - ox; jet.pos[i * 6 + 4] = y - oy;
      if (jet.u.uBreak.value > 0 && u > 0.4 && Math.random() < jet.u.uBreak.value * 0.08) emit(0, x, y, (dx / dl) * 380 + rand(-60, 60), (dy / dl) * 380 + rand(-60, 60), rand(2.5, 5), rand(0.25, 0.5));
    }
    jet.geo.attributes.position.needsUpdate = true;
    const inWater = ty < surfaceY(tx) + 6;
    const n = Math.round((mobile ? 2 : 4) * spray.on);
    for (let k2 = 0; k2 < n; k2++) {
      if (inWater) emit(0, tx + rand(-8, 8), surfaceY(tx) + 2, rand(-160, 160), rand(160, 420), rand(2.5, 6), rand(0.35, 0.7));
      else {
        const a = Math.atan2(ty - cy, tx - cx) + Math.PI + rand(-1.2, 1.2);
        const s = rand(120, 420);
        emit(0, tx, ty, Math.cos(a) * s, Math.sin(a) * s, rand(2.5, 6), rand(0.25, 0.6));
      }
    }
    if (Math.random() < 0.5 * spray.on) emit(2, tx + rand(-10, 10), ty + rand(-10, 10), rand(-30, 30), rand(10, 60), rand(30, 60), rand(0.4, 0.8), 70, -40, false);
    if (inWater) {
      disturb(tx, 520 * dt * 60 * 0.03 * spray.on, 30);
      if (Math.random() < dt * 10) emit(4, tx + rand(-20, 20), surfaceY(tx) + 3, rand(-30, 30), rand(10, 30), rand(16, 28), rand(0.6, 1.1), 8, 0, false);
      return spray.on > 0.4 ? { x: tx, y: ty, water: true } : null;
    }
    spray.dripT -= dt;
    if (spray.dripT < 0 && spray.on > 0.5) { spray.dripT = rand(0.12, 0.22); spawnDrip(tx + rand(-16, 16), ty - rand(4, 16), rand(5, 8)); }
    return spray.on > 0.4 ? { x: tx, y: ty, water: false } : null;
  }

  function cleanPaws(impact, dt) {
    if (!impact || impact.water || !paws.length) return;
    const r = (mobile ? 44 : 38) * 1.1;
    for (const p of paws) {
      const d = Math.hypot(p.x - impact.x, p.y - impact.y);
      if (d < r + 12) p.dirt *= Math.exp((-dt / 0.11) * Math.min(1, (r + 12 - d) / (r * 0.6)));
    }
    if (!mudReported && pawQueue.length === 0 && paws.every((p) => p.dirt < 0.12)) {
      mudReported = true;
      paws.length = 0;
      ctx.emit('cleaning:mud-clean', {});
    }
  }

  function spawners(dt) {
    if (!dt) return;
    // bubbles lifting off the foam (more while the page is scrolling)
    timers.surface -= dt * (1 + Math.min(6, Math.abs(scrollV) / 250));
    if (timers.surface < 0) {
      timers.surface = rand(0.25, 0.6) * (mobile ? 1.8 : 1);
      const x = rand(0, W);
      spawnBubble({ x, y: surfaceY(x) + 6, r: smallR() * 0.8, vx: rand(-10, 10), vy: rand(20, 50) });
    }
    // streams of bubbles blown in from the sides, in bursts
    timers.stream -= dt;
    if (timers.stream < 0 && timers.streamLeft <= 0) {
      timers.streamLeft = mobile ? Math.round(rand(5, 8)) : Math.round(rand(9, 15));
      timers.streamSide = Math.random() < 0.62 ? 1 : -1;
      timers.streamY = timers.streamSide < 0 ? H * rand(0.18, 0.32) : H * rand(0.2, 0.7);
      timers.stream = rand(1.6, 3.0) * (mobile ? 1.5 : 1);
      timers.streamGap = 0;
    }
    if (timers.streamLeft > 0) {
      timers.streamGap -= dt;
      if (timers.streamGap <= 0) {
        timers.streamGap = rand(0.05, 0.12);
        timers.streamLeft--;
        const side = timers.streamSide;
        const r = smallR();
        const x = side > 0 ? W + r + 4 : -r - 4;
        spawnBubble({ x, y: timers.streamY + rand(-30, 30), r, vx: -side * rand(150, 270) * (W < 600 ? 0.55 : 1), vy: rand(-6, 30), drag: rand(0.18, 0.3) });
      }
    }
    // a big hero bubble drifts across now and then
    timers.hero -= dt;
    if (timers.hero < 0) {
      timers.hero = rand(9, 15);
      let heroes = 0;
      for (let i = 0; i < NB; i++) if (bub.on[i] && bub.hero[i]) heroes++;
      if (heroes < 2) {
        const r = mobile ? rand(48, 72) : rand(70, 125);
        const fromRight = Math.random() < 0.7;
        spawnBubble({ x: fromRight ? W + r + 10 : -r - 10, y: H * rand(0.24, 0.5), r, vx: (fromRight ? -1 : 1) * rand(30, 52) * (W < 600 ? 0.7 : 1), vy: rand(-2, 8), hero: true, steal: true });
      }
    }
    // condensation drips run down the wall and leave wet streaks
    timers.drip -= dt;
    if (timers.drip < 0) {
      timers.drip = rand(1.0, 2.0) * (mobile ? 1.8 : 1);
      for (let tries = 0; tries < 4; tries++) {
        const x = rand(0.04, 0.96) * W, y = rand(0.45, 0.95) * H;
        if (calmAt(x, y) < 0.2) { spawnDrip(x, y); break; }
      }
    }
  }

  function updateBubbles(t, dt, input, impact) {
    const p = { x: input.pointer.x * W, y: (1 - input.pointer.y) * H };
    const pv = Math.hypot(input.pointer.vx * W, input.pointer.vy * H);
    const rush = clamp(scrollV * 0.75, -1600, 1600);
    if (dt) {
      // pairwise soft bumps
      for (let i = 0; i < NB; i++) {
        if (!bub.on[i] || bub.pop[i] > 0) continue;
        for (let j = i + 1; j < NB; j++) {
          if (!bub.on[j] || bub.pop[j] > 0) continue;
          const dx = bub.x[j] - bub.x[i], dy = bub.y[j] - bub.y[i];
          const rr = (bub.r[i] + bub.r[j]) * 0.9;
          if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d >= rr) continue;
          const nx = dx / d, ny = dy / d, push = (rr - d) * 0.5;
          const wi = bub.r[j] / (bub.r[i] + bub.r[j]), wj = 1 - wi;
          bub.x[i] -= nx * push * wi; bub.y[i] -= ny * push * wi;
          bub.x[j] += nx * push * wj; bub.y[j] += ny * push * wj;
          const rel = (bub.vx[j] - bub.vx[i]) * nx + (bub.vy[j] - bub.vy[i]) * ny;
          if (rel < 0) {
            const imp = -rel * 0.9;
            bub.vx[i] -= nx * imp * wi; bub.vy[i] -= ny * imp * wi;
            bub.vx[j] += nx * imp * wj; bub.vy[j] += ny * imp * wj;
          }
        }
      }
    }
    for (let i = 0; i < NB; i++) {
      if (!bub.on[i]) { bubDyn[i * 2] = 0; continue; }
      const r = bub.r[i];
      if (bub.pop[i] > 0) {
        bub.pop[i] += dt;
        const k = bub.pop[i] / 0.13;
        bubData[i * 4 + 2] = r * (1 + 0.25 * k);
        bubDyn[i * 2] = Math.max(0, 1 - k) * (1 - 0.68 * calmAt(bub.x[i], bub.y[i]));
        if (k >= 1) bub.on[i] = 0;
        continue;
      }
      if (dt) {
        bub.age[i] += dt;
        bub.fade[i] = Math.min(1, bub.fade[i] + dt * 2.5);
        // steer toward a gentle rise, with a wobbling side-to-side drift
        const drag = bub.drag[i];
        bub.vx[i] += (-bub.vx[i] * drag + Math.cos(t * bub.freq[i] * 2 + bub.seed[i] * 40) * bub.amp[i] * 0.8) * dt;
        bub.vy[i] += (bub.rise[i] - bub.vy[i]) * (bub.hero[i] ? 0.12 : 0.45) * dt;
        bub.x[i] += bub.vx[i] * dt;
        bub.y[i] += (bub.vy[i] + rush) * dt;
        if (input.pointer.active) {
          const dx = bub.x[i] - p.x, dy = bub.y[i] - p.y;
          const d = Math.hypot(dx, dy);
          if (d < r * 0.95 && (pv > 40 || input.pointer.down)) { popBubble(i, true); continue; }
          if (d < 170 && pv > 60) { const f = (Math.min(pv, 1500) * 2.4) / (1 + d / 40) / (bub.hero[i] ? 4 : 1); bub.vx[i] += (dx / (d || 1)) * f * dt; bub.vy[i] += (dy / (d || 1)) * f * dt; }
        }
        if (click && performance.now() - click.t < 120 && Math.hypot(bub.x[i] - click.x, bub.y[i] - click.y) < r + 10) { popBubble(i, true); continue; }
        if (impact && Math.hypot(bub.x[i] - impact.x, bub.y[i] - impact.y) < r + 34) { popBubble(i, false); continue; }
        if (bub.age[i] > bub.life[i]) { popBubble(i, false); continue; }
        if (!bub.hero[i] && Math.abs(rush) > 150 && (bub.y[i] - r > H + 40 || bub.y[i] + r < -40)) {
          bub.x[i] = rand(0, W);
          bub.y[i] = rush > 0 ? surfaceY(bub.x[i]) - r * 0.2 : H + r + rand(0, 40);
          bub.vx[i] = rand(-20, 20); bub.age[i] = Math.min(bub.age[i], bub.life[i] * 0.5);
        }
        if (bub.y[i] - r > H + 60 || bub.y[i] + r < -60 || bub.x[i] < -r - 80 || bub.x[i] > W + r + 80) { bub.on[i] = 0; continue; }
      }
      const speed = Math.abs(bub.vy[i] + rush);
      bubData[i * 4] = bub.x[i]; bubData[i * 4 + 1] = bub.y[i]; bubData[i * 4 + 2] = r; bubData[i * 4 + 3] = bub.seed[i];
      const quiet = 0.68 + 0.26 * clamp((r - 26) / 60, 0, 1);
      bubDyn[i * 2] = (bub.fade[i] || (dt ? 0 : 1)) * (1 - quiet * calmAt(bub.x[i], bub.y[i]));
      bubDyn[i * 2 + 1] = Math.min(0.55, speed / 1800);
    }
    bubGeo.attributes.iBub.needsUpdate = true;
    bubGeo.attributes.iDyn.needsUpdate = true;
    if (click && performance.now() - click.t >= 120) click = null;
  }

  function updateSprites(dt) {
    for (let i = 0; i < NS; i++) {
      let a = 0;
      if (sp.life[i] > 0) {
        if (dt) {
          sp.life[i] -= dt;
          sp.vy[i] -= sp.g[i] * dt;
          sp.vx[i] *= Math.exp(-dt * 1.2);
          sp.x[i] += sp.vx[i] * dt; sp.y[i] += sp.vy[i] * dt;
          sp.size[i] = Math.max(0, sp.size[i] + sp.grow[i] * dt);
          // droplets plop into the water
          if (sp.wet[i] && sp.vy[i] < 0 && sp.y[i] < surfaceY(sp.x[i])) {
            disturb(sp.x[i], 10 + sp.size[i] * 6, 14);
            sp.life[i] = 0;
          }
        }
        const k = Math.max(0, sp.life[i] / sp.max[i]);
        a = sp.kind[i] === 1 ? 1 : sp.kind[i] === 3 ? Math.sin(k * Math.PI) : Math.min(1, k * 2.2);
        spData[i * 4 + 3] = 1 - k;
      }
      spPos[i * 3] = sp.x[i]; spPos[i * 3 + 1] = sp.y[i];
      spData[i * 4] = sp.size[i]; spData[i * 4 + 1] = a; spData[i * 4 + 2] = sp.kind[i];
    }
    spGeo.attributes.position.needsUpdate = true;
    spGeo.attributes.aData.needsUpdate = true;
  }

  function updateDrips(dt) {
    for (let i = 0; i < NDRIP; i++) {
      const d = drips[i];
      if (d.on && dt) {
        if (d.stick > 0) d.stick -= dt;
        else {
          d.v = Math.min(150, d.v + 90 * dt);
          d.y -= d.v * dt;
          d.x += Math.sin(d.y * 0.05 + d.seed) * 0.25;
          if (Math.random() < dt * 0.7) { d.stick = rand(0.08, 0.45); d.v *= 0.3; }
        }
        if (d.y <= surfaceY(d.x) + 2) { d.on = false; disturb(d.x, 30, 12); }
      }
      beadPos[i * 3] = d.x; beadPos[i * 3 + 1] = d.y;
      beadData[i * 4] = d.on ? d.size * 1.6 : 0; beadData[i * 4 + 1] = d.on ? 0.9 : 0; beadData[i * 4 + 2] = 0; beadData[i * 4 + 3] = 0;
    }
    beadGeo.attributes.position.needsUpdate = true;
    beadGeo.attributes.aData.needsUpdate = true;
  }

  function updateClumps(dt) {
    for (let k = 0; k < 8; k++) {
      const c = clumps[k];
      if (!c) { clumpData[k].w = 0; continue; }
      if (dt) {
        c.x += (c.vx * dt + slopeAt(c.x * W) * -30 * dt) / W;
        if (c.x < -0.06) c.x = 1.06; else if (c.x > 1.06) c.x = -0.06;
      }
      clumpData[k].set(c.x * W, c.size * (mobile ? 0.9 : 1.2), c.seed, 1);
    }
  }

  const clearColor = new THREE.Color();
  function drawFX(dt, impact) {
    const prevTarget = renderer.getRenderTarget();
    const prevAuto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(fxRT);
    decay.visible = dt > 0;
    decay.material.uniforms.uMul.value.set(Math.exp(-dt / 150), Math.exp(-dt / 5.5), 1, 1);
    eraser.visible = wetter.visible = false;
    if (impact && !impact.water) {
      const r = mobile ? 44 : 38;
      const hx = r / W, hy = r / H;
      eraser.visible = true;
      eraser.material.uniforms.uRect.value.set(impact.x / W, impact.y / H, hx * 1.1, hy * 1.1);
      eraser.material.uniforms.uKeep.value = Math.exp(-dt / 0.11);
      wetter.visible = true;
      wetter.material.uniforms.uRect.value.set(impact.x / W, impact.y / H, hx * 1.5, hy * 1.5);
      wetter.material.uniforms.uAmt.value = Math.min(1, dt * 7);
    }
    let anyDrip = false;
    for (let i = 0; i < NDRIP; i++) {
      const d = drips[i], m = dripBrushes[i];
      m.visible = d.on && dt > 0;
      if (!m.visible) continue;
      anyDrip = true;
      m.material.uniforms.uRect.value.set(d.x / W, d.y / H, (d.size * 0.8) / W, (d.size * 1.3) / H);
      m.material.uniforms.uAmt.value = Math.min(1, dt * 14);
    }
    let used = 0;
    pawPool.forEach((m) => { m.visible = false; });
    while (pawQueue.length && pawQueue[0].t <= pawClock && used < pawPool.length) {
      const pq = pawQueue.shift();
      const m = pawPool[used++];
      m.visible = true;
      m.material.uniforms.uRect.value.set(pq.x, pq.y, (pq.s / W) * 0.5, (pq.s / H) * 0.5);
      m.material.uniforms.uAngle.value = pq.a;
      m.material.uniforms.uSeed.value = Math.random();
      paws.push({ x: pq.x * W, y: pq.y * H, dirt: 1 });
    }
    if (decay.visible || eraser.visible || used || anyDrip) renderer.render(fxScene, fxCam);
    renderer.setRenderTarget(prevTarget);
    renderer.autoClear = prevAuto;
  }

  function setBand() {
    // the water quads only cover the bottom band; crests, clumps and floating things fit inside
    const top = (baseLevel + H * 0.02 + 90) / H;
    surfU.uBand.value = clamp(top, 0.12, 0.5);
  }

  function simulate(t, dt, input, withFX) {
    time = t;
    updateScroll(dt, input);
    updatePointerWater(dt, input);
    const impact = dt && withFX ? updateJet(dt, input) : null;
    spawners(dt);
    updateHose(t, dt);
    if (dt) stepSim(dt);
    updateFloaters(t, dt, impact);
    updateClumps(dt);
    updateBubbles(t, dt, input, impact);
    updateDrips(dt);
    updateSprites(dt);
    if (withFX) { pawClock += dt; drawFX(dt, impact); cleanPaws(impact, dt); }
  }

  function syncUniforms(t) {
    surfU.uTime.value = t;
    surfU.uLevel.value = level + slosh;
    surfU.uTilt.value = tilt;
    surfU.uW.value = W; surfU.uH.value = H;
    bgU.uTime.value = t; bubU.uTime.value = t; glintU.uTime.value = t;
    jet.u.uTime.value = t; stream.u.uTime.value = t;
    bgU.uLevelN.value = (level + slosh) / H;
  }

  return {
    toneMap: false,
    exposure: 1,
    async init() {
      placeGlints();
      floaters.forEach((f, i) => { f.x = (mobile || W < 900) ? W * (0.15 + 0.7 * (i + 0.5) / floaters.length) : W * (0.55 + 0.42 * (i + 0.5) / floaters.length); });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('mousedown', onMouseDown);
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      window.addEventListener('blur', onUp);
      // pre-warm: let the bubbles and the water settle into motion before the first frame
      baseLevel = H * (mobile ? 0.1 : 0.14);
      level = baseLevel;
      setBand();
      const fake = { pointer: { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, vx: 0, vy: 0, active: false, down: false }, scroll: { y: window.scrollY, progress: 0, velocity: 0 } };
      lastScroll = window.scrollY;
      timers.stream = 0; timers.hero = 0.5;
      for (let k = 0; k < 200; k++) simulate(4 - (200 - k) / 60, 1 / 60, fake, false);
      // a still frame keeps the headline and reel titles clear of frozen bubbles
      if (ctx.reducedMotion) {
        page = document.documentElement.dataset.page || 'home';
        calm = 1;
        for (let i = 0; i < NB; i++) if (bub.on[i] && calmAt(bub.x[i], bub.y[i]) > 0.25) bub.on[i] = 0;
        updateBubbles(4, 0, fake, null);
      }
      hoseState.parts.length = 0; hoseState.phase = 'idle'; hoseState.next = ctx.reducedMotion ? 1e9 : rand(3, 6);
      syncUniforms(4);
      // compile every shader now (hose, jets included) so nothing stutters the first time it appears
      hose.visible = stream.mesh.visible = jet.mesh.visible = true;
      try {
        // compile the variant the stage really uses (its linear offscreen target), then upload buffers with one hidden render
        const prevRT = renderer.getRenderTarget();
        renderer.setRenderTarget(ctx.stage.rtA);
        const job = renderer.compileAsync ? renderer.compileAsync(scene, camera) : (renderer.compile(scene, camera), null);
        renderer.setRenderTarget(prevRT);
        if (job) await job;
        renderer.setRenderTarget(ctx.stage.rtA);
        renderer.render(scene, camera);
        renderer.setRenderTarget(prevRT);
      } catch { /* compile on first use instead */ }
      hose.visible = stream.mesh.visible = jet.mesh.visible = false;
    },
    resize(w, h, dpr) {
      W = w; H = h;
      camera.left = 0; camera.right = W; camera.top = H; camera.bottom = 0; camera.updateProjectionMatrix();
      bgU.uAspect.value = W / H;
      glintU.uDpr.value = spU.uDpr.value = dpr;
      baseLevel = H * (mobile ? 0.1 : 0.14);
      setBand();
      const fw = Math.max(2, Math.ceil(W / 2)), fh = Math.max(2, Math.ceil(H / 2));
      if (fxRT.width !== fw || fxRT.height !== fh) {
        fxRT.setSize(fw, fh);
        renderer.getClearColor(clearColor);
        const a = renderer.getClearAlpha();
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(fxRT); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false);
        renderer.setRenderTarget(prev); renderer.setClearColor(clearColor, a);
        paws.length = 0;
      }
      placeGlints();
      const minX = mobile || W < 900 ? 0 : W * 0.52;
      floaters.forEach((f) => { f.x = clamp(f.x, minX + f.hw, W - f.hw); });
    },
    update(t, dt, input) {
      simulate(t, dt, input, true);
      syncUniforms(t);
    },
    render(target) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    },
    onEnter() { active = true; },
    onLeave() {
      active = false; spray.held = false; spray.on = 0; jet.mesh.visible = false;
      if (spray.loud) { spray.loud = false; ctx.emit('cleaning:spray', { on: false }); }
    },
    event(name, data = {}) {
      const x = data.x ?? W / 2, y = data.y != null ? H - data.y : H / 2;
      if (name === 'bubbles') {
        const n = Math.min(NB, data.n || 8);
        for (let k = 0; k < n; k++) spawnBubble({ x: x + rand(-40, 40), y: y + rand(-20, 20), r: smallR(), vx: rand(-40, 40), vy: rand(60, 140), steal: true });
      } else if (name === 'sparkle') {
        sparkle(x, y, data.n || 8, data.spread || 70);
      } else if (name === 'splash') {
        waterSplash(data.x ?? W / 2, data.n || 10, 1.2);
        disturb(data.x ?? W / 2, 240, 40);
      } else if (name === 'mischief') {
        startTrail();
      } else if (name === 'hose') {
        if (hoseState.phase === 'idle') hoseState.next = 0;
      }
    },
    dispose() {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onUp);
      fxRT.dispose();
      scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    },
  };
}
