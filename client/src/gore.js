// Blood and bodies. Everything here is only for show: the server never hears about it.
import * as THREE from 'three';
import { GEO } from './models.js';
import { Avatar } from './avatar.js';
import { Drops } from './fx.js';
import { stump, makeArm } from './flesh.js';
import { MONKEY as M } from '../../shared/rig.js';
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), _a = V(), _b = V(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), R = Math.random, r1 = () => R() * 2 - 1;
let tex = null; // three splashes and one puddle, painted once
function textures() {
  return (tex ||= [0, 1, 2, 3].map((n) => {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); let s = n * 91 + 7; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }, dot = (px, py, q) => { x.beginPath(); x.arc(px, py, q, 0, 7); x.fill(); }; x.fillStyle = '#fff';
    if (n === 3) { for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = r() * 62; dot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 26 + r() * 24); } }
    else { for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 26; dot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 9 + r() * 16); } for (let i = 0; i < 22; i++) { const a = r() * 6.3, L = 34 + r() * 82, w = 1.5 + r() * 5; for (let k = 0; k < 14; k++) { const q = k / 13; dot(128 + Math.cos(a) * L * q, 128 + Math.sin(a) * L * q, w * (1 - 0.75 * q) + (k === 13 ? 1 + r() * 5 : 0)); } } for (let i = 0; i < 40; i++) { const a = r() * 6.3, d = 40 + r() * 82; dot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 0.8 + r() * r() * 5); } }
    const d = x.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) { const o = i * 4, a = d.data[o + 3], k = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin((i % S) * 0.11) * Math.cos(((i / S) | 0) * 0.09)); d.data[o] = 88 * k; d.data[o + 1] = 3 * k; d.data[o + 2] = 4 * k; d.data[o + 3] = Math.min(245, a * 1.2); } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }));
}
const HEAVY = 96, MARKS = 150;
export class Gore {
  constructor(game, group, col) {
    this.g = game; this.group = new THREE.Group(); group.add(this.group); this.col = col; this.mist = new Drops(this.group, 420, 0x9c0a0a, 0.016); this.mist.o.material.opacity = 0.9; this.spurts = []; this.parts = []; this.bodies = new Map(); this.pools = []; this.i = 0;
    const T = textures(), mat = (t) => new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.14, envMapIntensity: 1.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); this.mats = T.map(mat); const pl = this.plane = new THREE.PlaneGeometry(1, 1);
    this.marks = this.mats.slice(0, 3).map((m) => { const o = new THREE.InstancedMesh(pl, m, MARKS); o.count = 0; o.next = 0; o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 1; this.group.add(o); return o; });
    // heavy drops leave a mark where they land, lumps of flesh stay there
    this.d = Array.from({ length: HEAVY }, () => ({ p: V(), v: V(), t: 0, s: 0, lie: false })); this.di = 0; this.dm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x7a0808, roughness: 0.16 }), HEAVY); this.dm.frustumCulled = false; this.dm.castShadow = false; _m.makeScale(0, 0, 0); for (let i = 0; i < HEAVY; i++) this.dm.setMatrixAt(i, _m); this.group.add(this.dm);
  }
  floor(p) { const f = this.col.floor(p.x, p.y + 0.05, p.z, 9); return Number.isFinite(f) ? f : null; }
  mark(p, n, size) { if (this.water?.(p)) return; const o = this.marks[(R() * 3) | 0], i = o.next; o.next = (i + 1) % MARKS; o.count = Math.max(o.count, i + 1); _q.setFromUnitVectors(Z, n).multiply(_r.setFromAxisAngle(Z, R() * 6.3)); o.setMatrixAt(i, _m.compose(_a.copy(p).addScaledVector(n, 0.004 + 0.003 * R()), _q, _s.set(size, size * (0.75 + 0.5 * R()), 1))); o.instanceMatrix.needsUpdate = true; }
  pool(p, size = 0.9) { const f = this.floor(p); if (f === null) return; const m = new THREE.Mesh(this.plane, this.mats[3]); m.rotation.set(-Math.PI / 2, 0, R() * 6.3); m.position.set(p.x, f + 0.006 + 0.0015 * (this.pools.length % 5), p.z); m.scale.setScalar(0.05); m.receiveShadow = true; m.renderOrder = 1; this.group.add(m); this.pools.push({ m, t: 0, size }); }
  drop(p, v, s) { const d = this.d[(this.di = (this.di + 1) % HEAVY)]; d.p.copy(p); d.v.copy(v); d.t = 2.4; d.s = s; d.lie = false; this.live = true; }
  /** blood flying off in a direction */
  burst(p, dir = UP, n = 14, speed = 2.2, lumps = 0) { this.mist.burst(p, dir, n * 5, 0.85, speed); for (let i = 0; i < n + lumps; i++) this.drop(p, _b.set(dir.x + r1() * 0.9, dir.y + r1() * 0.7, dir.z + r1() * 0.9).multiplyScalar(speed * (0.5 + 0.8 * R())), i < n ? 0.005 + 0.007 * R() : 0.014 + 0.014 * R()); }
  /** keeps bleeding with the heartbeat. from() returns {p, d} or null when it is over */
  spurt(from, secs, k = 1) { this.spurts.push({ from, t: 0, secs, k, a: 0 }); }
  /** something torn off, carried in the Oni's fist for a moment and then thrown away */
  part(o, at, hand, r, keep = 1.5) { this.group.add(o); o.position.copy(at); this.parts.push({ o, t: 0, hand, r, keep, v: V(), arm: r < 0.08 }); }
  head(av, at, quat, hand, keep) { const h = new THREE.Group(); for (const k of ['head', 'eyes', 'jaw']) { const o = new THREE.Mesh(GEO[k], k === 'eyes' ? av.eyesM : av.fur); o.castShadow = true; if (k === 'jaw') { o.rotation.x = -0.2; o.position.y = -0.004; } h.add(o); } const s = stump(0.058, 'neck'); s.rotation.x = Math.PI; s.position.set(M.neck[0], M.neck[1] + 0.02, M.neck[2]); h.add(s); h.quaternion.copy(quat); this.part(h, at, hand, 0.09, keep); }
  arm(av, s, at, hand, keep) { const o = makeArm(s, av.fur); o.quaternion.setFromAxisAngle(UP, av.yaw); this.part(o, at, hand, 0.05, keep); }
  /** what is left of somebody. lost: '' | 'head', cut: which arms are gone already */
  body(id, info, at, yaw, { lost = 'head', cut = '' } = {}) {
    this.bodies.get(id)?.av.dispose(); const av = new Avatar(info), f = this.floor(at) ?? at.y - 0.6; av.tag.visible = false; av.waist.plush = av.waist.tv = false; av.setCut(cut); this.group.add(av.root); let neck = null; if (lost === 'head') { av.head.visible = false; if (!av.neckWear) av.wear.visible = false; neck = stump(0.06, 'neck'); neck.position.set(M.neck[0], M.neck[1] - 0.012, M.neck[2]); av.frame.add(neck); }
    const b = { av, f, y: Math.max(f, at.y - 0.62), vy: 0, x: at.x, z: at.z, yaw, a: 0.02, w: 0.5, t: 0, still: false, neck, cut }; this.bodies.set(id, b); av.detail(true); av.root.visible = true; this.#lay(b, 0.016);
    const src = V(); if (lost === 'head') this.spurt(() => ({ p: neck.getWorldPosition(src), d: _b.set(0, 1, 0).applyQuaternion(neck.getWorldQuaternion(_q)) }), 3.6, 1.2); else this.spurt(() => ({ p: av.bones.armL.getWorldPosition(src), d: UP }), 2.6, 1); setTimeout(() => { if (this.dead) return; av.root.updateMatrixWorld(true); this.pool(V().setFromMatrixPosition((neck || av.bones.chest).matrixWorld), 1.15); }, 900);
  }
  #lay(b, dt) {
    b.t += dt; const { av } = b; b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y <= b.f) { b.y = b.f; b.vy = 0; } b.w += (b.y > b.f + 0.05 ? 0.4 : 7.5 * Math.sin(b.a + 0.16)) * dt; b.a += b.w * dt; const E = 1.5; if (b.a > E) { b.a = E; if (b.w > 1.2) { b.w *= -0.22; if (!b.hit) { b.hit = true; const p = V(0, 0.45, 0).applyQuaternion(av.root.quaternion).add(av.root.position); this.g.sound.play('thud', p); this.burst(p, UP, 6, 1.1); } } else b.w = 0; }
    const k = Math.min(1, b.a / E), j = Math.exp(-b.t * 1.6) * Math.sin(b.t * 31), h = (s) => ({ pos: V(s * (0.2 + 0.24 * k), 0.1 + 0.33 * k + 0.05 * j * s, -0.16 + 0.22 * k), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3 * k, -s * 1.1 * k, s * 0.7 * k)) }); av.pose(V(0, 0.62, 0), _q.identity().clone(), h(-1), h(1), 0); av.bones.legL.rotation.x = 0.55 * Math.sin(k * Math.PI) + 0.12 + 0.06 * j; av.bones.legR.rotation.x = 0.8 * Math.sin(k * Math.PI) + 0.3 * k - 0.08 * j; av.jaw.rotation.x = -0.24; av.eyes.scale.y = 1;
    av.root.quaternion.setFromAxisAngle(UP, b.yaw).multiply(_r.setFromAxisAngle(X, b.a)); av.root.position.set(b.x, b.y + 0.11 * Math.sin(b.a), b.z); if (b.t > 4) { b.still = true; av.detail(false); }
  }
  /** HAND(side): the Oni's fist, or null when there is nobody to hold things */
  update(dt, HAND) {
    this.mist.update(dt);
    if (this.live) {
      this.live = false; this.d.forEach((d, i) => {
        if (d.t <= 0 || d.lie) return; this.live = true; d.t -= dt; d.v.y -= 9.8 * dt; const mv = _a.copy(d.v).multiplyScalar(dt), h = this.col.sweep(d.p, mv, 0.004); let k = d.s;
        if (h) { d.p.addScaledVector(mv, h.t); _b.set(h.n.x, h.n.y, h.n.z); if (d.s > 0.013) { d.lie = true; this.mark(d.p, _b, 0.12 + 0.1 * R()); } else { this.mark(d.p, _b, Math.min(0.42, 0.07 + 0.035 * d.v.length() + 0.1 * R())); d.t = 0; k = 0; } } else d.p.add(mv); if (d.t <= 0) k = 0;
        const sp = Math.min(3, 1 + d.v.length() * 0.28); if (d.lie) { _q.identity(); _s.set(k, k * 0.55, k * 0.8); } else { _q.setFromUnitVectors(Z, _b.copy(d.v).normalize()); _s.set(k, k, k * sp); } this.dm.setMatrixAt(i, _m.compose(d.p, _q, _s));
      }); this.dm.instanceMatrix.needsUpdate = true;
    }
    for (const s of this.spurts) { s.t += dt; const beat = Math.max(0, Math.sin(s.t * 8.5)) ** 2, left = 1 - s.t / s.secs; s.a += dt * (4 + 46 * beat) * s.k * Math.max(0.15, left); if (s.a > 1) { const f = s.from(); if (!f) { s.t = 1e9; continue; } const p = f.p.clone(), d = f.d.clone(); while (s.a > 1) { s.a--; const v = _b.copy(d).multiplyScalar((0.7 + 1.9 * beat) * (0.35 + 0.65 * left) * s.k).add(_s.set(r1() * 0.35, r1() * 0.25, r1() * 0.35)); this.drop(p, v, 0.005 + 0.006 * R()); this.mist.burst(p, v.normalize(), 3, 0.3, 1.5 * left + 0.4); } } } this.spurts = this.spurts.filter((s) => s.t < s.secs);
    for (const p of this.pools) if (p.t < 9) { p.t += dt; const k = 1 - Math.exp(-p.t * 0.45); p.m.scale.set(p.size * k + 0.05, p.size * k * 0.86 + 0.05, 1); }
    for (const b of this.bodies.values()) if (!b.still) this.#lay(b, Math.min(dt, 0.04)); this.#parts(dt, HAND);
  }
  #parts(dt, HAND) {
    for (const b of this.parts) {
      if (b.still) continue; b.t += dt; const o = b.o, h = b.t < b.keep && HAND?.(b.hand);
      if (h) { const w = _a.set(0, b.arm ? -0.02 : 0.02, b.arm ? -0.1 : -0.16).applyQuaternion(h.quat).add(h.pos); b.v.copy(w).sub(o.position).divideScalar(Math.max(dt, 0.01)).clampLength(0, 3.2); o.position.lerp(w, 1 - Math.exp(-dt * 16)); o.quaternion.slerp(_q.copy(h.quat).multiply(b.arm ? HOLD : TILT), 1 - Math.exp(-dt * 9)); b.dr = (b.dr || 0) + dt; if (b.dr > 0.07) { b.dr = 0; this.drop(o.position, _b.set(r1() * 0.2, -0.2, r1() * 0.2), 0.007); } continue; }
      if (!b.free) { b.free = true; b.v.y += 1; } b.v.y -= 9.8 * dt; const mv = _a.copy(b.v).multiplyScalar(dt), hit = this.col.sweep(o.position, mv, b.r);
      if (hit) { o.position.addScaledVector(mv, hit.t); const d = b.v.x * hit.n.x + b.v.y * hit.n.y + b.v.z * hit.n.z; if (d < -0.7) { this.g.sound.play('thud', o.position); this.mark(_b.copy(o.position).addScaledVector(hit.n, -b.r), _s.copy(hit.n).clone(), 0.3); } b.v.x -= hit.n.x * d * 1.35; b.v.y -= hit.n.y * d * 1.35; b.v.z -= hit.n.z * d * 1.35; b.v.multiplyScalar(0.78); if (b.v.length() < 0.25 && hit.n.y > 0.5) { b.rest = (b.rest || 0) + 1; if (b.rest > 3) { b.still = true; this.pool(o.position, 0.42); } } } else o.position.add(mv);
      if (b.arm && hit) { const x = _b.set(1, 0, 0).applyQuaternion(o.quaternion).setY(0); if (x.lengthSq() > 1e-3) o.quaternion.slerp(_q.setFromUnitVectors(X, x.normalize()), 0.35); } else o.rotateOnAxis(b.arm ? Z : X, b.v.length() * dt * (b.arm ? 2.2 : 5)); if (b.t > 14) b.still = true;
    }
  }
  dispose() { this.dead = true; for (const b of this.bodies.values()) b.av.dispose(); this.group.removeFromParent(); this.mats.forEach((m) => m.dispose()); this.plane.dispose(); this.dm.geometry.dispose(); this.dm.material.dispose(); }
}
const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, Math.PI, 0.25)), HOLD = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.3, -0.9));
