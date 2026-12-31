// The Oni's body: skeleton, walk cycle, searching, lunging.
import * as THREE from 'three';
import { GEO, parseModels } from './models.js';
import { seeThrough } from './materials.js';
import { addFists } from './fist.js';
import { ONI_BONES } from '../../shared/rig.js';
const lerp = (a, b, t) => a + (b - a) * t, S = Math.sin, C = Math.cos;
// how each Oni's surface looks; the shapes are in public/onis.bin (the Red Oni is in models.bin so a match can always start)
const SKIN = { akaoni: { g: 'oni', r: 0.52 }, ghoul: { g: 'ghoul', r: 0.6 }, yurei: { g: 'yurei', r: 0.82 }, banshee: { g: 'banshee', r: 0.7, glow: '#0b2a30' }, wraith: { g: 'wraith', r: 0.9 }, gasha: { g: 'gasha', r: 0.55 }, silbon: { g: 'silbon', r: 0.78 }, yokai: { g: 'yokai', r: 0.58 } };
let ready = null; /** data: promise of the bytes of onis.bin */
export const loadOnis = (data) => (ready ||= data.then(parseModels).catch((e) => { console.warn('extra Onis did not load', e); ready = null; }));
/** true once all the bodies are loaded */
export const onisReady = () => !!GEO.yokai;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _m = new THREE.Matrix4(), I4 = new THREE.Matrix4();
const TURN = { L: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), R: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2) };
export class OniView {
  /** look: which Oni. legless: floats on a torn tail. self: seen through its own eyes */
  constructor(world, { look = 'akaoni', legless = false, scale = 1, self = false } = {}) {
    this.w = world; this.legless = legless; this.scale = scale; this.isSelf = self; this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner); this.inner.scale.setScalar(scale); this.b = {}; const pos = {}, list = [];
    for (const [n, par, p] of ONI_BONES) { const b = new THREE.Bone(); pos[n] = p; const q = par ? pos[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (par ? this.b[par] : this.inner).add(b); this.b[n] = b; list.push(b); }
    this.rest = Object.fromEntries(Object.entries(this.b).map(([k, b]) => [k, b.position.clone()])); this.root.updateMatrixWorld(true);
    // bind in model units, whatever size it is drawn at
    this.sk = new THREE.Skeleton(list, list.map((b) => { const [, , p] = ONI_BONES.find((q) => this.b[q[0]] === b); return new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); })); this.meshes = []; this.eyeM = new THREE.MeshBasicMaterial({ vertexColors: true }); this.blood = { value: 0 }; this.maw = { value: 0 }; this.fist = [0, 0]; this.fistTo = [0, 0]; this.sackK = 0; this.sackTo = 0;
    this.dress(GEO[SKIN[look]?.g] ? look : 'akaoni'); if (this.look !== look && SKIN[look]) ready?.then(() => { if (GEO[SKIN[look].g] && !this.dead) this.dress(look); });
    this.p = new THREE.Vector3(); this.tp = new THREE.Vector3(); this.yaw = 0; this.ty = 0; this.state = 'rise'; this.t = 0; this.time = 0; this.phase = 0; this.speed = 0; this.k = { hunch: 0, reach: 0, lean: 0, roar: 0 }; this.tame = false; this.root.visible = false; this.fresh = true; this.gone = 0; this.leaving = false; this.old = new THREE.Vector3(); this.jaw = 0;
  }
  dress(look) {
    this.look = look; for (const m of this.meshes) { m.removeFromParent(); if (m.material !== this.eyeM) m.material.dispose(); } this.meshes = []; const s = SKIN[look]; addFists(GEO[s.g]); this.sack = null;
    const mk = (g, m, part) => { if (!GEO[g]) return; const o = new THREE.SkinnedMesh(GEO[g], m); o.castShadow = part !== 'eyes' && !this.isSelf; o.receiveShadow = true; o.frustumCulled = false; o.bindMode = 'attached'; o.bind(this.sk, I4); o.userData.part = part; this.inner.add(o); this.meshes.push(o); return o; };
    const M = (r) => this.#bloody(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, side: THREE.DoubleSide, ...(s.glow ? { emissive: s.glow } : {}) })); mk(s.g, M(s.r), 'body'); if (!this.isSelf) { mk(s.g + 'Hair', M(0.7), 'hair'); mk(s.g + 'Eyes', this.eyeM, 'eyes'); } if (this.legless) mk(look + 'Tail', M(0.9), 'tail');
    if (GEO[s.g + 'Sack']) { const o = this.sack = new THREE.Mesh(GEO[s.g + 'Sack'], M(0.92)); o.castShadow = !this.isSelf; o.receiveShadow = true; o.frustumCulled = false; o.userData.part = 'sack'; this.b.chest.add(o); this.meshes.push(o); this.#limbs(0); }
    // hidden bones collapse to a point, taking their part of the mesh with them
    if (this.isSelf) for (const n of ['head', 'neck']) this.b[n].scale.setScalar(0.001); if (this.legless) for (const n of ['legL', 'legR']) this.b[n].scale.setScalar(0.001); if (this.glowK) { const k = this.glowK; this.glowK = null; this.highlight(k); }
  }
  /** closed hands: 0 open, 1 a fist */
  grip(L, R) { this.fistTo[0] = L ? 1 : 0; this.fistTo[1] = R ? 1 : 0; }
  /** fingers, and whatever is moving in the sack */
  #limbs(dt) {
    const F = this.fist; for (let i = 0; i < 2; i++) F[i] += (this.fistTo[i] - F[i]) * (1 - Math.exp(-dt * 22)); for (const m of this.meshes) if (m.morphTargetInfluences) { m.morphTargetInfluences[0] = F[0]; m.morphTargetInfluences[1] = F[1]; }
    const o = this.sack; if (!o) return; this.sackK += (this.sackTo - this.sackK) * (1 - Math.exp(-dt * 7)); const k = this.sackK, t = this.time, j = k * Math.max(0, S(t * 2.3) + S(t * 3.7) * 0.7) * 0.075, sw = 0.05 * S(t * 1.9), e = [1 + 0.26 * k + j * S(t * 23), 1 + 0.16 * k + j * S(t * 19 + 1), 1 + 0.34 * k + j * S(t * 27 + 2)], p = [0.14, 1.45, 0.16], r = [0, 1.42, 0.02];
    o.scale.set(...e); o.rotation.set(sw * 0.5 + j * S(t * 21), 0, sw + j * S(t * 17)); _a.set(...p).multiply(o.scale).applyEuler(o.rotation); o.position.set(p[0] - r[0] - _a.x, p[1] - r[1] - _a.y, p[2] - r[2] - _a.z);
  }
  /** the middle of the sack, in the world */
  sackAt(v) { return this.b.chest.localToWorld(v.set(0.12, -0.24, 0.27)); }
  /** every kill leaves more blood on the hands and forearms, and a meal leaves it on the face */
  #bloody(m) {
    m.onBeforeCompile = (s) => { s.uniforms.uBlood = this.blood; s.uniforms.uMaw = this.maw; s.vertexShader = 'varying vec3 vBind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
      s.fragmentShader = 'uniform float uBlood, uMaw; varying vec3 vBind;\nfloat bh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }\nfloat gB;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float gn = bn(vBind * 38.0) * 0.6 + bn(vBind * 90.0) * 0.4; float arm = smoothstep(1.0 - 0.62 * uBlood, 1.0, abs(vBind.x)) * step(0.01, uBlood) * 1.5; float mouth = uMaw * smoothstep(0.17, 0.03, distance(vBind, vec3(0.0, 1.70, -0.16))) * 1.5; gB = smoothstep(0.42, 0.6, max(arm, mouth) - gn * 0.55 + 0.1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.004, 0.004), gB * 0.93);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.16, gB);'); };
    m.customProgramCacheKey = () => 'bloody'; return m;
  }
  soak(k, maw) { this.blood.value = Math.min(1, this.blood.value + k); if (maw) this.maw.value = 1; }
  dispose() { this.dead = true; this.root.removeFromParent(); for (const m of this.meshes) m.material.dispose(); this.sk.dispose(); }
  /** stretch-free two bone arm from the shoulder to a wrist; long reaches lengthen it a little */
  #arm(s, h) {
    const B = this.b, k = this.inner.getWorldScale(_e).x, side = s === 'L' ? -1 : 1, up = B['arm' + s], fo = B['fore' + s], ha = B['hand' + s]; fo.position.copy(this.rest['fore' + s]); ha.position.copy(this.rest['hand' + s]); up.updateWorldMatrix(true, false); const S0 = up.getWorldPosition(_a); let l1 = 0.35 * k, l2 = 0.34 * k; const to = _b.copy(h.pos).sub(S0); let d = to.length() || 1e-3; const need = d / ((l1 + l2) * 0.985); if (need > 1) { const g = Math.min(need, 1.7); fo.position.multiplyScalar(g); ha.position.multiplyScalar(g); l1 *= g; l2 *= g; } d = Math.min(d, (l1 + l2) * 0.985); to.normalize();
    const c = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), pole = _c.set(side * 0.75, -0.9, 0.55).applyAxisAngle(_y.set(0, 1, 0), this.yaw); pole.addScaledVector(to, -pole.dot(to)).normalize(); const el = _d.copy(S0).addScaledVector(to, l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c)), end = _x.copy(S0).addScaledVector(to, d);
    const aim = (b, from, at) => { const x = _z.copy(at).sub(from).normalize().multiplyScalar(side), n = _y.copy(pole).addScaledVector(x, -pole.dot(x)).normalize().negate(), z = _e.crossVectors(x, n); _m.makeBasis(x, n, z); _q.setFromRotationMatrix(_m); b.parent.getWorldQuaternion(_p); b.quaternion.copy(_p.invert().multiply(_q)); b.updateWorldMatrix(false, false); };
    const E = el.clone(), W = end.clone(); aim(up, S0.clone(), E); aim(fo, E, W); fo.getWorldQuaternion(_p); ha.quaternion.copy(_p.invert().multiply(_q.copy(h.quat).multiply(TURN[s])));
  }
  /** a player is the Oni: head and hands come from them. foot = height of the ground below, or null in the air */
  pose(h, L, R, dt, foot = 0) {
    this.root.visible = true; this.time += dt; const t = this.time, B = this.b, k = this.scale, f = _a.set(0, 0, -1).applyQuaternion(h.quat); if (Math.abs(f.y) > 0.92) f.set(0, 1, 0).applyQuaternion(h.quat).multiplyScalar(f.y > 0 ? -1 : 1); const ty = Math.atan2(-f.x, -f.z); let e = ty - this.yaw; e = Math.atan2(S(e), C(e)); if (this.fresh) { this.yaw = ty; this.fresh = false; this.old.copy(h.pos); } else this.yaw += Math.abs(e) > 1.1 ? e * 0.5 : e * (1 - Math.exp(-dt * 6));
    const v = Math.hypot(h.pos.x - this.old.x, h.pos.z - this.old.z) / Math.max(dt, 1e-3); this.speed = lerp(this.speed, Math.min(v, 6), 1 - Math.exp(-dt * 8)); this.old.copy(h.pos); const oph = this.phase; this.phase += (dt * this.speed * Math.PI) / 0.78; if (!this.legless && Math.floor(oph / Math.PI) !== Math.floor(this.phase / Math.PI) && this.speed > 0.2) this.onStep?.(h.pos, this.speed > 1.8);
    const p = this.phase, w = Math.min(1, this.speed / 0.8), set = (n, x, y, z) => B[n].rotation.set(x, y, z, 'YXZ'); B.hips.position.copy(this.rest.hips); this.root.rotation.y = this.yaw; this.root.position.set(h.pos.x, this.legless ? h.pos.y - 1.79 * k : foot, h.pos.z);
    const lean = this.legless ? 0.12 + 0.05 * w : 0.17; set('hips', this.legless ? -0.12 - 0.35 * w : 0, 0.08 * w * S(p), 0); set('spine', -lean, -0.06 * w * S(p), 0.03 * S(t * 0.8)); set('chest', -lean * 0.8, 0, 0); set('neck', lean * 0.7, 0, 0);
    this.root.updateMatrixWorld(true); B.neck.getWorldQuaternion(_p); B.head.quaternion.copy(_p.invert().multiply(h.quat)); B.head.updateWorldMatrix(false, false); const sc = this.isSelf ? 1000 : 1; const eye = _b.set(0, 0.05 * sc, -0.085 * sc).applyMatrix4(B.head.matrixWorld); if (this.isSelf) eye.copy(B.neck.getWorldPosition(_b)).add(_c.set(0, 0.16, -0.135).multiplyScalar(k).applyAxisAngle(_y.set(0, 1, 0), this.yaw));
    this.root.position.x += h.pos.x - eye.x; this.root.position.z += h.pos.z - eye.z; const dy = h.pos.y - eye.y; let crouch = 0; if (this.legless) this.root.position.y += dy; else { crouch = Math.min(0.55, Math.max(-0.12, -dy / k)); B.hips.position.y -= crouch; if (-dy / k > 0.55) this.root.position.y += dy + 0.55 * k; if (-dy / k < -0.12) this.root.position.y += dy - 0.12 * k; crouch = Math.max(0, crouch); }
    if (!this.legless) for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1, q = s === 'L' ? p : p + Math.PI, l = S(q + Math.PI), knee = Math.max(0, C(q + Math.PI)) * w, a = Math.acos(Math.max(0.05, 1 - crouch / 0.92)); set('leg' + s, l * 0.5 * w + a, 0, g * -0.04); set('shin' + s, -(knee * 0.95 + a * 2 + 0.04), 0, 0); set('foot' + s, a * 0.95 + knee * 0.2 - Math.max(0, -l) * 0.3 * w, 0, 0); }
    this.root.updateMatrixWorld(true); this.#arm('L', L); this.#arm('R', R); this.#limbs(dt); this.eyeM.color.setScalar(1.1 + 0.35 * S(t * 7));
  }
  /** glowing outline that shows through walls: 'red', or nothing */
  highlight(kind) { kind = kind || null; if ((this.glowK || null) === kind) return; this.glowK = kind; for (const m of this.glow || []) m.removeFromParent(); this.glow = kind ? this.meshes.filter((m) => m.userData.part === 'body').map((m) => { const o = new THREE.SkinnedMesh(m.geometry, seeThrough(kind)); o.bindMode = 'attached'; o.bind(this.sk, I4); o.frustumCulled = false; o.renderOrder = 8; o.morphTargetInfluences = m.morphTargetInfluences; this.inner.add(o); return o; }) : []; }
  /** server snapshot */
  see(o) { this.tp.set(o[0], o[1], o[2]); this.ty = o[3]; if (o[4] !== this.state) { this.state = o[4]; this.t = 0; this.onState?.(o[4]); } this.room = o[5]; this.spot = o[6]; if (this.fresh) { this.p.copy(this.tp); this.yaw = this.ty; this.fresh = false; } this.root.visible = true; }
  vanish() { this.leaving = true; this.gone = 0; }
  update(dt, cam) {
    if (!this.root.visible) return; this.time += dt; this.t += dt; const old = this.p.clone(), a = 1 - Math.exp(-dt * 9); this.p.lerp(this.tp, a); let e = this.ty - this.yaw; e = Math.atan2(S(e), C(e)); this.yaw += e * a; const v = Math.hypot(this.p.x - old.x, this.p.z - old.z) / Math.max(dt, 1e-3); this.speed = lerp(this.speed, v, 1 - Math.exp(-dt * 8));
    const st = this.state, chase = st === 'chase', t = this.time, k = this.k, go = (n, x, r = 5) => { k[n] = lerp(k[n], x, 1 - Math.exp(-dt * r)); }; go('hunch', chase ? 1 : 0.55); go('reach', chase ? 1 : st === 'grab' ? 1.5 : st === 'search' ? 0.75 : 0, 6); go('lean', st === 'search' ? 1 : 0, 3); go('roar', st === 'grab' ? 1 : 0, 9);
    const oph = this.phase; this.phase += (dt * this.speed * Math.PI) / 0.78; if (Math.floor(oph / Math.PI) !== Math.floor(this.phase / Math.PI) && this.speed > 0.2) this.onStep?.(this.p, chase);
    const p = this.phase, w = Math.min(1, this.speed / 0.8), stride = (chase ? 0.62 : 0.42) * w, B = this.b, set = (n, x, y, z) => B[n].rotation.set(x, y, z, 'YXZ');
    // -x rotation bends forward (the model faces -z)
    const tw = S(t * 13) * (S(t * 1.7) > 0.93 ? 0.12 : 0), crouch = 0.05 + 0.1 * k.hunch + 0.05 * w + 0.16 * k.lean; B.hips.position.y = this.rest.hips.y - crouch - 0.025 * w * C(2 * p); set('hips', 0, 0.1 * w * S(p), 0.04 * w * S(p));
    set('spine', -0.16 - 0.2 * k.hunch - 0.3 * k.lean + 0.015 * S(t * 1.3), -0.08 * w * S(p), 0.05 * S(t * 0.7)); set('chest', -0.14 - 0.2 * k.hunch - 0.22 * k.lean, -0.12 * w * S(p) + 0.1 * k.lean * S(t * 0.9), 0); set('neck', 0.18 + 0.16 * k.hunch + 0.1 * k.lean, 0.2 * S(t * 0.6) * (1 - k.reach * 0.6), 0); set('head', 0.12 + 0.26 * k.hunch + 0.28 * k.lean + (this.look === 'silbon' ? 0.45 * k.roar : 0), 0.35 * S(t * 0.45) * (1 - Math.min(1, k.reach)) + tw, 0.18 * S(t * 0.37) + 0.35 * k.lean + tw);
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, q = s === 'L' ? p : p + Math.PI, r = Math.min(1.5, k.reach), sw = S(q); // arms hang from a T-pose: roll them down, then swing
      B['arm' + s].quaternion.setFromEuler(new THREE.Euler(0.25 * w * sw * (1 - r) + r * (1.15 + 0.12 * S(t * 3 + g)), g * (-0.15 * r), g * (1.32 - 0.2 * r + 0.03 * S(t + g)), 'XYZ')); set('fore' + s, 0, g * (-0.35 - 0.1 * w * sw - 0.35 * r), 0); set('hand' + s, 0.1 * S(t * 2 + g), 0, g * (0.12 + 0.2 * S(t * 1.1 + g * 2) - 0.45 * r));
      const l = S(q + Math.PI), knee = Math.max(0, C(q + Math.PI)) * w, base = crouch * 1.55; set('leg' + s, l * stride + base * 1.2, 0, g * -0.03); set('shin' + s, -(knee * 0.95 + base * 2.2 + 0.06), 0, 0); set('foot' + s, base * 1.0 + 0.05 - Math.max(0, -l) * 0.3 * w + knee * 0.2, 0, 0);
    }
    this.grip(st === 'grab', st === 'grab'); this.#limbs(dt); this.eyeM.color.setScalar(1 + 0.35 * S(t * 7) + (chase ? 0.8 : 0)); let y = this.p.y, x = this.p.x, z = this.p.z;
    if (st === 'rise') { const u = Math.min(1, this.t / 2.1), c = this.w.bathCenter, m = Math.min(1, Math.max(0, (this.t - 2.1) / 0.9)); y = lerp(-1.75, 0.12, u * u * (3 - 2 * u)) * (1 - m); x = lerp(c[0], x, m); z = lerp(c[2], z, m); }
    this.root.position.set(x, y, z); this.root.rotation.y = this.yaw; if (this.legless) { this.inner.position.y = 0.06 * S(t * 1.7); B.hips.rotation.x = -0.15 - 0.3 * w; } if (this.leaving) { this.gone += dt; this.inner.position.y = -this.gone * this.gone * 1.4; this.inner.rotation.y += dt * 7; if (this.gone > 1.3) { this.root.visible = false; } }
    void cam;
  }
}
