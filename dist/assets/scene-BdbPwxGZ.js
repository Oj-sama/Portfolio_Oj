import{t as e}from"./glsl-BQgYbVba.js";import{t}from"./RoomEnvironment-BC0Mq_S6.js";import{t as n}from"./RoundedBoxGeometry-BipPTShQ.js";var r={mask:`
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
`},i=128,a=`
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
}`,o=`
uniform float uSim[${i}];
uniform float uLevel;
uniform float uTilt;
uniform float uW;
uniform float uH;
uniform float uTime;
uniform vec3 uWA;
uniform vec3 uWK;
uniform vec3 uWS;
float simAt(float x) {
  float f = clamp(x / uW, 0.0, 1.0) * 127.0;
  int i = int(floor(f));
  int j = min(i + 1, 127);
  return mix(uSim[i], uSim[j], fract(f));
}
float surfaceY(float x) {
  return uLevel + uTilt * (x / uW - 0.5)
    + uWA.x * sin(uWK.x * x + uWS.x * uTime)
    + uWA.y * sin(uWK.y * x - uWS.y * uTime + 1.3)
    + uWA.z * sin(uWK.z * x + uWS.z * uTime + 2.1)
    + simAt(x);
}`,s=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,c=`
varying vec2 vUv;
uniform float uBand;
void main(){ vUv = uv; gl_Position = vec4(position.x, -1.0 + uv.y * uBand * 2.0, 0.0, 1.0); }`,l=`
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
uniform float uLevelN;
uniform vec3 uTop, uMid, uBottom, uSun, uCaustic, uMud;
uniform sampler2D uFX;
${e}
${a}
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
}`,u=`
precision highp float;
varying vec2 vUv;
uniform float uBand;
uniform vec3 uDeep, uShallow, uLight;
${e}
${a}
${o}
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
}`,d=`
precision highp float;
varying vec2 vUv;
uniform float uBand;
uniform vec3 uTint, uFoam, uFoamShade;
uniform vec4 uClumps[8];
${e}
${o}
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
}`,f=`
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
}`,p=`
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
}`,ee=`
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
}`,te=`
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
}`,m=`
attribute vec3 aGlint;
uniform float uTime, uDpr;
varying float vA;
void main() {
  float tw = pow(max(0.0, sin(uTime * aGlint.z + aGlint.y)), 6.0);
  vA = tw;
  gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0);
  gl_PointSize = aGlint.x * uDpr * (0.4 + 0.6 * tw);
}`,h=`
precision highp float;
varying float vA;
uniform vec3 uCol;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float star = max(smoothstep(0.14, 0.0, abs(c.x)) * smoothstep(1.0, 0.1, abs(c.y)), smoothstep(0.14, 0.0, abs(c.y)) * smoothstep(1.0, 0.1, abs(c.x)));
  float a = max(star, smoothstep(0.3, 0.0, length(c)) * 0.8) * vA;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(uCol * a, a);
}`,ne=`
attribute vec2 aJet;
varying vec2 vJ;
void main() { vJ = aJet; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0); }`,re=`
precision highp float;
varying vec2 vJ;
uniform float uTime, uBreak, uOn;
uniform vec3 uCore, uEdge;
${e}
void main() {
  float across = abs(vJ.y);
  float flow = noise(vec2(vJ.x * 38.0 - uTime * 26.0, vJ.y * 3.0)) * 0.6 + noise(vec2(vJ.x * 90.0 - uTime * 40.0, vJ.y * 7.0)) * 0.4;
  float core = smoothstep(1.0, 0.0, across);
  float body = smoothstep(1.0, 0.55 - 0.3 * flow, across);
  float breakup = mix(1.0, step(0.42, flow), uBreak * smoothstep(0.35, 1.0, vJ.x));
  float a = body * breakup * smoothstep(0.0, 0.04, vJ.x) * (1.0 - smoothstep(0.93, 1.0, vJ.x) * 0.6) * uOn;
  vec3 col = mix(uEdge, uCore, core * 0.85 + flow * 0.2);
  gl_FragColor = vec4(col * a * 0.95, a * 0.9);
}`,ie=`
varying vec2 vP;
uniform vec4 uRect;
uniform float uAngle;
void main() {
  vP = position.xy * 2.0;
  float c = cos(uAngle), s = sin(uAngle);
  vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * 2.0;
  gl_Position = vec4((uRect.xy + q * uRect.zw) * 2.0 - 1.0, 0.0, 1.0);
}`,ae=`precision highp float; uniform vec4 uMul; void main(){ gl_FragColor = uMul; }`,oe=`
precision highp float; varying vec2 vP; uniform float uKeep;
void main(){ float f = smoothstep(1.0, 0.35, length(vP)); gl_FragColor = vec4(mix(1.0, uKeep, f), 1.0, 1.0, 1.0); }`,se=`
precision highp float; varying vec2 vP; uniform float uAmt;
void main(){ float f = smoothstep(1.0, 0.2, length(vP)); gl_FragColor = vec4(0.0, f * uAmt, 0.0, 0.0); }`,ce=`
precision highp float; varying vec2 vP; uniform float uAmt; uniform float uSeed;
${e}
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
}`;function g(e){let{THREE:r,renderer:a}=e,o=e.isMobile,g=e=>new r.Color(e),_=(e=0,t=1)=>e+Math.random()*(t-e),v=(e,t,n)=>Math.max(t,Math.min(n,e)),y=(e,t,n)=>{let r=v((n-e)/(t-e),0,1);return r*r*(3-2*r)},le=v(e.quality??1,.35,1),b=window.innerWidth,x=window.innerHeight,S=!1,ue=4,de=1,C=`home`,w=new r.Scene,T=new r.OrthographicCamera(0,b,x,0,-1e3,1e3);T.position.z=100;let fe=new r.PlaneGeometry(1,1),pe=(e,t)=>({blending:r.CustomBlending,blendEquation:r.AddEquation,blendSrc:e,blendDst:t,blendEquationAlpha:r.AddEquation,blendSrcAlpha:r.ZeroFactor,blendDstAlpha:r.OneFactor,depthTest:!1,depthWrite:!1,transparent:!0}),E=()=>pe(r.OneFactor,r.OneMinusSrcAlphaFactor),me=new r.Vector3(o?3:4.2,o?2:2.6,1.4),he=new r.Vector3(2*Math.PI/430,2*Math.PI/240,2*Math.PI/125),ge=new r.Vector3(.9,1.35,2.2),D=new Float32Array(i),_e=new Float32Array(i),ve=new Float32Array(i),O=0,ye=0,k=0,be=0,xe=0,Se=e=>{let t=v(e/b,0,1)*127,n=Math.floor(t),r=Math.min(n+1,127);return D[n]+(D[r]-D[n])*(t-n)},A=e=>ye+k+xe*(e/b-.5)+me.x*Math.sin(he.x*e+ge.x*ue)+me.y*Math.sin(he.y*e-ge.y*ue+1.3)+me.z*Math.sin(he.z*e+ge.z*ue+2.1)+Se(e),Ce=e=>(A(e+8)-A(e-8))/16,j=(e,t,n=26)=>{let r=b/127,i=e/r,a=Math.ceil(n*1.5/r)+1;for(let e=Math.max(0,Math.floor(i-a));e<=Math.min(127,Math.ceil(i+a));e++){let a=(e-i)*r;_e[e]-=t*Math.exp(-(a*a)/(2*n*n*.36))}},we=e=>{let t=b/127,n=o?210:270,r=Math.min(10,Math.max(1,Math.ceil(n*e/(.55*t)))),a=e/r,s=n*n/(t*t);for(let e=0;e<r;e++){for(let e=0;e<i;e++){let t=D[e>0?e-1:1],n=D[e<127?e+1:126];_e[e]+=((t+n-2*D[e])*s-D[e]*5)*a,_e[e]*=Math.exp(-1.7*a)}for(let e=0;e<i;e++)D[e]+=_e[e]*a}for(let e=0;e<i;e++)ve[e]=v(D[e],-45,45)},M={uSim:{value:ve},uLevel:{value:0},uTilt:{value:0},uW:{value:b},uH:{value:x},uTime:{value:0},uWA:{value:me},uWK:{value:he},uWS:{value:ge},uBand:{value:.3}},Te=!!e.stage?.halfFloat,N=new r.WebGLRenderTarget(4,4,{type:Te?r.HalfFloatType:r.UnsignedByteType,depthBuffer:!1,colorSpace:r.LinearSRGBColorSpace}),Ee=new r.Scene,De=new r.OrthographicCamera(-1,1,1,-1,0,1),Oe=(e,t)=>({...pe(e,t)}),ke=(e,t,n,i)=>{let a=new r.Mesh(fe,new r.ShaderMaterial({vertexShader:ie,fragmentShader:e,uniforms:{uRect:{value:new r.Vector4(.5,.5,.5,.5)},uAngle:{value:0},...t},...n}));return a.frustumCulled=!1,a.renderOrder=i,a.visible=!1,Ee.add(a),a},Ae=ke(ae,{uMul:{value:new r.Vector4(1,1,1,1)}},Oe(r.ZeroFactor,r.SrcColorFactor),0),je=ke(oe,{uKeep:{value:1}},Oe(r.ZeroFactor,r.SrcColorFactor),1),Me=ke(se,{uAmt:{value:0}},Oe(r.OneFactor,r.OneFactor),2),P=o?8:16,Ne=Array.from({length:P},(e,t)=>ke(se,{uAmt:{value:0}},Oe(r.OneFactor,r.OneFactor),3+t)),Pe=Array.from({length:6},(e,t)=>ke(ce,{uAmt:{value:.95},uSeed:{value:Math.random()}},Oe(r.OneFactor,r.OneFactor),40+t)),Fe={uTime:{value:0},uAspect:{value:b/x},uLevelN:{value:.1},uTop:{value:g(`#1677e3`)},uMid:{value:g(`#0d67d6`)},uBottom:{value:g(`#064fb9`)},uSun:{value:g(`#fff3cf`)},uCaustic:{value:g(`#c9f4ff`)},uMud:{value:g(`#7a5230`)},uFX:{value:N.texture}},Ie=new r.Mesh(new r.PlaneGeometry(2,2),new r.ShaderMaterial({vertexShader:s,fragmentShader:l,uniforms:Fe,depthTest:!1,depthWrite:!1}));Ie.frustumCulled=!1,Ie.renderOrder=-10,w.add(Ie);let Le=Math.round((o?16:28)+24*le),Re=new Float32Array(Le*3),ze=new Float32Array(Le*3),Be=new r.BufferGeometry;Be.setAttribute(`position`,new r.BufferAttribute(Re,3)),Be.setAttribute(`aGlint`,new r.BufferAttribute(ze,3));let Ve={uTime:{value:0},uDpr:{value:1},uCol:{value:g(`#ffffff`)}},He=new r.Points(Be,new r.ShaderMaterial({vertexShader:m,fragmentShader:h,uniforms:Ve,...E()}));He.frustumCulled=!1,He.renderOrder=1,w.add(He);let Ue=()=>{for(let e=0;e<Le;e++){let t=_(Math.random()<.55?.45:0,1);Re[e*3]=t*b,Re[e*3+1]=_(.22,1)*x,ze[e*3]=_(8,20),ze[e*3+1]=_(0,6.28),ze[e*3+2]=_(.4,1.4)}Be.attributes.position.needsUpdate=!0,Be.attributes.aGlint.needsUpdate=!0};w.add(new r.HemisphereLight(14676991,2777008,.95));let We=new r.DirectionalLight(16777215,2.2);We.position.set(-.4,1,1.2),w.add(We);try{let e=new r.PMREMGenerator(a);w.environment=e.fromScene(new t,.04).texture,w.environmentIntensity=.9,e.dispose()}catch{}let Ge={transparent:!0,depthWrite:!0,depthTest:!0},F=(e,t={})=>new r.MeshPhysicalMaterial({color:g(e),roughness:.25,clearcoat:.8,clearcoatRoughness:.1,...Ge,...t}),Ke=(e,t)=>e.traverse(e=>{e.isMesh&&(e.renderOrder=t)}),I=new r.Group;{let e=F(`#2fb86b`,{roughness:.35}),t=F(`#ffc800`,{roughness:.2,metalness:.2}),i=F(`#1d2a4a`,{roughness:.5,clearcoat:.2}),a=new r.Mesh(new r.CylinderGeometry(8,8,520,18),e);a.rotation.z=Math.PI/2,a.position.x=-260;let o=new r.Mesh(new r.CylinderGeometry(6.5,10,50,22),t);o.rotation.z=-Math.PI/2,o.position.x=25;let s=new r.Mesh(new r.TorusGeometry(10,3,10,26),i);s.rotation.y=Math.PI/2,s.position.x=6;let c=new r.Mesh(new r.CylinderGeometry(4.5,6,12,18),i);c.rotation.z=-Math.PI/2,c.position.x=55;let l=new r.Mesh(new n(26,7,7,2,3),i);l.position.set(18,-12,0),l.rotation.z=-.35,I.add(a,o,s,c,l)}Ke(I,2),I.visible=!1,w.add(I);let qe={...M,uDeep:{value:g(`#0757c4`)},uShallow:{value:g(`#38dcff`)},uLight:{value:g(`#e8fbff`)}},Je=new r.Mesh(new r.PlaneGeometry(2,1),new r.ShaderMaterial({vertexShader:c,fragmentShader:u,uniforms:qe,...E()}));Je.frustumCulled=!1,Je.renderOrder=3,w.add(Je);let Ye=Array.from({length:8},()=>new r.Vector4(0,0,0,0)),Xe={...M,uTint:{value:g(`#0e8fe0`)},uFoam:{value:g(`#ffffff`)},uFoamShade:{value:g(`#9fd2f6`)},uClumps:{value:Ye}},Ze=new r.Mesh(new r.PlaneGeometry(2,1),new r.ShaderMaterial({vertexShader:c,fragmentShader:d,uniforms:Xe,...E()}));Ze.frustumCulled=!1,Ze.renderOrder=6,w.add(Ze);let Qe=Array.from({length:o?4:7},(e,t)=>({x:_(0,1),size:_(9,18),seed:Math.random()*10,vx:_(6,16)*(Math.random()<.5?-1:1),a:1,i:t})),L=[],$e=(e,t,{hw:n,yOff:r,z:i,scale:a})=>{t.scale.setScalar(a),t.position.z=i,Ke(t,5),w.add(t);let o={kind:e,group:t,hw:n,yOff:r,x:0,vx:_(-14,14),target:_(-16,16),retarget:_(2,6),phase:Math.random()*10,scale:a,squeeze:0,next:_(3,6),facing:1,spin:0,bounce:0};return L.push(o),o};{let e=new r.Group,t=F(`#ffd21f`,{roughness:.22,clearcoat:1,clearcoatRoughness:.08}),n=F(`#ff8a1f`,{roughness:.3}),i=F(`#121212`,{roughness:.12,clearcoat:1}),a=new r.MeshBasicMaterial({color:g(`#ffffff`),...Ge}),s=new r.Mesh(new r.SphereGeometry(1,40,28),t);s.scale.set(1.25,.82,.95);let c=new r.Mesh(new r.ConeGeometry(.42,.7,24),t);c.position.set(-1.2,.35,0),c.rotation.z=Math.PI*.62;let l=new r.Mesh(new r.SphereGeometry(.62,36,26),t);l.position.set(.62,.95,0);let u=new r.Mesh(new r.SphereGeometry(.34,24,16),n);u.scale.set(1.2,.42,.8),u.position.set(1.18,.82,0);let d=new r.Mesh(new r.SphereGeometry(.55,24,16),t);d.scale.set(1,.55,.35),d.position.set(-.15,.15,.78),d.rotation.z=-.25;let f=new r.Mesh(new r.SphereGeometry(.1,16,12),i);f.position.set(.95,1.12,.36);let p=f.clone();p.position.z=-.36;let ee=new r.Mesh(new r.SphereGeometry(.035,8,6),a);ee.position.set(1,1.16,.43);let te=new r.Group;te.add(s,c,l,u,d,f,p,ee),e.add(te);let m=o?24:36,h=$e(`duck`,e,{hw:m*1.3,yOff:m*.2,z:60,scale:m});h.inner=te}let et=new n(2.6,1,1.5,3,.38);(o?[`#ff8fc0`]:[`#ff8fc0`,`#7ee8c8`]).forEach((e,t)=>{let i=new r.Group,a=F(e,{roughness:.32,clearcoat:.7,sheen:.6,sheenColor:g(`#ffffff`)}),s=new r.Mesh(et,a),c=new r.Group;c.rotation.x=.5;let l=new r.Mesh(new n(1.7,.18,.9,2,.08),F(e,{roughness:.5,clearcoat:.3,color:g(e).offsetHSL(0,.05,.06)}));l.position.y=.48,c.add(s,l),c.rotation.y=-.4+t*.7,i.add(c);let u=(o?17:23)-t*2;$e(`soap`,i,{hw:u*1.4,yOff:u*.32,z:30+t*6,scale:u})});{let e=new r.Group,t=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`);t.fillStyle=`#ffd23e`,t.fillRect(0,0,128,128);for(let e=0;e<140;e++)t.fillStyle=`rgba(190, 130, 10, ${.25+Math.random()*.35})`,t.beginPath(),t.arc(Math.random()*128,Math.random()*128,1+Math.random()*4,0,Math.PI*2),t.fill();let n=new r.CanvasTexture(e);return n.colorSpace=r.SRGBColorSpace,n.wrapS=n.wrapT=r.RepeatWrapping,n})(),i=new r.Mesh(new n(3.2,1.25,1.9,3,.28),new r.MeshPhysicalMaterial({map:t,roughness:.85,clearcoat:.1,...Ge})),a=new r.Mesh(new n(3.2,.38,1.9,2,.12),F(`#2fa35a`,{roughness:.7,clearcoat:.15}));a.position.y=.8;let s=new r.Group;s.add(i,a),s.rotation.set(.5,.3,0),e.add(s);let c=o?17:23,l=$e(`sponge`,e,{hw:c*1.75,yOff:c*.3,z:20,scale:c});l.inner=s}if(!o){let e=new r.Group,t=[[0,-1.3],[.82,-1.3],[.88,-1.15],[.88,.45],[.72,.78],[.4,.98],[.38,1.3],[0,1.3]].map(([e,t])=>new r.Vector2(e,t)),i=new r.Mesh(new r.LatheGeometry(t,32),F(`#7fdcff`,{roughness:.1,clearcoat:1,opacity:.86})),a=new r.Mesh(new r.CylinderGeometry(.9,.9,.62,32,1,!0),F(`#1887fa`,{roughness:.3,side:r.DoubleSide}));a.position.y=-.3;let o=new r.Mesh(new n(1.25,.55,.7,2,.15),F(`#ffffff`,{roughness:.3}));o.position.set(.25,1.55,0);let s=new r.Mesh(new r.CylinderGeometry(.12,.16,.5,14),F(`#1d2a4a`,{roughness:.4}));s.rotation.z=Math.PI/2,s.position.set(1.05,1.58,0);let c=new r.Mesh(new n(.22,.75,.38,2,.08),F(`#1887fa`,{roughness:.3}));c.geometry.translate(0,-.37,0),c.position.set(.6,1.3,0),c.rotation.z=.25;let l=new r.Group;l.add(i,a,o,s,c),e.add(l);let u=$e(`bottle`,e,{hw:39,yOff:16.12,z:45,scale:26});u.inner=l,u.trigger=c,u.tipLocal=new r.Vector3(1.35,1.58,0)}let R=Math.round((o?22:46)+(o?18:44)*le),z={on:new Uint8Array(R),hero:new Uint8Array(R),x:new Float32Array(R),y:new Float32Array(R),r:new Float32Array(R),vx:new Float32Array(R),vy:new Float32Array(R),rise:new Float32Array(R),amp:new Float32Array(R),freq:new Float32Array(R),seed:new Float32Array(R),drag:new Float32Array(R),pop:new Float32Array(R),age:new Float32Array(R),life:new Float32Array(R),fade:new Float32Array(R)},B=new r.InstancedBufferGeometry;B.index=fe.index,B.attributes.position=fe.attributes.position,B.attributes.uv=fe.attributes.uv;let V=new Float32Array(R*4),tt=new Float32Array(R*2);B.setAttribute(`iBub`,new r.InstancedBufferAttribute(V,4)),B.setAttribute(`iDyn`,new r.InstancedBufferAttribute(tt,2)),B.instanceCount=R;let nt={uTime:{value:0}},rt=new r.Mesh(B,new r.ShaderMaterial({vertexShader:f,fragmentShader:p,uniforms:nt,...E()}));rt.frustumCulled=!1,rt.renderOrder=7,w.add(rt);let it=e=>{for(let e=0;e<R;e++)if(!z.on[e])return e;if(!e)return-1;let t=-1,n=-1;for(let e=0;e<R;e++)!z.hero[e]&&z.pop[e]===0&&z.age[e]>n&&(n=z.age[e],t=e);return t},at=({x:e,y:t,r:n,vx:r=0,vy:i=0,hero:a=!1,steal:o=!1,drag:s=.55})=>{let c=it(o);return c<0?-1:(z.on[c]=1,z.hero[c]=+!!a,z.x[c]=e,z.y[c]=t,z.r[c]=n,z.vx[c]=r,z.vy[c]=i,z.rise[c]=a?_(4,12):18+_(0,26)+n*.35,z.amp[c]=a?_(8,16):_(10,34),z.freq[c]=_(.3,.9),z.seed[c]=Math.random(),z.drag[c]=a?.12:s,z.pop[c]=0,z.age[c]=0,z.life[c]=a?_(26,40):_(7,18),z.fade[c]=0,c)},ot=()=>(o?7:8)+(o?26:34)*Math.random()**2.2,H=o?380:720,U={x:new Float32Array(H),y:new Float32Array(H),vx:new Float32Array(H),vy:new Float32Array(H),life:new Float32Array(H),max:new Float32Array(H),size:new Float32Array(H),grow:new Float32Array(H),kind:new Uint8Array(H),g:new Float32Array(H),wet:new Uint8Array(H)},st=0,ct=new Float32Array(H*3),lt=new Float32Array(H*4),ut=new r.BufferGeometry;ut.setAttribute(`position`,new r.BufferAttribute(ct,3)),ut.setAttribute(`aData`,new r.BufferAttribute(lt,4));let dt={uDpr:{value:1},uWater:{value:g(`#8fe6ff`)},uWhite:{value:g(`#ffffff`)},uGold:{value:g(`#ffe066`)}},ft=new r.ShaderMaterial({vertexShader:ee,fragmentShader:te,uniforms:dt,...E()}),pt=new r.Points(ut,ft);pt.frustumCulled=!1,pt.renderOrder=8,w.add(pt);let W=(e,t,n,r,i,a,o,s=0,c=900,l=e===0)=>{let u=st;st=(st+1)%H,U.kind[u]=e,U.x[u]=t,U.y[u]=n,U.vx[u]=r,U.vy[u]=i,U.size[u]=a,U.life[u]=o,U.max[u]=o,U.grow[u]=s,U.g[u]=c,U.wet[u]=+!!l},mt=(e,t,n=8,r=200,i=0)=>{for(let a=0;a<n;a++){let n=_(0,Math.PI*2),a=_(.35,1)*r;W(0,e,t,Math.cos(n)*a,Math.sin(n)*a+i,_(3,7),_(.35,.8))}},ht=(e,t=6,n=1)=>{let r=A(e);for(let i=0;i<t;i++)W(0,e+_(-6,6),r+2,_(-90,90)*n,_(120,320)*n,_(2.5,6),_(.4,.8));Math.random()<.6&&W(4,e+_(-8,8),r+3,_(-12,12),_(6,22),_(14,26)*n,_(.6,1.2),8,0,!1)},gt=(e,t,n=6,r=60)=>{for(let i=0;i<n;i++)W(3,e+_(-r,r),t+_(-r,r),_(-20,20),_(10,50),_(12,26),_(.5,1.1),-6,0,!1)},_t=new Float32Array(P*3),vt=new Float32Array(P*4),yt=new r.BufferGeometry;yt.setAttribute(`position`,new r.BufferAttribute(_t,3)),yt.setAttribute(`aData`,new r.BufferAttribute(vt,4));let bt=new r.Points(yt,ft);bt.frustumCulled=!1,bt.renderOrder=1,w.add(bt);let xt=Array.from({length:P},()=>({on:!1,x:0,y:0,v:0,stick:0,size:6,seed:0})),St=(e,t,n=_(5,8))=>{let r=xt.find(e=>!e.on);r&&Object.assign(r,{on:!0,x:e,y:t,v:_(0,20),stick:_(0,.4),size:n,seed:Math.random()*10})},Ct=e=>{let t=new Float32Array((e+1)*2*3),n=new Float32Array((e+1)*2*2),i=[];for(let t=0;t<e;t++){let e=t*2;i.push(e,e+1,e+2,e+1,e+3,e+2)}for(let t=0;t<=e;t++)n[t*4]=t/e,n[t*4+1]=-1,n[t*4+2]=t/e,n[t*4+3]=1;let a=new r.BufferGeometry;a.setAttribute(`position`,new r.BufferAttribute(t,3)),a.setAttribute(`aJet`,new r.BufferAttribute(n,2)),a.setIndex(i);let o={uTime:{value:0},uBreak:{value:0},uOn:{value:0},uCore:{value:g(`#ffffff`)},uEdge:{value:g(`#7fdcff`)}},s=new r.Mesh(a,new r.ShaderMaterial({vertexShader:ne,fragmentShader:re,uniforms:o,...E()}));return s.frustumCulled=!1,s.visible=!1,{mesh:s,pos:t,attr:n,u:o,geo:a,segments:e}},G=Ct(36);G.mesh.renderOrder=9,w.add(G.mesh);let K={held:!1,since:0,on:0,ox:0,oy:0,lastTx:0,lastTy:0,loud:!1,dripT:0},q=Ct(53);q.mesh.renderOrder=4,w.add(q.mesh);let J={phase:`idle`,t:0,next:_(3,6),dur:0,y0:0,ang:0,speed:0,emit:0,parts:[]},wt=[],Y=[],Tt=0,Et=!0,Dt=()=>{let t=Math.min(b,x)*(o?.055:.05),n=(b-1240)/2,r=[`across`];n>t*1.6&&r.push(`left`,`right`);let i=r[Math.floor(Math.random()*r.length)],a=[];if(i===`across`){let e=Math.random()<.5,n=O/x+.035,r=_(n,n+.05),i=_(n,n+.07),o=Math.ceil(b*1.06/(t*.95));for(let t=0;t<o;t++){let n=t/(o-1);a.push([(e?-.03+n*1.06:1.03-n*1.06)*b,(r+(i-r)*n+Math.sin(n*6+r*9)*.018)*x])}}else{let e=i===`left`?n*.5:b-n*.5,r=Math.ceil(x*.74/(t*.95));for(let t=0;t<r;t++){let i=t/(r-1);a.push([e+Math.sin(i*5+e)*n*.18,(.2+i*.74)*x])}}for(let e=0;e<a.length;e++){let[n,r]=a[e],[i,o]=a[Math.min(a.length-1,e+1)],[s,c]=a[Math.max(0,e-1)],l=Math.atan2(o-c,i-s)-Math.PI/2,u=e%2?1:-1,d=Math.cos(l)*u*t*.38,f=Math.sin(l)*u*t*.38;wt.push({t:Tt+e*.12,x:(n+d)/b,y:(r+f)/x,a:l,s:t})}Et=!1,e.emit(`cleaning:pawprints`,{count:a.length})},Ot=e=>!(e.target&&e.target.closest&&e.target.closest(`a,button,input,select,textarea,label,summary,details,[role="button"],[tabindex]:not([tabindex="-1"]),h1,h2,h3,h4,p,li,dt,dd,figure,blockquote,table,.sheet,.facts,.case-role,.reel-card,.reel-drum,.reel-intro,.chrome,.pager,.toc,.demo,.case-next,.site-footer,.hud,.lightbox,.transition-layer,.contact-inner`)),X=null,kt=t=>{S&&!e.reducedMotion&&(X={x:t.clientX,y:x-t.clientY,t:performance.now()},t.pointerType===`touch`||t.button>0||!Ot(t)||(K.held=!0,K.since=performance.now()))},At=t=>{S&&!e.reducedMotion&&t.button===0&&Ot(t)&&t.preventDefault()},Z=()=>{K.held=!1},jt=0,Mt=(t,n,r)=>{let i=performance.now();if(i-jt<260||!e.fx)return;jt=i;let a=document.createElement(`span`);a.className=`csv-money`,a.textContent=`+$${r}`,a.style.left=`${t}px`,a.style.top=`${x-n}px`,e.fx.appendChild(a),setTimeout(()=>a.remove(),1300)},Nt=(e,t)=>{if(de<=.01)return 0;let n=e/b,r=t/x;return o||b<760?de*y(.36,.46,r)*(1-y(.9,.97,r)):de*(1-y(.52,.62,n))*y(.17,.26,r)*(1-y(.9,.97,r))},Q=0,Pt=0,Ft=0,$={surface:0,stream:_(.5,1.5),streamLeft:0,streamSide:1,hero:_(4,8),drip:_(.5,1.5)};function It(t,n){if(!z.on[t]||z.pop[t]>0)return;z.pop[t]=1e-4;let r=z.r[t],i=z.x[t],a=z.y[t];if(W(1,i,a,0,0,r*3.2,.32,0,0,!1),mt(i,a,5+Math.round(r/6),110+r*3,50),r>40)for(let e=0;e<4;e++)W(2,i+_(-r,r)*.5,a+_(-r,r)*.5,_(-30,30),_(-10,30),r*.8,_(.4,.7),40,0,!1);a-r<A(i)+30&&j(i,60+r*2),n&&(z.hero[t]||r>30)&&Mt(i,a+r*.6,z.hero[t]?40:r>36?25:10),e.emit(`cleaning:pop`,{r})}function Lt(e,t){let n=e?(t.scroll.y-Pt)/e:0;Pt=t.scroll.y,Q+=(v(n,-4e3,4e3)-Q)*(1-Math.exp(-e*12));let r=Q-Ft;Ft=Q,be+=(-k*10-be*2.6)*e+v(r,-600,600)*.012,k+=be*e,k=v(k,-26,26),xe+=(v(be*.35,-22,22)-xe)*(1-Math.exp(-e*6));let i=Math.abs(Q);i>250&&Math.random()<i/400*e&&j(_(0,b),Math.min(160,i*.06),_(20,40)),C=document.documentElement.dataset.page||`home`,de=C===`case`?1-y(0,x*.85,t.scroll.y):C===`home`?1:.6;let a=C===`case`?t.scroll.progress*x*.02:0;ye=O+a}function Rt(e,t){if(!t.pointer.active||!e)return;let n=t.pointer.x*b,r=(1-t.pointer.y)*x,i=A(n),a=Math.hypot(t.pointer.vx*b,t.pointer.vy*x);Math.abs(r-i)<46&&a>30&&j(n,Math.min(140,a*.07),22)}function zt(t,n,r){let i=o||b<900?0:b*.52;for(let e of L)if(n){e.retarget-=n,e.retarget<0&&(e.retarget=_(3,7),e.target=_(-20,20));let t=Ce(e.x);e.vx+=((e.target-e.vx)*.5-t*90)*n,r&&Math.abs(r.x-e.x)<e.hw+60&&r.y<A(e.x)+90&&(e.vx+=Math.sign(e.x-r.x||1)*260*n,e.bounce=Math.min(1,e.bounce+n*4),e.spin+=n*5*(e.kind===`duck`?1:.3)),e.vx=v(e.vx,-140,140),e.x+=e.vx*n,e.x<i+e.hw&&(e.x=i+e.hw,e.vx=Math.abs(e.vx)*.6),e.x>b-e.hw-14&&(e.x=b-e.hw-14,e.vx=-Math.abs(e.vx)*.6),e.bounce*=Math.exp(-n*3),e.spin*=Math.exp(-n*1.5),e.phase+=n}if(n){let t=L.slice().sort((e,t)=>e.x-t.x);for(let n=0;n<t.length-1;n++){let r=t[n],i=t[n+1],a=r.hw+i.hw-(i.x-r.x);if(a>0){r.x-=a/2,i.x+=a/2;let t=i.vx-r.vx;if(t<0){let n=-t*1.5/2;r.vx-=n,i.vx+=n,-t>12&&(j((r.x+i.x)/2,40+-t*.8),r.bounce=Math.min(1,r.bounce+.5),i.bounce=Math.min(1,i.bounce+.5),(r.kind===`duck`||i.kind===`duck`)&&e.emit(`cleaning:quack`,{}))}}}}for(let r of L){let i=A(r.x),a=Ce(r.x),s=Math.sin(r.phase*1.7+r.x*.01)*1.5+r.bounce*7*Math.abs(Math.sin(t*9));if(r.group.position.x=r.x,r.group.position.y=i+r.yOff+s,r.group.rotation.z=Math.atan(a)*.9+Math.sin(r.phase*1.3)*.04+r.bounce*.15*Math.sin(t*7),r.kind===`duck`){Math.abs(r.vx)>4&&(r.facing=Math.sign(r.vx));let e=(r.facing>0?-.55:Math.PI+.55)+r.spin;r.inner.rotation.y+=(e-r.inner.rotation.y)*Math.min(1,(n||.016)*3)}if(r.kind===`sponge`){if(n&&(r.next-=n,r.next<0&&r.squeeze<=0&&(r.squeeze=1e-4,r.next=_(5,9)),r.squeeze>0)){let t=r.squeeze;if(r.squeeze+=n/.7,t<.45&&r.squeeze>=.45){let t=i+r.yOff+r.scale*1.2,n=o?6:11;for(let e=0;e<n;e++)at({x:r.x+_(-r.hw,r.hw)*.7,y:t+_(0,10),r:6+20*Math.random()**2,vx:_(-40,40),vy:_(50,140),steal:!0});for(let e=0;e<5;e++)W(4,r.x+_(-r.hw,r.hw)*.8,t,_(-30,30),_(10,40),_(14,26),_(.7,1.3),10,0,!1);j(r.x,160,34),e.emit(`cleaning:squeeze`,{})}r.squeeze>=1&&(r.squeeze=0)}let t=r.squeeze>0?Math.sin(Math.PI*r.squeeze):0;r.inner.scale.set(1+.12*t,1-.32*t,1+.08*t)}if(r.kind===`bottle`){if(n&&(r.next-=n,r.next<0&&r.squeeze<=0&&(r.squeeze=1e-4,r.next=_(6,10)),r.squeeze>0)){let e=r.squeeze;r.squeeze+=n/.55,e<.3&&r.squeeze>=.3&&Bt(r),r.squeeze>=1&&(r.squeeze=0)}let e=r.squeeze>0?Math.sin(Math.PI*Math.min(1,r.squeeze*1.6)):0;r.trigger.rotation.z=.25+.55*e,r.inner.rotation.y=Math.PI}}}function Bt(t){t.group.updateMatrixWorld(!0);let n=t.tipLocal.clone();t.inner.localToWorld(n);let r=Math.PI-.35+_(-.06,.06);for(let e=0;e<9;e++){let e=r+_(-.25,.25),t=_(60,170);W(2,n.x,n.y,Math.cos(e)*t,Math.sin(e)*t,_(16,30),_(.8,1.5),48,-12,!1)}for(let e=0;e<16;e++){let e=r+_(-.3,.3),t=_(160,380);W(0,n.x,n.y,Math.cos(e)*t,Math.sin(e)*t,_(1.8,3.4),_(.5,1.1),0,520)}e.emit(`cleaning:puff`,{})}function Vt(e,t){let n=J;if(!t)return;if(n.phase===`idle`&&(n.next-=t,n.next<=0&&S)){n.phase=`in`,n.t=0;let e=(b-1240)/2;n.tap=e>90&&C===`case`&&Pt>x&&Math.random()<.55,n.tapX=b-e*.5,n.y0=O+x*_(o?.12:.1,o?.17:.15),n.ang=Math.PI-_(.4,.62),n.speed=v(b*_(.28,.34),190,520),n.dur=_(1.8,2.8)}if(n.phase!==`idle`){n.t+=t;let r=1;n.phase===`in`?(r=y(0,.5,n.t),n.t>=.5&&(n.phase=`spray`,n.t=0)):n.phase===`spray`?(r=1,n.t>=n.dur&&(n.phase=`out`,n.t=0)):n.phase===`out`&&(r=1-y(0,.55,n.t),n.t>=.6&&(n.phase=`idle`,n.next=_(o?13:8,o?20:14)));let i=Math.sin(e*1.3)*.05,a=n.ang+i,s={x:b+70-r*96,y:n.y0};if(I.visible=r>.01&&!n.tap,I.position.set(s.x,s.y,10),I.rotation.z=a,n.phase===`spray`&&n.t>.05){n.emit+=t*64;let r=n.tap?n.tapX+Math.sin(e*2.3)*3:s.x+Math.cos(a)*61,i=n.tap?x+8:s.y+Math.sin(a)*61;for(;n.emit>=1;){--n.emit;let e=n.speed*_(.97,1.03);n.tap?n.parts.push({x:r+_(-1,1),y:i,vx:_(-6,6),vy:-_(40,70),on:!0}):n.parts.push({x:r,y:i,vx:Math.cos(a)*e,vy:Math.sin(a)*e,on:!0})}!n.tap&&Math.random()<t*8&&W(2,r,i,Math.cos(a)*40,Math.sin(a)*40,_(14,24),.4,40,0,!1)}}let r=n.parts;for(let e of r){if(!e.on)continue;e.vy-=1150*t,e.x+=e.vx*t,e.y+=e.vy*t;let n=A(e.x);e.y<=n?(e.on=!1,j(e.x,95,22),Math.random()<.55&&ht(e.x,3,1.1),Math.random()<.12&&W(1,e.x,n+2,0,0,_(24,44),.4,0,0,!1)):e.x<-60||e.y<-60?e.on=!1:Math.random()<t*3&&W(0,e.x,e.y,e.vx*.8+_(-40,40),e.vy*.8+_(-40,40),_(2,4),_(.3,.6))}for(;r.length&&!r[0].on;)r.shift();r.length>54&&r.splice(0,r.length-54);let i=[];for(let e=r.length-1;e>=0&&r[e].on;e--)i.push(r[e]);if(i.length<2)q.mesh.visible=!1;else{q.mesh.visible=!0;for(let e=0;e<54;e++){let t=i[Math.min(e,i.length-1)],n=i[Math.min(e+1,i.length-1)],r=i[Math.min(Math.max(0,e-1),i.length-1)],a=n.x-r.x,o=n.y-r.y,s=Math.hypot(a,o)||1,c=Math.min(1,e/Math.max(1,i.length-1)),l=(2.6+4.2*Math.min(1,e/14))*(e>=i.length-1?.5:1),u=-o/s*l,d=a/s*l;q.pos[e*6]=t.x+u,q.pos[e*6+1]=t.y+d,q.pos[e*6+3]=t.x-u,q.pos[e*6+4]=t.y-d,q.attr[e*4]=c,q.attr[e*4+2]=c}q.u.uOn.value=1,q.u.uBreak.value=.55,q.geo.attributes.position.needsUpdate=!0}}function Ht(t,n){let r={x:n.pointer.x*b,y:(1-n.pointer.y)*x},i=K.held&&performance.now()-K.since>90&&S;if(K.on+=(+!!i-K.on)*Math.min(1,t*(i?14:10)),K.on>.3!==K.loud&&(K.loud=K.on>.3,e.emit(`cleaning:spray`,{on:K.loud})),K.on<.02)return G.mesh.visible=!1,K.lastTx=r.x,K.lastTy=r.y,null;G.mesh.visible=!0,G.u.uOn.value=K.on;let a=b*.8,s=r.x,c=r.y,l=s-a,u=c- -50,d=Math.hypot(l,u)||1,f=t?(s-K.lastTx)/t:0,p=t?(c-K.lastTy)/t:0;K.lastTx=s,K.lastTy=c;let ee=1-Math.exp(-t*9);K.ox+=(-f*.045*.6-K.ox)*ee,K.oy+=(-p*.045*.6-K.oy)*ee;let te=-u/d,m=l/d,h=K.ox*te+K.oy*m,ne=Math.tan(12*Math.PI/180)*d*.5;h=v(h,-ne,ne);let re=Math.atan(Math.abs(h)/(d*.5))*180/Math.PI;G.u.uBreak.value=v((re-2.5)/7.5,0,1);let ie=(a+s)/2+te*h*2,ae=(-50+c)/2+m*h*2;for(let e=0;e<=36;e++){let t=e/36,n=1-t,r=n*n*a+2*n*t*ie+t*t*s,i=n*n*-50+2*n*t*ae+t*t*c,o=2*n*(ie-a)+2*t*(s-ie),l=2*n*(ae- -50)+2*t*(c-ae),u=Math.hypot(o,l)||1,d=(2.2+9*t*t)*(.7+.3*K.on),f=-l/u*d,p=o/u*d;G.pos[e*6]=r+f,G.pos[e*6+1]=i+p,G.pos[e*6+3]=r-f,G.pos[e*6+4]=i-p,G.u.uBreak.value>0&&t>.4&&Math.random()<G.u.uBreak.value*.08&&W(0,r,i,o/u*380+_(-60,60),l/u*380+_(-60,60),_(2.5,5),_(.25,.5))}G.geo.attributes.position.needsUpdate=!0;let oe=c<A(s)+6,se=Math.round((o?2:4)*K.on);for(let e=0;e<se;e++)if(oe)W(0,s+_(-8,8),A(s)+2,_(-160,160),_(160,420),_(2.5,6),_(.35,.7));else{let e=Math.atan2(c-ae,s-ie)+Math.PI+_(-1.2,1.2),t=_(120,420);W(0,s,c,Math.cos(e)*t,Math.sin(e)*t,_(2.5,6),_(.25,.6))}return Math.random()<.5*K.on&&W(2,s+_(-10,10),c+_(-10,10),_(-30,30),_(10,60),_(30,60),_(.4,.8),70,-40,!1),oe?(j(s,520*t*60*.03*K.on,30),Math.random()<t*10&&W(4,s+_(-20,20),A(s)+3,_(-30,30),_(10,30),_(16,28),_(.6,1.1),8,0,!1),K.on>.4?{x:s,y:c,water:!0}:null):(K.dripT-=t,K.dripT<0&&K.on>.5&&(K.dripT=_(.12,.22),St(s+_(-16,16),c-_(4,16),_(5,8))),K.on>.4?{x:s,y:c,water:!1}:null)}function Ut(t,n){if(!t||t.water||!Y.length)return;let r=(o?44:38)*1.1;for(let e of Y){let i=Math.hypot(e.x-t.x,e.y-t.y);i<r+12&&(e.dirt*=Math.exp(-n/.11*Math.min(1,(r+12-i)/(r*.6))))}!Et&&wt.length===0&&Y.every(e=>e.dirt<.12)&&(Et=!0,Y.length=0,e.emit(`cleaning:mud-clean`,{}))}function Wt(e){if(e){if($.surface-=e*(1+Math.min(6,Math.abs(Q)/250)),$.surface<0){$.surface=_(.25,.6)*(o?1.8:1);let e=_(0,b);at({x:e,y:A(e)+6,r:ot()*.8,vx:_(-10,10),vy:_(20,50)})}if($.stream-=e,$.stream<0&&$.streamLeft<=0&&($.streamLeft=Math.round(o?_(5,8):_(9,15)),$.streamSide=Math.random()<.62?1:-1,$.streamY=$.streamSide<0?x*_(.18,.32):x*_(.2,.7),$.stream=_(1.6,3)*(o?1.5:1),$.streamGap=0),$.streamLeft>0&&($.streamGap-=e,$.streamGap<=0)){$.streamGap=_(.05,.12),$.streamLeft--;let e=$.streamSide,t=ot(),n=e>0?b+t+4:-t-4;at({x:n,y:$.streamY+_(-30,30),r:t,vx:-e*_(150,270)*(b<600?.55:1),vy:_(-6,30),drag:_(.18,.3)})}if($.hero-=e,$.hero<0){$.hero=_(9,15);let e=0;for(let t=0;t<R;t++)z.on[t]&&z.hero[t]&&e++;if(e<2){let e=o?_(48,72):_(70,125),t=Math.random()<.7;at({x:t?b+e+10:-e-10,y:x*_(.24,.5),r:e,vx:(t?-1:1)*_(30,52)*(b<600?.7:1),vy:_(-2,8),hero:!0,steal:!0})}}if($.drip-=e,$.drip<0){$.drip=_(1,2)*(o?1.8:1);for(let e=0;e<4;e++){let e=_(.04,.96)*b,t=_(.45,.95)*x;if(Nt(e,t)<.2){St(e,t);break}}}}}function Gt(e,t,n,r){let i={x:n.pointer.x*b,y:(1-n.pointer.y)*x},a=Math.hypot(n.pointer.vx*b,n.pointer.vy*x),o=v(Q*.75,-1600,1600);if(t){for(let e=0;e<R;e++)if(!(!z.on[e]||z.pop[e]>0))for(let t=e+1;t<R;t++){if(!z.on[t]||z.pop[t]>0)continue;let n=z.x[t]-z.x[e],r=z.y[t]-z.y[e],i=(z.r[e]+z.r[t])*.9;if(Math.abs(n)>i||Math.abs(r)>i)continue;let a=Math.hypot(n,r)||.01;if(a>=i)continue;let o=n/a,s=r/a,c=(i-a)*.5,l=z.r[t]/(z.r[e]+z.r[t]),u=1-l;z.x[e]-=o*c*l,z.y[e]-=s*c*l,z.x[t]+=o*c*u,z.y[t]+=s*c*u;let d=(z.vx[t]-z.vx[e])*o+(z.vy[t]-z.vy[e])*s;if(d<0){let n=-d*.9;z.vx[e]-=o*n*l,z.vy[e]-=s*n*l,z.vx[t]+=o*n*u,z.vy[t]+=s*n*u}}}for(let s=0;s<R;s++){if(!z.on[s]){tt[s*2]=0;continue}let c=z.r[s];if(z.pop[s]>0){z.pop[s]+=t;let e=z.pop[s]/.13;V[s*4+2]=c*(1+.25*e),tt[s*2]=Math.max(0,1-e)*(1-.68*Nt(z.x[s],z.y[s])),e>=1&&(z.on[s]=0);continue}if(t){z.age[s]+=t,z.fade[s]=Math.min(1,z.fade[s]+t*2.5);let l=z.drag[s];if(z.vx[s]+=(-z.vx[s]*l+Math.cos(e*z.freq[s]*2+z.seed[s]*40)*z.amp[s]*.8)*t,z.vy[s]+=(z.rise[s]-z.vy[s])*(z.hero[s]?.12:.45)*t,z.x[s]+=z.vx[s]*t,z.y[s]+=(z.vy[s]+o)*t,n.pointer.active){let e=z.x[s]-i.x,r=z.y[s]-i.y,o=Math.hypot(e,r);if(o<c*.95&&(a>40||n.pointer.down)){It(s,!0);continue}if(o<170&&a>60){let n=Math.min(a,1500)*2.4/(1+o/40)/(z.hero[s]?4:1);z.vx[s]+=e/(o||1)*n*t,z.vy[s]+=r/(o||1)*n*t}}if(X&&performance.now()-X.t<120&&Math.hypot(z.x[s]-X.x,z.y[s]-X.y)<c+10){It(s,!0);continue}if(r&&Math.hypot(z.x[s]-r.x,z.y[s]-r.y)<c+34||z.age[s]>z.life[s]){It(s,!1);continue}if(!z.hero[s]&&Math.abs(o)>150&&(z.y[s]-c>x+40||z.y[s]+c<-40)&&(z.x[s]=_(0,b),z.y[s]=o>0?A(z.x[s])-c*.2:x+c+_(0,40),z.vx[s]=_(-20,20),z.age[s]=Math.min(z.age[s],z.life[s]*.5)),z.y[s]-c>x+60||z.y[s]+c<-60||z.x[s]<-c-80||z.x[s]>b+c+80){z.on[s]=0;continue}}let l=Math.abs(z.vy[s]+o);V[s*4]=z.x[s],V[s*4+1]=z.y[s],V[s*4+2]=c,V[s*4+3]=z.seed[s];let u=.68+.26*v((c-26)/60,0,1);tt[s*2]=(z.fade[s]||+!t)*(1-u*Nt(z.x[s],z.y[s])),tt[s*2+1]=Math.min(.55,l/1800)}B.attributes.iBub.needsUpdate=!0,B.attributes.iDyn.needsUpdate=!0,X&&performance.now()-X.t>=120&&(X=null)}function Kt(e){for(let t=0;t<H;t++){let n=0;if(U.life[t]>0){e&&(U.life[t]-=e,U.vy[t]-=U.g[t]*e,U.vx[t]*=Math.exp(-e*1.2),U.x[t]+=U.vx[t]*e,U.y[t]+=U.vy[t]*e,U.size[t]=Math.max(0,U.size[t]+U.grow[t]*e),U.wet[t]&&U.vy[t]<0&&U.y[t]<A(U.x[t])&&(j(U.x[t],10+U.size[t]*6,14),U.life[t]=0));let r=Math.max(0,U.life[t]/U.max[t]);n=U.kind[t]===1?1:U.kind[t]===3?Math.sin(r*Math.PI):Math.min(1,r*2.2),lt[t*4+3]=1-r}ct[t*3]=U.x[t],ct[t*3+1]=U.y[t],lt[t*4]=U.size[t],lt[t*4+1]=n,lt[t*4+2]=U.kind[t]}ut.attributes.position.needsUpdate=!0,ut.attributes.aData.needsUpdate=!0}function qt(e){for(let t=0;t<P;t++){let n=xt[t];n.on&&e&&(n.stick>0?n.stick-=e:(n.v=Math.min(150,n.v+90*e),n.y-=n.v*e,n.x+=Math.sin(n.y*.05+n.seed)*.25,Math.random()<e*.7&&(n.stick=_(.08,.45),n.v*=.3)),n.y<=A(n.x)+2&&(n.on=!1,j(n.x,30,12))),_t[t*3]=n.x,_t[t*3+1]=n.y,vt[t*4]=n.on?n.size*1.6:0,vt[t*4+1]=n.on?.9:0,vt[t*4+2]=0,vt[t*4+3]=0}yt.attributes.position.needsUpdate=!0,yt.attributes.aData.needsUpdate=!0}function Jt(e){for(let t=0;t<8;t++){let n=Qe[t];n?(e&&(n.x+=(n.vx*e+Ce(n.x*b)*-30*e)/b,n.x<-.06?n.x=1.06:n.x>1.06&&(n.x=-.06)),Ye[t].set(n.x*b,n.size*(o?.9:1.2),n.seed,1)):Ye[t].w=0}}let Yt=new r.Color;function Xt(e,t){let n=a.getRenderTarget(),r=a.autoClear;if(a.autoClear=!1,a.setRenderTarget(N),Ae.visible=e>0,Ae.material.uniforms.uMul.value.set(Math.exp(-e/150),Math.exp(-e/5.5),1,1),je.visible=Me.visible=!1,t&&!t.water){let n=o?44:38,r=n/b,i=n/x;je.visible=!0,je.material.uniforms.uRect.value.set(t.x/b,t.y/x,r*1.1,i*1.1),je.material.uniforms.uKeep.value=Math.exp(-e/.11),Me.visible=!0,Me.material.uniforms.uRect.value.set(t.x/b,t.y/x,r*1.5,i*1.5),Me.material.uniforms.uAmt.value=Math.min(1,e*7)}let i=!1;for(let t=0;t<P;t++){let n=xt[t],r=Ne[t];r.visible=n.on&&e>0,r.visible&&(i=!0,r.material.uniforms.uRect.value.set(n.x/b,n.y/x,n.size*.8/b,n.size*1.3/x),r.material.uniforms.uAmt.value=Math.min(1,e*14))}let s=0;for(Pe.forEach(e=>{e.visible=!1});wt.length&&wt[0].t<=Tt&&s<Pe.length;){let e=wt.shift(),t=Pe[s++];t.visible=!0,t.material.uniforms.uRect.value.set(e.x,e.y,e.s/b*.5,e.s/x*.5),t.material.uniforms.uAngle.value=e.a,t.material.uniforms.uSeed.value=Math.random(),Y.push({x:e.x*b,y:e.y*x,dirt:1})}(Ae.visible||je.visible||s||i)&&a.render(Ee,De),a.setRenderTarget(n),a.autoClear=r}function Zt(){let e=(O+x*.02+90)/x;M.uBand.value=v(e,.12,.5)}function Qt(e,t,n,r){ue=e,Lt(t,n),Rt(t,n);let i=t&&r?Ht(t,n):null;Wt(t),Vt(e,t),t&&we(t),zt(e,t,i),Jt(t),Gt(e,t,n,i),qt(t),Kt(t),r&&(Tt+=t,Xt(t,i),Ut(i,t))}function $t(e){M.uTime.value=e,M.uLevel.value=ye+k,M.uTilt.value=xe,M.uW.value=b,M.uH.value=x,Fe.uTime.value=e,nt.uTime.value=e,Ve.uTime.value=e,G.u.uTime.value=e,q.u.uTime.value=e,Fe.uLevelN.value=(ye+k)/x}return{toneMap:!1,exposure:1,async init(){Ue(),L.forEach((e,t)=>{e.x=o||b<900?b*(.15+.7*(t+.5)/L.length):b*(.55+.42*(t+.5)/L.length)}),window.addEventListener(`pointerdown`,kt,{passive:!0}),window.addEventListener(`mousedown`,At),window.addEventListener(`pointerup`,Z,{passive:!0}),window.addEventListener(`pointercancel`,Z,{passive:!0}),window.addEventListener(`blur`,Z),O=x*(o?.1:.14),ye=O,Zt();let t={pointer:{x:.5,y:.5,sx:.5,sy:.5,vx:0,vy:0,active:!1,down:!1},scroll:{y:window.scrollY,progress:0,velocity:0}};Pt=window.scrollY,$.stream=0,$.hero=.5;for(let e=0;e<200;e++)Qt(4-(200-e)/60,1/60,t,!1);if(e.reducedMotion){C=document.documentElement.dataset.page||`home`,de=1;for(let e=0;e<R;e++)z.on[e]&&Nt(z.x[e],z.y[e])>.25&&(z.on[e]=0);Gt(4,0,t,null)}J.parts.length=0,J.phase=`idle`,J.next=e.reducedMotion?1e9:_(3,6),$t(4),I.visible=q.mesh.visible=G.mesh.visible=!0;try{let t=a.getRenderTarget();a.setRenderTarget(e.stage.rtA);let n=a.compileAsync?a.compileAsync(w,T):(a.compile(w,T),null);a.setRenderTarget(t),n&&await n,a.setRenderTarget(e.stage.rtA),a.render(w,T),a.setRenderTarget(t)}catch{}I.visible=q.mesh.visible=G.mesh.visible=!1},resize(e,t,n){b=e,x=t,T.left=0,T.right=b,T.top=x,T.bottom=0,T.updateProjectionMatrix(),Fe.uAspect.value=b/x,Ve.uDpr.value=dt.uDpr.value=n,O=x*(o?.1:.14),Zt();let r=Math.max(2,Math.ceil(b/2)),i=Math.max(2,Math.ceil(x/2));if(N.width!==r||N.height!==i){N.setSize(r,i),a.getClearColor(Yt);let e=a.getClearAlpha(),t=a.getRenderTarget();a.setRenderTarget(N),a.setClearColor(0,0),a.clear(!0,!1,!1),a.setRenderTarget(t),a.setClearColor(Yt,e),Y.length=0}Ue();let s=o||b<900?0:b*.52;L.forEach(e=>{e.x=v(e.x,s+e.hw,b-e.hw)})},update(e,t,n){Qt(e,t,n,!0),$t(e)},render(e){a.setRenderTarget(e),a.render(w,T)},onEnter(){S=!0},onLeave(){S=!1,K.held=!1,K.on=0,G.mesh.visible=!1,K.loud&&(K.loud=!1,e.emit(`cleaning:spray`,{on:!1}))},event(e,t={}){let n=t.x??b/2,r=t.y==null?x/2:x-t.y;if(e===`bubbles`){let e=Math.min(R,t.n||8);for(let t=0;t<e;t++)at({x:n+_(-40,40),y:r+_(-20,20),r:ot(),vx:_(-40,40),vy:_(60,140),steal:!0})}else e===`sparkle`?gt(n,r,t.n||8,t.spread||70):e===`splash`?(ht(t.x??b/2,t.n||10,1.2),j(t.x??b/2,240,40)):e===`mischief`?Dt():e===`hose`&&J.phase===`idle`&&(J.next=0)},dispose(){window.removeEventListener(`pointerdown`,kt),window.removeEventListener(`mousedown`,At),window.removeEventListener(`pointerup`,Z),window.removeEventListener(`pointercancel`,Z),window.removeEventListener(`blur`,Z),N.dispose(),w.traverse(e=>{e.geometry?.dispose?.(),e.material?.dispose?.()})}}}export{r as crossfade,g as default};