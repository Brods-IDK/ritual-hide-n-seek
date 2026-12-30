// Be The Oni, as each player sees it: the red beam, playing as the Oni, being hunted by another player, and both endings.
import * as THREE from 'three';
import { MatchView } from './matchview.js';
import { OniView } from './oniview.js';
import { oniCut, cuesOni, cuesLost, CUES2, SAY, SWAP } from './cut.js';
import { Drops, RedBeam } from './fx.js';
import { GEO } from './models.js';
import { seeThrough } from './materials.js';
import { roomAt } from '../../shared/world.js';
import { ONI, HIDE_REACH } from '../../shared/config.js';
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), _a = V(), _b = V(), _c = V(), _q = Q(), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), frame = () => ({ pos: V(), quat: Q() });
const LIST_HIDER = ['Take the plush from your waist', 'Go to the bathroom', 'Put the plush in the bath water', 'Stab it. One plush takes its owner!', 'Put your box TV down in a room', 'Hide in the same room as your TV', 'Stay hidden from the Oni for 2:30', 'Return to the bathroom. Salt water!'], LIST_ONI = ['Wait inside your plush', 'Search hiding places, or touch anyone outside'];

export class OniMatchView extends MatchView {
  constructor(game, place, m) {
    super(game, place, m); this.cues = { cut1: cuesOni(this.go), cut2: CUES2 }; this.swapAt = this.go ? 1e9 : SWAP + 4; this.endAt = 11.3; this.beam = new RedBeam(this.group); this.red = new Drops(this.group, 260, 0xff2418, 0.02); this.cool = 0; this.every = 25; this.bodies = new Map(); this.H = frame(); this.HL = frame(); this.HR = frame(); this.wake = 9; this.look2 = null; this.pull = 0;
  }
  _start(k) { const P = this.g.player; if (this.go) { const s = this.baths[k].stand, c = this.w.bathCenter; P.spawn(s[0], 0, s[2], Math.atan2(-(c[0] - s[0]), -(c[2] - s[2]))); } else { const s = this.w.starts[k] || this.w.starts[0]; P.spawn(s[0], 0, s[1], this.w.def.spawn.yaw); } }
  _cut(ph, t, p) { return oniCut(ph, t, this.baths[p.slot], this.counters[p.slot], { go: this.go, oni: p.oni }); }
  get oniP() { return this.pl.get(this.victim); }
  /** I am the Oni, in the plush or out of it */
  get asOni() { const p = this.me(); return !!p.oni && (['prep', 'head', 'hunt', 'lost', 'over'].includes(this.phase) || (this.phase === 'cut1' && this.t > 8.8)); }
  /** this player's macaque is not in the world right now */
  bodyless(id) { const p = this.pl.get(id); return !!p?.oni && (['prep', 'head', 'hunt', 'lost', 'over'].includes(this.phase) || (this.phase === 'cut1' && this.t > 8.8)); }
  sync(m) {
    this.victim = m.victim; this.every = m.every; this.cool = m.cool; this.win = m.win; const was = this.me().held; super.sync(m); const g = this.g, me = this.me();
    if (!!me.held !== !!was) { if (me.held) { g.dropAll(); g.sound.play('seize'); g.sound.play('gasp'); g.input.haptic('L', 1, 200); g.input.haptic('R', 1, 200); const c = this.#clutched(me); g.player.pinTo(c.head, c.yaw); } else if (!me.caught) this.#setDown(); }
    if (this.grab && this.pl.get(this.grab.id)?.held === null && this.grab.sure) this.grab = null; else if (this.grab && this.pl.get(this.grab.id)?.held) this.grab.sure = true;
  }
  #setDown() { const P = this.g.player, q = P.head.pos.clone(); this.place.col.resolve(q, 0.2); const f = this.place.col.floor(q.x, q.y + 0.2, q.z, 9), y = P.yaw; P.unpin(); P.spawn(q.x, Number.isFinite(f) ? f : 0, q.z, y); }
  _enter(ph) {
    const g = this.g, S = g.sound, oni = this.me().oni; if (ph === 'hunt') { this.t = 0; this.t0 = performance.now() / 1000; this.#wake(oni); return; }
    if (ph === 'cut2') this.cues.cut2 = this.win === 'hiders' ? cuesLost : CUES2; if (ph === 'return') this.#human(oni); super._enter(ph);
    if (ph === 'prep' && oni) g.toast('You are the Oni. Wait for them to hide.', 5, '#ff5a4d'); if (ph === 'prep' && !oni) g.toast(`${g.nameOf(this.victim)} is the Oni! You have one minute.`, 5, '#ffe14d');
    if (ph === 'head') { if (oni) { this.#inside(); g.toast('You are the Oni.', 4, '#ff5a4d'); } else { g.player.unpin(); g.input.look.pitch *= 0.3; g.toast(`${g.nameOf(this.victim)} is the Oni! RUN!`, 4, '#ff5a4d'); S.play('bell'); } }
    if (ph === 'return') g.toast(oni ? 'Time is up. You lost. Go back to the bathroom.' : 'Time is up. The hiders win! Back to the bathroom!', 5, oni ? '#ffb0a8' : '#74ff9a');
    if (ph === 'lost' || ph === 'over') { this.pull = 0; this.grab = null; g.toast(this.win === 'oni' ? (oni ? 'You got all of them.' : 'The Oni got everyone.') : oni ? 'Time is up. The hiders win.' : 'Time is up. The hiders win!', 6, (this.win === 'oni') === oni ? '#74ff9a' : '#ffb0a8'); if (this.win !== 'oni') { S.play('bell'); this.#human(oni, true); } }
  }
  _free() { if (this.me().oni) this.#inside(); else super._free(); }
  /** the Oni waits in its own plush and looks out through the stitches */
  #inside() { const g = this.g, b = this.baths[this.me().slot], c = V(...(b.rest || b.water)); c.y += this.go ? 0.42 : 0.36; const yaw = Math.atan2(-(b.stand[0] - c.x), -(b.stand[2] - c.z)); g.input.look.pitch = 0; g.player.pinTo(c, yaw); g.hud.hide('round', c, yaw, this.group); this.inside = true; g.hud.tint(); g.hud.fade = 1; g.hud.fadeIn(1.2); g.atmos('plush', this.w); }
  #wake(mine) {
    const g = this.g, S = g.sound, c = V(...this.w.bathCenter); this.holder = new THREE.Group(); this.group.add(this.holder); this.oni = new OniView(this.w, { look: this.#cos(this.victim)?.oni, legless: this.go, scale: this.go ? 1.5 : 0.95, self: mine }); this.holder.add(this.oni.root); this.wake = 0; this.oni.onStep = (p) => S.play('step', p); this.ripple = 1; this.drops.burst(c.clone().setY(0.4), UP, 60, 0.7, 2.6); this.red.burst(c.clone().setY(0.5), UP, 60, 0.7, 2.2); S.play('splash', c); S.play('rise', c); S.play('growl', c.setY(1.4));
    if (mine) { const o = this.w.oniSpawn, b = this.w.bathCenter; g.hud.hide(null); this.inside = false; g.player.unpin(); g.player.form(this.go ? { scale: ONI.SCALE, speed: 3.5, jump: 4.9 } : { tall: 1.56, speed: 2.35, jump: 2.6 }); g.player.spawn(o[0], 0, o[2], Math.atan2(-(o[0] - b[0]), -(o[2] - b[2]))); g.atmos('oni', this.w); g.hud.fade = 1; g.hud.fadeIn(1.2); g.input.haptic('L', 1, 400); g.input.haptic('R', 1, 400); g.toast(this.go ? 'Hunt them!' : 'Find them!', 3, '#ff5a4d'); }
    else g.toast(this.go ? 'The Oni is loose!' : 'The Oni is awake.', 4, '#ff5a4d');
  }
  #cos(id) { return id === this.g.net.id ? this.g.profile.cos : this.g.players.get(id)?.info.cos; }
  /** the Oni turns back into an ordinary player */
  #human(mine) {
    const g = this.g; if (this.oni) { const p = this.oni.p.clone(); this.red.burst(p.clone().setY(p.y + 0.9), UP, 90, 1, 1.8); g.sound.play('suck', p); this.oni.dispose(); this.holder.removeFromParent(); this.oni = null; } for (const p of this.pl.values()) p.held = null; for (const q of g.players.values()) q.av?.highlight(false);
    if (mine) { const h = g.player.head.pos.clone(), y = g.player.yaw, f = this.place.col.floor(h.x, h.y, h.z, 9); g.hud.hide(null); this.inside = false; g.player.frozen = false; g.player.unpin(); g.player.form(); g.player.spawn(h.x, Number.isFinite(f) ? f : 0, h.z, y); g.atmos('match', this.w); g.hud.fade = 1; g.hud.fadeIn(1.4); }
  }
  onClock(m) { this.left = m.left; this.cool = m.cool; this.hum = m.hum || 0; }
  grabbables() { if (this.asOni || this.me().oni && this.phase === 'cut1' || this.me().held) return []; const l = super.grabbables(); return this.go ? l.filter((q) => q.label === 'Flashlight') : l; }

  // ------------------------------------------------ hiding places: hiders climb in, the Oni looks in
  _near(me) { if (!me.oni) return this.go ? [] : super._near(me); if (this.go || this.phase !== 'hunt') return []; const P = this.g.player; return this.w.spots.filter((s) => { const b = this._bounds(s); return Math.abs(b.min.y - (P.head.pos.y - 1.5)) < 1.2 && Math.min(b.distanceToPoint(P.head.pos), b.distanceToPoint(P.L.pos), b.distanceToPoint(P.R.pos)) < HIDE_REACH - 0.6; }); }
  _tone(id, me, taken) { return me.oni ? (this.cool > 0 ? '#5a3038' : '#ff4a30') : super._tone(id, me, taken); }
  hideInput(side, ray, trig) {
    if (!this.asOni) return this.go ? false : super.hideInput(side, ray, trig); if (this.phase !== 'hunt') return false; const g = this.g;
    if (this.go) { if (g.input.vr || !this.target) return false; if (trig) { g.act('rip', { id: this.target }); this.reachT = 0.9; } return `Click: rip off ${g.nameOf(this.target)}'s head`; }
    const b = this._aimed(ray); if (!b || this.looking) return false; g.hideBeam[side].show(g.player[side].pos, b.p, this.cool > 0 ? 0x6a3038 : 0xff3020); this.aimed = b.s; if (trig) { if (this.cool > 0) { g.toast(`You can search again in ${Math.ceil(this.cool)} s.`, 1.6, '#ffb0a8'); g.sound.play('deny'); } else g.act('check', { spot: b.s.id }); } return this.cool > 0 ? `Next search in ${Math.ceil(this.cool)} s` : 'Click: search here';
  }
  onCheck(m) { const s = this.w.spots[m.spot], g = this.g, at = V(...s.aim); this.looking = { s, t: 0 }; g.sound.play('creak', at); g.sound.play('growl', at); if (m.by === g.net.id) { g.player.frozen = true; g.input.haptic('R', 0.7, 200); } if (this.hiding === m.spot) { g.input.haptic('L', 1, 900); g.input.haptic('R', 1, 900); } }
  onEmpty(m) { this.#lookDone(); if (this.me().oni) this.g.toast('Nobody here.', 2.2, '#ffb0a8'); this.g.sound.play('drop', V(...this.w.spots[m.spot].aim)); }
  #lookDone() { this.looking = null; if (this.me().oni) this.g.player.frozen = false; }

  // ------------------------------------------------ being caught
  caught(m) {
    const g = this.g, p = this.pl.get(m.id); if (!p) return; const mine = m.id === g.net.id; this.#lookDone(); this.pull = 0; if (this.grab?.id === m.id) this.grab = null; const n = this.pl.size - 1 - [...this.pl.values()].filter((q) => q.caught && q.id !== m.id).length - 1, left = n > 0 ? `${n} left.` : 'That was the last one.';
    if (m.how === 'rip') {
      const src = mine ? g.player.head.pos.clone() : g.players.get(m.id)?.h.hp.clone() || V(); this.#behead(m, src, mine); g.sound.play('rip', src); this.red.burst(src, UP, 110, 0.9, 2.1); this.reachT = Math.max(this.reachT || 0, 0.9);
      if (this.me().oni) { g.input.haptic('L', 1, 260); g.input.haptic('R', 1, 260); }
    }
    if (mine) { p.held = null; super.caught(m); if (m.how === 'rip') { this.kind = 'rip'; this.scare = 2.1; this.from = g.player.head.pos.clone(); g.player.pinTo(this.from, g.player.yaw); g.player.frozen = true; g.hud.tint(0x7a0000); g.hud.fade = 0.85; g.hud.fadeIn(1.6); } else { this.kind = ''; const o = this.oni; if (o) for (const s of ['L', 'R']) for (const b of ['fore', 'hand']) o.b[b + s].position.copy(o.rest[b + s]); } return; }
    p.caught = true; g.sound.play('scream', this.oni?.p); g.toast(this.me().oni ? `You got ${g.nameOf(m.id)}. ${left}` : `The Oni got ${g.nameOf(m.id)}.`, 4, this.me().oni ? '#74ff9a' : '#ff5a4d');
  }
  /** the head comes off in the Oni's hand; what is left folds up on the floor */
  #behead(m, at, mine) {
    const g = this.g, q = g.players.get(m.id), av = mine ? g.self : q?.av; if (!av) return; const head = new THREE.Group(); for (const k of ['head', 'eyes', 'jaw']) { const o = new THREE.Mesh(GEO[k], k === 'eyes' ? av.eyesM : av.fur); o.castShadow = true; head.add(o); } head.position.copy(at); head.quaternion.copy(mine ? g.player.head.quat : q.h.hq); this.group.add(head);
    const fl = this.place.col.floor(at.x, at.y, at.z, 9); this.bodies.set(m.id, { t: 0, head, at: at.clone(), yaw: av.yaw, hand: m.hand, vel: V(), fl: Number.isFinite(fl) ? fl : 0, free: false });
  }
  #bodies(dt) {
    for (const b of this.bodies.values()) {
      b.t += dt; const h = this.HAND(b.hand); if (b.t < 1.5 && this.oni) { const w = _a.set(0, 0.02, -0.16).applyQuaternion(h.quat).add(h.pos); b.vel.copy(w).sub(b.head.position).divideScalar(Math.max(dt, 0.01)).clampLength(0, 3); b.head.position.lerp(w, 1 - Math.exp(-dt * 16)); b.head.quaternion.slerp(_q.copy(h.quat).multiply(TILT), 1 - Math.exp(-dt * 9)); }
      else if (!b.still) { if (!b.free) { b.free = true; b.vel.y = 1; } b.vel.y -= 9.8 * dt; const mv = _a.copy(b.vel).multiplyScalar(dt), hit = this.place.col.sweep(b.head.position, mv, 0.09); if (hit) { b.head.position.addScaledVector(mv, hit.t); const d = b.vel.x * hit.n.x + b.vel.y * hit.n.y + b.vel.z * hit.n.z; if (d < -0.7) this.g.sound.play('tap', b.head.position); b.vel.x -= hit.n.x * d * 1.35; b.vel.y -= hit.n.y * d * 1.35; b.vel.z -= hit.n.z * d * 1.35; b.vel.multiplyScalar(0.8); if (b.vel.length() < 0.25) b.still = true; } else b.head.position.add(mv); b.head.rotateX(b.vel.length() * dt * 5); if (b.t > 9) b.still = true; }
    }
  }
  HAND(s) { return s === 'L' ? this.HL : this.HR; }
  /** pose of someone hanging from the Oni's fist */
  #clutched(p) { const h = this.HAND(p.held.hand), t = this.g.time, d = _a.copy(this.H.pos).sub(h.pos).setY(0), yaw = Math.atan2(-d.x, -d.z), at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, yaw).add(h.pos), q = (x) => Q().setFromEuler(new THREE.Euler(x, yaw, 0, 'YXZ')), j = (n) => 0.03 * Math.sin(t * 19 + n); return { head: at(j(0) * 0.4, 0.27, 0.06), yaw, L: { pos: at(-0.12 + j(1), 0.04 + j(2), -0.08), quat: q(0.5) }, R: { pos: at(0.13 + j(3), 0.05 + j(4), -0.08), quat: q(0.5) }, heldL: 'none', heldR: 'none' }; }
  script(id) {
    const p = this.pl.get(id); if (!p) return null; const b = this.bodies.get(id); if (b && b.t < 4 && id !== this.g.net.id) { const k = ss(0.15, 0.9, b.t), at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, b.yaw).add(V(b.at.x, 0, b.at.z)), y = THREE.MathUtils.lerp(b.at.y, b.fl + 0.36, k * k), q = Q().setFromEuler(new THREE.Euler(-0.3 - k, b.yaw, 0.3 * k, 'YXZ')); return { head: at(0, y, -0.1 * k), yaw: b.yaw, headless: true, L: { pos: at(-0.24 - 0.1 * k, Math.max(b.fl + 0.05, y - 0.5), -0.12), quat: q }, R: { pos: at(0.24 + 0.12 * k, Math.max(b.fl + 0.05, y - 0.5), -0.05), quat: q }, heldL: 'none', heldR: 'none' }; }
    if (p.held && this.phase === 'hunt' && this.oni) return this.#clutched(p); const c = super.script(id); if (c?.gone && this.phase === 'cut1') return c; return c;
  }
  /** still drawn although caught: the body on the floor */
  fallen(id) { const b = this.bodies.get(id); return !!b && b.t < 4; }
  _scare(dt) {
    if (this.kind !== 'rip') return false; const g = this.g, t = 2.1 - this.scare, h = this.HAND(this.bodies.get(g.net.id)?.hand || 'R'), P = g.player; this.scare -= dt; const to = _a.set(0, 0.1, 0).add(h.pos), k = ss(0, 0.3, t); if (P.pin) { P.pin.p.lerpVectors(this.from, to, k); P.recentre(); } if (!g.input.vr && this.oni) { const y = Math.atan2(-(this.H.pos.x - P.head.pos.x), -(this.H.pos.z - P.head.pos.z)); P.yaw += turn(P.yaw, y) * Math.min(1, dt * 8); g.input.look.pitch += (0.15 - g.input.look.pitch) * Math.min(1, dt * 8); }
    this.face = this.H.pos.clone(); if (this.scare < 0.6) { g.hud.fadeOut(3); } if (this.scare <= 0) { this.scare = 0; g.hud.tint(); this._ghost(); } return true;
  }

  // ------------------------------------------------ the Oni's body
  _oniRoom() { return this.phase === 'hunt' && this.oni ? roomAt(this.w, this.H.pos.x, this.H.pos.y, this.H.pos.z)?.id : null; }
  #track(dt) {
    const g = this.g, P = g.player; if (this.victim === g.net.id) { this.H.pos.copy(P.head.pos); this.H.quat.copy(P.head.quat); for (const [a, b] of [[this.HL, P.L.vis], [this.HR, P.R.vis]]) { a.pos.copy(b.pos); a.quat.copy(b.quat); } }
    else { const q = g.players.get(this.victim)?.pose; if (!q) return; const far = this.H.pos.distanceToSquared(_a.set(q[0], q[1], q[2])) > 16, k = far ? 1 : 1 - Math.exp(-dt * 14); [[this.H, 0], [this.HL, 7], [this.HR, 14]].forEach(([a, o]) => { a.pos.lerp(_a.set(q[o], q[o + 1], q[o + 2]), k); a.quat.slerp(_q.set(q[o + 3], q[o + 4], q[o + 5], q[o + 6]).normalize(), k); }); }
    // desktop Onis reach out when they search or tear; so does anyone searching a hiding place
    const vr = this.victim === g.net.id ? g.input.vr : !!(g.players.get(this.victim)?.pose?.[21] & 128), L = this.looking; if (L) { L.t += dt; const k = ss(0, 0.4, L.t) * (1 - ss(1.3, 1.6, L.t)); if (L.t > 2.4) this.#lookDone(); const to = V(...L.s.aim), d = to.clone().sub(this.H.pos).setY(0).normalize(), r = V(-d.z, 0, d.x); for (const [a, s] of [[this.HL, -1], [this.HR, 1]]) a.pos.lerp(_a.copy(to).addScaledVector(d, -0.18).addScaledVector(r, s * 0.2), k * (vr ? 0.75 : 1)); }
    else if (!vr && this.reachT > 0) { this.reachT -= dt; const k = Math.min(1, this.reachT * 5), f = _b.set(0, 0, -1).applyQuaternion(this.H.quat), r = _c.set(1, 0, 0).applyQuaternion(this.H.quat), z = this.go ? 1.5 : 1; for (const [a, s] of [[this.HL, -1], [this.HR, 1]]) a.pos.lerp(_a.copy(this.H.pos).addScaledVector(f, 0.62 * z).addScaledVector(r, s * 0.1 * z).add(V(0, s > 0 ? 0.04 * z : -0.2 * z, 0)), k); }
  }
  _moveOni(dt) {
    const o = this.oni; if (!o) return; if (this.scare > 0 && this.kind !== 'rip') { o.tp.copy(o.p); o.update(dt); return; } this.wake += dt; this.holder.position.set(0, 0, 0); this.holder.scale.setScalar(1); this.holder.updateMatrixWorld(true);
    const h = this.H.pos, up = this.go ? h.y : h.y - 0.7, f = this.place.col.floor(h.x, up, h.z, 5), y = Number.isFinite(f) ? f : h.y - 1.5; this.foot = this.foot === undefined || Math.abs(this.foot - y) > 1.2 ? y : this.foot + (y - this.foot) * Math.min(1, dt * 14); o.pose(this.H, this.HL, this.HR, dt, this.foot); o.p.set(h.x, this.go ? h.y - 0.7 : this.foot, h.z); o.state = this.me().hidden == null ? 'chase' : 'patrol';
    if (this.wake < 0.9 && this.victim !== this.g.net.id) { const s = Math.max(0.02, 1 - (1 - this.wake / 0.9) ** 3), c = this.w.bathCenter; this.holder.scale.setScalar(s); this.holder.position.set(c[0], 0.35, c[2]).multiplyScalar(1 - s); }
  }
  /** Ritual n' Go Seek: who is close enough to seize, and the two-handed tear in VR */
  #hunt() {
    const g = this.g, P = g.player, vr = g.input.vr; this.target = null; const alive = [...this.pl.values()].filter((p) => !p.oni && !p.caught && g.players.get(p.id)?.h), pos = (p) => g.players.get(p.id).h.hp, clear = (h) => { const d = _c.copy(h).sub(P.head.pos), l = d.length(); return this.place.col.ray(P.head.pos, d.divideScalar(l), l) >= l - 0.12; };
    if (!vr) { const f = _b.set(0, 0, -1).applyQuaternion(P.head.quat); let best = 0; for (const p of alive) { const h = _a.copy(pos(p)); h.y -= 0.12; const d = h.clone().sub(P.head.pos), l = d.length(), c = d.dot(f) / l; if (l < 3.1 && c > (l < 1.4 ? 0.72 : 0.9) && c > best && clear(h)) { best = c; this.target = p.id; } } return; }
    const seg = (p, h) => { const a = pos(p); return Math.hypot(a.x - h.x, Math.max(0, h.y - a.y, a.y - 0.45 - h.y), a.z - h.z); };
    if (this.grab) { const { id, hand } = this.grab, o = hand === 'L' ? 'R' : 'L', I = g.input[o]; if (!g.input[hand].grip) { g.act('free', { id }); this.grab = null; this.pull = 0; return; } this.target = id; const d = P.L.vis.pos.distanceTo(P.R.vis.pos), hd = this.#clutched({ held: { hand } }).head; if (I.gripDown && P[o].vis.pos.distanceTo(hd) < 0.55) { this.pull = d; g.sound.play('seize'); g.input.haptic(o, 1, 80); } if (!I.grip) this.pull = 0; if (this.pull) { const k = (d - this.pull) / 0.3; if (k > 0.1) { g.input.haptic('L', Math.min(1, k), 30); g.input.haptic('R', Math.min(1, k), 30); } if (k >= 1) { g.act('rip', { id, hand: o }); this.pull = 0; } } return; }
    for (const s of ['L', 'R']) { let b = null, bd = 0.42; for (const p of alive) { const d = seg(p, P[s].vis.pos); if (d < bd) { bd = d; b = p.id; } } if (b) { this.target = b; if (g.input[s].gripDown) { g.act('seize', { id: b, hand: s }); this.grab = { id: b, hand: s, sure: false }; g.input.haptic(s, 1, 120); return; } } }
  }
  /** shrinks someone into their plush */
  warp(id, root, c) { const s = c?.warp?.s ?? 1; root.scale.setScalar(s); if (s < 1) root.position.copy(c.warp.p).multiplyScalar(1 - s); else root.position.set(0, 0, 0); }
  update(dt) {
    const g = this.g, me = this.me(), P = g.player; seeThrough.uniforms.t.value = g.time % 100; this.cool = Math.max(0, this.cool - dt); this.#track(dt); this.red.update(dt);
    if (me.held && this.oni) { const c = this.#clutched(me); if (P.pin) { P.pin.p.copy(c.head); P.recentre(); } } if (this.inside && g.input.vr && P.pin && P.head.pos.distanceTo(P.pin.p) > 0.2) P.recentre();
    if (this.phase === 'gather' && (this.drawn = (this.drawn || 0) + 1) === 4) g.act('here'); // the first frames, which compile everything, are behind us
    if (this.asOni && this.go && this.phase === 'hunt') this.#hunt(); else this.target = null; if (this.asOni && this.phase === 'hunt') P.wantReach = this.reachT > 0;
    super.update(dt); this.#bodies(dt); this.#beam(dt, me); if (g.match !== this) return;
    for (const p of this.pl.values()) if (p.id !== g.net.id) g.players.get(p.id)?.av?.highlight(this.asOni && this.phase === 'hunt' && !p.caught && (this.go ? p.id === this.target : !!p.out));
    if (this.phase === 'cut2' && this.win === 'hiders' && !g.input.vr && P.pin && this.t > 6.6 && this.victim !== g.net.id) { const c = this.script(this.victim); if (c) { const x = c.head.x - P.head.pos.x, z = c.head.z - P.head.pos.z; P.yaw += turn(P.yaw, Math.atan2(-x, -z)) * Math.min(1, dt * 4); g.input.look.pitch += (-0.05 - g.input.look.pitch) * Math.min(1, dt * 4); } }
    if (this.asOni) { g.tvLight.intensity = 0; g.sound.loop('faint', this.phase === 'hunt' ? 0.075 * (this.hum || 0) : 0); }
  }
  #beam(dt, me) {
    const g = this.g, P = g.player, t = this.t, v = this.oniP; if (this.phase !== 'cut1' || !v || t < 5.9) { this.beam.set(_a, _b, 0, 0, 0); if (this.redLight) { this.redLight = false; g.tvLight.color.set(0x9fc4ff); g.tvLight.intensity = 0; } return; }
    const c = this.script(v.id); if (!c?.warp) return; const s = c.warp.s, A = c.warp.p.clone().add(V(0, 0.04, 0)), B = c.chest.clone().sub(c.warp.p).multiplyScalar(s).add(c.warp.p), k = 1 - ss(8.7, 9.2, t); this.beam.set(A, B, ss(6, 6.4, t), k * (0.9 + 0.2 * Math.sin(t * 40)) * (v.id === g.net.id ? 0.3 : 1), t);
    this.redLight = true; const l = g.tvLight; l.color.set(0xff2010); l.position.copy(A).y += 0.28; l.intensity = (this.go ? 2.4 : v.id === g.net.id ? 0.5 : 1.3) * k * ss(6, 6.2, t) * (0.8 + 0.2 * Math.sin(t * 37)); if (k > 0.3 && Math.random() < dt * 40) this.red.burst(A.clone().lerp(B, Math.random()), UP, 2, 0.8, 0.9); this.ripple = Math.max(this.ripple, 0.8 * k);
    if (v.id === g.net.id) { if (t > 7.1 && t < 8.9 && P.pin) { P.pin.p.copy(c.head).sub(c.warp.p).multiplyScalar(s).add(c.warp.p).y += 0.22 * (1 - s); P.recentre(); } if (t > 8.0) { g.hud.tint(0x3a0000); g.hud.fadeOut(1.7); } return; }
    // on a flat screen, look at whoever is being taken
    if (!g.input.vr && P.pin) { const own = this.script(g.net.id), back = !this.go && t > 9.2, w = back && own ? own.yaw : Math.atan2(-(B.x - P.head.pos.x), -(B.z - P.head.pos.z)), p = back ? -0.62 : -0.25; if (t < 9.9) { P.yaw += turn(P.yaw, w) * Math.min(1, dt * 4.5); g.input.look.pitch += (p - g.input.look.pitch) * Math.min(1, dt * 4.5); } }
  }
  _cue(s) {
    const g = this.g, v = this.oniP, c = v && this.script(v.id); if (['beam', 'suck', 'gulped', 'gasp'].includes(s)) { const p = c?.warp ? c.warp.p : undefined; g.sound.play(s, v?.id === g.net.id ? undefined : p); if (s === 'beam') for (const h of ['L', 'R']) g.input.haptic(h, 1, v?.id === g.net.id ? 1200 : 200); if (s === 'gulped' && p) this.red.burst(p, UP, 90, 0.7, 2); return true; }
    if (s === 'ilost') { if (c) g.sound.play('ilost', v.id === g.net.id ? undefined : c.head); return true; } return false;
  }
  end() { const g = this.g; super.end(); g.player.form(); g.hud.tint(); g.tvLight.color.set(0x9fc4ff); for (const q of g.players.values()) if (q.av) { q.av.highlight(false); q.av.head.visible = q.av.wear.visible = true; q.av.root.scale.setScalar(1); q.av.root.position.set(0, 0, 0); } }

  // ------------------------------------------------ what the screen says
  _say(s, me, tim) {
    const g = this.g, vr = g.input.vr, ph = this.phase, who = g.nameOf(this.victim), left = [...this.pl.values()].filter((p) => !p.oni && !p.caught).length, all = this.pl.size - 1, cool = Math.ceil(this.cool); if (s.big) s.list = LIST_HIDER;
    if (ph === 'gather') return { title: "RITUAL N' GO SEEK", note: 'Stand by your plush. Waiting for the others...', big: false };
    if (ph === 'over' || ph === 'lost') { const w = this.win === 'oni'; return { title: w ? 'THE ONI WINS' : 'THE HIDERS WIN', note: w ? 'Nobody is left.' : `${left} of ${all} survived.`, big: false }; }
    if (ph === 'cut1' && this.t > 6) { const t = this.t; if (me.oni) return { title: 'IT CHOSE YOU', note: t < 8.8 ? 'Your plush is pulling you in!' : 'You are the Oni now.', warn: true, big: false }; if (this.go || t < 10) return { title: 'STEP 4', note: t < 6.9 ? 'Something is wrong with a plush...' : `${who} is being pulled in!`, warn: true, big: false }; return { title: 'STEP 4', note: t < this.swapAt ? `${who} is the Oni now.` : 'Set your plush down on the counter.', big: false }; }
    if (me.caught) return s;
    if (me.oni) {
      if (ph === 'prep' || ph === 'head') return { step: 1, title: 'YOU WAKE IN', timer: tim, warn: this.left < 6, note: this.go ? 'They are running. Remember which way.' : 'You are inside your plush. They are finding places to hide.', big: false };
      if (ph === 'hunt') return this.go ? { title: 'HUNT THEM', timer: tim, warn: this.left < 11, note: this.grab ? 'Take the head with your OTHER hand (grip) and pull your hands apart!' : (vr ? 'Grab a player with GRIP, then rip off the head. ' : 'Get close and click the glowing player. ') + `${left} left.`, big: false } : { step: 2, title: 'FIND THEM', timer: tim, warn: this.left < 11, note: this.looking ? 'Searching...' : (this.cool > 0 ? `Next search in ${cool} s. Touch anyone who runs. ` : vr ? 'Point at a hiding place and pull the trigger. ' : 'Look at a hiding place and click. ') + `${left} left.`, big: false, list: LIST_ONI };
      if (ph === 'return') return { ...s, title: 'YOU LOST', note: me.back ? s.note : 'You are yourself again. Go back to the bathroom.', big: false }; if (ph === 'cut2') return { title: 'STEP 8', note: this.t < 4.9 ? 'Drink the salt water.' : this.t < SAY[0] ? 'You swallowed it.' : '"I Lost. I Lost. I Lost."', big: false }; return s;
    }
    if (this.go) { if (ph === 'head') return { title: 'RUN!', timer: tim, warn: true, note: `${who} is the Oni. Leave your plush and get away!`, big: false }; if (ph === 'hunt') return { title: me.held ? 'IT HAS YOU' : 'SURVIVE', timer: tim, warn: !!me.held || this.left < 11, note: me.held ? 'Struggle! It may lose its grip.' : `Keep away from the Oni. ${left} of ${all} alive.`, big: false }; return s; }
    if (ph === 'hunt') return { ...s, note: me.hidden != null ? 'If your TV turns off, the Oni is in the room.' : 'You are in the open. The Oni can see you glow through walls!' }; if (ph === 'cut2' && this.win === 'hiders' && this.t > SAY[0]) return { ...s, note: `${who}: "I Lost. I Lost. I Lost."` }; return s;
  }
}
const TILT = Q().setFromEuler(new THREE.Euler(0.5, Math.PI, 0.25));
