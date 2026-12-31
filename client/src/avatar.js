// The macaque. One rig is used for you, for other players, and for the mannequin in the cosmetics room.
import * as THREE from 'three';
import { GEO } from './models.js';
import { tinted, seeThrough } from './materials.js';
import { MONKEY as M } from '../../shared/rig.js';
import { stump } from './flesh.js';
import { makeGear, beltPose, handPose } from './gear.js';
import { makePlush, makeTV, makeWear, makeRemote, makeVHS, makeTorch, makeKnife, makeGlass, offScreen } from './items.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), _a = V(), _b = V(), _c = V(), _d = V(), _q = Q(), _r = Q(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
export const HELD = ['none', 'remote', 'vhs', 'plush', 'tv', 'torch', 'knife', 'glass'];
// where the four things hang: two in front, two at the sides
const BELT = [[-0.09, -0.4, -0.045, 0.15], [0.09, -0.4, -0.045, -0.15], [-0.2, -0.43, 0.06, 0.9], [0.2, -0.43, 0.06, -0.9]];
const eyeMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05 });
// where each kind of thing sits in the hand: position, rotation, scale
const GRIP = { remote: [[0, -0.022, -0.075], [0.12, 0, 0], 1], vhs: [[0, -0.045, -0.09], [0.1, 0, 0], 1], plush: [[0, -0.17, -0.07], [0, 0, 0], 0.95], tv: [[0, -0.235, -0.07], [0, Math.PI, 0], 1], torch: [[0, -0.028, -0.065], [0, 0, 0], 1], knife: [[0, -0.026, -0.055], [0, 0, 0], 1], glass: [[0, -0.085, -0.062], [0, 0, 0], 1] };

export class Avatar {
  constructor({ name = '', color = '#c9a87c', cos }, { self = false } = {}) {
    this.self = self; this.root = new THREE.Group(); this.color = color; this.fur = tinted(color); this.eyesM = eyeMat(); this.yaw = 0; this.talk = 0; this.cut = ''; this.stumps = {}; this.time = Math.random() * 9; this.held = { L: 'none', R: 'none' }; this.heldObj = {}; this.waist = { plush: true, tv: true }; this.mouth = 0;
    const mesh = (g, m = this.fur) => { const o = new THREE.Mesh(GEO[g], m); o.castShadow = true; return o; };
    this.head = new THREE.Group(); this.eyes = mesh('eyes', this.eyesM); this.jaw = mesh('jaw'); this.head.add(mesh('head'), this.eyes, this.jaw); this.root.add(this.head); if (self) this.head.traverse((o) => { o.layers.set(5); });
    // torso, arms and legs: one skinned mesh, bones placed by hand each frame
    const names = ['chest', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'legR'], sh = M.shoulder; this.bind = { chest: [0, -0.3, 0.065], armL: [-sh[0], sh[1], sh[2]], foreL: [-sh[0] - M.upper, sh[1], sh[2]], armR: [sh[0], sh[1], sh[2]], foreR: [sh[0] + M.upper, sh[1], sh[2]], legL: [-M.hip[0], M.hip[1], M.hip[2]], legR: [M.hip[0], M.hip[1], M.hip[2]] };
    this.bones = {}; const list = names.map((n) => { const b = new THREE.Bone(); b.position.set(...this.bind[n]); this.bones[n] = b; return b; }); this.body = new THREE.SkinnedMesh(GEO.body, this.fur); this.body.castShadow = true; this.body.frustumCulled = false; this.frame = new THREE.Group(); this.frame.add(...list, this.body); this.root.add(this.frame); this.frame.updateMatrixWorld(true); this.body.bind(new THREE.Skeleton(list), new THREE.Matrix4()); this.body.bindMode = 'attached';
    this.hands = {}; for (const s of ['L', 'R']) { const g = new THREE.Group(), o = mesh('hand' + s), f = mesh('fist' + s); f.visible = false; g.add(o, f); g.userData = { o, f }; this.hands[s] = g; this.root.add(g); }
    this.grips = { L: new THREE.Group(), R: new THREE.Group() }; this.root.add(this.grips.L, this.grips.R);
    this.hip = { plush: new THREE.Group(), tv: new THREE.Group(), torch: new THREE.Group() }; this.frame.add(this.hip.plush, this.hip.tv, this.hip.torch); this.hip.plush.position.set(-0.165, -0.55, 0.06); this.hip.plush.rotation.set(0.1, 0.9, 0.1); this.hip.plush.scale.setScalar(0.7); this.hip.tv.position.set(0.19, -0.53, 0.07); this.hip.tv.rotation.set(0, Math.PI / 2, -0.08); this.hip.tv.scale.setScalar(0.62); this.hip.torch.position.set(0.075, -0.2, -0.045);
    const torch = makeTorch(); this.hip.torch.add(torch); this.hip.torch.visible = false; this.wear = new THREE.Group(); this.root.add(this.wear);
    if (!self) { this.tag = tagSprite(); this.root.add(this.tag); }
    this.shoulderQ = Q(); this.set({ name, color, cos });
  }
  set({ name, color, cos }) {
    if (name !== undefined && this.tag && name !== this.name) this.tag.userData.write(name); this.name = name ?? this.name;
    if (color && color !== this.color) { this.color = color; this.fur.userData.tint.value.set(color); }
    if (cos && JSON.stringify(cos) !== this.csig) { this.csig = JSON.stringify(cos); this.cos = cos; this.wear.clear(); const w = makeWear(cos.wear); this.wear.add(w); this.neckWear = cos.wear === 'scarf'; if (this.self && !this.neckWear) w.traverse((o) => o.layers.set(5)); this.hip.plush.clear(); this.hip.plush.add(makePlush(cos.plush)); this.hip.tv.clear(); this.hip.tv.add(makeTV(cos.tv, 0.24, offScreen()).group); for (const s of ['L', 'R']) { const k = this.held[s]; this.held[s] = 'none'; this.hold(s, k); } }
  }
  hold(side, kind) {
    if (this.held[side] === kind) return; this.held[side] = kind; if (this.heldObj[side]) this.grips[side].remove(this.heldObj[side]); this.heldObj[side] = null; if (kind === 'none') return;
    const o = { remote: () => makeRemote(this.cos.remote), vhs: makeVHS, torch: makeTorch, plush: () => makePlush(this.cos.plush), tv: () => makeTV(this.cos.tv, 0.24, offScreen()).group, knife: () => makeKnife(this.cos.knife), glass: () => makeGlass(this.cos.glass) }[kind](), g = new THREE.Group(), [p, r, s] = GRIP[kind]; g.add(o); g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); this.heldObj[side] = g; this.grips[side].add(g);
  }
  /** Survival: what is in the right hand (an item id or null) */
  gear(t) {
    t = t || null; if ((this.gearT || null) === t) return; this.gearT = t; if (this.gearO) this.grips.R.remove(this.gearO); this.gearO = null; if (!t) return; const g = this.gearO = new THREE.Group(); g.add(makeGear(t)); g.position.set(...handPose(t)); this.grips.R.add(g); if (!this.self) this.near = undefined;
  }
  /** Survival: four things on the belt, null where there is nothing. The one in the hand is left out */
  belt(list) {
    if (!this.beltG) this.beltG = BELT.map(([x, y, z, ry]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.frame.add(g); return g; });
    list.forEach((t, i) => { const g = this.beltG[i]; if ((g.userData.t || null) === (t || null)) return; g.userData.t = t; g.clear(); if (!t) return; const o = makeGear(t), [r, s, y] = beltPose(t); o.rotation.set(...r); o.scale.setScalar(s); o.position.y = -y; g.add(o); if (!this.self) this.near = undefined; });
  }
  beltPos(i, out) { return this.beltG ? this.beltG[i].getWorldPosition(out) : out.set(0, -99, 0); }
  /** which arms are gone: '', 'L', 'R' or both */
  setCut(cut = '') {
    if (cut === this.cut) return; this.cut = cut; const k = this.glow && this.glowK; if (k) this.highlight(false); for (const s of ['L', 'R']) { const off = cut.includes(s); this.hands[s].visible = this.grips[s].visible = !off; if (off) this.hold(s, 'none'); if (off && !this.stumps[s]) { const m = this.stumps[s] = stump(0.052, 'arm'), g = s === 'L' ? -1 : 1, b = this.bind['arm' + s]; m.position.set(b[0] + g * 0.028, b[1] - 0.012, b[2]); m.rotation.z = -g * 1.9; this.frame.add(m); } if (this.stumps[s]) this.stumps[s].visible = off; } if (k) this.highlight(k);
  }
  /** glowing shape that shows through walls: 'gold', 'white', 'red', or nothing */
  highlight(kind) {
    kind = kind || null; if ((this.glowK || null) === kind) return; this.glowK = kind; if (this.glow) { for (const o of this.glow) o.removeFromParent(); this.glow = null; } if (!kind) return; const see = seeThrough(kind), l = this.glow = [], add = (g, to) => { const o = new THREE.Mesh(GEO[g], see); o.renderOrder = 8; to.add(o); l.push(o); }; add('head', this.head); for (const s of ['L', 'R']) if (!this.cut.includes(s)) { add('hand' + s, this.hands[s].userData.o); add('fist' + s, this.hands[s].userData.f); }
    const b = new THREE.SkinnedMesh(GEO.body, see); b.frustumCulled = false; b.renderOrder = 8; b.bind(this.body.skeleton, this.body.bindMatrix); b.bindMode = 'attached'; this.frame.add(b); l.push(b);
  }
  /** crowds: only nearby bodies cast shadows and carry small details */
  detail(near) { if (near === this.near) return; this.near = near; this.root.traverse((o) => { if (o.isMesh && !o.material.isShaderMaterial) o.castShadow = near; }); }
  /** head and hands in world space */
  pose(hp, hq, L, R, dt) {
    this.time += dt; this.head.position.copy(hp); this.head.quaternion.copy(hq);
    // the body turns to follow the gaze, and leans a little towards the hands
    _a.set(0, 0, -1).applyQuaternion(hq); const flat = Math.hypot(_a.x, _a.z); if (flat > 0.25) { const want = Math.atan2(-_a.x, -_a.z); let e = want - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += Math.abs(e) > 1.9 ? e : e * (1 - Math.exp(-dt * (Math.abs(e) > 0.7 ? 14 : 5))); }
    _q.setFromAxisAngle(UP, this.yaw); _b.set(0, M.neck[1], M.neck[2]).applyQuaternion(hq).add(hp); _c.set(0, M.neck[1], M.neck[2]).applyQuaternion(_q); this.frame.position.copy(_b).sub(_c); if (this.self) this.frame.position.add(_d.set(0, -0.035, 0.075).applyQuaternion(_q)); this.frame.quaternion.copy(_q); this.frame.updateMatrix();
    const breath = Math.sin(this.time * 1.7) * 0.006, ch = this.bones.chest; ch.scale.set(1 + breath, 1, 1 + breath * 1.5);
    this.wear.position.copy(this.neckWear ? this.frame.position : hp); this.wear.quaternion.copy(this.neckWear ? _q : hq);
    _r.copy(_q).invert();
    for (const [s, h, sg] of [['L', L, -1], ['R', R, 1]]) {
      const g = this.hands[s]; g.position.copy(h.pos); g.quaternion.copy(h.quat); const e = h.hold || h; this.grips[s].position.copy(e.pos); this.grips[s].quaternion.copy(e.quat); const fist = this.held[s] !== 'none' || !!h.fist || (s === 'R' && !!this.gearT); g.userData.f.visible = fist; g.userData.o.visible = !fist;
      // two-bone reach in body space; arms stretch when the real arm is longer
      const S = _a.set(...this.bind['arm' + s]), T = _b.set(0, 0, 0.025).applyQuaternion(h.quat).add(h.pos).sub(this.frame.position).applyQuaternion(_r), D = _c.copy(T).sub(S); let d = D.length() || 0.001; D.divideScalar(d); const U = M.upper, F = M.fore, k = Math.max(1, d / ((U + F) * 0.985)), u = U * k, f = F * k; d = Math.max(d, 0.08);
      const x = Math.min(u, Math.max(-u, (d * d + u * u - f * f) / (2 * d))), y = Math.sqrt(Math.max(0, u * u - x * x)), pole = _d.set(sg * 0.55, -0.25, 0.8); pole.addScaledVector(D, -pole.dot(D)).normalize();
      const ex = S.x + D.x * x + pole.x * y, ey = S.y + D.y * x + pole.y * y, ez = S.z + D.z * x + pole.z * y; const aim = (bone, px, py, pz, qx, qy, qz, len) => { bone.position.set(px, py, pz); _x.set(qx - px, qy - py, qz - pz).normalize().multiplyScalar(sg); _z.set(0, 0, 1); _z.addScaledVector(_x, -_z.dot(_x)); if (_z.lengthSq() < 0.02) _z.set(0, 1, 0).addScaledVector(_x, -_x.y); _z.normalize(); _y.crossVectors(_z, _x); bone.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); bone.scale.set(len, 1, 1); };
      const tx = T.x, ty = T.y, tz = T.z, sx = S.x, sy = S.y, sz = S.z; aim(this.bones['arm' + s], sx, sy, sz, ex, ey, ez, k); aim(this.bones['fore' + s], ex, ey, ez, tx, ty, tz, Math.hypot(tx - ex, ty - ey, tz - ez) / F); if (this.cut.includes(s)) for (const n of ['arm', 'fore']) { const q = this.bones[n + s]; q.position.set(sx, sy, sz); q.scale.setScalar(0.001); }
    }
    const sway = Math.sin(this.time * 2.1) * 0.05; this.bones.legL.rotation.x = sway; this.bones.legR.rotation.x = -sway;
    const bl = (this.time % 4.3) < 0.13 ? 0.12 : 1; this.eyes.scale.y = bl; this.mouth += (Math.min(1, this.talk * 5) - this.mouth) * Math.min(1, dt * 18); this.jaw.rotation.x = -this.mouth * 0.26; this.jaw.position.y = -this.mouth * 0.006;
    this.hip.plush.visible = this.waist.plush; this.hip.tv.visible = this.waist.tv; if (this.tag) { this.tag.position.copy(hp); this.tag.position.y += 0.27; this.tag.userData.talk.visible = this.talk > 0.02; }
  }
  /** world position of something on the belt */
  hipPos(k, out) { return this.hip[k].getWorldPosition(out); }
  dispose() { this.root.removeFromParent(); this.fur.dispose(); this.eyesM.dispose(); this.tag?.userData.free(); }
}
function tagSprite() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.44, 0.0825, 1);
  const w = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x7dffb0, transparent: true })); w.scale.set(0.055, 0.25, 1); w.position.set(0.55, 0, 0); w.visible = false; s.add(w);
  s.userData = { write(n) { x.clearRect(0, 0, 512, 96); x.font = '60px "DotGothic16", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#0a0808'; x.lineJoin = 'round'; x.strokeText(n, 256, 48); x.fillStyle = '#fff'; x.fillText(n, 256, 48); t.needsUpdate = true; }, talk: w, free() { t.dispose(); s.material.dispose(); } }; return s;
}
