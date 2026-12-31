// The apartment you load into: the TVs, remotes, tapes, queue squares and the cosmetics display.
import * as THREE from 'three';
import { LOBBY } from '../../shared/maps.js';
import { MONSTERS } from '../../shared/catalog.js';
import { GAMES, ONI_LOBBY } from '../../shared/onimaps.js';
import { makeTV, makeRemote, makeVHS, makeItem, makeGlass, makeKnife, makePlush } from './items.js';
import { SURV_LOBBY } from '../../shared/survmaps.js';
import { mainScreen, shopScreen, modeScreen, queueScreen, survQueueScreen, documentsScreen, voteScreen, monsterScreen } from './screens.js';
import { OniView, onisReady } from './oniview.js';
import { Avatar } from './avatar.js';
const V = (...a) => new THREE.Vector3(...a), _a = V(), _q = new THREE.Quaternion(), ray = new THREE.Raycaster();

/** What both lobbies share: TVs you can click, and things you can pick up and drop. */
class Base {
  constructor(game, place, def) { this.g = game; this.place = place; this.def = def; this.group = place.group; this.tvs = []; this.items = []; this.queues = []; game.scene.add(this.group); }
  tv(style, w, x, y, z, ry, screen, squash = 1) { const t = makeTV(style, w, screen.mat), q = { screen, mesh: t.screen, o: t.group, pos: V(x, y + w * 0.4, z), on: true }; t.group.position.set(x, y, z); t.group.rotation.y = ry; t.group.scale.z = squash; this.group.add(t.group); this.tvs.push(q); return q; }
  item(kind, home, ry, queue) { const o = kind === 'vhs' ? makeVHS() : makeRemote(this.g.profile.cos.remote), it = { kind, o, home, ry, queue, vel: V(), held: null, loose: 0, r: kind === 'vhs' ? 0.013 : 0.011 }; o.position.copy(home); o.rotation.y = ry; this.group.add(o); this.items.push(it); return it; }
  sendHome(it) { it.o.position.copy(it.home); it.o.rotation.set(0, it.ry, 0); it.vel.set(0, 0, 0); it.loose = 0; }
  /** things that can be picked up here */
  grabbables() { return this.items.filter((i) => !i.held && i.o.visible).map((i) => ({ pos: i.o.position, label: i.kind === 'vhs' ? 'READY tape' : 'Remote', take: (s) => { i.held = s; i.o.visible = false; this.g.sound.play('grab'); return { kind: i.kind, item: i, drop: (p, v) => this.drop(i, p, v) }; } })); }
  drop(i, p, v) { i.held = null; i.o.visible = true; i.o.position.copy(p); this.place.col.resolve(i.o.position, 0.03); i.vel.copy(v); i.loose = 0.01; if (i.kind === 'vhs' && i.o.position.distanceTo(this.queues[i.queue].slot) < 0.2) this.insert(i); }
  /** every remote in here is the one you wear */
  #remotes() { const id = this.g.profile.cos.remote; if (id === this.remoteId) return; const first = this.remoteId === undefined; this.remoteId = id; if (first) return; for (const i of this.items) if (i.kind === 'remote') { const n = makeRemote(id); n.position.copy(i.o.position); n.quaternion.copy(i.o.quaternion); n.visible = i.o.visible; i.o.removeFromParent(); this.group.add(n); i.o = n; } }
  things(dt) {
    this.#remotes(); const g = this.g; for (const i of this.items) {
      if (i.held) { if (i.kind === 'vhs' && g.input.vr) { _a.set(0, -0.045, -0.12).applyQuaternion(g.player[i.held].hold.quat).add(g.player[i.held].hold.pos); if (_a.distanceTo(this.queues[i.queue].slot) < 0.11) { g.release(i.held, true); this.insert(i); } } continue; }
      if (!i.loose) continue; i.loose += dt; i.vel.y -= 9.8 * dt; const p = i.o.position, h = this.place.col.sweep(p, _a.copy(i.vel).multiplyScalar(dt), i.r); if (h) { p.addScaledVector(_a, h.t); const n = h.n, d = i.vel.x * n.x + i.vel.y * n.y + i.vel.z * n.z; if (d < -0.6) g.sound.play('drop', p); i.vel.x -= n.x * d * 1.25; i.vel.y -= n.y * d * 1.25; i.vel.z -= n.z * d * 1.25; i.vel.multiplyScalar(0.72); i.o.rotation.x *= 0.5; i.o.rotation.z *= 0.5; } else p.add(_a); if (i.loose > 12 || p.y < -1) this.sendHome(i);
    }
  }
  /** a glowing square on the floor with its video recorder, tape and remote. vcr, tape, remote: where they are */
  square(q, { vcr, tape, remote }) {
      const col = new THREE.Color(q.color), h = q.s / 2, sq = new THREE.Group(); sq.position.set(q.x, 0.006, q.z); const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), edge = new THREE.MeshBasicMaterial({ color: col, toneMapped: false }); const f = new THREE.Mesh(new THREE.PlaneGeometry(q.s, q.s), mat); f.rotation.x = -Math.PI / 2; sq.add(f);
      for (const [w, d, x, z] of [[q.s, 0.035, 0, -h], [q.s, 0.035, 0, h], [0.035, q.s, -h, 0], [0.035, q.s, h, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), edge); e.position.set(x, 0.002, z); sq.add(e); }
      const vm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { c: { value: col }, k: { value: 0.3 } }, vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ', fragmentShader: 'uniform vec3 c; uniform float k; varying float y; void main(){ float a=pow(1.0-y,2.5)*k; gl_FragColor=vec4(c*a,1.0);} ' }); for (const [x, z, r] of [[0, h, 0], [-h, 0, Math.PI / 2], [h, 0, Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(q.s, 0.6), vm); w.position.set(x, 0.3, z); w.rotation.y = r; sq.add(w); } this.group.add(sq);
      // the little green display on the video recorder
      const c = document.createElement('canvas'); c.width = 128; c.height = 32; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.122, 0.03), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); const [vx, vz] = vcr; dm.position.set(vx + 0.12, 0.315, vz + 0.1635); this.group.add(dm);
      const slot = V(vx - 0.09, 0.315, vz + 0.17), tapeIt = this.item('vhs', V(tape[0], 0.013, tape[1]), 0.3, q.id); this.item('remote', V(remote[0], 0.256, remote[1]), 0.2); const box = new THREE.Box3(V(vx - 0.24, 0.1, vz - 0.2), V(vx + 0.24, 0.45, vz + 0.24)); return { def: q, mat, edge, vm, slot, tape: tapeIt, box, disp: { c, tx, s: '' } };
  }
  /** push a tape into the recorder */
  insert(i) { const g = this.g, q = g.queues[i.queue]; const no = (t) => { g.toast(t); g.sound.play('deny'); }; this.sendHome(i); if (q.host !== g.net.id) return no(q.host ? 'Only the host can start this queue.' : 'Step into the square first.'); if (!q.map) return no(this.noMap); g.sound.play('vhs', this.queues[i.queue].slot); g.setQueue(i.queue, { ready: true }); g.toast('Queue open! Others can join now.'); }
  /** the squares glow, count down, and tell people what to do */
  lines() {
    const g = this.g;
    for (const q of this.queues) {
      const Q = g.queues[q.def.id], mine = Q.members.includes(g.net.id), pulse = 0.5 + 0.5 * Math.sin(g.time * (Q.ready ? 7 : 2.2)); q.mat.opacity = (Q.host ? 0.26 : 0.16) + 0.1 * pulse; q.vm.uniforms.k.value = (Q.ready ? 0.9 : Q.host ? 0.5 : 0.28) * (0.7 + 0.3 * pulse); q.tape.o.visible = !Q.ready && !q.tape.held; if (Q.ready && q.tape.held) g.release(q.tape.held, true); const s = Q.ready ? `PLAY ${String(Math.ceil(Q.left)).padStart(2, '0')}` : Q.host ? '--:--' : '12:00'; if (q.disp.s !== s) { q.disp.s = s; const x = q.disp.c.getContext('2d'); x.fillStyle = '#04120a'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#5dffa0'; x.font = '26px "DotGothic16", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 64, 17); q.disp.tx.needsUpdate = true; }
      if (mine && Q.ready) { const n = Math.ceil(Q.left); if (n !== q.last) { q.last = n; g.sound.play('tick'); g.prepare(Q.size ? `${Q.map}-${Q.size}` : Q.map); g.toast(`${n}   ${Q.members.length}/${Q.max} in queue`, 1.4); } }
      else if (g.inQueue === q.def.id && Q.host && !mine && Q.waiting && (g.time | 0) % 4 === 0) g.toast(Q.ready ? 'This queue is full.' : 'Wait for the host to insert the READY tape.', 1.5);
    }
  }
  /** only nearby screens are redrawn */
  screens(me) { for (const t of this.tvs) { t.near = t.on && me.distanceTo(t.pos) < 9; if (t.near) t.screen.refresh(t.screen.state()); } }
  /** aim the remote. origin and direction in world space */
  aim(o, dir) { ray.set(o, dir); ray.far = 9; let best = null; for (const t of this.tvs) { if (!t.near || !t.on) continue; const h = ray.intersectObject(t.mesh, false)[0]; if (h && h.face.normal.clone().transformDirection(t.mesh.matrixWorld).dot(dir) < 0 && (!best || h.distance < best.h.distance)) best = { t, h }; } for (const t of this.tvs) if (t !== best?.t) t.screen.leave(); if (best && this.place.col.ray(o, dir, best.h.distance) < best.h.distance - 0.35) { best.t.screen.leave(); return null; } if (best && best.t.screen.point(best.h.uv)) this.g.sound.play('hover'); return best && { point: best.h.point, screen: best.t.screen }; }
}
export class Lobby extends Base {
  constructor(game, place) {
    super(game, place, LOBBY); this.noMap = 'Pick a map on TV 1 first.'; const G = this.group, tv = (...a) => this.tv(...a);
    tv('walnut', 1.5, 3.2, 0.42, 0.72, 0, mainScreen(game), 0.62); tv('cream', 1.2, -2.7, 0.42, 0.72, 0, shopScreen(game), 0.75); tv('red', 1.2, 3.2, 0.42, 8.88, Math.PI, modeScreen(game), 0.75);
    this.queues = LOBBY.queues.map((q) => {
      ['map', 'diff', 'max', 'time'].forEach((k, i) => tv(['walnut', 'cream', 'red', 'black'][(i + q.id) % 4], 0.8, q.x + (i % 2 ? 0.42 : -0.42), i < 2 ? 1.06 : 0.42, -0.1, 0, queueScreen(game, q.id, k), 0.95));
      return this.square(q, { vcr: [q.x + 0.82, 1.02], tape: [q.x + 0.32, 1.45], remote: [q.x - 0.85, 1.02] });
    });
    this.item('remote', V(3.2, 0.347, 2.62), 0.15); this.item('remote', V(-1.75, 0.256, 1.35), 0.2); this.item('remote', V(2.2, 0.256, 8.25), Math.PI);
    // mannequin wearing whatever you have on, and the item you are looking at
    this.doll = new Avatar({ name: 'YOU', color: game.profile.color, cos: game.profile.cos }); G.add(this.doll.root); this.dollAt = V(-4.35, 1.0 + 0.56, 0.3); this.stage = new THREE.Group(); this.stage.position.set(-1.0, 1.0, 0.27); G.add(this.stage); this.stageKey = '';
    const put = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); G.add(o); }; ['bear', 'frog', 'fox'].forEach((p, i) => put(makePlush(p), -4.75 + i * 0.4, 0.51, 0.27, Math.PI - 0.2 + i * 0.2)); ['tumbler', 'kiriko', 'ramune', 'chawan'].forEach((p, i) => put(makeGlass(p), -1.5 + i * 0.33, 0.51, 0.27, 0, 1.25)); ['santoku', 'tanto', 'bone', 'obsidian'].forEach((p, i) => put(makeKnife(p), -4.8 + i * 0.3, 0.13, 0.3, Math.PI / 2 + 0.2, 1.2)); ['cream', 'clear', 'gold'].forEach((p, i) => { const t = makeItem('tv', p); put(t, -1.45 + i * 0.45, 0.085, 0.25, 0.1, 1.1); });
  }
  update(dt) {
    const g = this.g, me = g.player.head.pos;
    this.things(dt);
    this.lines();
    this.screens(me);
    const d = this.doll; if (me.x < 0.5) { const pk = g.shopPick, cos = pk ? { ...g.profile.cos, [pk.cat]: pk.id } : g.profile.cos; d.set({ color: g.profile.color, cos }); const y = Math.PI + 0.45 * Math.sin(g.time * 0.5); _q.setFromAxisAngle(_a.set(0, 1, 0), y); const h = (s) => ({ pos: V(s * 0.17, -0.5 + 0.02 * Math.sin(g.time * 1.4 + s), -0.12).applyQuaternion(_q).add(this.dollAt), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, y, 0)) }); d.pose(this.dollAt, _q.clone(), h(-1), h(1), dt); d.root.visible = true; const k = pk && pk.cat !== 'wear' ? pk.cat + pk.id : ''; if (k !== this.stageKey) { this.stageKey = k; this.stage.clear(); this.oni?.dispose(); this.oni = null; if (pk?.cat === 'oni') { this.oni = new OniView({ bathCenter: [0, 0, 0] }, { look: pk.id, scale: 0.46 }); this.stage.add(this.oni.root); } else if (k) { const o = makeItem(pk.cat, pk.id), s = { glass: 2.4, tv: 1.5, knife: 1.7, plush: 1.3, remote: 3.2 }[pk.cat]; o.scale.setScalar(s); if (pk.cat === 'knife' || pk.cat === 'remote') { const w = new THREE.Group(); o.rotation.x = 0.5; w.add(o); w.position.y = 0.2; this.stage.add(w); } else { o.position.y = 0.02; this.stage.add(o); } } } this.stage.rotation.y = pk?.cat === 'oni' ? Math.PI + 0.5 * Math.sin(g.time * 0.6) : g.time * 0.7 + Math.PI; if (this.oni) { this.oni.see([0, 0, 0, 0, 'patrol', '', -1]); this.oni.update(dt); } } else d.root.visible = false;
  }
}

/** The lobby of Survival Of The Fittest: the main TV, the documents, and the squares with five TVs each. */
export class SurvivalLobby extends Base {
  constructor(game, place) {
    super(game, place, SURV_LOBBY); this.noMap = 'Pick a map on TV 5 first.'; this.tv('walnut', 1.5, 3.2, 0.42, 0.72, 0, mainScreen(game, 'survival'), 0.62); this.item('remote', V(3.2, 0.347, 2.62), 0.15);
    this.docs = this.tv('black', 1.5, -2.5, 0.42, 0.72, 0, documentsScreen(game), 0.62); this.item('remote', V(-1.55, 0.256, 1.5), 0.2);
    this.queues = SURV_LOBBY.queues.map((q) => { const z = q.z - 2.2, W = 0.74; [['max', -0.4, 1.02], ['diff', 0.4, 1.02], ['prep', -0.8, 0.42], ['size', 0, 0.42], ['map', 0.8, 0.42]].forEach(([k, x, y], i) => this.tv(['walnut', 'black', 'red', 'cream', 'black'][(i + q.id) % 5], W, q.x + x, y, z, 0, survQueueScreen(game, q.id, k), 0.95)); return this.square(q, { vcr: [q.x + 0.95, 1.12], tape: [q.x + 0.4, 1.55], remote: [q.x - 0.98, 1.12] }); });
  }
  update(dt) { this.things(dt); this.lines(); this.screens(this.g.player.head.pos); }
}

/** The Be The Oni lobby: one TV with everything on it, and a hall where the lobby votes. */
export class OniLobby extends Base {
  constructor(game, place) {
    super(game, place, ONI_LOBBY); this.tv('walnut', 1.5, 3.2, 0.42, 0.72, 0, mainScreen(game, 'oni'), 0.62); this.item('remote', V(3.2, 0.347, 2.62), 0.15); const v = ONI_LOBBY.vote;
    for (const x of v.three) for (const d of [-0.5, 0.5]) this.item('remote', V(x + d, 0.256, 1.35), 0.2 * Math.sign(d));
    this.sets = []; const row = (key, xs, list, stage, game2) => list.forEach((o, i) => { const t = this.tv(['walnut', 'red', 'black', 'cream'][(i + (stage === 'map' ? 1 : 0)) % 4], 1.62, xs[i], v.y, v.z, 0, voteScreen(game, stage, game2, o), 0.62); t.key = key; t.opt = o; t.k = 0; t.on = false; t.o.visible = false; this.sets.push(t); });
    row('mode', v.two, Object.keys(GAMES), 'mode'); for (const [id, q] of Object.entries(GAMES)) row('map' + id, q.maps.length > 2 ? v.three : v.two, q.maps, 'map', id);
    const O = ONI_LOBBY.onis; this.stageAt = [O.stage[0], 0, O.stage[1]]; this.monsters = MONSTERS.map((m, i) => { const t = this.tv(['red', 'walnut', 'black', 'cream', 'black', 'gold', 'walnut', 'red'][i], 1.36, O.x[i], O.y, O.z, 0, monsterScreen(game, m), 0.62); t.opt = m.id; return t; }); for (const x of [20.2, 24.2, 28.2]) this.item('remote', V(x, 0.256, 1.2), 0.2);
  }
  /** a photograph of each monster for its TV, taken once the models are here */
  #portraits() {
    const r = this.g.r, S = 512, rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20), key = new THREE.DirectionalLight(0xffd9b0, 4.2), rim = new THREE.DirectionalLight(0xff2a18, 5), fill = new THREE.HemisphereLight(0x8fa6ff, 0x301010, 1.1); key.position.set(-1.4, 1.6, 2.4); rim.position.set(1.8, 1.2, -2); sc.add(key, rim, fill); sc.background = new THREE.Color(0x050a30); cam.position.set(0.25, 1.72, 2.35); cam.lookAt(0, 1.5, 0);
    const buf = new Uint8Array(S * S * 4), was = r.xr.enabled; r.xr.enabled = false; for (const t of this.monsters) { const o = new OniView({ bathCenter: [0, 0, 0] }, { look: t.opt }); o.see([0, 0, 0, Math.PI, 'patrol', '', -1]); for (let i = 0; i < 40; i++) o.update(0.04); sc.add(o.root); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, S, S, buf); r.setRenderTarget(null); o.root.removeFromParent(); o.dispose(); const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) { const a = ((S - 1 - y) * S + i) * 4, b = (y * S + i) * 4; for (let k = 0; k < 3; k++) d.data[b + k] = LUT[buf[a + k]]; d.data[b + 3] = 255; } x.putImageData(d, 0, 0); t.screen.photo = c; t.screen.dirty = true; } r.xr.enabled = was; rt.dispose();
  }
  /** the Oni room: whichever one you look at stands in the circle */
  #onis(dt) {
    const g = this.g, me = g.player.head.pos; if (me.x < 17.4) { if (this.model) this.model.root.visible = false; return; } if (!this.shot && onisReady()) { this.shot = true; this.#portraits(); } const id = g.monsterPick || g.profile.cos.monster; if (this.model?.pick !== id && onisReady()) { this.model?.dispose(); this.model = new OniView({ bathCenter: [0, 0, 0] }, { look: id, legless: true }); this.model.pick = id; this.model.root.traverse((o) => { o.castShadow = false; }); this.group.add(this.model.root); g.sound.play('growl', V(...this.stageAt)); } const o = this.model; if (!o) return; o.root.visible = true; const [x, , z] = this.stageAt; o.see([x, 0.02, z, Math.PI + 0.7 * Math.sin(g.time * 0.45) + Math.atan2(me.x - x, me.z - z) * 0.5, 'patrol', '', -1]); o.update(dt);
  }
  update(dt) {
    const g = this.g, v = g.vote; this.#onis(dt); this.things(dt); const show = v.stage === 'mode' ? 'mode' : 'map' + v.game;
    // sets that are not needed switch off, shrink away, and the next ones take their place
    const busy = this.sets.some((t) => t.key !== show && t.k > 0.01); for (const t of this.sets) { const want = t.key === show && !busy && !(v.stage === 'start' && t.opt !== v.map); if (want && t.k === 0) g.sound.play('tvon', t.pos); if (!want && t.on) g.sound.play('tvoff', t.pos); t.on = want; t.k = Math.min(1, Math.max(0, t.k + (want ? dt * 1.8 : -dt * 2.2))); t.o.visible = t.k > 0; const e = 1 - (1 - t.k) ** 3; t.o.scale.set(Math.max(0.001, e), Math.max(0.001, e), Math.max(0.001, e * 0.62)); const U = t.screen.mat.uniforms; U.uOn.value = want ? Math.max(0, t.k * 1.6 - 0.6) : t.k * 0.4; U.uStatic.value = t.k < 0.92 ? 1 : 0; if (!t.on) t.screen.leave(); }
    this.screens(g.player.head.pos); if (v.stage === 'start') { if (v.left !== this.last) { this.last = v.left; g.sound.play('tick'); g.prepare(v.map); g.toast(`${v.left}`, 1.4); } } else this.last = null;
  }
}
// a bright, slightly crushed picture, the way an old set shows it
const LUT = Array.from({ length: 256 }, (_, i) => { const v = (i / 255) * 1.5, k = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); return Math.round(255 * Math.min(1, k) ** (1 / 2.2)); });
