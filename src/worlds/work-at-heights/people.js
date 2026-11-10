// Construction workers from models/worker.glb (Quaternius "Worker", CC0): skinned, with
// Idle, Idle_Neutral, Interact, Run, Walk and Wave clips. Each worker gets its own skeleton
// clone, its own mixer, and its own helmet and vest colours (the model's colours come from a
// small palette texture: cell 4 is the helmet yellow, cell 5 the vest orange).
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const HELMETS = ['#f6c42c', '#f4f2ea', '#f08229', '#f6c42c', '#f4f2ea'];
export const VESTS = ['#f2722a', '#b8e02c', '#f2722a', '#c9f03a', '#ff8a3d'];

/**
 * The model ships as 4 skinned meshes (13 parts) that share one skeleton and one palette material.
 * Merge them into a single skinned mesh so each worker is one draw call. Each part's own
 * inverse bind matrices (they differ by the compression's dequantisation) are folded into its
 * vertices. If anything doesn't line up, the model is left as it is.
 */
function mergeSkinned(THREE, src) {
  src.updateMatrixWorld(true);
  const meshes = [];
  src.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  if (meshes.length < 2) return false;
  const base = meshes[0], sk = base.skeleton, n = sk.bones.length;
  const close = (a, b) => a.elements.every((x, i) => Math.abs(x - b.elements[i]) <= 1e-4 * (1 + Math.abs(x)));
  const geos = [];
  const X = new THREE.Matrix4(), Xi = new THREE.Matrix4(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  // (not bindMatrixInverse: in "attached" mode three.js rewrites that from the mesh's world matrix)
  const bindInv = base.bindMatrix.clone().invert();
  for (const m of meshes) {
    if (m.skeleton.bones.length !== n || m.skeleton.bones.some((b, i) => b !== sk.bones[i])) return false;
    X.copy(sk.boneInverses[0]).invert().multiply(m.skeleton.boneInverses[0]);
    for (let i = 1; i < n; i++) if (!close(Xi.copy(sk.boneInverses[i]).invert().multiply(m.skeleton.boneInverses[i]), X)) return false;
    M.copy(bindInv).multiply(X).multiply(m.bindMatrix);
    N.getNormalMatrix(M);
    const a = m.geometry.attributes, count = a.position.count;
    const P = new Float32Array(count * 3), Nn = new Float32Array(count * 3), U = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(M); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize(); Nn[i * 3] = v.x; Nn[i * 3 + 1] = v.y; Nn[i * 3 + 2] = v.z;
      U[i * 2] = a.uv.getX(i); U[i * 2 + 1] = a.uv.getY(i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('skinIndex', a.skinIndex.clone());
    g.setAttribute('skinWeight', a.skinWeight.clone());
    g.setIndex(m.geometry.index.clone());
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false);
  if (!merged) return false;
  const out = new THREE.SkinnedMesh(merged, base.material);
  out.name = 'Worker';
  base.parent.add(out);
  out.position.copy(base.position); out.quaternion.copy(base.quaternion); out.scale.copy(base.scale);
  out.updateMatrixWorld(true);
  out.bind(sk, base.bindMatrix);
  for (const m of meshes) m.parent.remove(m);
  return true;
}

export async function loadWorkerKit(ctx) {
  const { THREE } = ctx;
  const gltf = await ctx.loadGLTF('models/worker.glb');
  const src = gltf.scene;
  try { mergeSkinned(THREE, src); } catch (e) { console.warn('[work-at-heights] worker merge skipped', e); }
  let map = null;
  src.traverse((o) => { if (o.isMesh && !map) map = o.material.map || null; });
  if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
  // Keep clips in place: remove any linear drift baked into position tracks (we move the root ourselves).
  for (const clip of gltf.animations) {
    for (const tr of clip.tracks) {
      if (!tr.name.endsWith('.position') || tr.values.length < 6) continue;
      const v = tr.values, times = tr.times, n = times.length, tmax = times[n - 1] || 1;
      for (let ax = 0; ax < 3; ax++) {
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < n; i++) { lo = Math.min(lo, v[i * 3 + ax]); hi = Math.max(hi, v[i * 3 + ax]); }
        const d = v[(n - 1) * 3 + ax] - v[ax];
        if (hi - lo > 1e-6 && Math.abs(d) > 0.5 * (hi - lo)) for (let i = 0; i < n; i++) v[i * 3 + ax] -= d * (times[i] / tmax);
      }
    }
  }
  // Measure the posed model once to scale it to a real height and stand it on the ground.
  const probe = cloneSkinned(src);
  const mixer = new THREE.AnimationMixer(probe);
  const idle = gltf.animations.find((c) => c.name === 'Idle') || gltf.animations[0];
  mixer.clipAction(idle).play();
  mixer.update(0.01);
  probe.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(probe, true);
  const size = box.getSize(new THREE.Vector3());
  const unit = 1.78 / Math.max(0.001, size.y);
  return { THREE, src, map, clips: gltf.animations, unit, minY: box.min.y, size };
}

function workerMaterial(THREE, map, helmet, vest) {
  const m = new THREE.MeshLambertMaterial({ map, color: new THREE.Color('#ffffff') });
  const uniforms = { uHelmet: { value: new THREE.Color(helmet) }, uVest: { value: new THREE.Color(vest) } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHelmet = uniforms.uHelmet;
    sh.uniforms.uVest = uniforms.uVest;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uHelmet;\nuniform vec3 uVest;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  float wahCell = floor(vMapUv.x * 16.0);
  if (abs(wahCell - 4.0) < 0.5) diffuseColor.rgb = uHelmet;
  else if (abs(wahCell - 5.0) < 0.5) diffuseColor.rgb = uVest;
  else diffuseColor.rgb *= 1.25;
#endif`);
  };
  m.customProgramCacheKey = () => 'wah-worker';
  m.userData.uniforms = uniforms;
  return m;
}

/**
 * One worker. Returns { root, play(clip, opts), update(dt) }.
 * root sits on the ground at its origin and faces +z.
 */
export function makeWorker(kit, { helmet = HELMETS[0], vest = VESTS[0], scale = 1, seed = 0, tablet = false } = {}) {
  const { THREE } = kit;
  const root = new THREE.Group();
  const model = cloneSkinned(kit.src);
  const mat = workerMaterial(THREE, kit.map, helmet, vest);
  model.traverse((o) => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; } });
  const s = kit.unit * scale;
  model.scale.multiplyScalar(s);
  model.position.y = -kit.minY * s;
  root.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of kit.clips) actions[clip.name] = mixer.clipAction(clip);
  if (tablet) {
    let wrist = null; // three.js strips the dot from bone names: "Wrist.R" arrives as "WristR"
    model.traverse((o) => { if (!wrist && o.isBone && /^(wrist|hand)[._]?r$/i.test(o.name)) wrist = o; });
    if (wrist) {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.16), new THREE.MeshLambertMaterial({ color: new THREE.Color('#1d1d26') }));
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fd7ff') }));
      screen.rotation.x = -Math.PI / 2; screen.position.y = 0.009;
      tab.add(screen);
      const holder = new THREE.Group();
      holder.add(tab);
      // undo the model's scale so the tablet keeps its real size in the bone's space
      const inv = 1 / (wrist.getWorldScale(new THREE.Vector3()).x || 1);
      holder.scale.setScalar(inv);
      holder.position.set(0, 0.07 * inv, 0.03 * inv);
      holder.rotation.set(0.3, 0, 0.2);
      wrist.add(holder);
    }
  }
  let current = null;
  const r = Math.abs(Math.sin(seed * 91.7)) * 2;
  const actor = {
    root, mixer, actions,
    get clip() { return current; },
    play(name, { fade = 0.35, speed = 1 } = {}) {
      const next = actions[name] || actions.Idle;
      if (current === name) { next.setEffectiveTimeScale(speed); return; }
      next.enabled = true;
      next.setEffectiveTimeScale(speed);
      next.setEffectiveWeight(1);
      next.time = (r * 0.37) % next.getClip().duration;
      next.play();
      const prev = current ? actions[current] : null;
      if (prev && fade > 0) prev.crossFadeTo(next, fade, false);
      else if (prev) prev.stop();
      current = name;
    },
    update(dt) { mixer.update(dt); },
  };
  actor.play('Idle', { fade: 0 });
  mixer.update(r);
  return actor;
}
