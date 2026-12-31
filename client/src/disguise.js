// Two small things that belong to Onis of Survival Of The Fittest: the shape a Yokai borrows, and the iron club of the red Oni.
import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { Builder } from './builder.js';
import { LIVE } from './materials.js';
import { CATALOG, FUR_COLORS } from '../../shared/catalog.js';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), S = Math.sin;
/** a macaque like any other, only without a name over its head */
export class Disguise {
  constructor(seed) { const pick = (l) => l[seed % l.length]; this.av = new Avatar({ name: '', color: pick(FUR_COLORS), cos: { wear: pick(CATALOG.wear).id, plush: CATALOG.plush[0].id, tv: CATALOG.tv[0].id, knife: CATALOG.knife[0].id, glass: CATALOG.glass[0].id, remote: CATALOG.remote[0].id } }); this.av.tag.visible = false; this.av.waist.plush = this.av.waist.tv = false; this.root = this.av.root; this.ph = 0; this.old = V(); this.h = V(); this.q = new THREE.Quaternion(); this.L = { pos: V(), quat: new THREE.Quaternion() }; this.R = { pos: V(), quat: new THREE.Quaternion() }; }
  update(p, yaw, dt) {
    const v = Math.min(5, Math.hypot(p.x - this.old.x, p.z - this.old.z) / Math.max(dt, 1e-3)); this.old.copy(p); this.v = (this.v || 0) + (v - (this.v || 0)) * Math.min(1, dt * 8); this.ph += dt * (2 + this.v * 3.4) * (this.v > 0.2 ? 1 : 0); const w = Math.min(1, this.v / 2); this.h.set(p.x, p.y + 0.62 + 0.03 * w * S(this.ph * 2), p.z); this.q.setFromAxisAngle(UP, yaw);
    for (const [h, s] of [[this.L, -1], [this.R, 1]]) { const c = this.ph + (s > 0 ? Math.PI : 0); h.pos.set(s * 0.2, -0.57 + 0.14 * w * Math.max(0, S(c)), -0.16 - 0.2 * w * Math.cos(c)).applyQuaternion(this.q).add(this.h); h.quat.setFromEuler(new THREE.Euler(-0.25, 0, -s * 0.15)).premultiply(this.q); } this.av.pose(this.h, this.q, this.L, this.R, dt);
  }
  dispose() { this.av.dispose(); }
}
let club; /** the kanabo. Grip at the origin, the heavy end along -z */
export function makeClub() {
  return (club ||= (() => { const b = new Builder(); b.at(0, 0, 0, 0, () => {
    b.lathe('metal', [[0, -0.22], [0.045, -0.22], [0.05, -0.2], [0.03, -0.17], [0.026, 0], [0.03, 0.2], [0.05, 0.24], [0.062, 0.3], [0.088, 0.95], [0.092, 1.02], [0.08, 1.06], [0.03, 1.08], [0, 1.08]], 0, 0, 0, (x, y, z) => { const k = 0.75 + 0.4 * Math.abs(S(y * 37 + x * 60) * S(z * 50 + y * 11)); return [0.075 * k, 0.068 * k, 0.066 * k]; }, { seg: 16 });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const a = ((i + (j % 2) / 2) / 6) * Math.PI * 2, y = 0.36 + j * 0.105, r = 0.064 + (y - 0.3) * 0.04; b.at(S(a) * r, y, Math.cos(a) * r, a, () => b.geo('metal', new THREE.ConeGeometry(0.02, 0.045, 8), '#6d6862', { at: [0, 0, 0.018], rot: [Math.PI / 2, 0, 0] })); }
    for (const y of [0.27, 1.0]) b.cyl('metal', 0.075 + (y - 0.27) * 0.03, 0.075 + (y - 0.27) * 0.03, 0.03, 0, y, 0, '#8a6a30', { seg: 18 }); for (let i = 0; i < 11; i++) b.cyl('fabric', 0.032, 0.032, 0.022, 0, -0.14 + i * 0.031, 0, i % 2 ? '#5a1512' : '#7a1f1a', { rot: [0.18, 0, 0.1], seg: 12 });
  }, -Math.PI / 2); return b.group(LIVE); })()).clone();
}
