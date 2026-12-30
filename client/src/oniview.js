// The Oni's body: skeleton, walk cycle, searching, lunging.
import * as THREE from 'three';
import { GEO } from './models.js';
import { ONI_BONES } from '../../shared/rig.js';
const lerp = (a, b, t) => a + (b - a) * t, S = Math.sin, C = Math.cos;
export class OniView {
  constructor(world) {
    this.w = world; this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner); this.b = {}; const pos = {}, list = [];
    for (const [n, par, p] of ONI_BONES) { const b = new THREE.Bone(); pos[n] = p; const q = par ? pos[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (par ? this.b[par] : this.inner).add(b); this.b[n] = b; list.push(b); }
    this.rest = Object.fromEntries(Object.entries(this.b).map(([k, b]) => [k, b.position.clone()])); this.root.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), mk = (g, m) => { const o = new THREE.SkinnedMesh(GEO[g], m); o.castShadow = g !== 'oniEyes'; o.receiveShadow = true; o.frustumCulled = false; this.inner.add(o); o.updateMatrixWorld(true); o.bind(sk, new THREE.Matrix4()); return o; };
    mk('oni', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, side: THREE.DoubleSide })); mk('oniHair', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide })); this.eyeM = new THREE.MeshBasicMaterial({ vertexColors: true }); mk('oniEyes', this.eyeM);
    this.p = new THREE.Vector3(); this.tp = new THREE.Vector3(); this.yaw = 0; this.ty = 0; this.state = 'rise'; this.t = 0; this.time = 0; this.phase = 0; this.speed = 0; this.k = { hunch: 0, reach: 0, lean: 0, roar: 0 }; this.root.visible = false; this.fresh = true; this.gone = 0; this.leaving = false;
  }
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
    set('spine', -0.16 - 0.2 * k.hunch - 0.3 * k.lean + 0.015 * S(t * 1.3), -0.08 * w * S(p), 0.05 * S(t * 0.7)); set('chest', -0.14 - 0.2 * k.hunch - 0.22 * k.lean, -0.12 * w * S(p) + 0.1 * k.lean * S(t * 0.9), 0); set('neck', 0.18 + 0.16 * k.hunch + 0.1 * k.lean, 0.2 * S(t * 0.6) * (1 - k.reach * 0.6), 0); set('head', 0.12 + 0.26 * k.hunch + 0.28 * k.lean, 0.35 * S(t * 0.45) * (1 - Math.min(1, k.reach)) + tw, 0.18 * S(t * 0.37) + 0.35 * k.lean + tw);
    for (const s of ['L', 'R']) {
      const g = s === 'L' ? 1 : -1, q = s === 'L' ? p : p + Math.PI, r = Math.min(1.5, k.reach), sw = S(q); // arms hang from a T-pose: roll them down, then swing
      B['arm' + s].quaternion.setFromEuler(new THREE.Euler(0.25 * w * sw * (1 - r) + r * (1.15 + 0.12 * S(t * 3 + g)), g * (-0.15 * r), g * (1.32 - 0.2 * r + 0.03 * S(t + g)), 'XYZ')); set('fore' + s, 0, g * (-0.35 - 0.1 * w * sw - 0.35 * r), 0); set('hand' + s, 0.1 * S(t * 2 + g), 0, g * (0.12 + 0.2 * S(t * 1.1 + g * 2) - 0.45 * r));
      const l = S(q + Math.PI), knee = Math.max(0, C(q + Math.PI)) * w, base = crouch * 1.55; set('leg' + s, l * stride + base * 1.2, 0, g * -0.03); set('shin' + s, -(knee * 0.95 + base * 2.2 + 0.06), 0, 0); set('foot' + s, base * 1.0 + 0.05 - Math.max(0, -l) * 0.3 * w + knee * 0.2, 0, 0);
    }
    this.eyeM.color.setScalar(1 + 0.35 * S(t * 7) + (chase ? 0.8 : 0)); let y = this.p.y, x = this.p.x, z = this.p.z;
    if (st === 'rise') { const u = Math.min(1, this.t / 2.1), c = this.w.bathCenter, m = Math.min(1, Math.max(0, (this.t - 2.1) / 0.9)); y = lerp(-1.75, 0.12, u * u * (3 - 2 * u)) * (1 - m); x = lerp(c[0], x, m); z = lerp(c[2], z, m); }
    this.root.position.set(x, y, z); this.root.rotation.y = this.yaw; if (this.leaving) { this.gone += dt; this.inner.position.y = -this.gone * this.gone * 1.4; this.inner.rotation.y += dt * 7; if (this.gone > 1.3) { this.root.visible = false; } }
    void cam;
  }
}
