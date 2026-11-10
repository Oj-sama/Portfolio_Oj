// Skinned KayKit characters rendered as near-black silhouettes with a thin rim light and
// glowing eyes. Idle / walk / run blend from the actor's speed; position, facing, lean and
// squash are driven by the battle.
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const templates = new Map();

export function loadTemplate(ctx, name) {
  if (!templates.has(name)) {
    templates.set(name, ctx.loadGLTF(`models/${name}.glb`).then((gltf) => {
      const box = new ctx.THREE.Box3().setFromObject(gltf.scene);
      const clips = Object.fromEntries(gltf.animations.map((a) => [a.name, a]));
      return { gltf, height: Math.max(0.001, box.max.y - box.min.y), clips };
    }));
  }
  return templates.get(name);
}

export function rimMaterial(THREE, { rim, opacity = 1, base = '#06070a' }) {
  const m = new THREE.MeshLambertMaterial({
    color: new THREE.Color(base),
    transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
  });
  const uRim = { value: new THREE.Color(rim).multiplyScalar(1.5) };
  m.userData.rim = uRim;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = uRim;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimK = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);\n totalEmissiveRadiance += uRim * pow(rimK, 3.4);');
  };
  m.customProgramCacheKey = () => `sl-rim-${opacity < 1 ? 't' : 'o'}`;
  return m;
}

let eyeTex = null;
function eyeTexture(THREE) {
  if (eyeTex) return eyeTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 48;
  const g = c.getContext('2d');
  const glow = g.createRadialGradient(64, 24, 0, 64, 24, 62);
  glow.addColorStop(0, 'rgba(255,255,255,.55)'); glow.addColorStop(0.45, 'rgba(255,255,255,.12)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 128, 48);
  g.fillStyle = '#fff';
  for (const s of [-1, 1]) {
    g.save(); g.translate(64 + s * 17, 24); g.rotate(s * 0.32);
    g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  eyeTex = new THREE.CanvasTexture(c);
  eyeTex.colorSpace = THREE.SRGBColorSpace;
  return eyeTex;
}

const tmp = new Map();
const v3 = (THREE, k) => { if (!tmp.has(k)) tmp.set(k, new THREE.Vector3()); return tmp.get(k); };

/**
 * opts: { height, rim, eye, eyeGlow, opacity, walkRef, runRef }
 */
export function createActor(ctx, tpl, opts) {
  const { THREE } = ctx;
  const group = new THREE.Group();
  const model = cloneSkinned(tpl.gltf.scene);
  const scale = opts.height / tpl.height;
  model.scale.setScalar(scale);
  model.rotation.order = 'YXZ';
  const mat = rimMaterial(THREE, { rim: opts.rim, opacity: opts.opacity ?? 1 });
  const bones = {};
  model.traverse((o) => {
    if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.renderOrder = opts.order ?? 10; }
    if (o.isBone && ['head', 'handslot.r', 'handslot.l', 'chest'].includes(o.name)) bones[o.name] = o;
  });
  group.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [k, n] of [['idle', 'Idle'], ['walk', 'Walking_A'], ['run', 'Running_A']]) {
    const clip = tpl.clips[n] || tpl.gltf.animations[0];
    const a = mixer.clipAction(clip);
    a.play();
    a.setEffectiveWeight(k === 'idle' ? 1 : 0);
    actions[k] = a;
  }
  mixer.update(Math.random() * 2);

  const eyes = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeTexture(THREE), color: new THREE.Color(opts.eye), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  eyes.scale.set(opts.height * 0.4, opts.height * 0.15, 1);
  eyes.renderOrder = 44;
  group.add(eyes);

  const weights = { idle: 1, walk: 0, run: 0 };
  const walkRef = opts.walkRef ?? 0.9, runRef = opts.runRef ?? 2.5;
  const actor = {
    group, model, mixer, actions, mat, eyes, bones, height: opts.height,
    pos: group.position, speed: 0, facing: 1, yaw: 0, yawTarget: 0, lean: 0, tilt: 0, squash: 1,
    eyeLevel: 1, eyeColor: new THREE.Color(opts.eye), anim: null, animScale: 1,
    /** World position of the eyes (for lights and the cursor's proximity rule). */
    eyeWorld: new THREE.Vector3(),
    handWorld: new THREE.Vector3(),
    setOpacity(o) { mat.opacity = o; eyes.material.opacity = o; },
    update(dt) {
      // which clip: forced (e.g. 'run' while airborne) or from speed
      const s = actor.speed;
      let want = actor.anim || (s < 0.12 ? 'idle' : s < 1.5 ? 'walk' : 'run');
      const k = 1 - Math.exp(-dt * 10);
      for (const name of ['idle', 'walk', 'run']) {
        weights[name] += ((name === want ? 1 : 0) - weights[name]) * (dt > 0 ? k : 1);
        actions[name].setEffectiveWeight(weights[name]);
      }
      actions.walk.timeScale = Math.max(0.4, Math.min(1.8, s / walkRef));
      actions.run.timeScale = Math.max(0.5, Math.min(2.4, s / runRef)) * actor.animScale;
      actions.idle.timeScale = actor.animScale;
      if (dt > 0) mixer.update(dt);
      // facing: profile when moving sideways, toward the camera when still
      const yk = 1 - Math.exp(-dt * 12);
      actor.yaw += (actor.yawTarget - actor.yaw) * (dt > 0 ? yk : 1);
      model.rotation.set(actor.lean, actor.yaw, actor.tilt, 'YXZ');
      model.scale.set(scale * (2 - actor.squash) ** 0.5, scale * actor.squash, scale * (2 - actor.squash) ** 0.5);
      // eyes ride on the head
      const head = bones.head;
      if (head) {
        head.getWorldPosition(actor.eyeWorld);
        actor.eyeWorld.y += opts.height * 0.17 * actor.squash;
        actor.eyeWorld.x += Math.sin(actor.yaw) * opts.height * 0.16;
        actor.eyeWorld.z += Math.cos(actor.yaw) * opts.height * 0.16 + 0.02;
      } else actor.eyeWorld.set(group.position.x, group.position.y + opts.height * 0.8, group.position.z + 0.1);
      const local = v3(THREE, 'e').copy(actor.eyeWorld);
      group.worldToLocal(local);
      eyes.position.copy(local);
      const side = Math.abs(Math.sin(actor.yaw));
      eyes.scale.set(opts.height * (0.4 - side * 0.22), opts.height * 0.15, 1);
      eyes.material.opacity = Math.max(0, Math.min(1, actor.eyeLevel)) * (mat.opacity ?? 1);
      const hand = bones['handslot.r'] || bones['handslot.l'];
      if (hand) hand.getWorldPosition(actor.handWorld); else actor.handWorld.copy(actor.eyeWorld);
    },
    dispose() { mat.dispose(); eyes.material.dispose(); },
  };
  return actor;
}
