// Deterministic site choreography. Everything is a pure function of time, so the scene loops
// seamlessly and a reduced-motion still frame is well defined.
//
// Every cycle (T seconds, worked out from the jobs): a truck backs in with two pallets, forklift A
// takes them to the crane landing, and the crane lifts each one to the top floor of the building.
// Forklift B shuttles two pallets between yard spots, alternating direction, so the whole state
// repeats every 2T.
import { FORK_CENTER, FORK_GROUND, PALLET_DROP, STACK_H, TRUCK } from './machines.js';


const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Trapezoid speed profile: accelerate, cruise, brake.
function profile(len, vmax, acc) {
  const tAcc = vmax / acc, dAcc = 0.5 * acc * tAcc * tAcc;
  if (2 * dAcc >= len) {
    const tA = Math.sqrt(len / acc), dur = 2 * tA;
    return { dur, s: (t) => (t < tA ? 0.5 * acc * t * t : len - 0.5 * acc * (dur - t) ** 2), v: (t) => (t < tA ? acc * t : acc * (dur - t)) };
  }
  const tc = (len - 2 * dAcc) / vmax, dur = 2 * tAcc + tc;
  return {
    dur,
    s: (t) => (t < tAcc ? 0.5 * acc * t * t : t < tAcc + tc ? dAcc + vmax * (t - tAcc) : len - 0.5 * acc * (dur - t) ** 2),
    v: (t) => (t < tAcc ? acc * t : t < tAcc + tc ? vmax : acc * (dur - t)),
  };
}

export class Route {
  constructor(THREE, { x, z, heading, fork = 0.25 }) {
    this.THREE = THREE;
    this.t = 0; this.segs = []; this.keys = []; this.events = [];
    this.pos = new THREE.Vector3(x, 0, z); this.heading = heading; this.fork = fork; this.fork0 = fork; this.dist = 0;
    this.start = { x, z, heading };
  }
  dir() { return new this.THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading)); }
  wait(d) {
    if (d > 1e-6) { this.segs.push({ kind: 'wait', t0: this.t, t1: this.t + d, pos: this.pos.clone(), heading: this.heading, dist: this.dist }); this.t += d; }
    return this;
  }
  until(t) { return this.wait(t - this.t); }
  /** Drive through [x, z] points. reverse = backing up (facing stays opposite to travel). */
  go(points, { reverse = false, vmax = 3.4, acc = 2.0, lead = 0.6 } = {}) {
    const { THREE } = this;
    const pts = [this.pos.clone()];
    if (lead > 0) pts.push(this.pos.clone().addScaledVector(this.dir(), reverse ? -lead : lead));
    for (const [x, z] of points) pts.push(new THREE.Vector3(x, 0, z));
    const curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    if (curve.arcLengthDivisions !== undefined) curve.arcLengthDivisions = 300;
    const len = curve.getLength();
    const prof = profile(len, vmax, acc);
    this.segs.push({ kind: 'drive', t0: this.t, t1: this.t + prof.dur, curve, len, prof, reverse, dist: this.dist });
    this.t += prof.dur;
    this.dist += reverse ? -len : len;
    this.pos.copy(curve.getPointAt(1));
    const tan = curve.getTangentAt(1);
    this.heading = reverse ? Math.atan2(-tan.x, -tan.z) : Math.atan2(tan.x, tan.z);
    return this;
  }
  /** Straight along the facing: positive = forward, negative = reverse. Slow, for docking. */
  straight(d, { vmax = 0.9, acc = 1.4 } = {}) {
    const p = this.pos.clone().addScaledVector(this.dir(), d);
    return this.go([[p.x, p.z]], { reverse: d < 0, lead: 0, vmax, acc });
  }
  forks(h, d = 0.7, { parallel = false, delay = 0 } = {}) {
    this.keys.push({ t0: this.t + delay, t1: this.t + delay + d, h0: this.fork, h1: h });
    this.fork = h;
    if (!parallel) this.wait(d);
    return this;
  }
  mark(name, data = {}) { this.events.push({ t: this.t, name, ...data }); return this; }

  /** Pose at time t (clamped to the route): {x, z, heading, speed (signed), dist, fork, reversing}. */
  poseAt(t, out = {}) {
    const segs = this.segs;
    let s = segs[segs.length - 1];
    if (t <= segs[0].t0) s = segs[0];
    else for (const k of segs) { if (t < k.t1) { s = k; break; } }
    if (s.kind === 'wait') {
      out.x = s.pos.x; out.z = s.pos.z; out.heading = s.heading; out.speed = 0; out.dist = s.dist; out.reversing = false;
    } else {
      const lt = Math.max(0, Math.min(s.prof.dur, t - s.t0));
      const d = s.prof.s(lt), u = clamp01(d / s.len);
      const p = s.curve.getPointAt(u), tan = s.curve.getTangentAt(u);
      out.x = p.x; out.z = p.z;
      out.heading = s.reverse ? Math.atan2(-tan.x, -tan.z) : Math.atan2(tan.x, tan.z);
      const v = s.prof.v(lt);
      out.speed = s.reverse ? -v : v;
      out.dist = s.dist + (s.reverse ? -d : d);
      out.reversing = s.reverse && v > 0.02;
      // steering: heading change ahead
      const u2 = clamp01(u + 0.6 / s.len), tan2 = s.curve.getTangentAt(u2);
      const h2 = s.reverse ? Math.atan2(-tan2.x, -tan2.z) : Math.atan2(tan2.x, tan2.z);
      let dh = h2 - out.heading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      out.steer = Math.max(-0.7, Math.min(0.7, dh * 1.4 * (s.reverse ? -1 : 1)));
    }
    if (s.kind === 'wait') out.steer = 0;
    out.fork = this.forkAt(t);
    return out;
  }
  forkAt(t) {
    let v = this.fork0;
    for (const k of this.keys) {
      if (t >= k.t1) { v = k.h1; continue; }
      if (t >= k.t0) return k.h0 + (k.h1 - k.h0) * easeInOut((t - k.t0) / (k.t1 - k.t0));
      break;
    }
    return v;
  }
  reverseWindows() { return this.segs.filter((s) => s.kind === 'drive' && s.reverse && s.len > 1.5).map((s) => [s.t0, s.t1]); }
  ev(name, k) { return this.events.find((e) => e.name === name && (k === undefined || (e.k ?? e.j) === k)); }
}


// ------------------------------------------------------------------ site layout
// Forklift A's whole job (truck -> landing -> crane) sits in the strip of the hero view between
// the page text and the hero card. Forklift B shuttles pallets around the yard on the right.
export const SITE = {
  truckZ: -16, bayX: 3,
  // bed slots on the camera side of the flatbed: k = 0 (left) is unloaded first, then k = 1 (right),
  // so A's second trip passes well clear of the landing while the first pallet is being rigged
  bed: [0.6, 3.3].map((x) => ({ x, z: -16 + TRUCK.bedHalfW - 0.65 })),
  landing: { x: -1.6, z: -9.6 },
  turnA: { x: 0.4, z: -3.2 },                 // where A backs round to between jobs (its home)
  yard: [{ x: 10.6, z: -2.0 }, { x: 13.4, z: -6.2 }],
  turnB: { x: 10.6, z: 2.6 },
  mast: { x: 18, z: -55 }, craneH: 40, jib: 52,
  roof: { x: 34.43, y: 19.98, z: -60.23 },     // top slab of the frame building
  weld: { x: 15.4, z: -11.2 },
};
export const BED_FORK = TRUCK.bedTop + PALLET_DROP;
export const TOP_FORK = STACK_H + PALLET_DROP;
const APPROACH_Z = -12.3;

/** Forklift A: takes the truck's two pallets to the crane landing. */
function routeA(THREE, startAt) {
  const L = SITE.landing, TP = SITE.turnA;
  const r = new Route(THREE, { x: TP.x, z: TP.z, heading: Math.PI, fork: 0.25 });
  r.until(startAt);
  for (let k = 0; k < 2; k++) {
    const b = SITE.bed[k];
    // drive up to the truck, facing the bed
    if (k === 0) r.go([[TP.x, -5.8], [b.x, -9.0], [b.x, -11.2], [b.x, APPROACH_Z]], { lead: 0.6, vmax: 3.3, acc: 2.2 });
    else r.go([[TP.x + 0.6, -5.4], [b.x - 0.7, -8.6], [b.x, -10.9], [b.x, APPROACH_Z]], { lead: 0.6, vmax: 3.3, acc: 2.2 });
    r.forks(BED_FORK, 0.8);
    r.straight(APPROACH_Z - (b.z + FORK_CENTER), { vmax: 1.0, acc: 1.6 }); // creep in under the pallet
    r.mark('pickA', { k });
    r.forks(BED_FORK + 0.15, 0.5);
    // back out with the load, swinging round into the landing lane (beacon flashing)
    const mid = k === 0
      ? [[b.x, -12.9], [b.x - 0.3, -11.8], [L.x + 0.8, -9.0], [L.x + 0.1, -6.9], [L.x, -6.2], [L.x, -6.0]]
      : [[b.x, -12.9], [b.x - 0.4, -11.6], [L.x + 2.5, -8.9], [L.x + 0.2, -6.9], [L.x, -6.2], [L.x, -6.0]];
    r.go(mid, { reverse: true, lead: 0.3, vmax: 2.2, acc: 1.6 });
    r.forks(0.32, 1.0, { parallel: true });
    // creep forward and set it down on the landing
    r.forks(0.2, 0.6, { parallel: true });
    r.straight(-6.0 - (L.z + FORK_CENTER), { vmax: 1.0, acc: 1.5 });
    r.forks(FORK_GROUND, 0.6);
    r.mark('dropA', { k });
    // one smooth reverse: forks straight out of the pallet, then round to the turn point
    r.forks(0.25, 0.8, { parallel: true, delay: 1.7 });
    r.go([[L.x, -7.2], [L.x, -6.4], [L.x + 0.2, -5.4], [L.x + 1.1, -4.3], [TP.x, -3.6], [TP.x, TP.z]], { reverse: true, lead: 0.3, vmax: 1.7, acc: 1.4 });
  }
  return r;
}

/** Forklift B: moves both pallets from yard spot `from` to the other spot (top one first). */
function routeB(THREE, from) {
  const TB = SITE.turnB;
  const r = new Route(THREE, { x: TB.x, z: TB.z, heading: Math.PI, fork: 0.25 });
  const S2 = SITE.yard[1];
  const toS2 = () => r.go([[11.5, 0.8], [12.9, -1.4], [S2.x, -2.6], [S2.x, S2.z + 3.0]], { lead: 0.6, vmax: 2.8, acc: 2.0 });
  // one smooth reverse from the forks-in position at spot 1 back to the turn point
  const backFromS2 = () => r.go([[S2.x, S2.z + 2.4], [S2.x, S2.z + 3.4], [12.9, -1.2], [11.4, 1.0], [TB.x, 2.2], [TB.x, TB.z]], { reverse: true, lead: 0.3, vmax: 2.0, acc: 1.4 });
  r.wait(0.5);
  for (let j = 0; j < 2; j++) {
    const pickH = j === 0 ? TOP_FORK : FORK_GROUND;
    const dropH = j === 0 ? FORK_GROUND : TOP_FORK;
    if (from === 0) {
      // pick at spot 0 (straight ahead of the turn point)
      r.forks(pickH, 0.6);
      r.straight(3.1, { vmax: 1.3, acc: 1.6 });
      r.mark('pickB', { j });
      r.forks(pickH + 0.15, 0.5);
      r.straight(-3.1, { vmax: 1.3, acc: 1.6 });
      r.forks(0.32, 1.0, { parallel: true });
      toS2();
      r.forks(dropH + 0.07, 0.6);
      r.straight(1.5, { vmax: 1.0, acc: 1.5 });
      r.forks(dropH, 0.45);
      r.mark('dropB', { j });
      r.forks(0.25, 0.8, { parallel: true, delay: 1.6 });
      backFromS2();
    } else {
      toS2();
      r.forks(pickH, 0.6);
      r.straight(1.5, { vmax: 1.0, acc: 1.5 });
      r.mark('pickB', { j });
      r.forks(pickH + 0.15, 0.5);
      r.forks(0.32, 1.0, { parallel: true, delay: 1.6 });
      backFromS2();
      r.forks(dropH + 0.07, 0.6);
      r.straight(3.1, { vmax: 1.3, acc: 1.6 });
      r.forks(dropH, 0.45);
      r.mark('dropB', { j });
      r.straight(-3.1, { vmax: 1.3, acc: 1.6 });
      r.forks(0.25, 0.8, { parallel: true });
    }
  }
  return r;
}

// ------------------------------------------------------------------ crane (one lift = 26.3 s)
// Lift-local phase ends: hook down, slings on (riggers then step back), hoist, slew, lower onto the
// roof, release, hook up, slew back to the landing.
const PH = { down: 3, hold: 7.4, hoist: 11.9, slew: 16.9, lower: 19.4, release: 20.1, up: 21.3, back: 26.3 };
const LIFT = PH.back;
const H_WAIT = 11, H_PICK = 3.62, H_TOP = 28;
export const SLING = 3.6;      // hook origin to pallet bottom
export const HOOK_ON = 3.9;    // lift-local time the slings go on (the pallet follows the hook from here)
export const HOOK_OFF = 19.55; // lift-local time it is released on the roof
export const LIFT_PHASES = PH;
function craneAngles() {
  const L = SITE.landing, M = SITE.mast, R = SITE.roof;
  return {
    thL: Math.atan2(-(L.z - M.z), L.x - M.x), rL: Math.hypot(L.x - M.x, L.z - M.z),
    thD: Math.atan2(-(R.z - M.z), R.x - M.x), rD: Math.hypot(R.x - M.x, R.z - M.z),
    hDrop: R.y + SLING,
  };
}

/** Crane state at lift-local time u in [0, LIFT). s0 = load swing carried over from before. */
function craneLift(u, A, s0) {
  const e = (a, b, x) => a + (b - a) * easeInOut(clamp01(x));
  let th = A.thL, r = A.rL, h = H_WAIT, carrying = false, sway = 0;
  const f = (a, b) => (u - a) / (b - a);
  if (u < PH.down) { h = e(H_WAIT, H_PICK, u / PH.down); sway = s0 * (1 - easeInOut(u / PH.down)); }
  else if (u < PH.hold) { h = H_PICK; carrying = u > HOOK_ON; }
  else if (u < PH.hoist) { h = e(H_PICK, H_TOP, f(PH.hold, PH.hoist)); carrying = true; sway = 0.3 * easeInOut(f(PH.hold, PH.hoist)); }
  else if (u < PH.slew) { const x = f(PH.hoist, PH.slew); th = e(A.thL, A.thD, x); r = e(A.rL, A.rD, x); h = H_TOP; carrying = true; sway = 0.3 + 0.7 * easeInOut(clamp01(x * 2)); }
  else if (u < PH.lower) { th = A.thD; r = A.rD; h = e(H_TOP, A.hDrop, f(PH.slew, PH.lower)); carrying = true; sway = 1 - easeInOut(f(PH.slew, PH.lower)); }
  else if (u < PH.release) { th = A.thD; r = A.rD; h = A.hDrop; carrying = u < HOOK_OFF; }
  else if (u < PH.up) { th = A.thD; r = A.rD; h = e(A.hDrop, H_TOP, f(PH.release, PH.up)); }
  else { const x = f(PH.up, PH.back); th = e(A.thD, A.thL, x); r = e(A.rD, A.rL, x); h = e(H_TOP, H_WAIT, x); sway = 0.6 * easeInOut(x); }
  return { th, r, h, carrying, sway };
}

// ------------------------------------------------------------------ the whole site
export function buildSite(THREE) {
  const truckIn = 8.5;
  const A = routeA(THREE, truckIn + 0.2);
  const B = [routeB(THREE, 0), routeB(THREE, 1)]; // even cycles: spot 0 -> 1, odd: 1 -> 0
  const ang = craneAngles();
  const ev = (name, k) => A.ev(name, k).t;
  // each lift starts once A has backed off the landing (lift 1 also waits for lift 0 to finish)
  const lift = [ev('dropA', 0) + 2.2, 0];
  lift[1] = Math.max(lift[0] + LIFT, ev('dropA', 1) + 2.4);
  const truckOut = ev('pickA', 1) + 3.2;
  const endA = A.t;
  // the loop has to hold A's work, both lifts and the truck's visit, and A's next first trip
  // (which passes near the landing) only starts once the last load is well up
  const T = Math.ceil(Math.max(endA + 1.5, lift[1] + LIFT - lift[0] + 0.5, truckOut + 8, lift[1] + PH.hoist + 0.5 - (truckIn + 0.2)) * 2) / 2;
  A.until(T);
  for (const b of B) b.until(T);
  // swing carried into each lift from the idle time before it
  const idle = [lift[0] + T - (lift[1] + LIFT), lift[1] - (lift[0] + LIFT)];
  const s0 = idle.map((d) => 0.6 * (1 - easeInOut(clamp01(d / 3))));

  const par = (c) => ((c % 2) + 2) % 2;
  const cyc = (t) => Math.floor(t / T);

  function truckAt(t) {
    const tau = t - cyc(t) * T;
    const x0 = SITE.bayX;
    if (tau < truckIn) { const x = tau / truckIn; return { x: x0 + 34 * (1 - x) * (1 - x), speed: -(68 / truckIn) * (1 - x), present: true, dist: -34 * (1 - (1 - x) * (1 - x)) }; }
    if (tau < truckOut) return { x: x0, speed: 0, present: true, dist: -34 };
    const x = (tau - truckOut) / 7.5;
    if (x < 1) return { x: x0 + 40 * x * x, speed: (80 / 7.5) * x, present: true, dist: -34 + 40 * x * x };
    return { x: 80, speed: 0, present: false, dist: 0 };
  }

  function craneAt(t) {
    const tau = t - cyc(t) * T;
    for (let k = 0; k < 2; k++) {
      let u = tau - lift[k]; if (u < 0) u += T;
      if (u < LIFT) { const s = craneLift(u, ang, s0[k]); s.lift = k; s.u = u; return s; }
    }
    // idle between lifts: the hook waits over the landing while the swing dies down
    let d = Infinity;
    for (let k = 0; k < 2; k++) { let since = tau - (lift[k] + LIFT); if (since < 0) since += T; d = Math.min(d, since); }
    return { th: ang.thL, r: ang.rL, h: H_WAIT, carrying: false, sway: 0.6 * (1 - easeInOut(clamp01(d / 3))), lift: -1, u: 0 };
  }

  /** Where truck pallet k (delivered in cycle cb) is at time t. */
  function palletAt(cb, k, t) {
    const u = t - cb * T;
    if (u < 0) return { at: 'none' };
    if (u < ev('pickA', k)) return { at: 'truck' };
    if (u < ev('dropA', k)) return { at: 'fork', route: A, local: u };
    if (u < lift[k] + HOOK_ON) return { at: 'landing' };
    if (u < lift[k] + HOOK_OFF) return { at: 'hook' };
    const next = k === 0 ? lift[1] + HOOK_OFF : T + lift[0] + HOOK_OFF;
    if (u < next) return { at: 'roof' };
    return { at: 'none' };
  }

  /** B's two yard pallets (id 0, 1): a spot and level, or on B's forks. */
  function yardPalletAt(id, t) {
    const c = cyc(t), tau = t - c * T, p = par(c);
    const rb = B[p];
    // even cycles start with id 0 on top of spot 0; odd cycles with id 1 on top of spot 1
    const j = p === 0 ? id : 1 - id;
    const pick = rb.ev('pickB', j).t, drop = rb.ev('dropB', j).t;
    if (tau < pick) return { at: 'spot', spot: p, level: j === 0 ? 1 : 0 };
    if (tau < drop) return { at: 'fork', route: rb, local: tau };
    return { at: 'spot', spot: 1 - p, level: j === 0 ? 0 : 1 };
  }

  return { A, B, T, par, cyc, truckAt, craneAt, palletAt, yardPalletAt, lift, truckIn, truckOut, ang, LIFT };
}
