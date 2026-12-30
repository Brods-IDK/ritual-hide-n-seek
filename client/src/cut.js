// The two ritual animations, written as hand positions over time. Every client plays the same script for every player.
import * as THREE from 'three';
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, V = (...a) => new THREE.Vector3(...a);
const key = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const k = ss(ks[i - 1][0], ks[i][0], t); return ks[i - 1][1].map((v, j) => v + (ks[i][1][j] - v) * k); } return ks[ks.length - 1][1]; };
export const EYE = 0.82, SWAP = 8.0;
// [time, sound]
export const CUES1 = [[0.8, 'swish'], [2.75, 'stab'], [4.05, 'stab'], [5.35, 'stab'], [6.5, 'splash'], [7.2, 'drip'], [7.6, 'drip'], [9.7, 'drop'], [10.4, 'bell']], CUES2 = [[1.5, 'grab'], [2.8, 'gulp'], [3.3, 'gulp'], [3.8, 'gulp'], [5.7, 'spit'], [6.9, 'bell']];
/** hands are [right, up, forward, pitch, roll] measured from the place where the player stands */
export function cutPose(kind, t, bath, counter) {
  const first = kind === 'cut1', atBath = first && t < SWAP, slot = atBath ? { stand: bath.stand, to: bath.water } : { stand: counter.stand, to: counter.top }, dx = slot.to[0] - slot.stand[0], dz = slot.to[2] - slot.stand[2], D = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz), up = V(0, 1, 0);
  const w = (r, y, f) => V(r, y, -f).applyAxisAngle(up, yaw).add(V(slot.stand[0], 0, slot.stand[2])), hand = (k) => ({ pos: w(k[0], k[1], k[2]), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(k[3], yaw, k[4], 'YXZ')) });
  const o = { head: w(0, EYE, 0), yaw, heldL: 'none', heldR: 'none', plush: null, glass: null, tilt: 0 }; let L, R; const Y = slot.to[1], down = -1.45;
  if (atBath) {
    L = key(t, [[0, [-0.2, 0.55, 0.3, -0.4, 0]], [1.4, [-0.1, Y + 0.05, D - 0.06, -0.8, 0.3]], [6.1, [-0.1, Y + 0.05, D - 0.06, -0.8, 0.3]], [7.2, [-0.05, 0.66, 0.33, 0, 0]], [8, [-0.05, 0.64, 0.33, 0, 0]]]);
    R = key(t, [[0, [0.22, 0.5, 0.2, -0.3, 0]], [1.0, [0.2, 0.62, 0.3, -0.4, 0]], [2.3, [0.1, 1.0, D - 0.12, down, 0]], [2.6, [0.1, 1.03, D - 0.12, down, 0]], [2.75, [0.03, Y + 0.17, D, down, 0]], [3.1, [0.03, Y + 0.17, D, down, 0]], [3.7, [0.09, 1.0, D - 0.1, down, 0]], [3.9, [0.09, 1.02, D - 0.1, down, 0]], [4.05, [0.03, Y + 0.17, D, down, 0]], [4.35, [0.03, Y + 0.17, D, down, 0]], [5.0, [0.09, 1.04, D - 0.1, down, 0]], [5.2, [0.09, 1.06, D - 0.1, down, 0]], [5.35, [0.02, Y + 0.15, D, down, 0]], [6.0, [0.02, Y + 0.15, D, down, 0]], [6.7, [0.24, 0.6, 0.3, -0.5, 0]], [8, [0.24, 0.5, 0.2, -0.5, 0]]]);
    o.heldR = t > 0.7 ? 'knife' : 'none'; if (t > 6.15) o.heldL = 'plush'; else { const b = 0.008 * Math.sin(t * 2.2), hit = [2.75, 4.05, 5.35].reduce((a, q) => a + (t > q ? Math.exp(-(t - q) * 7) : 0), 0); o.plush = { pos: V(slot.to[0], Y - 0.06 + b - 0.05 * hit, slot.to[2]), rot: [Math.PI / 2 - 0.12 + 0.2 * hit, yaw + 0.2, 0] }; }
  } else if (first) {
    const q = t - SWAP; L = key(q, [[0, [-0.05, 0.72, 0.3, 0, 0]], [1.0, [-0.05, 0.74, 0.34, 0, 0]], [1.7, [0, Y + 0.18, D - 0.07, 0, 0]], [2.0, [0, Y + 0.18, D - 0.07, 0, 0]], [2.8, [-0.2, 0.5, 0.2, -0.4, 0]], [5, [-0.2, 0.32, 0.12, -0.4, 0]]]); R = key(q, [[0, [0.24, 0.5, 0.2, -0.5, 0]], [5, [0.22, 0.32, 0.12, -0.4, 0]]]); o.heldR = q < 2.4 ? 'knife' : 'none'; if (q < 1.75) o.heldL = 'plush'; else o.plush = seat(slot, yaw);
  } else {
    L = key(t, [[0, [-0.2, 0.34, 0.12, -0.4, 0]], [5.2, [-0.2, 0.34, 0.12, -0.4, 0]], [5.7, [-0.14, Y + 0.1, D - 0.2, -0.3, 0]], [8, [-0.14, Y + 0.1, D - 0.2, -0.3, 0]]]);
    const g = [0.17, Y + 0.085, D - 0.0, 0, 0]; R = key(t, [[0, [0.22, 0.4, 0.15, -0.3, 0]], [0.6, [0.2, Y + 0.12, D - 0.2, 0, 0]], [1.4, g], [1.6, g], [2.6, [0.05, EYE - 0.0, 0.17, 0.35, 0]], [3.0, [0.05, EYE + 0.02, 0.17, 0.95, 0]], [4.3, [0.05, EYE + 0.03, 0.17, 1.35, 0]], [5.0, [0.17, 0.6, 0.3, 0, 0]], [6.2, [0.2, 0.5, 0.22, 0, 0]], [10, [0.2, 0.45, 0.2, 0, 0]]]);
    if (t > 1.5) { o.heldR = 'glass'; o.empty = ss(2.7, 4.3, t); } else o.glass = { pos: w(0.17, Y, D + 0.06) }; o.plush = seat(slot, yaw); o.mouth = w(0, EYE - 0.07, 0.07);
  }
  o.L = hand(L); o.R = hand(R); return o;
}
export function seat(slot, yaw) { return { pos: V(slot.to[0], slot.to[1] + 0.002, slot.to[2]), rot: [0, yaw + Math.PI, 0] }; }
