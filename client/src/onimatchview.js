// Be The Oni, as each player sees it: the red beam, playing as the Oni, being hunted by another player, and both endings.
import * as THREE from 'three';
import { MatchView } from './matchview.js';
import { OniView } from './oniview.js';
import { oniCut, cuesOni, cuesLost, CUES2, SAY, SWAP } from './cut.js';
import { Drops, RedBeam, Shock, blip } from './fx.js';
import { Avatar } from './avatar.js';
import { monster } from '../../shared/catalog.js';
import { seeThrough } from './materials.js';
import { roomAt } from '../../shared/world.js';
import { ONI, HIDE_REACH } from '../../shared/config.js';
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), _a = V(), _b = V(), _c = V(), _q = Q(), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), frame = () => ({ pos: V(), quat: Q() });
const LIST_HIDER = ['Take the plush from your waist', 'Go to the bathroom', 'Put the plush in the bath water', 'Stab it. One plush takes its owner!', 'Put your box TV down in a room', 'Hide in the same room as your TV', 'Stay hidden from the Oni for 2:30', 'Return to the bathroom. Salt water!'], LIST_ONI = ['Wait inside your plush', 'Search hiding places, or touch anyone outside'];

export class OniMatchView extends MatchView {
  constructor(game, place, m) {
    super(game, place, m); this.mon = monster(); this.cues = { cut1: cuesOni(this.go), cut2: CUES2 }; this.swapAt = this.go ? 1e9 : SWAP + 4; this.endAt = 11.3; this.beam = new RedBeam(this.group); this.red = new Drops(this.group, 260, 0xff2418, 0.02); this.cool = 0; this.every = 25; this.H = frame(); this.HL = frame(); this.HR = frame(); this.wake = 9; this.look2 = null; this.pull = 0; this.powerT = 0; this.pingIn = ONI.PING; this.pinged = null; this.marks = new Map(); this.shock = new Shock(this.group, 0x9fc4ff); this.scream = new Shock(this.group, 0x7de0ff); this.wisp = new Drops(this.group, 160, 0x9fd8ff, 0.02); this.stride = 0; this.sackT = 0; this.tapped = 0; this.fan = new Map(); if (this.go) game.sound.music('load');
  }
  _start(k) { const P = this.g.player; this._legs(); if (this.go) { const s = this.baths[k].stand, c = this.w.bathCenter; P.spawn(s[0], 0, s[2], Math.atan2(-(c[0] - s[0]), -(c[2] - s[2]))); } else { const s = this.w.starts[k] || this.w.starts[0]; P.spawn(s[0], 0, s[1], this.w.def.spawn.yaw); } }
  /** how hiders get about. Arm swings carry further here, so that VR players keep up with the Oni. */
  _legs() { const c = this.g.player.cut; this.g.player.form(this.go ? { speed: ONI.WALK.goseek, ...ONI.SWING.hider } : { speed: ONI.WALK.ritual, boost: 1.6, top: 1.1 }); this.g.player.cut = c; }
  _cut(ph, t, p) { return oniCut(ph, t, this.baths[p.slot], this.counters[p.slot], { go: this.go, oni: p.oni && !(this.mon.mask && ph === 'cut1'), all: this.mon.mask }); }
  get oniP() { return this.pl.get(this.victim); }
  /** I am the Oni, in the plush or out of it */
  get asOni() { return this.#isOni(this.me()); }
  /** out of their own body: in the plush, or a monster. A Yokai keeps its body until it transforms */
  #isOni(p) { return !!p?.oni && !this.masked && (['prep', 'head', 'hunt', 'lost', 'over'].includes(this.phase) || (this.phase === 'cut1' && !this.mon.mask && this.t > 8.8)); }
  /** this player's macaque is not in the world right now */
  bodyless(id) { const p = this.pl.get(id); return !!p?.bag || this.#isOni(p); }
  sync(m) {
    this.victim = m.victim; this.every = m.every; this.cool = m.cool; this.win = m.win; this.mon = monster(m.monster); this.last = m.last; this.pingIn = m.ping ?? this.pingIn; const was = this.me().held, sat = this.me().bag, hid = this.masked && !m.masked && this.phase === 'hunt' && m.phase === 'hunt'; this.masked = m.masked; if (m.phase === 'cut1' && this.phase !== 'cut1') this.cues.cut1 = cuesOni(this.go, this.mon.mask); super.sync(m); const g = this.g, me = this.me();
    if (!!me.held !== !!was) { if (me.held) { g.dropAll(); g.sound.play('seize'); g.sound.play('gasp'); g.input.haptic('L', 1, 200); g.input.haptic('R', 1, 200); const c = this.#clutched(me); g.player.pinTo(c.head, c.yaw); } else if (!me.caught) this.#setDown(); }
    if (hid) this.#wake(me.oni, true); if (!!me.bag !== !!sat) { if (me.bag) this.#insideSack(); else { this.#outOfSack(); if (!me.caught) this.#setDown(); } }
    this.quiet = !!this.mon.silent; this.#arms();
    if (this.grab && this.pl.get(this.grab.id)?.held === null && this.grab.sure) this.grab = null; else if (this.grab && this.pl.get(this.grab.id)?.held) this.grab.sure = true;
  }
  #setDown() { const P = this.g.player, q = P.head.pos.clone(); this.place.col.resolve(q, 0.2); const f = this.place.col.floor(q.x, q.y + 0.2, q.z, 9), y = P.yaw; P.unpin(); P.spawn(q.x, Number.isFinite(f) ? f : 0, q.z, y); }
  _enter(ph) {
    const g = this.g, S = g.sound, oni = this.me().oni; if (ph === 'hunt') { this.t = 0; this.t0 = performance.now() / 1000; if (!this.masked) this.#wake(oni); else { S.play('bell'); g.toast(oni ? `Now! ${g.input.vr ? 'Pull a trigger' : 'Press Q'} to become the Yokai.` : 'The Yokai can strike at any moment.', 5, '#ff5a4d'); } return; }
    if (ph === 'over' || ph === 'lost') S.music(false); if (ph === 'cut2') this.cues.cut2 = this.win === 'hiders' ? cuesLost : CUES2; if (ph === 'return') this.#human(oni); super._enter(ph);
    if (this.masked && (ph === 'prep' || ph === 'head')) { if (ph === 'head') { g.player.unpin(); g.input.look.pitch *= 0.3; S.play('bell'); } g.toast(oni ? 'You are the Yokai. Nobody knows. Blend in!' : ph === 'prep' ? 'One of you is the Yokai. Hide from everyone!' : 'One of you is the Yokai. Trust nobody. RUN!', 5, '#ff5a4d'); return; }
    if (ph === 'prep' && oni) g.toast('You are the Oni. Wait for them to hide.', 5, '#ff5a4d'); if (ph === 'prep' && !oni) g.toast(`${g.nameOf(this.victim)} is the Oni! You have one minute.`, 5, '#ffe14d');
    if (ph === 'head') { if (oni) { this.#inside(); g.toast('You are the Oni.', 4, '#ff5a4d'); } else { g.player.unpin(); g.input.look.pitch *= 0.3; g.toast(`${g.nameOf(this.victim)} is the Oni! RUN!`, 4, '#ff5a4d'); S.play('bell'); } }
    if (ph === 'return') g.toast(oni ? 'Time is up. You lost. Go back to the bathroom.' : 'Time is up. The hiders win! Back to the bathroom!', 5, oni ? '#ffb0a8' : '#74ff9a');
    if (ph === 'lost' || ph === 'over') { this.pull = 0; this.grab = null; g.toast(this.win === 'oni' ? (oni ? 'You got all of them.' : 'The Oni got everyone.') : oni ? 'Time is up. The hiders win.' : 'Time is up. The hiders win!', 6, (this.win === 'oni') === oni ? '#74ff9a' : '#ffb0a8'); if (this.win !== 'oni') { S.play('bell'); this.#human(oni, true); } }
  }
  _free() { if (this.me().oni && !this.masked) this.#inside(); else super._free(); }
  /** the Oni waits in its own plush, in the dark. It hears everything and sees nothing. */
  #inside() { const g = this.g, b = this.baths[this.me().slot], c = V(...(b.rest || b.water)); c.y += this.go ? 0.42 : 0.36; const yaw = Math.atan2(-(b.stand[0] - c.x), -(b.stand[2] - c.z)); g.input.look.pitch = 0; g.player.pinTo(c, yaw); g.hud.hide(null); g.hud.black(true); this.inside = true; g.hud.tint(); g.hud.fade = 1; g.hud.fadeIn(1.2); g.atmos('plush', this.w); }
  /** here: where they stand, instead of out of the bath */
  #wake(mine, here) {
    const g = this.g, S = g.sound, h = here && (mine ? g.player.head.pos : g.players.get(this.victim)?.h?.hp), c = h ? h.clone().setY(Math.max(0, this.place.col.floor(h.x, h.y, h.z, 9))) : V(...this.w.bathCenter); this.wakeAt = [c.x, c.y + (h ? 0 : 0.35), c.z]; this.foot = undefined; this.holder = new THREE.Group(); this.group.add(this.holder); this.oni = new OniView(this.w, { look: this.mon.id, legless: true, scale: this.go ? 1.5 : 0.95, self: mine }); this.holder.add(this.oni.root); this.wake = 0; this.oni.onStep = (p) => S.step(this.mon.id, p, mine);
    if (h) { this.red.burst(h.clone(), UP, 130, 1.1, 2.4); this.gore.burst(h.clone(), UP, 18, 2, 4); S.play('turn', mine ? undefined : h); S.play('growl', mine ? undefined : h); } else { this.ripple = 1; this.drops.burst(c.clone().setY(0.4), UP, 60, 0.7, 2.6); this.red.burst(c.clone().setY(0.5), UP, 60, 0.7, 2.2); S.play('splash', c); S.play('rise', c); S.play('growl', c.clone().setY(1.4)); }
    if (mine) { const o = this.w.oniSpawn, b = this.w.bathCenter, y0 = g.player.yaw; g.dropAll(true); this.#whole(); g.hud.hide(null); g.hud.black(false); this.inside = false; g.player.unpin(); g.player.form(this.go ? { scale: ONI.SCALE, speed: ONI.WALK.goseek * ONI.FASTER, jump: 4.9, ...ONI.SWING.oni } : { tall: 1.56, speed: ONI.WALK.ritual * ONI.FASTER, jump: 2.6 }); if (h) { const q = V(c.x, c.y + (this.go ? 1.0 : 1.2), c.z); this.place.col.resolve(q, this.go ? 0.26 : 0.18); g.player.spawn(q.x, c.y, q.z, y0); } else g.player.spawn(o[0], 0, o[2], Math.atan2(-(o[0] - b[0]), -(o[2] - b[2]))); g.atmos('oni', this.w); g.hud.fade = 1; g.hud.fadeIn(1.2); g.input.haptic('L', 1, 400); g.input.haptic('R', 1, 400); g.toast(this.go ? 'Hunt them!' : 'Find them!', 3, '#ff5a4d'); }
    else g.toast(h ? `${g.nameOf(this.victim)} is the Yokai!` : this.go ? 'The Oni is loose!' : 'The Oni is awake.', 4, '#ff5a4d');
  }
  /** the Oni turns back into an ordinary player */
  #human(mine) {
    const g = this.g; if (this.oni) { const p = this.oni.p.clone(); this.red.burst(p.clone().setY(p.y + 0.9), UP, 90, 1, 1.8); g.sound.play('suck', p); this.oni.dispose(); this.holder.removeFromParent(); this.oni = null; } for (const p of this.pl.values()) p.held = null; this.fan.forEach((b) => b.m.removeFromParent()); this.fan.clear(); for (const q of g.players.values()) q.av?.highlight(null); this.pinged = null; g.hud.veil(0);
    if (mine) { const h = g.player.head.pos.clone(), y = g.player.yaw, f = this.place.col.floor(h.x, h.y, h.z, 9); g.hud.hide(null); g.hud.black(false); this.inside = false; g.player.frozen = false; g.player.unpin(); this._legs(); g.player.spawn(h.x, Number.isFinite(f) ? f : 0, h.z, y); g.atmos('match', this.w); g.hud.fade = 1; g.hud.fadeIn(1.4); }
  }
  onClock(m) { this.left = m.left; this.sackT = m.sack || 0; this.cool = m.cool; this.hum = m.hum || 0; if (m.ping !== undefined) this.pingIn = m.ping; if (m.power !== undefined) { this.powerT = m.power; this.soul = m.soul; } }
  grabbables() { if (this.asOni || this.me().oni && this.phase === 'cut1' || this.me().held || this.me().bag) return []; const l = super.grabbables(); return this.go ? l.filter((q) => q.label === 'Flashlight') : l; }

  // ------------------------------------------------ hiding places: hiders climb in, the Oni looks in
  _near(me) { if (!me.oni || this.masked) return this.go ? [] : super._near(me); if (this.go || this.phase !== 'hunt') return []; const P = this.g.player; return this.w.spots.filter((s) => { const b = this._bounds(s); return Math.abs(b.min.y - (P.head.pos.y - 1.5)) < 1.2 && Math.min(b.distanceToPoint(P.head.pos), b.distanceToPoint(P.L.pos), b.distanceToPoint(P.R.pos)) < HIDE_REACH - 0.6; }); }
  _tone(id, me, taken) { return me.oni && !this.masked ? (this.cool > 0 ? '#5a3038' : '#ff4a30') : super._tone(id, me, taken); }
  hideInput(side, ray, trig) {
    if (!this.asOni) return this.go ? false : super.hideInput(side, ray, trig); if (this.phase !== 'hunt') return false; const g = this.g;
    if (this.go) { if (g.input.vr || !this.target) return false; if (trig) { g.act('rip', { id: this.target }); this.reachT = 0.9; } return `Click: rip off ${g.nameOf(this.target)}'s head    R: rip off an arm${this.mon.id === 'ghoul' ? (this.powerT > 0 ? '' : '    Q: eat') : this.mon.id === 'silbon' && !this.sackT ? '    Q: into the sack' : ''}`; }
    const b = this._aimed(ray); if (!b || this.looking) return false; g.hideBeam[side].show(g.player[side].pos, b.p, this.cool > 0 ? 0x6a3038 : 0xff3020); this.aimed = b.s; if (trig) { if (this.cool > 0) { g.toast(`You can search again in ${Math.ceil(this.cool)} s.`, 1.6, '#ffb0a8'); g.sound.play('deny'); } else g.act('check', { spot: b.s.id }); } return this.cool > 0 ? `Next search in ${Math.ceil(this.cool)} s` : 'Click: search here';
  }
  onCheck(m) { const s = this.w.spots[m.spot], g = this.g, at = V(...s.aim); this.looking = { s, t: 0 }; g.sound.play('creak', at); g.sound.play('growl', at); if (m.by === g.net.id) { g.player.frozen = true; g.input.haptic('R', 0.7, 200); } if (this.hiding === m.spot) { g.input.haptic('L', 1, 900); g.input.haptic('R', 1, 900); } }
  onEmpty(m) { this.#lookDone(); if (this.me().oni) this.g.toast('Nobody here.', 2.2, '#ffb0a8'); this.g.sound.play('drop', V(...this.w.spots[m.spot].aim)); }
  #lookDone() { this.looking = null; if (this.me().oni) this.g.player.frozen = false; }

  // ------------------------------------------------ being caught, losing arms
  caught(m) {
    const g = this.g, p = this.pl.get(m.id); if (!p) return; const mine = m.id === g.net.id, S = g.sound, iAmOni = this.me().oni, torn = this.go && ['rip', 'eat', 'arms'].includes(m.how); if (m.how === 'sack') { this.#crushed(m, p, mine); return; } this.#lookDone(); this.pull = 0; if (this.grab?.id === m.id) this.grab = null; const n = this.pl.size - 1 - [...this.pl.values()].filter((q) => q.caught && q.id !== m.id).length - 1, left = n > 0 ? `${n} left.` : 'That was the last one.';
    const at = this._corpse(m.id, { spot: m.spot, cut: p.cut || '', lost: m.how === 'arms' ? '' : 'head', thrown: m.how !== 'eat', hand: torn ? m.hand : null, keep: torn ? 1.5 : 0 }) || g.player.head.pos.clone(), last = this.gore.parts.at(-1); if (torn && mine && m.how === 'rip' && last) { last.o.visible = false; this.own = last.o; }
    this.oni?.soak(0.34, m.how === 'eat'); if (m.how === 'eat') { S.play('eat', iAmOni ? undefined : this.oni?.p || at); if (iAmOni) g.toast(this.go ? 'You ate them. 15% faster!' : 'You ate them. 15% faster for a moment!', 3, '#ff5a4d'); }
    if (torn) { S.play('rip', at); S.play('crack', at); this.red.burst(at, UP, 60, 0.9, 2.1); this.reachT = Math.max(this.reachT || 0, 0.9); if (iAmOni) { g.input.haptic('L', 1, 260); g.input.haptic('R', 1, 260); g.hud.splat(3.5, 12); } } else if (!mine) { S.play('rip', at); S.play('crack', at); }
    if (this.mon.id === 'wraith' && this.living().length > 1) { S.play('soulin', iAmOni ? undefined : at); this.soul = true; }
    if (mine) {
      this.#whole(); p.held = null; g.hud.blurT = 0; g.hud.popT = Math.min(g.hud.popT, 0.3); const pos = g.player.head.pos.clone(), yaw = g.player.yaw, how = m.how; this._corpse = () => null; super.caught(m); delete this._corpse;
      if (torn) { this.kind = how; this.scare = how === 'arms' ? 2.6 : 2.1; this.by = m.hand || 'R'; this.from = pos; g.player.pinTo(pos, yaw); g.player.frozen = true; g.hud.tint(0x7a0000); g.hud.fade = 0.85; g.hud.fadeIn(1.6); g.hud.splat(4, 30); } else { this.kind = ''; const o = this.oni; if (o) for (const s of ['L', 'R']) for (const b of ['fore', 'hand']) o.b[b + s].position.copy(o.rest[b + s]); } return;
    }
    p.caught = true; S.play('scream', this.oni?.p); g.toast(iAmOni ? `You got ${g.nameOf(m.id)}. ${left}` : `The Oni got ${g.nameOf(m.id)}.`, 4, iAmOni ? '#74ff9a' : '#ff5a4d');
  }
  // ------------------------------------------------ El Silbon's sack
  onBag(m) {
    const g = this.g, mine = m.id === g.net.id, me = this.me(), at = mine || me.oni ? undefined : this.H.pos.clone(); this.sackT = m.s; if (this.grab?.id === m.id) this.grab = null; this.pull = 0; this.#lookDone(); this.reachT = Math.max(this.reachT || 0, 0.9); g.sound.play('bag', at);
    if (mine) { g.dropAll(true); for (const h of ['L', 'R']) g.input.haptic(h, 1, 600); g.toast('You are in the sack!', 3, '#ff5a4d'); } else g.toast(me.oni ? `${g.nameOf(m.id)} is in your sack. Ten seconds.` : `El Silbon has ${g.nameOf(m.id)} in the sack!`, 3.5, me.oni ? '#74ff9a' : '#ff5a4d');
  }
  /** somebody walked past, and whoever is in there heard them */
  onMuffle(m) { const g = this.g; if (this.oni) g.sound.play('muffled', m.id === g.net.id ? undefined : this.sackAt(m.id)); }
  sackAt(id) { return this.pl.get(id)?.bag && this.oni ? this.oni.sackAt(V()) : null; }
  /** coarse cloth all around you, with a little light through the weave */
  #insideSack() {
    const g = this.g; g.dropAll(true); g.hud.hide(null); g.input.look.pitch = 0; this.cloth ||= (() => {
      const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N), r = Math.random; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, a = i % 8, b = j % 8, over = ((i >> 3) + (j >> 3)) % 2, h = over ? Math.sin((a + 0.5) / 8 * Math.PI) : Math.sin((b + 0.5) / 8 * Math.PI), hole = (a < 1 || a > 6) && (b < 1 || b > 6), v = (0.25 + 0.75 * h) * (0.8 + 0.2 * r()); d.data.set([58 * v, 40 * v, 22 * v, hole ? 70 : 255], o); } x.putImageData(d, 0, 0);
      for (let i = 0; i < 9; i++) { const q = 14 + r() * 34, u = r() * N, v = r() * N, k = x.createRadialGradient(u, v, 0, u, v, q); k.addColorStop(0, 'rgba(60,3,3,.8)'); k.addColorStop(1, 'rgba(60,3,3,0)'); x.fillStyle = k; x.fillRect(u - q, v - q, 2 * q, 2 * q); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 5); t.colorSpace = THREE.SRGBColorSpace; const g2 = new THREE.SphereGeometry(0.3, 40, 28), p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), k = 1 + 0.07 * Math.sin(a * 5 + Y * 9) + 0.05 * Math.sin(a * 11 - Y * 17); p.setXYZ(i, X * k, Y * 1.15, Z * k); }
      const m = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, fog: false, depthTest: false, depthWrite: false })); m.renderOrder = 40; m.frustumCulled = false; return m;
    })(); this.group.add(this.cloth); const at = this.sackAt(g.net.id) || g.player.head.pos.clone(); g.player.pinTo(at, g.player.yaw); g.hud.fade = 1; g.hud.fadeIn(2);
  }
  #outOfSack() { this.cloth?.removeFromParent(); }
  /** ten seconds are over. What is left stays in the sack with the other bones */
  #crushed(m, p, mine) {
    const g = this.g, S = g.sound, iAmOni = this.me().oni, at = this.oni ? this.oni.sackAt(V()) : g.player.head.pos.clone(), n = this.living().filter((q) => q.id !== m.id).length; this.sackT = 0; this.gore.burst(at.clone(), UP, 34, 2.4, 6); this.red.burst(at.clone(), UP, 60, 0.9, 1.9); if (this.oni) { this.oni.soak(0.2); this.oni.sack?.material.color.multiply(new THREE.Color(1, 0.55, 0.5)); }
    S.play('crunch', mine || iAmOni ? undefined : at); S.play('gush', mine || iAmOni ? undefined : at); p.caught = true; p.held = null; p.bag = false; if (iAmOni) { g.input.haptic('L', 0.7, 400); g.input.haptic('R', 0.7, 400); }
    if (mine) { this.#whole(); g.dropAll(true); this.hiding = null; this.kind = 'sack'; this.scare = 1.7; g.player.frozen = true; g.hud.popT = Math.min(g.hud.popT, 0.3); g.hud.tint(0x4a0000); g.hud.fade = 0.7; g.hud.fadeIn(1.4); g.hud.splat(4, 30); S.play('scream'); for (const h of ['L', 'R']) g.input.haptic(h, 1, 900); return; }
    g.toast(iAmOni ? `${g.nameOf(m.id)} stopped moving. ${n ? `${n} left.` : 'That was the last one.'}` : `${g.nameOf(m.id)} died in the sack.`, 4, iAmOni ? '#74ff9a' : '#ff5a4d');
  }
  /** an arm is torn off. One is survivable. */
  onLimb(m) {
    const g = this.g, p = this.pl.get(m.id); if (!p) return; const mine = m.id === g.net.id, q = g.players.get(m.id), av = mine ? g.self : q?.av, S = g.sound; if (!av) return; if (!(p.cut || '').includes(m.arm)) p.cut = (p.cut || '') + m.arm; if (this.grab?.id === m.id) this.grab = null; this.pull = 0; p.held = null;
    const at = this.#shoulder(m.id, m.arm); this.gore.arm(av, m.arm, at, m.hand, 1.5); this.gore.burst(at, _b.set(0, 0.4, 0).clone(), 22, 2.3, 4); this.gore.spurt(() => (this.pl.get(m.id)?.caught ? null : { p: this.#shoulder(m.id, m.arm), d: _c.set(m.arm === 'L' ? -1 : 1, 0.25, 0).applyAxisAngle(UP, av.yaw) }), 4, 0.8); this.oni?.soak(0.2); S.play('rip', at); S.play('crack', at); S.play('gush', at); this.reachT = Math.max(this.reachT || 0, 0.9);
    if (mine) { const s = m.arm; g.release(s, true); g.player.cut = p.cut; g.input.haptic(s, 1, 700); S.play('scream'); g.hud.tint(0x7a0000); g.hud.fade = 0.8; g.hud.fadeIn(1.3); g.hud.splat(5, 24); if (p.cut.length < 2) g.toast(`Your ${s === 'L' ? 'left' : 'right'} arm is gone! Run!`, 4, '#ff5a4d'); } else S.play('scream', at);
    if (this.me().oni) { g.input.haptic('L', 1, 260); g.input.haptic('R', 1, 260); g.hud.splat(3, 9); if (p.cut.length < 2) g.toast(`${g.nameOf(m.id)} lost an arm.`, 3, '#74ff9a'); }
  }
  #shoulder(id, s) { const g = this.g, mine = id === g.net.id, q = g.players.get(id), h = mine ? g.player.head.pos : q.h.hp, y = (mine ? g.self : q.av).yaw; return V((s === 'L' ? -1 : 1) * 0.14, -0.19, 0.06).applyAxisAngle(UP, y).add(h); }
  /** where the voice of the Oni comes from, if this is them. It is lowered for everyone else. */
  deep(id) { return id === this.victim && this.bodyless(id) ? (this.phase === 'hunt' ? this.H.pos : V(...(this.baths[this.pl.get(id).slot].rest || this.baths[this.pl.get(id).slot].water))) : null; }
  living() { return [...this.pl.values()].filter((p) => !p.oni && !p.caught); }
  /** both arms again: for spirits, and when the round is over */
  #whole() { const g = this.g; g.player.cut = ''; g.self.setCut(''); }
  #arms() { const g = this.g; for (const p of this.pl.values()) { const c = p.oni || p.caught ? '' : p.cut || ''; if (p.id === g.net.id) { if (g.player.cut !== c) g.player.cut = c; g.self.setCut(c); } else g.players.get(p.id)?.av?.setCut(c); if (c && this.phase === 'hunt' && Math.random() < 0.05) this.gore.drop(this.#shoulder(p.id, c[0]), _b.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5), 0.007); } }

  // ------------------------------------------------ powers, pings, and the last one
  onSpeed(m) { this.g.player.mult = m.k; }
  /** Q, or either trigger in VR */
  power() { const g = this.g; if (this.phase !== 'hunt' || !this.me().oni || !this.mon.power || this.looking) return; if (this.mon.mask) { if (this.masked) g.act('power'); return; } const id = g.input.vr ? this.grab?.id : this.target; if (this.mon.id === 'silbon' && (!id || this.sackT > 0)) { g.toast(this.sackT > 0 ? 'The sack is full.' : this.go ? 'Pick somebody up first.' : 'Whoever you catch goes into the sack by itself.', 2, '#ffb0a8'); g.sound.play('deny'); return; } if (this.mon.id === 'ghoul' && !id) { g.toast(this.go ? 'Pick somebody up first.' : 'You eat whoever you catch by yourself.', 2, '#ffb0a8'); g.sound.play('deny'); return; } if (this.powerT > 0) { g.toast(`Ready in ${Math.ceil(this.powerT)} s.`, 1.6, '#ffb0a8'); g.sound.play('deny'); return; } g.act('power', { id }); }
  /** keys only a desktop Oni has */
  keys(I) { if (I.hit('KeyQ') && !this.g.held.R) this.power(); if (I.hit('KeyR') && this.asOni && this.go && this.phase === 'hunt' && this.target) { this.g.act('arm', { id: this.target }); this.reachT = 0.9; } }
  onPing(m) { this.pinged = { ids: new Set(m.ids), t: m.s, all: !m.by }; const g = this.g; g.sound.play('sonar'); this.shock.go(g.player.head.pos.clone(), 26, 1.5, 0.3); if (!m.by && this.go) g.toast(this.me().oni ? 'Ping! There they are.' : 'Ping! Everyone can be seen.', 2.2, '#dfe9ff'); }
  onScreech(m) {
    const g = this.g, at = this.H.pos.clone(), mine = m.by === g.net.id; g.sound.play('screech', mine ? undefined : at); this.scream.go(at, this.mon.range || 10, 0.8, 1.1); if (mine) { g.input.haptic('L', 0.8, 900); g.input.haptic('R', 0.8, 900); g.toast(m.hit.length ? `${m.hit.length} heard it up close.` : 'Nobody was close enough.', 2.5, '#6df0ff'); }
    if (m.hit.includes(g.net.id)) { g.hud.blur(m.s); g.input.haptic('L', 1, 1200); g.input.haptic('R', 1, 1200); g.toast('The Banshee! You can hardly see or run!', 2.7, '#ff5a4d'); }
  }
  /** what the Wraith swallowed comes back out and drifts towards whoever is nearest */
  onSoul(m) {
    const g = this.g, info = m.id === g.net.id ? g.profile : g.players.get(m.id)?.info; this.ghost?.av.dispose(); this.ghost = null; this.soul = false; g.sound.play('soul', V(...m.from)); if (!info) return; const av = new Avatar(info); av.tag.visible = av.wear.visible = av.waist.plush = av.waist.tv = false; for (const q of [av.fur, av.eyesM]) { q.transparent = true; q.opacity = 0.25; q.depthWrite = false; q.emissive.set(0x2f7ab8); q.fog = false; } av.root.traverse((o) => { o.castShadow = false; }); this.group.add(av.root); this.ghost = { av, a: V(...m.from), b: V(...m.to), t: 0, s: m.s };
  }
  #soulMove(dt) { const q = this.ghost; if (!q) return; q.t += dt; const u = Math.min(1, q.t / q.s), d = _a.copy(q.b).sub(q.a), yaw = Math.atan2(-d.x, -d.z), p = q.a.clone().lerp(q.b, u); p.y += 0.05 * Math.sin(q.t * 6); const r = Q().setFromAxisAngle(UP, yaw), h = (s) => ({ pos: V(s * 0.16, -0.12 + 0.03 * Math.sin(q.t * 5 + s), -0.42).applyQuaternion(r).add(p), quat: r }); q.av.pose(p, r, h(-1), h(1), dt); for (const m of [q.av.fur, q.av.eyesM]) m.opacity = 0.25 * Math.min(1, q.t * 6, (q.s + 0.35 - q.t) * 3); if (Math.random() < dt * 60) this.wisp.burst(p, UP, 2, 0.6, 0.25); if (q.t > q.s + 0.33) { q.av.dispose(); this.ghost = null; } }
  onLast(m) { const g = this.g; this.last = m.id; this.lastT = 8; g.hud.toastT = 0.01; g.hud.popup('Last Hider Standing.', this.me().oni ? 'They Put This Upon Themselves.' : "It wasn't supposed to go like this.", 7); g.sound.play('last'); g.sound.music(true); for (const h of ['L', 'R']) g.input.haptic(h, 1, 800); }
  /** the Oni of Go Seek walks on its hands: every one that comes down is a footstep */
  tap(s, p) { const t = this.g.time, k = 'tap' + s; if (!this.go || this.phase !== 'hunt' || t - (this[k] || -1) < 0.13) return; this[k] = t; this.tapped ^= s === 'L' ? 1 : 2; this.oni?.onStep(p.clone()); }
  /** what others need to know about my hands: closed, and a bit that flips whenever one lands */
  get handBits() { if (!this.asOni || this.phase !== 'hunt') return 0; const I = this.g.input, r = !I.vr && this.reachT > 0.15; return ((I.vr ? I.L.grip : r) ? 256 : 0) | ((I.vr ? I.R.grip : r) ? 512 : 0) | (this.tapped << 10); }
  HAND(s) { return s === 'L' ? this.HL : this.HR; }
  /** pose of someone hanging from the Oni's fist */
  #clutched(p) { const h = this.HAND(p.held.hand), t = this.g.time, d = _a.copy(this.H.pos).sub(h.pos).setY(0), yaw = Math.atan2(-d.x, -d.z), at = (x, y, z) => V(x, y, z).applyAxisAngle(UP, yaw).add(h.pos), q = (x) => Q().setFromEuler(new THREE.Euler(x, yaw, 0, 'YXZ')), j = (n) => 0.03 * Math.sin(t * 19 + n); return { head: at(j(0) * 0.4, 0.27, 0.06), yaw, L: { pos: at(-0.12 + j(1), 0.04 + j(2), -0.08), quat: q(0.5) }, R: { pos: at(0.13 + j(3), 0.05 + j(4), -0.08), quat: q(0.5) }, heldL: 'none', heldR: 'none' }; }
  script(id) {
    const p = this.pl.get(id); if (!p) return null;
    if (p.held && this.phase === 'hunt' && this.oni) return this.#clutched(p); const c = super.script(id); if (c?.gone && this.phase === 'cut1') return c; return c;
  }
  _scare(dt) {
    if (!this.kind) return false; if (this.kind === 'sack') { this.scare -= dt; if (this.scare < 0.7) this.g.hud.fadeOut(2.6); if (this.scare <= 0) { this.scare = 0; this.kind = ''; this.#outOfSack(); this.g.hud.tint(); this._ghost(); } return true; } const g = this.g, arms = this.kind === 'arms', len = arms ? 2.6 : 2.1, t = len - this.scare, h = this.HAND(this.by), P = g.player; this.scare -= dt;
    // the head goes where the hand goes, or between the teeth. Without arms you just fall over.
    const f = _b.set(0, 0, -1).applyQuaternion(this.H.quat), to = arms ? _a.copy(this.from).setY((this.gore.floor(this.from) ?? this.from.y - 0.6) + 0.16) : this.kind === 'eat' ? _a.copy(this.H.pos).addScaledVector(f, 0.42 - 0.36 * ss(0.5, 1.2, t)).add(V(0, -0.1, 0)) : _a.set(0, 0.1, 0).add(h.pos), k = arms ? ss(0.1, 0.75, t) ** 2 : ss(0, 0.3, t); if (P.pin) { P.pin.p.lerpVectors(this.from, to, k); P.recentre(); }
    if (!g.input.vr && this.oni) { const d = _c.copy(this.H.pos).sub(P.head.pos), y = Math.atan2(-d.x, -d.z); P.yaw += turn(P.yaw, y) * Math.min(1, dt * 8); g.input.look.pitch += (Math.min(1, Math.atan2(d.y, Math.hypot(d.x, d.z))) - g.input.look.pitch) * Math.min(1, dt * 8); }
    this.face = this.H.pos.clone(); if (this.kind === 'eat' && t > 0.95 && !this.bit) { this.bit = true; g.hud.tint(0x120000); g.hud.fade = 1; g.hud.fadeOut(9); } if (this.scare < 0.6) g.hud.fadeOut(3); if (this.scare <= 0) { this.scare = 0; this.kind = ''; this.bit = false; g.hud.tint(); if (this.own) this.own.visible = true; this._ghost(); } return true;
  }

  // ------------------------------------------------ the Oni's body
  _oniRoom() { return this.phase === 'hunt' && this.oni ? roomAt(this.w, this.H.pos.x, this.H.pos.y, this.H.pos.z)?.id : null; }
  #track(dt) {
    const g = this.g, P = g.player; if (this.victim === g.net.id) { this.H.pos.copy(P.head.pos); this.H.quat.copy(P.head.quat); for (const [a, b] of [[this.HL, P.L.vis], [this.HR, P.R.vis]]) { a.pos.copy(b.pos); a.quat.copy(b.quat); } this.bits = this.handBits; }
    else { const q = g.players.get(this.victim)?.pose; if (!q) return; const was = this.bits; this.bits = q[21]; if (was !== undefined && this.oni && this.go && this.phase === 'hunt') for (const [b, o] of [[1024, 7], [2048, 14]]) if ((was ^ this.bits) & b) this.oni.onStep(V(q[o], q[o + 1], q[o + 2])); const far = this.H.pos.distanceToSquared(_a.set(q[0], q[1], q[2])) > 16, k = far ? 1 : 1 - Math.exp(-dt * 14); [[this.H, 0], [this.HL, 7], [this.HR, 14]].forEach(([a, o]) => { a.pos.lerp(_a.set(q[o], q[o + 1], q[o + 2]), k); a.quat.slerp(_q.set(q[o + 3], q[o + 4], q[o + 5], q[o + 6]).normalize(), k); }); }
    // desktop Onis reach out when they search or tear; so does anyone searching a hiding place
    const vr = this.victim === g.net.id ? g.input.vr : !!(g.players.get(this.victim)?.pose?.[21] & 128), L = this.looking; if (L) { L.t += dt; const k = ss(0, 0.4, L.t) * (1 - ss(1.3, 1.6, L.t)); if (L.t > 2.4) this.#lookDone(); const to = V(...L.s.aim), d = to.clone().sub(this.H.pos).setY(0).normalize(), r = V(-d.z, 0, d.x); for (const [a, s] of [[this.HL, -1], [this.HR, 1]]) a.pos.lerp(_a.copy(to).addScaledVector(d, -0.18).addScaledVector(r, s * 0.2), k * (vr ? 0.75 : 1)); }
    else if (!vr && this.reachT > 0) { this.reachT -= dt; const k = Math.min(1, this.reachT * 5), f = _b.set(0, 0, -1).applyQuaternion(this.H.quat), r = _c.set(1, 0, 0).applyQuaternion(this.H.quat), z = this.go ? 1.5 : 1; for (const [a, s] of [[this.HL, -1], [this.HR, 1]]) a.pos.lerp(_a.copy(this.H.pos).addScaledVector(f, 0.62 * z).addScaledVector(r, s * 0.1 * z).add(V(0, s > 0 ? 0.04 * z : -0.2 * z, 0)), k); }
  }
  _moveOni(dt) {
    const o = this.oni; if (!o) return; if (this.scare > 0 && !this.kind) { o.tp.copy(o.p); o.update(dt); return; } this.wake += dt; this.holder.position.set(0, 0, 0); this.holder.scale.setScalar(1); this.holder.updateMatrixWorld(true);
    const h = this.H.pos, up = this.go ? h.y : h.y - 0.7, f = this.place.col.floor(h.x, up, h.z, 5), y = Number.isFinite(f) ? f : h.y - 1.5; this.foot = this.foot === undefined || Math.abs(this.foot - y) > 1.2 ? y : this.foot + (y - this.foot) * Math.min(1, dt * 14); const carry = [...this.pl.values()].find((p) => p.held)?.held.hand, dig = this.looking && this.looking.t < 1.3; o.grip(this.bits & 256 || carry === 'L' || dig, this.bits & 512 || carry === 'R' || dig); o.sackTo = [...this.pl.values()].some((p) => p.bag) ? 1 : 0; o.pose(this.H, this.HL, this.HR, dt, this.foot); o.p.set(h.x, this.go ? h.y - 0.7 : this.foot, h.z); o.state = this.me().hidden == null ? 'chase' : 'patrol'; if (!this.go) { const d = Math.hypot(h.x - (this.sx ?? h.x), h.z - (this.sz ?? h.z)); this.sx = h.x; this.sz = h.z; if (d < 2) this.stride += d; if (this.stride > 0.85) { this.stride = 0; o.onStep(_a.set(h.x, this.foot + 0.1, h.z).clone()); } }
    if (this.wake < 0.9 && this.victim !== this.g.net.id) { const s = Math.max(0.02, 1 - (1 - this.wake / 0.9) ** 3), c = this.wakeAt; this.holder.scale.setScalar(s); this.holder.position.set(...c).multiplyScalar(1 - s); }
  }
  /** Ritual n' Go Seek: who is close enough to seize, and the two-handed tear in VR */
  #hunt() {
    const g = this.g, P = g.player, vr = g.input.vr; this.target = null; const alive = [...this.pl.values()].filter((p) => !p.oni && !p.caught && !p.bag && g.players.get(p.id)?.h), pos = (p) => g.players.get(p.id).h.hp, clear = (h) => { const d = _c.copy(h).sub(P.head.pos), l = d.length(); return this.place.col.ray(P.head.pos, d.divideScalar(l), l) >= l - 0.12; };
    if (!vr) { const f = _b.set(0, 0, -1).applyQuaternion(P.head.quat); let best = 0; for (const p of alive) { const h = _a.copy(pos(p)); h.y -= 0.12; const d = h.clone().sub(P.head.pos), l = d.length(), c = d.dot(f) / l; if (l < 3.1 && c > (l < 1.4 ? 0.72 : 0.9) && c > best && clear(h)) { best = c; this.target = p.id; } } return; }
    const seg = (p, h) => { const a = pos(p); return Math.hypot(a.x - h.x, Math.max(0, h.y - a.y, a.y - 0.45 - h.y), a.z - h.z); };
    if (this.grab) { const { id, hand } = this.grab, o = hand === 'L' ? 'R' : 'L', I = g.input[o]; if (!g.input[hand].grip) { g.act('free', { id }); this.grab = null; this.pull = 0; return; } this.target = id; const d = P.L.vis.pos.distanceTo(P.R.vis.pos), c = this.#clutched({ held: { hand } }), cut = this.pl.get(id)?.cut || '', at = P[o].vis.pos;
      // which part the free hand is at: the head, or one of the arms
      if (!this.pull) { let z = 'head', zd = at.distanceTo(c.head) - 0.05; for (const s of ['L', 'R']) if (!cut.includes(s)) { const q = V(s === 'L' ? -0.2 : 0.2, -0.24, -0.02).applyAxisAngle(UP, c.yaw).add(c.head).distanceTo(at); if (q < zd) { zd = q; z = s; } } if (zd > 0.55) z = null; if (z !== this.zone) { this.zone = z; if (z) g.input.haptic(o, 0.25, 20); } } if (I.gripDown && this.zone) { this.pull = d; g.sound.play('seize'); g.input.haptic(o, 1, 80); } if (!I.grip) this.pull = 0; if (this.pull) { const k = (d - this.pull) / 0.3; if (k > 0.1) { g.input.haptic('L', Math.min(1, k), 30); g.input.haptic('R', Math.min(1, k), 30); } if (k > 0.5 && !this.creaked) { this.creaked = true; g.sound.play('crack', c.head); } if (k >= 1) { if (this.zone === 'head') g.act('rip', { id, hand: o }); else g.act('arm', { id, arm: this.zone, hand: o }); this.pull = 0; this.creaked = false; } } return; }
    for (const s of ['L', 'R']) { let b = null, bd = 0.42; for (const p of alive) { const d = seg(p, P[s].vis.pos); if (d < bd) { bd = d; b = p.id; } } if (b) { this.target = b; if (g.input[s].gripDown) { g.act('seize', { id: b, hand: s }); this.grab = { id: b, hand: s, sure: false }; g.input.haptic(s, 1, 120); return; } } }
  }
  /** shrinks someone into their plush */
  warp(id, root, c) { const s = c?.warp?.s ?? 1; root.scale.setScalar(s); if (s < 1) root.position.copy(c.warp.p).multiplyScalar(1 - s); else root.position.set(0, 0, 0); }
  update(dt) {
    const g = this.g, me = this.me(), P = g.player; seeThrough.time.value = g.time % 100; this.cool = Math.max(0, this.cool - dt); this.powerT = Math.max(0, this.powerT - dt); this.sackT = Math.max(0, this.sackT - dt); if (this.phase === 'hunt') this.pingIn = Math.max(0, this.pingIn - dt); this.#track(dt); this.red.update(dt); this.wisp.update(dt); this.shock.update(dt); this.scream.update(dt); this.#soulMove(dt); this.#arms();
    g.hud.veil(this.quiet && this.phase === 'hunt' && !me.oni && !me.caught && this.near2 < this.mon.range ? 0.62 * (1 - this.near2 / this.mon.range) ** 1.15 : 0);
    if (me.held && this.oni) { const c = this.#clutched(me); if (P.pin) { P.pin.p.copy(c.head); P.recentre(); } } if (me.bag || this.kind === 'sack') { const at = this.oni?.sackAt(_c); if (at && P.pin) { P.pin.p.copy(at); P.recentre(); } this.cloth?.position.copy(P.head.pos); if (this.cloth) { this.cloth.rotation.set(0.03 * Math.sin(g.time * 3), this.oni?.yaw || 0, 0.04 * Math.sin(g.time * 2.3)); } } if (this.inside && g.input.vr && P.pin && P.head.pos.distanceTo(P.pin.p) > 0.2) P.recentre();
    if (this.phase === 'gather' && (this.drawn = (this.drawn || 0) + 1) === 4) g.act('here'); // the first frames, which compile everything, are behind us
    if (this.asOni && this.go && this.phase === 'hunt') this.#hunt(); else this.target = null; if (this.asOni && this.phase === 'hunt') P.wantReach = this.reachT > 0;
    super.update(dt); this.#beam(dt, me); if (g.match !== this) return;
    this.#shine(dt);
    if (this.phase === 'cut2' && this.win === 'hiders' && !g.input.vr && P.pin && this.t > 6.6 && this.victim !== g.net.id) { const c = this.script(this.victim); if (c) { const x = c.head.x - P.head.pos.x, z = c.head.z - P.head.pos.z; P.yaw += turn(P.yaw, Math.atan2(-x, -z)) * Math.min(1, dt * 4); g.input.look.pitch += (-0.05 - g.input.look.pitch) * Math.min(1, dt * 4); } }
    if (this.asOni) { g.tvLight.intensity = 0; g.sound.loop('faint', this.phase === 'hunt' ? 0.075 * (this.hum || 0) : 0); }
  }
  /** who glows: gold for somebody the Oni can take, white and red while a ping shows everyone */
  #shine(dt) {
    const g = this.g, hunt = this.phase === 'hunt', N = this.pinged; if (N && ((N.t -= dt) <= 0 || !hunt)) this.pinged = null; const on = hunt && this.pinged, seen = new Set();
    for (const p of this.pl.values()) { if (p.id === g.net.id) continue; const ping = on && on.ids.has(p.id) && !p.caught; if (p.oni) { this.oni?.highlight(ping ? 'red' : null); if (ping && this.oni) { seen.add(p.id); this.#mark(p.id, this.H.pos, '#ff2a22'); } continue; } const q = g.players.get(p.id); q?.av?.highlight(this.asOni && hunt && !p.caught && (this.go ? p.id === this.target : !!p.out) ? 'gold' : ping ? 'white' : null); if (ping && q?.h) { seen.add(p.id); this.#mark(p.id, q.h.hp, '#ffffff'); } }
    for (const [id, s] of this.marks) s.visible = seen.has(id);
  }
  #mark(id, at, color) { let s = this.marks.get(id); if (!s) { s = blip(color); this.marks.set(id, s); this.group.add(s); } s.position.copy(at).y += 0.42; }
  /** a Yokai is about: every plush spits its beam at its owner, and lets them go again */
  #allBeams(t, me) {
    const g = this.g, l = g.tvLight, k = 1 - ss(8.9, 9.5, t); for (const p of this.pl.values()) { const c = this.script(p.id); let b = this.fan.get(p.id); if (!c?.chest || k <= 0.01) { if (b) b.m.visible = false; continue; } if (!b) this.fan.set(p.id, (b = new RedBeam(this.group, 26, 7))); const A = c.plush.pos.clone().add(V(0, 0.04, 0)), mine = p.id === g.net.id; b.set(A, c.chest, ss(6, 6.4, t), k * (0.85 + 0.2 * Math.sin(t * 40 + p.slot)) * (mine ? 0.4 : 1), t + p.slot * 0.37); if (k > 0.3 && Math.random() < 0.35) this.red.burst(A.lerp(c.chest, Math.random()), UP, 1, 0.8, 0.9); if (mine) { this.redLight = true; l.color.set(0xff2010); l.position.copy(c.plush.pos).y += 0.35; } }
    l.intensity = me.caught ? 0 : (this.go ? 2.4 : 1.2) * k * ss(6, 6.2, t) * (0.8 + 0.2 * Math.sin(t * 37)); this.ripple = Math.max(this.ripple, 0.8 * k); if (!g.input.vr && g.player.pin && t < 9.2) g.input.look.pitch += (-0.36 - g.input.look.pitch) * 0.06; else if (!this.go && t > 9.4) g.input.look.pitch += (-0.62 - g.input.look.pitch) * 0.08;
  }
  #beam(dt, me) {
    const g = this.g, P = g.player, t = this.t, v = this.oniP; if (this.phase === 'cut1' && me.oni && !this.mon.mask && t > 9) g.hud.black(true); if (this.mon.mask && this.phase === 'cut1' && t > 5.9) { this.#allBeams(t, me); return; } if (this.phase !== 'cut1' || !v || t < 5.9) { this.beam.set(_a, _b, 0, 0, 0); if (this.redLight) { this.redLight = false; g.tvLight.color.set(0x9fc4ff); g.tvLight.intensity = 0; } return; }
    const c = this.script(v.id); if (!c?.warp) return; const s = c.warp.s, A = c.warp.p.clone().add(V(0, 0.04, 0)), B = c.chest.clone().sub(c.warp.p).multiplyScalar(s).add(c.warp.p), k = 1 - ss(8.7, 9.2, t); this.beam.set(A, B, ss(6, 6.4, t), k * (0.9 + 0.2 * Math.sin(t * 40)) * (v.id === g.net.id ? 0.3 : 1), t);
    this.redLight = true; const l = g.tvLight; l.color.set(0xff2010); l.position.copy(A).y += 0.28; l.intensity = (this.go ? 2.4 : v.id === g.net.id ? 0.5 : 1.3) * k * ss(6, 6.2, t) * (0.8 + 0.2 * Math.sin(t * 37)); if (k > 0.3 && Math.random() < dt * 40) this.red.burst(A.clone().lerp(B, Math.random()), UP, 2, 0.8, 0.9); this.ripple = Math.max(this.ripple, 0.8 * k);
    if (v.id === g.net.id) { if (t > 7.1 && t < 8.9 && P.pin) { P.pin.p.copy(c.head).sub(c.warp.p).multiplyScalar(s).add(c.warp.p).y += 0.22 * (1 - s); P.recentre(); } if (t > 8.0) { g.hud.tint(0x3a0000); g.hud.fadeOut(1.7); } return; }
    // on a flat screen, look at whoever is being taken
    if (!g.input.vr && P.pin) { const own = this.script(g.net.id), back = !this.go && t > 9.2, w = back && own ? own.yaw : Math.atan2(-(B.x - P.head.pos.x), -(B.z - P.head.pos.z)), p = back ? -0.62 : -0.25; if (t < 9.9) { P.yaw += turn(P.yaw, w) * Math.min(1, dt * 4.5); g.input.look.pitch += (p - g.input.look.pitch) * Math.min(1, dt * 4.5); } }
  }
  _cue(s) {
    const g = this.g, v = this.oniP, c = v && this.script(v.id); if (['beam', 'suck', 'gulped', 'gasp'].includes(s)) { if (this.mon.mask) { g.sound.play(s); if (s === 'beam') for (const h of ['L', 'R']) g.input.haptic(h, 1, 900); return true; } const p = c?.warp ? c.warp.p : undefined; g.sound.play(s, v?.id === g.net.id ? undefined : p); if (s === 'beam') for (const h of ['L', 'R']) g.input.haptic(h, 1, v?.id === g.net.id ? 1200 : 200); if (s === 'gulped' && p) this.red.burst(p, UP, 90, 0.7, 2); return true; }
    if (s === 'ilost') { if (c) g.sound.play('ilost', v.id === g.net.id ? undefined : c.head); return true; } return false;
  }
  end() { const g = this.g; this.#outOfSack(); this.ghost?.av.dispose(); super.end(); g.sound.music(false); g.player.form(); this.#whole(); g.hud.tint(); g.tvLight.color.set(0x9fc4ff); for (const q of g.players.values()) if (q.av) { q.av.highlight(null); q.av.setCut(''); q.av.head.visible = q.av.wear.visible = true; q.av.root.scale.setScalar(1); q.av.root.position.set(0, 0, 0); } }

  // ------------------------------------------------ what the screen says
  /** the Oni's power and the next ping, in one line */
  #extra(vr) { const M = this.mon, b = vr ? 'TRIGGER' : 'Q', w = !M.power || M.mask ? '' : M.id === 'silbon' ? (this.sackT > 0 ? `SACK: ${Math.ceil(this.sackT)} s TO LIVE` : this.go ? `${b}: INTO THE SACK` : 'SACK: EMPTY') : this.powerT > 0 ? `${M.power}: ${Math.ceil(this.powerT)} s` : M.id === 'wraith' ? (this.soul ? `${b}: LET THE SOUL OUT` : 'SOUL: NONE YET') : M.id === 'ghoul' && !this.go ? 'EAT: READY' : `${b}: ${M.power}`; return [w, this.go ? `NEXT PING IN ${Math.ceil(this.pingIn)}` : ''].filter(Boolean).join('   ') || undefined; }
  _say(s, me, tim) {
    const g = this.g, vr = g.input.vr, ph = this.phase, who = g.nameOf(this.victim), left = [...this.pl.values()].filter((p) => !p.oni && !p.caught).length - (this.masked && !me.oni ? 1 : 0), all = this.pl.size - 1, cool = Math.ceil(this.cool); if (s.big) s.list = LIST_HIDER;
    if (ph === 'gather') return { title: "RITUAL N' GO SEEK", note: 'Stand by your plush. Waiting for the others...', big: false };
    if (ph === 'over' || ph === 'lost') { const w = this.win === 'oni'; return { title: w ? 'THE ONI WINS' : 'THE HIDERS WIN', note: w ? 'Nobody is left.' : `${left} of ${all} survived.`, big: false }; }
    if (ph === 'cut1' && this.t > 6 && this.mon.mask) return { title: me.oni && this.t > 9.2 ? 'YOU ARE THE YOKAI' : 'STEP 4', note: this.t < 7.4 ? 'Every plush is spitting its beam!' : this.t < 9.2 ? 'It has everyone... and it lets go.' : me.oni ? 'Nobody knows. Act like one of them.' : 'Nobody was taken. One of you is the Yokai.', warn: true, big: false };
    if (ph === 'cut1' && this.t > 6) { const t = this.t; if (me.oni) return { title: 'IT CHOSE YOU', note: t < 8.8 ? 'Your plush is pulling you in!' : 'You are the Oni now.', warn: true, big: false }; if (this.go || t < 10) return { title: 'STEP 4', note: t < 6.9 ? 'Something is wrong with a plush...' : `${who} is being pulled in!`, warn: true, big: false }; return { title: 'STEP 4', note: t < this.swapAt ? `${who} is the Oni now.` : 'Set your plush down on the counter.', big: false }; }
    if (me.caught) return s;
    if (me.bag) return { title: 'IN THE SACK', timer: `0:${String(Math.ceil(this.sackT)).padStart(2, '0')}`, warn: true, note: 'You cannot get out. If somebody comes near, you scream.', big: false };
    if (this.masked) {
      const ping = this.go && ph === 'hunt' ? `NEXT PING IN ${Math.ceil(this.pingIn)}` : undefined;
      if (ph === 'hunt' && me.oni) return { title: 'YOU ARE THE YOKAI', timer: tim, warn: this.left < 11, note: `${vr ? 'Pull a TRIGGER' : 'Press Q'} to transform. There is no way back. ${left} left.`, big: false, extra: ping }; if (ph === 'hunt') return { ...s, title: this.go ? 'SURVIVE' : s.title, timer: tim, note: me.hidden != null ? s.note : `One of them is the Yokai. ${left} of ${all} alive.`, big: false, extra: ping };
      if (ph === 'head') return { title: me.oni ? 'BLEND IN' : 'RUN!', timer: tim, warn: true, note: me.oni ? 'You are the Yokai. Run along with the others.' : 'One of you is the Yokai, but who? Get away!', big: false }; if (ph === 'prep' && me.oni) return { ...s, title: 'BLEND IN', big: false, extra: 'YOU ARE THE YOKAI. NOBODY KNOWS.' };
    }
    if (me.oni) {
      if (ph === 'prep' || ph === 'head') return { step: 1, title: 'YOU WAKE IN', timer: tim, warn: this.left < 6, note: this.go ? 'They are running. Remember which way.' : 'You are inside your plush. They are finding places to hide.', big: false };
      if (ph === 'hunt') return this.go ? { title: 'HUNT THEM', timer: tim, warn: this.left < 11, note: this.grab ? (this.pull ? 'Pull your hands apart!' : `Grip ${this.zone === 'head' ? 'the HEAD' : this.zone ? 'an ARM' : 'the head or an arm'} with your OTHER hand and pull!`) : (vr ? 'Grab a player with GRIP, then rip off a head or an arm. ' : 'Get close. Click: head. R: arm. ') + `${left} left.`, extra: this.#extra(vr), big: false } : { step: 2, title: 'FIND THEM', timer: tim, warn: this.left < 11, note: this.looking ? 'Searching...' : (this.cool > 0 ? `Next search in ${cool} s. Touch anyone who runs. ` : vr ? 'Point at a hiding place and pull the trigger. ' : 'Look at a hiding place and click. ') + `${left} left.`, big: false, list: LIST_ONI, extra: this.#extra(vr) };
      if (ph === 'return') return { ...s, title: 'YOU LOST', note: me.back ? s.note : 'You are yourself again. Go back to the bathroom.', big: false }; if (ph === 'cut2') return { title: 'STEP 8', note: this.t < 4.9 ? 'Drink the salt water.' : this.t < SAY[0] ? 'You swallowed it.' : '"I Lost. I Lost. I Lost."', big: false }; return s;
    }
    if (this.go) { if (ph === 'head') return { title: 'RUN!', timer: tim, warn: true, note: `${who} is the Oni. Leave your plush and get away!`, big: false }; if (ph === 'hunt') return { title: me.held ? 'IT HAS YOU' : 'SURVIVE', timer: tim, warn: !!me.held || this.left < 11, note: me.held ? 'Struggle! It may lose its grip.' : this.last === g.net.id ? 'You are the last one. Stay alive!' : me.cut ? `You are bleeding. Lose the other arm and you die. ${left} left.` : `Keep away from the Oni. ${left} of ${all} alive.`, big: false, extra: `Next ping in ${Math.ceil(this.pingIn)}` }; return s; }
    if (ph === 'hunt') return { ...s, note: me.hidden != null ? 'If your TV turns off, the Oni is in the room.' : 'You are in the open. The Oni can see you glow through walls!' }; if (ph === 'cut2' && this.win === 'hiders' && this.t > SAY[0]) return { ...s, note: `${who}: "I Lost. I Lost. I Lost."` }; return s;
  }
}
