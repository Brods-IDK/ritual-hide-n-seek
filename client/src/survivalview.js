// Survival Of The Fittest as you see it: looting, eating, shooting, boarding up doors, and the Onis that come for you.
import * as THREE from 'three';
import { OniView } from './oniview.js';
import { Gore } from './gore.js';
import { Beam, Drops, Shock, blip } from './fx.js';
import { makeGear, handPose } from './gear.js';
import { Disguise, makeClub } from './disguise.js';
import { bakeU } from './materials.js';
import { SURV, SURV_DIFFS, GEAR, levelOf } from '../../shared/survival.js';
import { inReach } from '../../shared/survmatch.js';
import { monster } from '../../shared/catalog.js';
import { ONI } from '../../shared/config.js';
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), FW = V(0, 0, -1), _a = V(), _b = V(), _c = V(), clamp = (v) => Math.min(1, Math.max(0, v)), mmss = (t) => { const s = Math.max(0, Math.ceil(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(); const FAR = 26, TAKE = 2.3, nameOf = (k) => monster(k).name;
const small = (t) => t === 'revolver' || t === 'pistol'; let icons = null; const muzzles = {};
/** where the shot leaves the gun, seen from its grip */
const muzzle = (t) => (muzzles[t] ||= (() => { const b = new THREE.Box3().setFromObject(makeGear(t)); return V(0, Math.max(0.01, b.max.y - 0.045), b.min.z); })());
/** a small picture of every item for the belt on the screen */
function drawIcons(r, env) {
  if (icons) return icons; const s = 128, ids = Object.keys(GEAR), c = document.createElement('canvas'); c.width = s * ids.length; c.height = s; const x = c.getContext('2d'), at = {}, rt = new THREE.WebGLRenderTarget(s, s, { samples: 4, colorSpace: THREE.SRGBColorSpace }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.01, 10), px = new Uint8Array(s * s * 4), xr = r.xr.enabled, tm = r.toneMapping, cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); sc.environment = env; sc.environmentIntensity = 1.2; const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(1, 2, 2); sc.add(d, new THREE.HemisphereLight(0xffffff, 0x887766, 1.6)); r.xr.enabled = false; r.setClearColor(0, 0);
  ids.forEach((t, i) => { at[t] = i; const o = makeGear(t), long = ['gun', 'melee'].includes(GEAR[t].kind) || t === 'boards'; const g = new THREE.Group(); g.add(o); if (long) o.rotation.y = -Math.PI / 2; g.rotation.set(0.25, long ? 0.25 : -0.5, long ? 0.6 : 0); sc.add(g); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(V()), R = b.getSize(V()).length() / 2; cam.position.copy(m).add(V(0, 0, (R * 0.92) / Math.sin((12 * Math.PI) / 180))); cam.lookAt(m); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, s, s, px); const im = x.createImageData(s, s); for (let y = 0; y < s; y++) im.data.set(px.subarray((s - 1 - y) * s * 4, (s - y) * s * 4), y * s * 4); for (let k = 0; k < im.data.length; k += 4) { const a = im.data[k + 3]; if (!a) continue; for (let j = 0; j < 3; j++) im.data[k + j] = 255 * Math.min(1, (im.data[k + j] / 255) ** 0.62 * 1.08); } x.putImageData(im, i * s, 0); sc.remove(g); });
  r.setRenderTarget(null); r.setClearColor(cc, ca); r.toneMapping = tm; r.xr.enabled = xr; rt.dispose(); return (icons = { c, at, s });
}
/** a line of text or a bar that floats over something and always faces you */
function plate(w, h, size) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(size, (size * h) / w, 1); s.renderOrder = 12; s.visible = false; s.userData = { x: c.getContext('2d'), t, w, h, life: 0 }; return s; }

/** one Oni: its body, and whatever it is doing to deserve its legend */
class Beast {
  constructor(view, id, kind) {
    this.view = view; this.id = id; this.kind = kind; this.w = { bathCenter: [0, 0, 0] }; const g = view.g, v = this.v = new OniView(this.w, { look: kind, scale: kind === 'gasha' ? 1.35 : 1 }); view.group.add(v.root); this.st = 'gone'; this.flags = 0; this.hp = 1; this.whistle = 2; this.t = 0; v.onStep = (p) => g.sound.step(kind, p);
    if (kind === 'akaoni') { this.club = makeClub(); this.club.position.set(0.08, -0.03, 0); this.club.rotation.set(0.35, 0, 0); this.club.traverse((o) => { o.castShadow = true; }); v.b.handR.add(this.club); }
    this.bar = plate(256, 26, 0.9); view.group.add(this.bar); this.p = V();
  }
  see(o) {
    const [, x, z, yaw, st, hp, f, y = 0] = o, v = this.v; if (st !== this.st) { if (st === 'rise') { this.w.bathCenter = [x, 0, z]; v.leaving = false; v.gone = 0; v.inner.rotation.y = 0; v.inner.position.y = 0; v.fresh = true; this.view.g.sound.play('rise', V(x, 0.5, z)); this.view.dust.burst(V(x, 0.1, z), UP, 40, 0.9, 1.6); } if (st === 'down') { v.vanish(); this.view.puff(V(x, y + 1, z)); } this.st = st; this.t = 0; } if (hp < this.hp - 0.005) this.barT = 4; this.hp = hp; this.flags = f; if (st !== 'gone') v.see([x, y, z, yaw, st === 'down' ? 'patrol' : st, 'out', null]); if (st === 'gone') v.root.visible = false;
  }
  /** seen through */
  #thin(k) { if (this.k === k) return; this.k = k; for (const m of this.v.meshes) { const M = m.material, t = k < 1; if (M.transparent !== t) { M.transparent = t; M.needsUpdate = true; } M.opacity = k; M.depthWrite = !t; m.castShadow = !t && m.userData.part !== 'eyes'; } }
  update(dt) {
    const v = this.v, S = this.view.g.sound, me = this.view.g.player.head.pos; this.t += dt; v.update(dt); this.p.copy(v.root.position); const on = this.st !== 'gone' && this.st !== 'down', mask = on && (this.flags & 2) && this.st !== 'rise'; this.near = on ? Math.hypot(v.p.x - me.x, v.p.z - me.z) : 1e9;
    if (mask && !this.fake) { this.fake = new Disguise(this.id * 7 + this.view.day); this.view.group.add(this.fake.root); this.fake.old.copy(v.p); } if (this.fake) { this.fake.root.visible = !!mask; if (mask) this.fake.update(v.p, v.yaw, dt); }
    // up a wall: hand over hand, body close to it
    this.up = (this.up || 0) + ((this.flags & 64 && on ? 1 : 0) - (this.up || 0)) * Math.min(1, dt * 9); if (this.up > 0.01) { const u = this.up, a = this.t * 9; v.inner.rotation.x = 0.12 * u; for (const [s, g, q] of [['L', 1, 0], ['R', -1, Math.PI]]) { const r = Math.sin(a + q); v.b['arm' + s].quaternion.slerp(_q.setFromEuler(_e.set(2.35 + 0.55 * r, 0, g * 0.95)), u); v.b['fore' + s].rotation.y += u * g * (-0.55 + 0.35 * r); v.b['leg' + s].rotation.x += u * (0.75 - 0.5 * r); v.b['shin' + s].rotation.x -= u * (1.05 - 0.55 * r); } v.b.head.rotation.x += 0.45 * u; if ((this.claw = (this.claw || 0) - dt) < 0 && this.flags & 64) { this.claw = 0.35; if (this.kind !== 'gasha' && !mask) { S.play('scrape', v.p.clone().setY(v.p.y + 1.6)); this.view.dust.burst(_a.set(v.p.x - Math.sin(v.yaw) * 0.35, v.p.y + 1.7, v.p.z - Math.cos(v.yaw) * 0.35), UP, 5, 0.5, 0.8); } } } else v.inner.rotation.x = 0; v.inner.visible = !mask; if (mask) v.onStep = null; else if (!v.onStep) v.onStep = (p) => S.step(this.kind, p);
    this.fadeK = (this.fadeK ?? 1) + ((this.flags & 1 ? 0.07 : 1) - (this.fadeK ?? 1)) * Math.min(1, dt * 4); if (this.kind === 'yurei') this.#thin(this.fadeK > 0.97 ? 1 : Math.round(this.fadeK * 50) / 50);
    if (this.flags & 8 && on) { v.b.head.rotation.z += 0.5 * Math.sin(this.t * 5); v.b.head.rotation.x += 0.35; } if (this.club && this.flags & 4) { v.b.armR.rotation.x += 1.6; v.b.armR.rotation.z -= 0.5; }
    if (this.kind === 'silbon' && on && (this.whistle -= dt) < 0) { this.whistle = 6 + Math.random() * 4; const d = _a.copy(v.p).setY(v.p.y + 1.5).sub(me), l = d.length() || 1; S.whistle(d.multiplyScalar(Math.max(2.5, 34 - l) / l).add(me).clone()); }   // the closer he is, the further away it sounds
    this.barT = (this.barT || 0) - dt; const b = this.bar; b.visible = this.barT > 0 && on; if (b.visible) { b.position.set(v.p.x, v.p.y + (this.kind === 'gasha' ? 2.95 : 2.3), v.p.z); if (b.userData.hp !== this.hp) { b.userData.hp = this.hp; const { x, t } = b.userData; x.clearRect(0, 0, 256, 26); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(0, 0, 256, 26); x.fillStyle = '#e2383d'; x.fillRect(4, 4, 248 * this.hp, 18); t.needsUpdate = true; } b.material.opacity = Math.min(1, this.barT); }
  }
  dispose() { this.v.dispose(); this.fake?.dispose(); this.bar.removeFromParent(); this.bar.material.map.dispose(); this.bar.material.dispose(); }
}

export class SurvivalView {
  constructor(game, place, m) {
    this.g = game; this.place = place; this.m = m; this.w = place.world; this.def = this.w.def; this.group = place.group; game.scene.add(this.group); game.player.col = place.col; this.asOni = false; this.scare = 0; this.near = []; this.wheel = true; this.lamp = 0.3; this.handBits = 0; this.time = 0;
    this.pl = new Map(m.slots.map((id, slot) => [id, { id, slot, hidden: null, caught: false, step: 9, tv: true, hp: 100, food: 100, water: 100, slots: [null, null, null, null], held: -1, days: 0 }])); this.phase = 'prep'; this.left = this.total = m.prep; this.day = 1; this.diff = m.diff; this.bars = {}; this.items = new Map(); this.beasts = new Map(); this.shots = []; this.nums = []; this.cool = 0; this.slowT = 0;
    this.gore = new Gore(game, this.group, place.col); this.dust = new Drops(this.group, 360, 0xb9a88a, 0.035); this.dust.o.material.opacity = 0.55; this.sparks = new Drops(this.group, 160, 0xffd28a, 0.012); this.ring = new Shock(this.group, 0x9fd8ff); this.quake = new Shock(this.group, 0xff8a4a); this.beam = new Beam(game.scene, 0x7dffb0, 0.005);
    this.flash = new THREE.PointLight(0xffc070, 0, 9, 1.6); this.group.add(this.flash); this.spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 1), new THREE.MeshBasicMaterial({ color: 0xffe6a8, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.spark.visible = false; this.group.add(this.spark);
    this.lines = Array.from({ length: 10 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); o.visible = false; this.group.add(o); return { o, t: 0 }; }); this.li = 0; this.numbers = Array.from({ length: 4 }, () => { const s = plate(128, 64, 0.34); this.group.add(s); return s; });
    this.frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.9, toneMapped: false, fog: false })); this.frame.visible = false; this.group.add(this.frame); this.icons = drawIcons(game.r, game.scene.environment); game.self.belt([null, null, null, null]);
    // everybody starts in a ring around the middle, wherever there is room
    const s = this.def.spawn, n = m.slots.length, i = Math.max(0, m.slots.indexOf(game.net.id)); let x = s.x, z = s.z; for (let k = 0; k < 24; k++) { const a = (i / n) * 6.283 + k * 0.4, r = 1.5 + (k % 3) * 0.5; x = s.x + Math.sin(a) * r; z = s.z + Math.cos(a) * r; if (place.nav.free(x, z, true)) break; } game.player.form({ speed: SURV.SPEED, sprint: SURV.SPRINT, ...ONI.SWING.hider }); game.player.spawn(x, 0, z, Math.atan2(-(x - s.x), -(z - s.z))); game.input.look.pitch = 0; this.home = { x, z };
    // both kinds of light are prepared now, so that nightfall does not stutter
    const O = new OniView(this.w, { look: 'akaoni' }); this.group.add(O.root); O.root.visible = true; place.cull(game.player.head.pos); place.update(0.01, game.player.head.pos); place.sky.set('night', 'night', 0); this.g.torch.castShadow = true; this.g.scene.fog = place.sky.fog; game.dark.visible = true; game.lit.visible = false; game.torch2.visible = game.tvLight.visible = game.hemi.visible = false; game.r.compile(game.scene, game.cam); O.dispose(); this.#hour(); document.getElementById('hint').classList.add('right'); game.hud.popup('Survival Of The Fittest', `Find weapons, food and boards. It comes in ${mmss(m.prep)}.`, 6);
  }
  me() { return this.pl.get(this.g.net.id) || { caught: true, step: 9, tv: true, hidden: null, slots: [], held: -1, hp: 0, food: 0, water: 0 }; }
  script() { return null; } sync() {}
  gone(id) { const p = this.pl.get(id); if (!p) return; this.pl.delete(id); this.gore.bodies.get(id)?.av.dispose(); this.gore.bodies.delete(id); this.g.toast(`${this.g.nameOf(id)} is gone.`, 3); }
  /** light and air of the hour. Called by the game when the round starts, and all the time after that */
  air() { const g = this.g, sky = this.place.sky; bakeU.uDirect.value = 1; bakeU.uSight.value.setRGB(0, 0, 0); g.scene.fog = sky.fog; g.scene.background.copy(sky.now.fog); g.reach = 1.5; g.torch.distance = 26; }
  #hour() { const u = clamp(1 - this.left / (this.total || 1)), sky = this.place.sky, g = this.g; if (this.phase === 'prep') sky.set('dawn', 'noon', u); else if (this.phase === 'day') u < 0.55 ? sky.set('noon', 'noon', 0) : sky.set('noon', 'dusk', (u - 0.55) / 0.45); else if (this.phase === 'night') u < 0.12 ? sky.set('dusk', 'night', u / 0.12) : u > 0.86 ? sky.set('night', 'dawn', (u - 0.86) / 0.14) : sky.set('night', 'night', 0); const n = sky.now.stars; this.lamp = 0.3 + 0.75 * n; g.torch.castShadow = n >= 0.5; g.scene.environmentIntensity = 0.3 - 0.24 * n; g.scene.background.copy(sky.now.fog); }

  // ------------------------------------------------ what the server says
  sv(m) {
    const g = this.g, S = g.sound; if (m.e === 'state') {
      const was = this.phase, d0 = this.day; Object.assign(this, { phase: m.phase, left: m.left, total: m.total, day: m.day, diff: m.diff, bars: m.bars }); this.place.bars.set(m.bars); for (const q of m.players) { const p = this.pl.get(q.id); if (!p) continue; Object.assign(p, q, { caught: q.dead }); const t = (i) => p.slots[i]?.t || null, av = q.id === g.net.id ? g.self : g.players.get(q.id)?.av; if (av) { av.gear(q.dead ? null : t(q.held)); av.belt([0, 1, 2, 3].map((i) => (i === q.held || q.dead ? null : t(i)))); } }
      const ids = new Map(m.onis); for (const [id, b] of this.beasts) if (!ids.has(id)) { if (b.st !== 'gone') this.puff(b.p.clone().setY(b.p.y + 1)); b.dispose(); this.beasts.delete(id); } for (const [id, k] of m.onis) if (!this.beasts.has(id)) this.beasts.set(id, new Beast(this, id, k)); if (was !== m.phase || d0 !== m.day) this.#phase(was);
    } else if (m.e === 'onis') { for (const o of m.o) this.beasts.get(o[0])?.see(o); }
    else if (m.e === 'items') { for (const id of [...this.items.keys()]) this.#forget(id); m.list.forEach((it) => this.#lay(it)); } else if (m.e === 'item') { this.#forget(m.it.id); this.#lay(m.it); if (Math.hypot(m.it.x - g.player.head.pos.x, m.it.z - g.player.head.pos.z) < 12) S.play('drop', V(m.it.x, m.it.y, m.it.z)); } else if (m.e === 'gone') { const it = this.items.get(m.id); if (it) { S.play('grab', it.o.position.clone()); if (m.by === g.net.id) g.toast(`${GEAR[it.it.t].name} is on your waist.`, 1.8, '#ffe14d'); } this.#forget(m.id); }
    else if (m.e === 'lived') { const fresh = m.fresh || []; g.hud.popup(`Day ${m.day} survived.`, `+${m.yen} yen${fresh.length ? `   New in the documents: ${fresh.map(nameOf).join(', ')}` : ''}`, 6); S.play('win'); } else if (m.e === 'pay') { if (m.why === 'beaten') g.toast(`+${m.yen} yen`, 2.5, '#74ff9a'); } else if (m.e === 'fx') this.#fx(m);
  }
  #phase(was) {
    const g = this.g, S = g.sound; if (this.phase === 'night' && was === 'day') { S.play('bell'); g.toast(`Night is falling. ${SURV.NIGHT} more seconds.`, 4, '#9fb4ff'); } if (this.phase === 'prep' && was === 'night') S.play('bell'); if (this.phase === 'over') { g.hud.popup('Nobody is left.', `It ended on day ${this.day}.`, 7); S.play('lose'); }
  }
  #where(id) { return id === this.g.net.id ? this.g.player.head.pos.clone() : this.g.players.get(id)?.h?.hp.clone() || null; }
  #fx(m) {
    const g = this.g, S = g.sound, my = m.id === g.net.id, B = this.beasts.get(m.id), at = B && B.v.p.clone().setY(B.v.p.y + 1.5); switch (m.k) {
      case 'dawn': g.hud.popup(m.kinds.map(nameOf).join(', ') + (m.kinds.length > 1 ? ' are here.' : ' is here.'), `Day ${this.day}. Stay alive for ${mmss(SURV.DAY + SURV.NIGHT)}.`, 3.6); S.play('last'); break;
      case 'harder': setTimeout(() => { if (!this.dead) g.toast(`It gets worse: ${SURV_DIFFS[m.diff].name}, ${m.onis} Oni${m.onis > 1 ? 's' : ''} a day.`, 6, '#ff8a80'); }, 6000); break;
      case 'spot': if (at && B.kind !== 'gasha' && !(B.flags & 2)) S.play('growl', at); if (m.to === g.net.id && B?.kind !== 'gasha') { S.play('heart'); g.input.haptic('L', 0.3, 60); g.input.haptic('R', 0.3, 60); } break;
      case 'back': g.toast(`${nameOf(m.kind)} came back.`, 3.5, '#ff8a80'); break; case 'beaten': g.toast(`${this.#name(m.by)} beat ${nameOf(m.kind)}! It will be back.`, 4, '#74ff9a'); break;
      case 'reveal': if (at) { S.play('turn', at); this.puff(at); B.fake && (B.fake.root.visible = false); } break; case 'choke': if (at) S.play('gasp', at); break; case 'breath': if (at) S.play('breathe', at); break; case 'raise': case 'rush': if (at) S.play('growl', at); break; case 'wind': case 'leap': if (at) S.play('swish', at); break;
      case 'step': { const a = V(m.a[0], 1, m.a[1]), b = V(m.b[0], 1, m.b[1]); this.puff(a); this.puff(b); S.play('soulin', b); if (B) { B.v.p.copy(b).setY(0); B.v.tp.copy(B.v.p); } break; }
      case 'slam': { const p = V(m.p[0], (m.p[2] || 0) + 0.05, m.p[1]); this.quake.go(p, 4.5, 0.6, 0.8); this.dust.burst(p, UP, 90, 1.6, 2.4); S.play('quake', p); if (this.g.player.head.pos.distanceTo(p) < 9) for (const s of ['L', 'R']) g.input.haptic(s, 0.8, 200); break; }
      case 'crack': case 'smash': { const d = this.def.doors[m.door], p = V(d.x, 1.1, d.z); S.play(m.k === 'crack' ? 'splinter' : 'smash', p); this.dust.burst(p, UP, m.k === 'crack' ? 14 : 50, 1.4, 1.6); this.shaken = { id: d.id, t: 0.3 }; if (m.k === 'smash' && this.g.player.head.pos.distanceTo(p) < 8) g.toast('A barricade is down!', 3, '#ff8a80'); break; }
      case 'nail': { const d = this.def.doors[m.door]; S.play('nail', V(d.x, 1.1, d.z)); break; }
      case 'hurt': { const p = this.#where(m.id); if (!p) break; const o = m.by !== null && this.beasts.get(m.by), from = o ? _b.copy(p).sub(o.v.p).setY(0).normalize().clone() : UP; this.gore.burst(p.clone().setY(p.y - 0.18), from.add(_a.set(0, 0.35, 0)), 8, 1.8); S.play(o?.kind === 'ghoul' ? 'crunch' : 'stab', p); if (o) o.v.soak(0.15, o.kind === 'ghoul'); if (my) { g.hud.splat(1.6, 7); g.hud.sting(0.55); for (const s of ['L', 'R']) g.input.haptic(s, 0.9, 160); } break; }
      case 'dead': { const p = this.#where(m.id) || V(this.def.spawn.x, 0.6, this.def.spawn.z), info = my ? { name: g.profile.name, color: g.profile.color, cos: g.profile.cos } : g.players.get(m.id)?.info, yaw = my ? g.player.yaw : g.players.get(m.id)?.av?.yaw || 0; if (info) this.gore.body(m.id, info, p, yaw, { lost: '' }); this.gore.burst(p, UP, 26, 2.4, 4); S.play('gush', p); if (my) { g.hud.splat(5, 20); g.hud.sting(0.6); S.play('scream'); g.hud.popup('You are down.', m.by ? `${nameOf(m.by)} got you. If the others last until dawn, you come back.` : 'Hunger and thirst got you.', 6); } else g.toast(`${this.#name(m.id)} is down.`, 4, '#ff8a80'); break; }
      case 'again': { const b = this.gore.bodies.get(m.id); if (b) { b.av.dispose(); this.gore.bodies.delete(m.id); } if (my) { g.player.spawn(this.home.x, 0, this.home.z, g.player.yaw); g.hud.fade = 1; g.hud.fadeIn(1); g.toast(`The others made it. You are back with ${SURV.BACK} health.`, 6, '#74ff9a'); } break; }
      case 'screech': if (at) { S.play('screech', at); this.ring.go(at, 14, 0.8, 0.7); } if (m.hit.includes(g.net.id)) { g.hud.blur(2.75); this.slowT = 2.75; } break;
      case 'reload': { const p = this.#where(m.id); if (my) S.play('reload'); else if (p) S.play('reload', p); break; }
      case 'use': { const p = my ? undefined : this.#where(m.id), k = GEAR[m.item].kind; S.play(k === 'heal' ? 'mend' : k === 'food' ? 'bite' : 'drink', p); if (my && !g.input.vr) g.player.play('use', 0.7); break; }
      case 'swing': { const p = my ? undefined : this.#where(m.id); if (!my) S.play('swish', p); const o = this.beasts.get(m.hit); if (o && m.n) { const q = o.v.p.clone().setY(1.35); S.play('hit', q); this.gore.burst(q, _a.copy(q).sub(g.player.head.pos).setY(0.4).normalize().clone(), 6, 1.6); if (my) { this.#number(q, m.n); g.input.haptic('R', 0.8, 90); } } break; }
      case 'shot': this.#shot(m, my); break;
    }
  }
  #name(id) { return id === this.g.net.id ? 'You' : this.g.nameOf(id); }
  puff(p) { this.dust.burst(p, UP, 60, 1.5, 1.1); this.g.sound.play('puff', p); }
  #number(p, n) { const s = this.numbers[(this.ni = ((this.ni || 0) + 1) % 4)], { x, t } = s.userData; x.clearRect(0, 0, 128, 64); x.font = '54px "DotGothic16", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#200'; x.strokeText(String(n), 64, 34); x.fillStyle = '#ffe14d'; x.fillText(String(n), 64, 34); t.needsUpdate = true; s.position.copy(p).add(_a.set((Math.random() - 0.5) * 0.4, 0.75, 0)); s.userData.life = 1; }
  /** where a gun points and where its shots come out */
  #barrel(h, t, out) { const p = handPose(t); return out.copy(muzzle(t)).add(_c.set(...p)).applyQuaternion(h.quat).add(h.pos); }
  #bang(p, t) { this.g.sound.play(t, p); this.flash.position.copy(p); this.flash.intensity = 9; this.spark.position.copy(p); this.spark.rotation.set(Math.random() * 6, Math.random() * 6, 0); this.spark.scale.setScalar(small(t) ? 0.8 : 1.4); this.spark.visible = true; this.flashT = 0.055; }
  #shot(m, my) {
    const g = this.g, pl = g.players.get(m.id); const from = my ? this.#barrel(g.player.R.hold, m.gun, V()) : pl?.h ? this.#barrel(pl.h.R.hold, m.gun, V()) : V(...m.o); if (!my) { this.#bang(from, m.gun); if (pl?.av?.gearO) this.kick = [...(this.kick || []), { o: pl.av.gearO, t: 0 }]; } else if (!this.fired) this.#bang(from, m.gun); if (my) this.fired = Math.max(0, (this.fired || 0) - 1);
    let hurt = null; for (const [x, y, z, k] of m.hits) { const to = V(x, y, z), l = this.lines[(this.li = (this.li + 1) % this.lines.length)]; l.o.position.copy(from); l.o.lookAt(to); l.o.scale.z = from.distanceTo(to); l.o.visible = true; l.t = 0.09; const back = _a.copy(from).sub(to).normalize().clone(); if (k === 1) { hurt = to; this.gore.burst(to, back, 4, 1.6); } else if (k === 0) { this.dust.burst(to, back, 7, 0.8, 1.2); this.sparks.burst(to, back, 4, 1, 2); } } if (hurt) { g.sound.play('hit', hurt); if (my && m.n) { this.#number(hurt, m.n); g.sound.play('tick'); } }
  }

  // ------------------------------------------------ things lying around
  #lay(it) { const o = new THREE.Group(), m = makeGear(it.t), G = GEAR[it.t]; if (G.kind === 'gun' || G.kind === 'melee') m.rotation.z = Math.PI / 2; const b = new THREE.Box3().setFromObject(m); m.position.y -= b.min.y - 0.004; m.position.x -= (b.min.x + b.max.x) / 2; m.position.z -= (b.min.z + b.max.z) / 2; o.add(m); o.position.set(it.x, it.y, it.z); o.rotation.y = (it.id * 2.399) % 6.283; o.traverse((q) => { q.castShadow = false; }); const s = blip(0xfff2b0); s.material.depthTest = true; s.position.y = Math.max(0.16, b.max.y - b.min.y + 0.1); o.add(s); o.visible = false; this.group.add(o); this.items.set(it.id, { it, o, m, s, p: V(it.x, it.y + Math.min(0.12, (b.max.y - b.min.y) / 2), it.z) }); }
  #forget(id) { const q = this.items.get(id); if (!q) return; q.o.removeFromParent(); q.s.material.dispose(); this.items.delete(id); }
  grabbables() {
    const me = this.me(), g = this.g, out = []; if (me.caught) return out; const P = g.player.head.pos; for (const q of this.items.values()) if (Math.abs(q.p.x - P.x) < 3 && Math.abs(q.p.z - P.z) < 3 && this.#open(q)) out.push({ pos: q.p, label: GEAR[q.it.t].name + (q.it.n > 1 ? ` x${q.it.n}` : ''), r: 0.3, take: () => { this.#get(q.it.id); return null; } });
    if (g.input.vr && me.held < 0) for (let i = 0; i < 4; i++) if (me.slots[i]) out.push({ pos: g.self.beltPos(i, V()), label: '', r: 0.15, vrOnly: true, take: (s) => { if (s === 'R') { this.#slot(i); g.input.haptic('R', 0.5, 40); } else g.toast('Use your right hand.', 1.5); return null; } }); this.list = out; return out;
  }
  /** no wall between you and it. Looked up a few times a second */
  #open(q) { if (this.time - (q.seen ?? -9) > 0.25) { q.seen = this.time + Math.random() * 0.05; q.open = inReach(this.w.boxes, this.g.player.head.pos.toArray(), q.it); } return q.open; }
  #get(id) { this.g.act('get', { id }); }
  #slot(i) { const me = this.me(); if (me.held === i) i = -1; if (i >= 0 && !me.slots[i]) return; me.held = i; const t = (k) => me.slots[k]?.t || null; this.g.self.gear(t(i)); this.g.self.belt([0, 1, 2, 3].map((k) => (k === i ? null : t(k)))); this.cool = 0.2; this.g.sound.play('grab'); this.g.act('slot', { i }); }

  // ------------------------------------------------ hands
  /** 1 to 4 and the mouse wheel choose, G drops, R takes boards down */
  keys(I) {
    const me = this.me(); if (me.caught) { I.wheel = 0; return; } for (let i = 0; i < 4; i++) if (I.hit('Digit' + (i + 1)) || I.hit('Numpad' + (i + 1))) this.#slot(i); if (Math.abs(I.wheel) > 40) { const s = Math.sign(I.wheel); I.wheel = 0; for (let k = 1; k <= 5; k++) { const i = ((me.held + 1 + s * k + 50) % 5) - 1; if (i < 0 || me.slots[i]) { if (i !== me.held) this.#slot(i < 0 ? me.held : i); break; } } } if (I.hit('KeyG') && me.held >= 0) this.g.act('drop', { i: me.held }); if (I.hit('KeyR') && this.door && this.bars[this.door.id] > 0) this.#unbar();
  }
  #unbar() { this.g.act('unbar', { door: this.door.id }); if (!this.g.input.vr) this.g.player.play('nail', 0.5); }
  /** the doorway you look or point at */
  #doorAt(o, d) { let b = null, bs = 0.72; for (const q of this.def.doors) { const x = q.x - o.x, z = q.z - o.z, l = Math.hypot(x, z); if (l > 3.2) continue; const L = Math.hypot(x, 1.1 - o.y, z) || 1, c = l < 0.7 ? 0.8 : (x * d.x + (1.1 - o.y) * d.y + z * d.z) / L; if (c > bs) { bs = c; b = q; } } return b; }
  #frame(d, c) { this.frame.visible = !!d; if (!d) return; const x = d.axis === 'x'; this.frame.position.set(d.x, d.h / 2, d.z); this.frame.scale.set(x ? d.w : d.t + 0.06, d.h, x ? d.t + 0.06 : d.w); this.frame.material.color.set(c); }
  hideInput(s, ray, tr) {
    const g = this.g, I = g.input, me = this.me(); if (s === 'R' || !I.vr) this.beam.off(); if (me.caught) { this.#frame(null); return I.vr ? 'dead' : this.phase === 'over' ? '' : 'You come back at dawn if somebody is still standing'; }
    const o = ray.origin, d = ray.direction, H = me.slots[me.held], G = H && GEAR[H.t], left = s === 'L'; if (I.vr && left && me.held >= 0) return true;
    // reach for something from a little further away
    if (!G && I.vr) { let b = null, bs = 0.965; for (const q of this.items.values()) { const l = _a.copy(q.p).sub(o).length(); if (l > TAKE || l < 0.05) continue; const c = _a.dot(d) / l; if (c > bs && this.#open(q)) { bs = c; b = q; } } if (b) { this.beam.show(g.player[s].pos.clone(), b.p.clone(), 0x7dffb0); if (tr) this.#get(b.it.id); return true; } }
    if (!left) { const f = this.door = (!G || G.kind === 'boards') ? this.#doorAt(o, d) : null, n = f ? this.bars[f.id] || 0 : 0; this.#frame(f && (G?.kind === 'boards' ? n <= SURV.BAR_MAX - SURV.BAR : n > 0) ? f : null, G ? 0x7dffb0 : 0xffb04a); }
    if (!G) { if (I.vr && tr && !left && this.door && this.bars[this.door.id] > 0) this.#unbar(); return I.vr ? true : this.focus ? '' : this.door && this.bars[this.door.id] > 0 ? 'R: take one layer of boards down' : ''; }
    const R = g.player.R, hold = R.hold; let use = tr; if (I.vr && ['heal', 'food', 'water'].includes(G.kind) && this.cool <= 0 && hold.pos.distanceTo(g.player.head.pos) < 0.24) use = true;
    if (G.kind === 'gun') { const aim = I.vr ? _b.copy(FW).applyQuaternion(hold.quat).clone() : d.clone(); if (tr && this.cool <= 0) { const mag = H.mag; if (me.re) g.sound.play('empty'); else { const from = I.vr ? this.#barrel(hold, H.t, V()) : o.clone(); this.cool = G.rate; if (mag > 0) { this.fired = (this.fired || 0) + 1; H.mag--; } g.act('fire', { o: from.toArray(), d: aim.toArray() }); if (mag > 0) { this.#bang(this.#barrel(hold, H.t, V()), H.t); this.kick = [...(this.kick || []), { o: g.self.gearO, t: 0 }]; if (!I.vr) g.player.play('kick', 0.16); I.haptic('R', 1, small(H.t) ? 70 : 130); } else g.sound.play('empty'); } } if (I.vr) { const a = this.#barrel(hold, H.t, V()), far = Math.min(G.range, g.player.col.ray(a, aim, 30)); this.beam.show(a, a.clone().addScaledVector(aim, Math.min(far, 30)), 0xff4030); this.beam.m.material.opacity = 0.16; } return I.vr ? true : this.focus ? '' : 'Click: shoot   G: drop'; }
    if (G.kind === 'melee') { if (I.vr) { const v = R.vel, tip = _a.set(0, 0, -0.55).applyQuaternion(hold.quat).add(hold.pos), fast = v.length() > 2.1; if ((fast || tr) && this.cool <= 0) { this.cool = G.rate; g.act('swing', { p: tip.toArray() }); g.sound.play('swish'); } } else if (tr && this.cool <= 0) { this.cool = G.rate; g.act('swing', { d: d.toArray() }); g.player.play('swing', 0.42); g.sound.play('swish'); } return I.vr ? true : this.focus ? '' : 'Click: hit   G: drop'; }
    if (G.kind === 'boards') { if (tr && this.cool <= 0) { if (this.door) { this.cool = 0.7; g.act('bar', { door: this.door.id }); if (!I.vr) g.player.play('nail', 0.55); } else g.toast('Point at a doorway of a building.', 2); } return I.vr ? true : this.focus ? '' : this.door ? 'Click: board up this doorway   G: drop' : 'Look at a doorway to board it up   G: drop'; }
    if (G.kind === 'ammo') return I.vr ? true : this.focus ? '' : 'Guns load themselves from this   G: drop'; if (use && this.cool <= 0) { this.cool = 0.9; g.act('use'); } return I.vr ? true : this.focus ? '' : `Click: ${G.kind === 'heal' ? 'heal' : G.kind === 'food' ? 'eat' : 'drink'}   G: drop`;
  }

  // ------------------------------------------------ every frame
  update(dt) {
    const g = this.g, P = g.player, S = g.sound, I = g.input, me = this.me(), h = P.head.pos; this.time += dt; this.cool -= dt; this.left = Math.max(0, this.left - dt); this.near = me.held >= 0 ? [1] : [];
    if (I.vr && me.held >= 0 && this.wasGrip && !I.R.grip) this.#slot(me.held); this.wasGrip = I.R.grip; if (I.vr && I.R.aDown && me.held >= 0) g.act('drop', { i: me.held });
    if (!I.vr && !me.caught) { const f = _b.copy(FW).applyQuaternion(P.head.quat); this.focus = (this.list || []).some((q) => !q.vrOnly && _a.copy(q.pos).sub(P.head.pos).length() < TAKE && _a.normalize().dot(f) > 0.955); } if (this.slowT > 0) this.slowT -= dt; P.mult = this.slowT > 0 ? 0.85 : 1;
    // wheat bends round everybody who walks through it
    const push = this.place.push; push.length = 0; push.push([h.x, h.z, 0.75]); for (const b of this.beasts.values()) if (b.near < 30) push.push([b.v.p.x, b.v.p.z, b.kind === 'gasha' ? 1.5 : 0.95]); for (const [id, p] of g.players) if (this.pl.has(id) && p.h && push.length < 5 && Math.abs(p.h.hp.x - h.x) < 14) push.push([p.h.hp.x, p.h.hp.z, 0.7]);
    this.#hour(); this.place.cull(h); this.place.update(dt, h);
    for (const q of this.items.values()) { const d = Math.hypot(q.p.x - h.x, q.p.z - h.z); q.o.visible = d < FAR; q.s.visible = d < 9 && d > 0.8; if (q.s.visible) q.s.scale.setScalar(0.014 + 0.004 * Math.sin(this.time * 4 + q.it.id)); }
    let nearest = null, nd = 1e9, veil = 0, chase = false; for (const b of this.beasts.values()) { b.update(dt); if (b.near < nd) { nd = b.near; nearest = b; } if (b.st === 'chase' && b.near < 20 && !(b.flags & 2)) chase = true; if (b.kind === 'gasha') veil = Math.max(veil, clamp(1 - b.near / 17) * 0.5); } g.hud.veil(veil);
    if (this.shaken) { this.shaken.t -= dt; this.place.bars.shake(this.shaken.id, this.shaken.t > 0 ? this.shaken.t : 0); if (this.shaken.t <= 0) this.shaken = null; }
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { this.flash.intensity = 0; this.spark.visible = false; } } for (const l of this.lines) if (l.t > 0) { l.t -= dt; l.o.material.opacity = Math.max(0, l.t * 7); l.o.visible = l.t > 0; } if (this.kick) { for (const k of this.kick) { k.t += dt; if (k.o) k.o.rotation.x = k.t < 0.22 ? 0.42 * Math.sin((k.t / 0.22) * Math.PI) : 0; } this.kick = this.kick.filter((k) => k.t < 0.22); }
    for (const s of this.numbers) { const u = s.userData; if (u.life > 0) { u.life -= dt; s.visible = u.life > 0; s.position.y += dt * 0.5; s.material.opacity = Math.min(1, u.life * 2.5); } } this.dust.update(dt); this.sparks.update(dt); this.ring.update(dt); this.quake.update(dt); this.gore.update(dt, null);
    // what you hear: wind and cicadas by day, crickets by night, and your own blood when it is near
    const n = this.place.sky.now.stars; S.loop('hum', 0); S.loop('wind', 0.34); S.loop('cicada', this.def.survival === 'wheat' ? 0.3 * (1 - n) : 0.14 * (1 - n)); S.loop('crickets', 0.8 * n); const silent = nearest?.kind === 'gasha' || nearest?.flags & 2; S.loop('dread', silent || me.caught ? 0 : clamp(1 - nd / 22) * 0.7); S.loop('chase', chase && !me.caught && nd < 16 ? 0.7 : 0);
    this.#panel(me);
  }
  #panel(me) {
    const l = levelOf(this.day, this.m.diff), ph = this.phase, hud = this.g.hud, n = this.living(), on = this.g.settings.hud !== false; let note = ''; if (ph === 'prep') note = `Safe time. Search the buildings, then board up a doorway. ${l.onis > 1 ? l.onis + ' Onis come' : 'An Oni comes'} at the end.`; else if (ph === 'day') note = 'It knows where you are, and it can climb. Keep moving, hold a doorway or fight back.'; else if (ph === 'night') note = 'Night. Some of them get stronger in the dark. Hold out until dawn.'; else note = 'Nobody is left.'; if (me.caught && ph !== 'over') note = 'You are down. You come back at dawn if somebody survives.'; else if (ph !== 'over') { if (me.water <= 0 || me.food <= 0) note = me.water <= 0 && me.food <= 0 ? 'You are starving and dying of thirst!' : me.water <= 0 ? 'You are dying of thirst! Drink something.' : 'You are starving! Eat something.'; else if (me.hp <= 30) note = 'You are badly hurt. Use a heal.'; }
    hud.steps(on || ph === 'over' ? { title: `DAY ${this.day}  ${{ prep: 'PREPARE', day: 'DAY', night: 'NIGHT', over: 'THE END' }[ph]}`, timer: ph === 'over' ? '' : mmss(this.left), warn: ph === 'day' || ph === 'night', note, extra: `${SURV_DIFFS[this.diff].name}    ALIVE ${n}/${this.pl.size}    ONIS ${ph === 'prep' ? 0 : this.beasts.size}`, list: [] } : null);
    hud.vitals(me.caught ? null : { hp: me.hp, food: me.food, water: me.water, held: me.held, re: me.re, slots: [0, 1, 2, 3].map((i) => { const q = me.slots[i]; return q && { t: q.t, name: GEAR[q.t].name, n: q.n, mag: q.mag, size: GEAR[q.t].mag }; }) }, this.icons);
  }
  living() { let n = 0; for (const p of this.pl.values()) if (!p.caught) n++; return n; }
  end() {
    this.dead = true; document.getElementById('hint').classList.remove('right'); const g = this.g; for (const b of this.beasts.values()) b.dispose(); for (const id of [...this.items.keys()]) this.#forget(id); this.gore.dispose(); this.beam.off(); this.beam.m.removeFromParent(); this.beam.d.removeFromParent(); g.player.form(); g.player.anim = null; g.self.gear(null); g.self.belt([null, null, null, null]); for (const p of g.players.values()) if (p.av) { p.av.gear(null); p.av.belt([null, null, null, null]); } g.hud.steps(null); g.hud.clear(); g.sound.quiet('wind', 'crickets', 'dread', 'chase'); this.place.dispose();
  }
}
