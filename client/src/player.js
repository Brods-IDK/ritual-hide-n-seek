// Moves the player. In VR this is arm-swing locomotion: hands stick to surfaces and push the body,
// following the approach published in Another Axiom's MIT-licensed GorillaLocomotion.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _c = V(), _d = V(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const HAND_R = 0.05, HEAD_R = 0.11, GRAV = 9.8, ARM = 1.15, SLIP = 0.03, UNSTICK = 0.9, JUMP = 1.12, VMAX = 6.5, VLIM = 0.35;
const LEAP = Math.sqrt(1.35), DASH = 7.5, DASH_MAX = 6, KEYS = { x: 0, z: 0 };   // keyboard players: jumps 35% higher; speed and range of a leap from a wall
const _u = V(), _w = V(), _n = V(), _m = new THREE.Matrix4();

export class Player {
  constructor(input) {
    this.in = input; this.rig = new THREE.Group(); this.seat = new THREE.Group(); /* the camera sits here; differs from rig only for giants */ this.tall = 0; this.lift = 0; this.speed = 2.7; this.jump = 3.9; this.boost = 1; this.top = 1; this.mult = 1; this.sprint = 1.5; this.cling = null; /* holding on to a wall */ this.air = null; /* since the last jump */ this.cut = ''; this.yaw = 0; this.vel = V(); this.col = null; this.frozen = false; this.pin = null;
    this.head = { pos: V(), quat: new THREE.Quaternion() };
    const hand = () => ({ pos: V(), quat: new THREE.Quaternion(), last: V(), cur: V(), first: V(), touch: false, was: false, vel: V(), raw: V(), rayPos: V(), rayQuat: new THREE.Quaternion(), onTouch: 0, vis: { pos: V(), quat: new THREE.Quaternion(), fist: false }, hold: { pos: V(), quat: new THREE.Quaternion() } });
    this.L = hand(); this.R = hand(); this.L.vis.hold = this.L.hold; this.R.vis.hold = this.R.hold; this.scale = 1; this.hist = Array.from({ length: 9 }, V); this.hi = 0; this.avg = V(); this.prev = V(); this.snapReady = true; this.turn = 'snap'; this.grounded = false; this.phase = 0; this.reach = 0; this.eye = 0.62; this.first = true;
    this.onTap = null;
  }
  /** scale: bigger body and longer reach. tall: eye height for a body that walks upright, moved with the left stick.
   *  boost and top: how much of a swing is kept on letting go, and the fastest it can get. mult (set from outside): speed effects.
   *  sprint: how much faster running is, for whoever walks with keys or a stick. */
  form({ scale = 1, tall = 0, speed = 2.7, jump = 3.9, boost = 1, top = scale > 1 ? 1.3 : 1, sprint = 1.5 } = {}) { this.sprint = sprint; this.cling = this.air = null; this.boost = boost; this.top = top; this.mult = 1; this.cut = ''; this.scale = scale; this.tall = tall; this.speed = speed; this.jump = jump; if (!tall) this.lift = 0; }
  /** head offsets that must stay clear of walls */
  get #trunk() { const k = this.scale; return this.tall ? [[0, HEAD_R + 0.02], [-0.35, 0.17], [-0.7, 0.17], [-1.05, 0.17]] : [[0, 0.15 * k], [-0.22 * k, 0.15 * k]]; }
  spawn(x, y, z, yaw) { this.yaw = yaw; this.in.look.yaw = 0; this.vel.set(0, 0, 0); this.pin = null; this.#rotate(); const k = this.scale; if (this.tall) this.lift = this.tall - this.in.head.pos.y * k; _a.copy(this.in.head.pos).multiplyScalar(k).applyAxisAngle(UP, this.yaw); this.rig.position.set(x - _a.x, y + (this.tall ? this.lift : this.in.vr ? (0.7 - this.in.head.pos.y) * k : 0), z - _a.z); this.#head(); this.reset(); }
  /** Hold the player's head at one point (hiding, cutscenes). They can still look around. */
  pinTo(p, yaw) { this.pin = { p: V().copy(p) }; this.#face(yaw); this.vel.set(0, 0, 0); this.recentre(); }
  recentre() { if (!this.pin) return; _a.copy(this.in.head.pos).multiplyScalar(this.scale).applyAxisAngle(UP, this.yaw); this.rig.position.copy(this.pin.p).sub(_a); this.#head(); this.reset(); }
  unpin() { this.pin = null; this.reset(); }
  /** turn so the player's current gaze points along yaw */
  #face(yaw) { if (this.in.vr) { const e = new THREE.Euler().setFromQuaternion(this.in.head.quat, 'YXZ'); this.yaw = yaw - e.y; } else { this.yaw = yaw; this.in.look.yaw = 0; this.in.look.pitch = 0; } this.#rotate(); }
  reset() { this.cling = this.air = null; for (const h of [this.L, this.R]) { this.#handRaw(h, h === this.L ? 'L' : 'R'); h.last.copy(h.raw); h.pos.copy(h.raw); h.was = h.touch = false; } this.hist.forEach((v) => v.set(0, 0, 0)); this.prev.copy(this.rig.position); this.first = true; }
  #rotate() { this.rig.rotation.set(0, this.yaw, 0); }
  #head() { this.head.pos.copy(this.in.head.pos).multiplyScalar(this.scale).applyAxisAngle(UP, this.yaw).add(this.rig.position); this.head.quat.setFromAxisAngle(UP, this.yaw).multiply(this.in.head.quat); }
  #handRaw(h, side) {
    const i = this.in[side]; _q.setFromAxisAngle(UP, this.yaw); h.quat.copy(_q).multiply(i.aim); h.vis.quat.copy(_q).multiply(i.quat); h.rayQuat.copy(_q).multiply(i.rayQuat); h.rayPos.copy(i.rayPos).multiplyScalar(this.scale).applyQuaternion(_q).add(this.rig.position);
    h.raw.copy(i.pos).multiplyScalar(this.scale).applyQuaternion(_q).add(this.rig.position); _c.set(0, 0, -0.045 * this.scale).applyQuaternion(h.quat); h.raw.add(_c); _c.copy(h.raw).sub(this.head.pos); const l = _c.length(), far = ARM * this.scale; if (l > far) h.raw.copy(this.head.pos).addScaledVector(_c, far / l);
  }
  /** where the hand model and anything it holds should be drawn */
  dress() {
    for (const s of ['L', 'R']) {
      const h = this[s], v = h.vis, k = this.scale; v.fist = this.in[s].grip; if (!this.in.vr) { v.pos.copy(h.pos); v.quat.copy(h.quat); h.hold.pos.copy(h.pos); h.hold.quat.copy(h.quat); continue; }
      v.pos.copy(h.pos).add(_c.set(0, 0.012 * k, 0.05 * k).applyQuaternion(v.quat)); h.hold.quat.copy(h.quat); h.hold.pos.copy(h.pos).add(_c.set(0, 0.03 * k, 0.07 * k).applyQuaternion(h.quat));
    }
  }
  update(dt) { this.#update(dt); this.dress(); this.settle(); }
  settle() { this.seat.rotation.copy(this.rig.rotation); this.seat.position.copy(this.rig.position); if (this.scale !== 1) this.seat.position.add(_c.copy(this.in.head.pos).multiplyScalar(this.scale - 1).applyAxisAngle(UP, this.yaw)); }
  #update(dt) {
    dt = Math.min(dt, 0.05);
    if (this.in.vr) this.#turnInput(dt); else { this.yaw += this.in.look.yaw; this.in.look.yaw = 0; } this.#rotate(); this.#head();
    if (this.pin || this.frozen || !this.col) { this.cling = this.air = null; if (this.pin && !this.in.vr) { this.recentre(); } for (const s of ['L', 'R']) { const h = this[s]; if (this.in.vr) { this.#handRaw(h, s); h.pos.copy(h.raw); } h.last.copy(h.pos); } if (!this.in.vr) this.#idleHands(dt, 0); return; }
    if (this.in.vr && !this.tall) this.#climb(dt); else this.#walk(dt);
    if (this.rig.position.y < -6 || !Number.isFinite(this.rig.position.x)) this.onFall?.();
  }
  #turnInput(dt) {
    const x = this.in.R.stick[0]; let d = 0; if (this.turn === 'snap') { if (Math.abs(x) > 0.7) { if (this.snapReady) { d = (-Math.sign(x) * Math.PI) / 6; this.snapReady = false; } } else if (Math.abs(x) < 0.3) this.snapReady = true; } else if (Math.abs(x) > 0.2) d = -x * dt * 2.6;
    if (!d) return; this.#head(); _a.copy(this.head.pos); this.yaw += d; this.#rotate(); this.#head(); this.rig.position.add(_a).sub(this.head.pos); this.#head(); // keep the head still
    for (const h of [this.L, this.R]) h.last.sub(this.head.pos).applyAxisAngle(UP, d).add(this.head.pos); this.vel.applyAxisAngle(UP, d); this.hist.forEach((v) => v.applyAxisAngle(UP, d)); this.prev.copy(this.rig.position);
  }
  /** sweep with a little slide along the surface. Writes the end point to out; true if something was hit. */
  #cast(from, move, r, out, slide) {
    const h = this.col.sweep(from, move, r); if (!h) { out.copy(from).add(move); return false; }
    out.copy(from).addScaledVector(move, h.t); const nx = h.n.x, ny = h.n.y, nz = h.n.z, k = 1 - h.t; _d.copy(move).multiplyScalar(k); const dn = _d.x * nx + _d.y * ny + _d.z * nz; _d.x -= nx * dn; _d.y -= ny * dn; _d.z -= nz * dn; if (!slide) _d.multiplyScalar(SLIP);
    const h2 = this.col.sweep(out, _d, r); out.addScaledVector(_d, h2 ? h2.t : 1); return true;
  }
  #climb(dt) {
    const K = this.scale, HR = HAND_R * Math.sqrt(K), HD = HEAD_R * K, L = this.L, R = this.R, move = _a.set(0, 0, 0);
    if (this.first) { this.first = false; this.hprev = this.head.pos.clone(); }
    for (const [h, s] of [[L, 'L'], [R, 'R']]) {
      this.#handRaw(h, s); if (!this.in[s].on || this.cut.includes(s)) { h.touch = h.was = false; h.first.set(0, 0, 0); h.last.copy(h.raw); continue; }
      _b.copy(h.raw).sub(h.last); _b.y -= 2 * GRAV * dt * dt; h.touch = this.#cast(h.last, _b, HR, h.cur, false);
      if (h.touch) { h.first.copy(h.was ? h.last : h.cur).sub(h.raw); this.vel.set(0, 0, 0); } else h.first.set(0, 0, 0);
    }
    const lt = L.touch || L.was, rt = R.touch || R.was; move.copy(L.first).add(R.first); if (lt && rt) move.multiplyScalar(0.5);
    // the head must not go through walls, whether pushed by hands or by leaning
    _b.copy(this.head.pos).add(move).sub(this.hprev); if (this.#cast(this.hprev, _b, HD, _c, true)) move.copy(_c).sub(this.head.pos);
    this.rig.position.add(move); this.#head();
    const both = lt && rt;
    for (const [h, s] of [[L, 'L'], [R, 'R']]) {
      if (!this.in[s].on || this.cut.includes(s)) continue; this.#handRaw(h, s); _b.copy(h.raw).sub(h.last); const hit = this.#cast(h.last, _b, HR, h.cur, !both); h.vel.copy(h.cur).sub(h.last).divideScalar(dt); h.last.copy(h.cur); if (hit) h.touch = true;
    }
    // remember recent speed so letting go carries momentum
    const v = this.hist[this.hi]; this.avg.copy(this.rig.position).sub(this.prev).divideScalar(dt); v.copy(this.avg); this.hi = (this.hi + 1) % this.hist.length; this.prev.copy(this.rig.position);
    if (L.touch || R.touch) { _b.set(0, 0, 0); for (const q of this.hist) _b.add(q); _b.divideScalar(this.hist.length); const l = _b.length(); if (l > VLIM) { const up = _b.y * JUMP * Math.min(1.15, this.boost < 1 ? 1 : this.boost); _b.multiplyScalar(JUMP * this.boost * this.mult); if (_b.y > 0) _b.y = up; const top = VMAX * this.top * this.mult; if (_b.length() > top) _b.setLength(top); this.vel.copy(_b); } }
    for (const [h, s] of [[L, 'L'], [R, 'R']]) {
      if (h.touch && h.raw.distanceTo(h.last) > UNSTICK * K) { h.last.copy(h.raw); h.touch = false; }
      if (h.touch && !h.was) { this.in.haptic(s, 0.25, 22); this.onTap?.(s, h.last); } h.was = h.touch; h.pos.copy(h.last);
    }
    this.#body(dt, !(L.touch || R.touch)); this.hprev.copy(this.head.pos);
  }
  /** move the rig, but never let the head pass through anything */
  #shift(d) { const m = d.clone(), h = this.col.sweep(this.head.pos, m, HEAD_R * 0.8 * this.scale); this.rig.position.addScaledVector(m, h ? h.t : 1); this.#head(); }
  /** gravity and body collision */
  #body(dt, free) {
    if (free) this.vel.y -= GRAV * dt; const steps = Math.max(1, Math.ceil((this.vel.length() * dt) / 0.08)); this.grounded = false; const before = _d.copy(this.rig.position).clone();
    for (let s = 0; s < steps; s++) {
      if (free) this.rig.position.addScaledVector(this.vel, dt / steps); this.#head();
      for (const [ey, er] of [[0, HEAD_R], [-0.24, 0.14], [-0.44, 0.13]]) { const dy = ey * this.scale, r = er * this.scale;
        _b.copy(this.head.pos); const o = _c.copy(_b); o.y += dy;
        // find the body by sweeping down from the head, so it can never start out on the far side of a floor
        if (dy) { const h = this.col.sweep(_b, { x: 0, y: dy, z: 0 }, HEAD_R * this.scale); _b.y += dy * (h ? h.t : 1); if (h) { this.grounded = true; if (this.vel.y < 0) this.vel.y = 0; } } if (this.col.resolve(_b, r, (n) => { const d = this.vel.x * n.x + this.vel.y * n.y + this.vel.z * n.z; if (d < 0) { this.vel.x -= n.x * d; this.vel.y -= n.y * d; this.vel.z -= n.z * d; } if (n.y > 0.6) { this.grounded = true; const f = Math.exp(-dt * 7); this.vel.x *= f; this.vel.z *= f; } }) || _b.y > o.y + 1e-5) this.#shift(_b.sub(o)); }
    }
    // carry the hands' resting points with the body so they do not drag behind
    before.subVectors(this.rig.position, before); for (const h of [this.L, this.R]) if (!h.touch) { h.last.add(before); this.col.resolve(h.last, HAND_R * Math.sqrt(this.scale)); h.pos.copy(h.last); } this.prev.copy(this.rig.position);
  }
  #walk(dt) {
    const k = this.in.keys, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), vr = this.in.vr, run = vr ? Math.hypot(...this.in.L.stick) > 0.92 : k.has('ShiftLeft') || k.has('ShiftRight'), sp = this.speed * this.mult * (run ? this.sprint : 1), big = this.scale > 1 || this.tall;
    const space = !vr && (k.has('Space') || !!this.in.pressed?.has('Space')), tap = space && (!this.spaceWas || !!this.in.pressed?.has('Space')), back = f < 0 && !this.backWas; this.spaceWas = space; this.backWas = f < 0;
    _a.set(s, 0, -f); if (_a.lengthSq()) _a.normalize().multiplyScalar(sp).applyAxisAngle(UP, this.yaw);
    if (this.in.vr) { const [x, y] = this.in.L.stick, l = Math.hypot(x, y); _a.set(0, 0, -1).applyQuaternion(this.head.quat).setY(0).normalize(); _b.set(-_a.z, 0, _a.x); _a.multiplyScalar(-y).addScaledVector(_b, x); if (l < 0.18) _a.set(0, 0, 0); else _a.multiplyScalar(sp * Math.min(1, 1 / l)); } if (this.cling) return this.#hang(dt, tap, back); const A = this.air; if (A) A.t += dt; KEYS.x = _a.x; KEYS.z = _a.z;
    const g = A?.leap ? (A.t > 0.25 && _a.lengthSq() ? 1 - Math.exp(-dt * 1.2) : 0) : 1 - Math.exp(-dt * 10); this.vel.x += (_a.x - this.vel.x) * g; this.vel.z += (_a.z - this.vel.z) * g; this.vel.y -= GRAV * dt;
    if (this.grounded && (space || (vr && this.in.R.aDown))) { this.vel.y = this.jump * (vr ? 1 : LEAP); this.grounded = false; this.air = vr ? null : { t: 0 }; }
    const p = this.rig.position; p.x += this.vel.x * dt; p.z += this.vel.z * dt; this.#head();
    let wall = false; for (const [dy, r] of this.#trunk) { _b.copy(this.head.pos); _b.y += dy; _c.copy(_b); if (this.col.resolve(_b, r, (n) => { const d = this.vel.x * n.x + this.vel.z * n.z; if (d < 0) { this.vel.x -= n.x * d; this.vel.z -= n.z * d; } if (n.y < -0.5 && this.vel.y > 0) this.vel.y = 0; if (Math.abs(n.y) < 0.3) { wall = true; _n.set(n.x, 0, n.z).normalize(); } })) { p.x += _b.x - _c.x; p.z += _b.z - _c.z; p.y += Math.min(0, _b.y - _c.y); this.#head(); } }
    if (this.air && !vr && this.#grab(wall)) return this.#idleHands(dt, 0);
    p.y -= this.lift; const fl = this.col.floor(this.head.pos.x, p.y + (big ? 0.42 : 0.27), this.head.pos.z, 12); p.y += this.vel.y * dt; if (p.y <= fl + 0.002) { if (p.y < fl - 0.02) p.y += (fl - p.y) * Math.min(1, dt * 14); else p.y = fl; if (this.vel.y < 0) this.vel.y = 0; this.grounded = true; } else this.grounded = p.y - fl < 0.03 && this.vel.y < 0.5; if (this.grounded) this.air = null;
    p.y += this.lift; this.#head(); if (this.in.vr) { for (const [h, s] of [[this.L, 'L'], [this.R, 'R']]) { this.#handRaw(h, s); h.vel.copy(h.raw).sub(h.last).divideScalar(dt); h.pos.copy(h.raw); h.last.copy(h.raw); h.touch = h.was = false; } this.hprev = this.head.pos.clone(); return; }
    this.#idleHands(dt, Math.hypot(this.vel.x, this.vel.z));
  }
  /** is there a wall behind normal n at height y? Returns how far away it is, or 0 */
  #wall(n, y, far = 0.3) { const l = far * this.scale; _w.set(this.head.pos.x, y, this.head.pos.z); const h = this.col.sweep(_w, { x: -n.x * l, y: 0, z: -n.z * l }, 0.03); return h && Math.abs(h.n.y) < 0.3 ? Math.max(0.05, h.t * l + 0.03) : 0; }
  /** in the air and against a wall: hold on to it. Not when the jump is still going up, and not to things one is about to land on */
  #grab(touch) {
    const A = this.air, v = this.vel, n = touch ? _n : A.hop; if (!n) return false; const y = this.head.pos.y, same = A.n && n.x * A.n.x + n.z * A.n.z > 0.7, into = KEYS.x * n.x + KEYS.z * n.z < -0.35 * Math.hypot(KEYS.x, KEYS.z) - 0.01;
    if (A.leap && !same) { if (A.t < 0.08) return false; } else if (!(into || A.hop) || v.y > (same ? 0.5 : 1.5) || !this.#wall(n, y + Math.max(0, v.y) ** 2 / (2 * GRAV))) return false;
    const d = this.#wall(n, y), q = d && _w.set(this.head.pos.x - n.x * (d + 0.03), y, this.head.pos.z - n.z * (d + 0.03)); if (!d || this.col.boxes.some((b) => b.tag === 'bound' && q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1 && q.z >= b.z0 && q.z <= b.z1)) { A.leap = false; A.hop = null; return false; }
    this.cling = { n: n.clone(), d }; this.air = null; this.grounded = false; v.set(0, 0, 0); for (const s of ['L', 'R']) this.onTap?.(s, q); return true;
  }
  /** on a wall: look round freely, jump to where you look, or let go */
  #hang(dt, jump, back) {
    const { n } = this.cling, v = this.vel; v.set(0, 0, 0); this.grounded = false; this.#head(); if (!this.#wall(n, this.head.pos.y, 0.4)) { this.cling = null; this.air = { t: 0, n }; } else if (back) { this.cling = null; v.copy(n); this.air = null; }
    else if (jump) {
      const u = _u.set(0, 0, -1).applyQuaternion(this.head.quat), out = u.dot(n); this.cling = null; this.onTap?.('R', this.head.pos);
      if (out > 0.05) { const far = this.col.ray(this.head.pos, u, DASH_MAX), D = Math.max(0.6, Math.min(DASH_MAX, far - 0.12 * this.scale)), t = Math.max(0.2, D / DASH); v.copy(u).multiplyScalar(D / t); v.y += (GRAV * t) / 2; this.air = { t: 0, n, leap: true }; }   // an arc that ends at the point they look at
      else if (u.y < -0.6) this.air = null; else { v.copy(u).addScaledVector(n, -out).multiplyScalar(3.5); v.y = 3.6 + 2 * u.y; this.air = { t: 0, n, hop: n }; }   // looking at the wall itself: climb along it
    } this.#idleHands(dt, 0);
  }
  /** a movement of the right hand on a desktop: 'swing', 'use' (to the mouth), 'nail' or 'kick' (recoil) */
  play(k, d) { this.anim = { k, d, t: 0 }; }
  /** Desktop players still have arms: they knuckle-walk, and the right hand rises to hold or point. */
  #idleHands(dt, speed) {
    const o = this.phase; this.phase += dt * (2 + speed * 3.4) * (speed > 0.2 ? 1 : 0); if (this.grounded && speed > 0.4 && Math.floor(o / Math.PI) !== Math.floor(this.phase / Math.PI)) { const s = Math.floor(this.phase / Math.PI) % 2 ? 'L' : 'R'; this.onTap?.(s, _d.copy(this[s].pos).setY(this.rig.position.y)); }
    this.reach += ((this.wantReach ? 1 : 0) - this.reach) * Math.min(1, dt * 9); const e = this.in.look.pitch;
    for (const [h, s] of [[this.L, -1], [this.R, 1]]) {
      const w = Math.min(1, speed / 2), c = this.phase + (s > 0 ? Math.PI : 0); _a.set(s * 0.2, -0.57 + 0.12 * w * Math.max(0, Math.sin(c)), -0.16 - 0.17 * w * Math.cos(c)); _b.set(s * 0.17, -0.17, -0.42).applyAxisAngle(_c.set(1, 0, 0), e); const r = s > 0 ? this.reach : this.reachL || 0, A = s > 0 ? this.anim : null; let tip = 0; if (A) { A.t += dt; const u = Math.min(1, A.t / A.d), a = Math.sin(u * Math.PI); if (u >= 1) this.anim = null; if (A.k === 'swing') { const w = u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7, q = u < 0.3 ? 0 : Math.sin(((u - 0.3) / 0.7) * Math.PI); _b.y += 0.13 * w - 0.05 * q; _b.x += 0.05 * w - 0.13 * q; _b.z -= 0.13 * q; tip = 1.15 * w - 1.15 * q; } else if (A.k === 'use') { _b.lerp(_d.set(0.02, -0.1, -0.21), a); tip = 0.5 * a; } else if (A.k === 'nail') { _b.z -= 0.1 * Math.abs(Math.sin(u * 9.4)); tip = 0.4 * Math.sin(u * 9.4); } else { _b.z += 0.07 * a; _b.y += 0.02 * a; tip = 0.35 * a; } } _a.lerp(_b, r).multiplyScalar(this.tall ? 1.25 : this.scale);
      _q.setFromAxisAngle(UP, this.yaw); h.pos.copy(_a).applyQuaternion(_q).add(this.head.pos); h.quat.setFromEuler(new THREE.Euler(-0.25 + r * (e + 0.35 + tip) - (this.level && s > 0 ? r * 0.1 : 0), 0, s * -0.15 * (1 - r))).premultiply(_q); if (this.cling && (s < 0 || r < 0.5)) { const { n, d } = this.cling, k = this.scale; _a.set(n.z, 0, -n.x).multiplyScalar(s * 0.17 * k).addScaledVector(n, 0.02 - d).add(this.head.pos); _a.y -= (s < 0 ? 0.1 : 0.2) * k; h.pos.copy(_a); h.quat.setFromRotationMatrix(_m.makeBasis(_c.crossVectors(n, _d.set(0, -1, 0)), n, _d)); } h.last.copy(h.pos); h.raw.copy(h.pos); h.rayPos.copy(this.head.pos); h.rayQuat.copy(this.head.quat);
    }
  }
}
