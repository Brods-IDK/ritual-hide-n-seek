// One round, as the player sees it: the ritual, hiding, the Oni, the TVs, and what the screen says to do next.
import * as THREE from 'three';
import { roomAt } from '../../shared/world.js';
import { PROPS } from '../../shared/props.js';
import { HIDE_REACH, fmtTime } from '../../shared/config.js';
import { Builder } from './builder.js';
import { FURNITURE } from './furniture.js';
import { OniView } from './oniview.js';
import { makePlush, makeTV, makeGlass, makeGPS } from './items.js';
import { crtMaterial } from './screens.js';
import { cutPose, seat, CUES1, CUES2, SWAP } from './cut.js';
import { Drops, glowMaterial } from './fx.js';
import { Gore } from './gore.js';
const V = (...a) => new THREE.Vector3(...a), _a = V(), _b = V(), UP = V(0, 1, 0);
const _red = new THREE.Color(0x3c0203), glowGeo = {};
function spotGeometry(type) { return (glowGeo[type] ||= (() => { const b = new Builder(); FURNITURE[type](b, {}); const P = [], N = [], I = []; for (const [k, q] of Object.entries(b.b)) { if (k === 'glass') continue; const o = P.length / 3; for (const v of q.p) P.push(v); for (const v of q.n) N.push(v); for (const i of q.i) I.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; })()); }

export class MatchView {
  constructor(game, place, m) {
    this.g = game; this.place = place; this.w = place.world; this.m = m; this.group = place.group; game.scene.add(this.group); this.phase = 'ritual'; this.left = 0; this.t = 0; this.pl = new Map(m.slots.map((id, i) => [id, { id, slot: i, step: 1, tv: null, hidden: null, caught: false, back: false }])); this.plush = {}; this.tv = {}; this.oni = null; this.room = null; this.near = []; this.glow = {}; this.hiding = null; this.t0 = performance.now() / 1000; this.holdT = 0; this.cue = 0; this.beat = 0; this.scare = 0;
    this.go = m.kind === 'goseek'; this.baths = this.w.bathAll || this.w.basinSlots; this.counters = this.w.counterAll || this.baths; this.swapAt = SWAP; this.cues = { cut1: CUES1, cut2: CUES2 }; this.endAt = 9.4;
    const def = this.w.def, B = this.w.basin, q = !B && def.bath.r % 2, wg = B ? new THREE.RingGeometry(0.02, B.gold ? 1.3 : 1.36, 48, 12) : new THREE.PlaneGeometry(q ? 0.96 : 1.7, q ? 1.7 : 0.96, 22, 14); wg.rotateX(-Math.PI / 2); this.water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x5f8f96, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.62, depthWrite: false })); this.water.position.set(...this.w.bathCenter).y = B ? B.y : 0.3; this.group.add(this.water); this.wp = wg.attributes.position.array.slice(); this.ripple = 0;
    this.drops = new Drops(this.group); this.gore = new Gore(game, this.group, place.col); { const w = this.w.water, b = this.w.basin, c = this.w.bathCenter; this.gore.water = b ? (p) => Math.hypot(p.x - c[0], p.z - c[2]) < 1.42 && p.y < 1 && p.y > 0.2 : (p) => p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1 && p.y < w.y1 + 0.3 && p.y > w.y0 - 0.1; } this.bloody = 0; this.quiet = false; this.gps = this._gps(); this.me = () => this.pl.get(game.net.id) || { step: 1, caught: true, slot: 0 }; game.player.col = place.col; this._start(this.me().slot);
  }
  _start(k) { const s = this.w.def.spawn; this.g.player.spawn(s.x - Math.floor(k / 2) * 0.55, 0, s.z + (k % 2 ? 0.28 : -0.28), s.yaw); }
  _cut(ph, t, p) { return cutPose(ph, t, this.baths[p.slot], this.counters[p.slot]); }
  sync(m) {
    const old = this.phase; this.phase = m.phase; this.left = m.left; for (const p of m.players) Object.assign(this.pl.get(p.id) || {}, p); const me = this.me(), g = this.g;
    if (old !== m.phase) this._enter(m.phase);
    if (me.hidden !== this.hiding) { const s = me.hidden != null ? this.w.spots[me.hidden] : null; if (s) this._climbIn(s); else if (this.hiding != null) this._climbOut(this.w.spots[this.hiding]); this.hiding = me.hidden; }
    for (const p of this.pl.values()) {
      const show = p.tv && !['return', 'cut2'].includes(m.phase) ; const cur = this.tv[p.id], key = p.tv ? p.tv.p.join() : ''; if (show && cur?.key !== key) { cur?.o.removeFromParent(); const mat = crtMaterial(null, { static: true, lines: 90 }), cos = g.players.get(p.id)?.info.cos || g.profile.cos, t = makeTV(cos.tv, 0.24, mat); t.group.scale.setScalar(1.5); t.group.position.set(p.tv.p[0], p.tv.p[1], p.tv.p[2]); t.group.rotation.y = p.tv.p[3]; this.group.add(t.group); this.tv[p.id] = { o: t.group, mat, key, on: 0, room: p.tv.room }; g.sound.play('tvon', t.group.position); } else if (!p.tv && cur) { cur.o.removeFromParent(); delete this.tv[p.id]; }
    }
  }
  _enter(ph) {
    const g = this.g, S = g.sound; this.t = 0; this.t0 = performance.now() / 1000; this.cue = 0; if (ph === 'cut1' || ph === 'cut2') { g.dropAll(); g.hud.toastT = 0.01; this.swapped = false; this._pin(ph); g.hud.fade = 1; g.hud.fadeIn(1.4); }
    if (ph === 'prep') { this._free(); g.toast('One minute. Find a room!', 4, '#ffe14d'); S.play('tick'); }
    if (ph === 'hunt') { this.oni = new OniView(this.w, { look: g.profile.cos.oni }); this.group.add(this.oni.root); this.oni.onStep = (p) => S.play('step', p); this.oni.onState = (s) => { const p = this.oni.p.clone().setY(this.oni.p.y + 1.6); if (s === 'chase') S.play('growl', p); if (s === 'search') S.play('creak', p); if (s === 'listen' && Math.random() < 0.5) S.play('growl', p); }; S.play('rise', V(...this.w.bathCenter)); g.toast('The Oni is awake.', 4, '#ff5a4d'); }
    if (ph === 'return') { this.oni?.vanish(); S.play('bell'); g.toast('The Oni is gone. Return to the bathroom!', 5, '#74ff9a'); } if (ph === 'lost') g.toast('The Oni found everyone.', 5, '#ff5a4d');
  }
  _pin(ph) { const me = this.me(); if (me.caught) return; const c = this._cut(ph, this.t, me); this.g.player.pinTo(c.head, c.yaw); if (!this.g.input.vr) this.g.input.look.pitch = -0.62; }
  _free() { const me = this.me(), s = this.counters[me.slot].stand; this.g.player.unpin(); this.g.input.look.pitch = 0; if (!me.caught) this.g.player.spawn(s[0], 0, s[2], this.g.player.yaw); this.g.hud.fade = 1; this.g.hud.fadeIn(1.8); }
  _climbIn(s) { const g = this.g; g.dropAll(); g.player.pinTo(V(...s.pos), s.yaw); g.hud.hide(s.view, V(...s.pos), s.yaw, this.group); g.hud.fade = 1; g.hud.fadeIn(2.2); g.sound.play('creak'); this.gps.position.set(-0.13, -0.095, -0.165); this.gps.rotation.set(-0.25, 0.35, 0.08); this.gps.scale.setScalar(0.62); g.hud.shroud.add(this.gps); g.toast(g.input.vr ? 'Hidden. Hold the trigger to climb out.' : 'Hidden. Hold click to climb out.', 4); this.holdT = -1; }
  _climbOut(s) { const g = this.g; g.hud.hide(null); g.player.unpin(); g.player.spawn(s.stand[0], s.stand[1], s.stand[2], s.yaw); g.hud.fade = 1; g.hud.fadeIn(2.2); g.sound.play('creak'); }
  caught(m) {
    const g = this.g, p = this.pl.get(m.id); if (!p) return; this._corpse(m.id, m); p.caught = true; if (m.id !== g.net.id) { g.toast(`${g.nameOf(m.id)} was caught.`, 4, '#ff5a4d'); g.sound.play('scream', this.oni?.p); return; }
    g.hud.splat(4, 22);
    g.dropAll(); g.hud.hide(null); this.hiding = null; this.scare = 2.3; g.input.look.pitch = 0; g.player.frozen = true; g.sound.play('scream'); g.input.haptic('L', 1, 700); g.input.haptic('R', 1, 700);
  }
  /** what the Oni leaves behind: a body, its head and a lot of blood */
  _corpse(id, { spot, lost = 'head', cut = '', hand = null, keep = 0, thrown = true } = {}) {
    const g = this.g, mine = id === g.net.id, q = g.players.get(id), info = mine ? g.profile : q?.info, av = mine ? g.self : q?.av, p = this.pl.get(id), s = this.w.spots[spot ?? p?.hidden ?? -1]; if (!info || !av || (!mine && !q.pose && !s)) return null;
    const at = s ? V(s.stand[0], s.stand[1] + 0.62, s.stand[2]) : mine ? g.player.head.pos.clone() : q.h.hp.clone(), yaw = s ? s.yaw : av.yaw, S = g.sound; this.gore.body(id, info, at, yaw, { lost, cut }); this.gore.burst(at.clone().setY(at.y - 0.1), UP, 26, 2.6, 7); S.play('gush', at);
    if (lost === 'head' && thrown) this.gore.head(av, at, mine ? g.player.head.quat : q.h.hq, hand, keep); if (!mine && at.distanceTo(g.player.head.pos) < 2.2) g.hud.splat(3.5, 9); return at;
  }
  onOni(m) { this.left = m.left; this.oni?.see(m.o); }
  /** plush, TV and torch on the belt; TV already on the floor */
  grabbables() {
    const g = this.g, me = this.me(), out = []; if (me.caught || this.phase.startsWith('cut') || this.hiding != null) return out; const hip = (k) => g.self.hipPos(k, V());
    if (this.phase === 'ritual' && me.step < 4 && !g.holding('plush')) out.push({ pos: hip('plush'), label: 'Plush', key: 'Digit1', r: 0.24, take: () => { if (me.step === 1) g.act('grab'); g.sound.play('grab'); return { kind: 'plush', drop: () => g.sound.play('grab') }; } });
    if (this.phase === 'prep' || this.phase === 'hunt') { if (!me.tv && !g.holding('tv')) out.push({ pos: hip('tv'), label: 'Box TV', key: 'Digit2', r: 0.24, take: () => this._tvItem() }); const t = this.tv[g.net.id]; if (t) out.push({ pos: t.o.position.clone().setY(t.o.position.y + 0.15), label: 'Pick up your TV', r: 0.3, take: () => { g.act('liftTv'); return this._tvItem(); } }); }
    if (!g.holding('torch')) out.push({ pos: hip('torch'), label: 'Flashlight', r: 0.12, vrOnly: true, take: () => { g.sound.play('grab'); return { kind: 'torch', drop: () => {} }; } }); return out;
  }
  _tvItem() { this.g.sound.play('grab'); return { kind: 'tv', drop: (p) => this.placeTv(p) }; }
  placeTv(p) { const g = this.g, q = V().copy(p); if (!g.input.vr) q.copy(g.player.head.pos).add(_a.set(0, -0.2, -0.55).applyAxisAngle(UP, g.self.yaw)); this.place.col.resolve(q, 0.17); const y = this.place.col.floor(q.x, q.y + 0.1, q.z); if (y === -Infinity) return; const me = g.player.head.pos, yaw = Math.atan2(me.x - q.x, me.z - q.z); g.act('tv', { p: [q.x, y, q.z, yaw].map((v) => Math.round(v * 1000) / 1000) }); g.sound.play('drop', q); }
  /** a held plush touching the bath water */
  tryDunk(click) { const g = this.g, me = this.me(), h = g.holding('plush'); if (!h || me.step !== 3 || this.phase !== 'ritual') return; const w = this.w.water, p = g.player[h].pos; const inside = g.input.vr ? _a.set(0, -0.09, -0.07).applyQuaternion(g.player[h].hold.quat).add(g.player[h].hold.pos) && [_a, p].some((q) => q.x > w.x0 && q.x < w.x1 && q.y > w.y0 - 0.1 && q.y < w.y1 + 0.03 && q.z > w.z0 && q.z < w.z1) : click && Math.hypot(g.player.head.pos.x - this.water.position.x, g.player.head.pos.z - this.water.position.z) < 1.75; if (inside) { g.release(h, true); g.act('dunk'); return true; } }
  dunked(id) { const b = this.baths[this.pl.get(id)?.slot ?? 0], p = V(...(b.rest || b.water)); this.g.sound.play('splash', p); this.drops.burst(p, V(0, 1, 0), 40, 0.6, 1.6); this.ripple = 1; }
  /** hiding places the player could use from here; returns true if the trigger was used */
  hideInput(side, ray, trig) {
    const g = this.g, me = this.me(); if (me.caught || this.hiding != null || !['prep', 'hunt'].includes(this.phase) || g.held[side]) return false; const best = this._aimed(ray);    if (!best) return false; if (!me.tv) { if (trig) g.toast('Put your TV down in this room first.', 3, '#ffe14d'); return 'tv'; } g.hideBeam[side].show(g.player[side].pos, best.p); this.aimed = best.s; if (trig) g.act('hide', { spot: best.s.id }); return true;
  }
  /** the nearby hiding place a hand points at */
  _aimed(ray) { let best = null, bd = 1e9; for (const s of this.near) { const b = this._bounds(s), t = ray.intersectBox(b, _b), inside = b.containsPoint(ray.origin); if (!t && !inside) continue; const d = inside ? 2.9 : ray.origin.distanceTo(_b); /* what you point at wins over what you stand in */ if (d < bd && d < 3) { bd = d; best = { s, p: t ? _b.clone() : V(...s.pos) }; } } return best; }
  _bounds(s) { return (s.box ||= (() => { const b = new THREE.Box3(), d = PROPS[s.type], c = Math.round(Math.cos((s.prop.r * Math.PI) / 2)), n = Math.round(Math.sin((s.prop.r * Math.PI) / 2)); spotGeometry(s.type).computeBoundingBox(); const q = spotGeometry(s.type).boundingBox; for (const x of [q.min.x, q.max.x]) for (const z of [q.min.z, q.max.z]) for (const y of [q.min.y, q.max.y]) b.expandByPoint(V(s.prop.x + x * c + z * n, s.prop.y + y, s.prop.z - x * n + z * c)); void d; return b; })()); }
  _near(me) { const g = this.g; return this.w.spots.filter((s) => { if (me.tv && s.room !== me.tv.room) return false; const b = this._bounds(s); return Math.min(b.distanceToPoint(g.player.head.pos), b.distanceToPoint(g.player.L.pos), b.distanceToPoint(g.player.R.pos)) < HIDE_REACH - 0.7 && roomAt(this.w, ...g.player.head.pos.toArray())?.id === s.room; }); }
  _tone(id, me, taken) { return taken.has(id) ? '#ff5a4d' : me.tv ? '#7dffb0' : '#ffc84a'; }
  _highlight(dt) {
    const g = this.g, me = this.me(), on = !me.caught && this.hiding == null && ['prep', 'hunt'].includes(this.phase); this.near = on ? this._near(me) : [];
    const taken = new Set([...this.pl.values()].map((p) => p.hidden)); for (const s of this.near) if (!this.glow[s.id]) { const m = new THREE.Mesh(spotGeometry(s.type), glowMaterial('#7dffb0')); m.position.set(s.prop.x, s.prop.y, s.prop.z); m.rotation.y = (s.prop.r * Math.PI) / 2; this.group.add(m); this.glow[s.id] = { m, k: 0 }; }
    for (const [id, q] of Object.entries(this.glow)) { const s = this.w.spots[id], want = this.near.includes(s) ? (this.aimed === s ? 1.5 : 0.55 + 0.12 * Math.sin(g.time * 4)) : 0; q.k += (want - q.k) * Math.min(1, dt * 9); q.m.material.uniforms.k.value = q.k; q.m.material.uniforms.c.value.set(this._tone(+id, me, taken)); q.m.visible = q.k > 0.02; } this.aimed = null;
  }
  _gps() { const o = makeGPS(), c = document.createElement('canvas'); c.width = 128; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.046), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(0, 0.022, 0.0152); o.add(s); o.userData.write = (l) => { const k = l.join(); if (o.userData.k === k) return; o.userData.k = k; const x = c.getContext('2d'); x.fillStyle = '#9db86a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#1b2410'; x.font = '19px "DotGothic16", monospace'; x.fillText('GPS LINK', 8, 22); x.fillRect(6, 30, 116, 2); l.slice(0, 5).forEach((q, i) => x.fillText(q, 8, 52 + i * 18)); t.needsUpdate = true; }; return o; }
  /** world pose for a player during a cutscene, or null */
  script(id) { if (!this.phase.startsWith('cut')) return null; const p = this.pl.get(id); if (!p || p.caught) return null; return this._cut(this.phase, this.t, p); }
  /** where a player's plush lies when nobody is holding it */
  _lies(p) {
    if (this.go || this.phase === 'ritual' || this.phase === 'cut1' || (p.oni && !this.mon.mask && this.phase !== 'cut2' && this.phase !== 'return')) { const s = this.baths[p.slot], b = V(...(s.rest || s.water)); return { pos: b.setY(b.y - 0.065 + 0.008 * Math.sin(this.g.time * 2 + p.slot)), rot: [Math.PI / 2 - 0.12, p.slot * 1.1 + 0.05 * Math.sin(this.g.time * 0.6), 0] }; }
    const s = this.counters[p.slot]; return seat({ to: s.rest || s.top }, Math.atan2(-(s.top[0] - s.stand[0]), -(s.top[2] - s.stand[2])));
  }
  update(dt) {
    const g = this.g, me = this.me(), S = g.sound, H = g.player.head.pos; { const n = performance.now() / 1000; this.left = Math.max(0, this.left - (n - (this.clk ?? n))); this.clk = n; this.t = n - this.t0; } this.place.cull(H); this.place.sky?.update(dt); this.drops.update(dt);
    { const p = this.water.geometry.attributes.position, a = p.array; this.ripple *= Math.exp(-dt * 0.7); const k = 0.0025 + this.ripple * 0.016; for (let i = 0; i < a.length; i += 3) a[i + 1] = k * (Math.sin(this.wp[i] * 13 + g.time * 3.1) + Math.sin(this.wp[i + 2] * 17 - g.time * 2.6) + Math.sin((this.wp[i] + this.wp[i + 2]) * 9 + g.time * 1.7)); p.needsUpdate = true; this.water.geometry.computeVertexNormals(); }
    // cutscenes: sounds, droplets, moving from bath to counter
    const cut = this.phase.startsWith('cut'); if (cut) {
      const cues = this.cues[this.phase]; while (this.cue < cues.length && this.t >= cues[this.cue][0]) { const s = cues[this.cue++][1]; if (!this._cue(s)) S.play(s); if (s === 'stab') { this.ripple = 1; g.input.haptic('R', 0.9, 90); for (const p of this.pl.values()) if (!p.caught) { const at = V(...this.baths[p.slot].water); this.drops.burst(at, V(0, 1, 0), 24, 0.8, 1.5); at.y += 0.1; this.gore.burst(at, V(0, 0.8, 0), 9, 1.7, 1); } this.bloody = Math.min(1, this.bloody + 0.34); } if (s === 'spit') for (const p of this.pl.values()) { const c = this.script(p.id); if (!c || c.swallow) continue; const d = c.plush.pos.clone().setY(c.plush.pos.y + 0.16).sub(c.mouth), far = Math.max(1, d.length() / 0.6); d.normalize().y += 0.12 * (far - 1); for (let i = 0; i < 5; i++) setTimeout(() => this.drops.burst(c.mouth, d, 14, 0.12, 2.6 * Math.sqrt(far)), i * 80); } }
      if (this.phase === 'cut1') { if (this.t > this.swapAt - 0.45 && !this.swapped) { g.hud.fadeOut(4); if (this.t >= this.swapAt) { this.swapped = true; this._pin('cut1'); g.hud.fadeIn(3); } } if (this.t > this.swapAt + 4.6) g.hud.fadeOut(3); } else if (this.t > this.endAt) g.hud.fadeOut(2.5);
    }
    // plushies: on the belt, in the hand, in the bath, or on the counter
    for (const p of this.pl.values()) {
      const c = this.script(p.id), info = p.id === g.net.id ? g.profile : g.players.get(p.id)?.info; if (!info) continue; const w = c && c.plush !== undefined ? c.plush : p.step >= 4 ? this._lies(p) : null;
      const k = info.cos.plush; let o = this.plush[p.id]; if (w && (!o || o.k !== k)) { o?.o.removeFromParent(); o = this.plush[p.id] = { o: makePlush(k), k }; this.group.add(o.o); } if (o) { o.o.visible = !!w; if (w) { o.o.position.copy(w.pos); o.o.rotation.set(w.rot[0], w.rot[1], w.rot[2], 'YXZ'); } }
      if (c?.glass) { p.gl ||= this.group.add(makeGlass(info.cos.glass)) && this.group.children.at(-1); p.gl.position.copy(c.glass.pos); p.gl.visible = true; } else if (p.gl) p.gl.visible = false;
    }
    if (this.redK !== this.bloody) { this.redK = (this.redK || 0) + (this.bloody - (this.redK || 0)) * Math.min(1, dt * 0.9); if (Math.abs(this.redK - this.bloody) < 0.004) this.redK = this.bloody; this.water.material.color.setHex(0x5f8f96).lerp(_red, this.redK * 0.94); this.water.material.opacity = 0.62 + 0.26 * this.redK; }
    this.gore.update(dt, (s) => (this.oni && this.HAND ? this.HAND(s) : null)); this._highlight(dt);
    // the TVs go dark while the Oni is in the room
    const oniRoom = this._oniRoom(); let mineTv = null; for (const [id, t] of Object.entries(this.tv)) { const want = t.room === oniRoom ? 0 : 1; if (want !== t.want) { if (t.want !== undefined) S.play(want ? 'tvon' : 'tvoff', t.o.position); t.want = want; } t.on += (want - t.on) * Math.min(1, dt * 7); t.mat.uniforms.uOn.value = t.on; if (id === g.net.id) mineTv = t; }
    if (mineTv) { const l = g.tvLight, f = 0.8 + 0.2 * Math.sin(g.time * 31) * Math.sin(g.time * 13); l.position.copy(mineTv.o.position); l.position.y += 0.2; l.position.x += Math.sin(mineTv.o.rotation.y) * 0.35; l.position.z += Math.cos(mineTv.o.rotation.y) * 0.35; l.intensity = 0.9 * mineTv.on * f; S.loop('static', 0.35 * mineTv.on, l.position); } else { g.tvLight.intensity = 0; S.quiet('static'); }
    this._moveOni(dt); const od = this.oni?.root.visible && this.phase === 'hunt' && !me.oni ? this.oni.p.distanceTo(_a.copy(H).setY(H.y - 0.6)) : 99, chased = this.oni?.state === 'chase' && od < 9 && !this.quiet; this.near2 = od; S.loop('dread', S.song?.on ? 0.12 : ['prep', 'head', 'hunt', 'lost'].includes(this.phase) ? 0.55 : 0.28); if (chased || this.loopChase) { this.loopChase = chased; S.loop('chase', chased ? 0.35 : 0); }
    if (od < 6 && !me.caught && !this.quiet) { this.beat -= dt; if (this.beat <= 0) { S.play('heart'); this.beat = 0.45 + od * 0.12; g.input.haptic('L', 0.15 + 0.35 * (1 - od / 6), 40); g.input.haptic('R', 0.15 + 0.35 * (1 - od / 6), 40); } }
    if (this.hiding != null) { if (g.input.vr && g.player.head.pos.distanceTo(g.player.pin.p) > 0.22) g.player.recentre(); const names = [...this.pl.values()].filter((p) => p.hidden != null && p.id !== g.net.id).map((p) => (g.voice.levelOf(p.id) > 0.02 ? '> ' : '  ') + g.nameOf(p.id)); this.gps.userData.write([(g.voice.talking ? '> ' : '  ') + 'YOU', ...names]); const dn = g.input.R.trigger || g.input.L.trigger; if (!dn) this.holdT = 0; else if (this.holdT >= 0 && (this.holdT += dt) > 0.7) { g.act('unhide'); this.holdT = -1; } }
    if (this.scare > 0 && !this._scare(dt)) { const f = _a.set(0, 0, -1).applyQuaternion(g.player.head.quat).setY(0).normalize(), o = this.oni; if (o) { o.state = 'grab'; o.root.visible = true; const sh = Math.sin(g.time * 60) * 0.012, z = (0.5 + 0.35 * Math.max(0, this.scare - 1.9)) * (o.scale || 1); o.root.rotation.y = Math.atan2(f.x, f.z); o.root.position.set(0, 0, 0); o.root.updateMatrixWorld(true); const face = o.b.head.localToWorld(_b.set(0, 0.09, -0.1)); o.root.position.set(H.x + f.x * z - face.x + sh, H.y - face.y + sh, H.z + f.z * z - face.z); this.face = V(H.x + f.x * z, H.y, H.z + f.z * z); } this.scare -= dt; if (this.scare < 0.7) g.hud.fadeOut(2.2); if (this.scare <= 0) this._ghost(); }
    this._hud();
  }
  _ghost() { const g = this.g, s = this.w.def.spawn; g.player.frozen = false; g.player.unpin(); g.player.spawn(s.x, 0, s.z, s.yaw); g.hud.fadeIn(1); g.toast('You were caught. Wander as a spirit until the round ends.', 6, '#9fc4ff'); }
  // what a round with a player as the Oni does differently
  _say() { return null; }
  _cue() { return false; }
  _oniRoom() { return this.phase === 'hunt' && this.oni && !this.oni.fresh ? this.oni.room : null; }
  _moveOni(dt) { this.oni?.update(dt); }
  _scare() { return false; }
  /** a player left the round */
  gone(id) { this.pl.delete(id); this.plush[id]?.o.removeFromParent(); delete this.plush[id]; this.tv[id]?.o.removeFromParent(); delete this.tv[id]; }
  /** direction to a place on the map for the arrow on the screen */
  _arrow(x, z) { const g = this.g, H = g.player.head.pos, st = this.w.stairs[0], up = H.y > 2.4; if (st && up) { if (H.x < st.x1 + 0.2 && H.z < st.z0 - 0.1 || H.x < st.x0) { x = st.x1 + 0.6; z = 6.0; } else { x = st.x0 - 0.5; z = 7.0; } } const e = new THREE.Euler().setFromQuaternion(g.player.head.quat, 'YXZ'), w = Math.atan2(-(x - H.x), -(z - H.z)) - e.y; return Math.round(Math.atan2(Math.sin(w), Math.cos(w)) * 8) / 8; }
  _hud() {
    const g = this.g, me = this.me(), vr = g.input.vr; let s; const def = this.w.def, tim = fmtTime(this.left), waits = [...this.pl.values()].filter((p) => !p.caught);
    const arrow = (x, z) => this._arrow(x, z);
    if (me.caught) s = { step: 9, title: 'YOU ARE A SPIRIT', note: 'The Oni got you. The living cannot see or hear you.', timer: this.phase === 'hunt' ? tim : '', big: false };
    else if (this.phase === 'ritual') { if (me.step === 1) s = { step: 1, title: 'STEP 1', note: vr ? 'Reach to your LEFT hip and hold GRIP to take the plush.' : 'Press 1 to take the plush from your waist.' }; else if (me.step === 2) s = { step: 2, title: 'STEP 2', note: 'Follow the arrow to the bathroom.', arrow: arrow(def.bath.x, def.bath.z) }; else if (me.step === 3) s = { step: 3, title: 'STEP 3', note: !g.holding('plush') ? 'Take the plush from your waist again.' : vr ? 'Push the plush into the bath water.' : 'Go to the bath and click to put the plush in.', arrow: arrow(def.bath.x, def.bath.z) }; else s = { step: 4, title: 'STEP 3 DONE', note: `Waiting for the others (${waits.filter((p) => p.step === 4).length}/${waits.length}).` }; s.big = true; }
    else if (this.phase === 'cut1') s = { step: 4, title: 'STEP 4', note: this.t < SWAP ? '"I found you."' : this.t > 10.4 ? '"You are the Oni now."' : 'Set it down on the counter.', big: false };
    else if (this.phase === 'prep') s = { step: me.hidden != null ? 7 : me.tv ? 6 : 5, title: 'THE ONI WAKES IN', timer: tim, warn: this.left < 11, big: me.hidden == null, note: me.hidden != null ? 'You are hidden. Voices go out over the GPS.' : !me.tv ? (vr ? 'Take the TV from your RIGHT hip. Let go of it over the floor of a room.' : g.holding('tv') ? 'Go to a room and click to put the TV on the floor.' : 'Press 2 to take the box TV from your waist.') : vr ? 'Point at a glowing hiding place and pull the trigger.' : 'Look at a glowing hiding place and click.' };
    else if (this.phase === 'hunt') s = { step: 7, title: 'STAY HIDDEN', timer: tim, warn: this.left < 11, big: false, note: me.hidden != null ? 'If your TV turns off, the Oni is in the room.' : 'You are in the open! Hide!' };
    else if (this.phase === 'return') s = { step: 8, title: 'STEP 8', note: me.back ? `Waiting for the others (${waits.filter((p) => p.back).length}/${waits.length}).` : 'It is over. Go back to the bathroom.', arrow: me.back ? null : arrow(def.bath.x, def.bath.z), big: true };
    else if (this.phase === 'cut2') s = { step: 8, title: 'STEP 8', note: this.t < 5.4 ? 'Drink the salt water. Do not swallow.' : this.t > 6.9 ? '"I win. I win. I win."' : 'Spit it on the plush.', big: false };
    else s = { step: 9, title: 'THE ONI WINS', note: 'Nobody is left.', big: false };
    s = this._say(s, me, tim) || s;
    if (!g.settings.hud) s.big = false; if (['prep', 'head', 'hunt'].includes(this.phase)) { const n = Math.ceil(this.left); if (n !== this.lastN && n <= 10 && n > 0) g.sound.play('tick'); this.lastN = n; } g.hud.steps(s);
  }
  end() { const g = this.g; g.hud.steps(null); g.hud.hide(null); g.player.unpin(); g.player.frozen = false; g.dropAll(true); g.tvLight.intensity = 0; g.hud.clear(); this.gore.dispose(); g.sound.quiet('static', 'faint', 'dread', 'chase'); this.oni?.dispose(); for (const t of Object.values(this.tv)) t.o.removeFromParent(); this.place.dispose(); }
}
