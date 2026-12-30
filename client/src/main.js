import * as THREE from 'three';
import { Input, aimFromHand } from './input.js';
import { Player } from './player.js';
import { Hud } from './hud.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { Voice } from './voice.js';
import { Avatar, HELD } from './avatar.js';
import { Lobby, OniLobby } from './lobby.js';
import { MatchView } from './matchview.js';
import { OniMatchView } from './onimatchview.js';
import { loadOnis } from './oniview.js';
import { FOG } from './sky.js';
import { Beam } from './fx.js';
import { buildMaterials, bakeU } from './materials.js';
import { parseModels } from './models.js';
import { loadPlace, asset } from './scenery.js';
import { crtClock } from './screens.js';
import { LOBBY } from '../../shared/maps.js';
import { Vote } from '../../shared/vote.js';
import { CATALOG, START_YEN, cleanColor, cleanCosmetics, cleanName, FUR_COLORS } from '../../shared/catalog.js';

const V = (...a) => new THREE.Vector3(...a), $ = (id) => document.getElementById(id), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ritual.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ritual.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const ray = new THREE.Ray(), _a = V(), _b = V();

class Game {
  async init() {
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(1);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020204); this.cam = new THREE.PerspectiveCamera(74, 1, 0.03, 40); const saved = store.get('profile', {});
    this.profile = { name: saved.name ? cleanName(saved.name) : 'MONKEY' + Math.floor(100 + Math.random() * 900), color: saved.color ? cleanColor(saved.color) : FUR_COLORS[Math.floor(Math.random() * 5)], cos: cleanCosmetics(saved.cos), yen: Number.isFinite(saved.yen) ? saved.yen : START_YEN, owned: Array.isArray(saved.owned) ? saved.owned : [] };
    this.settings = { mic: 'open', voiceVol: 1, vol: 0.8, turn: 'snap', hud: true, ...store.get('settings', {}) }; this.time = 0; this.players = new Map(); this.queues = LOBBY.queues.map((q) => ({ id: q.id, host: null, map: null, diff: 1, max: 6, time: 180, ready: false, left: 15, members: [], waiting: 0 })); this.held = { L: null, R: null }; this.micBars = 0; this.match = null; this.places = {}; this.vote = new Vote().view();
    this.input = new Input(r, $('view')); this.player = new Player(this.input); this.scene.add(this.player.seat); this.player.seat.add(this.cam); this.cam.layers.set(0); this.sound = new Sound(); this.sound.vol = this.settings.vol; this.net = new Net((m) => this.on(m)); this.voice = new Voice(this.sound, this.net); this.voice.mode = this.settings.mic; this.voice.vol = this.settings.voiceVol; this.player.turn = this.settings.turn; this.hud = new Hud(this.cam);
    const say = (t, p) => { $('load').textContent = t; $('bar').style.width = `${p * 100}%`; }; try { await document.fonts.load('40px DotGothic16', 'A鬼✓'); } catch { /* falls back to monospace */ }
    say('Weaving tatami', 0.1); await buildMaterials((p) => say('Weaving tatami', 0.1 + p * 0.45)); say('Waking the monkeys', 0.6); parseModels(await asset('models.bin')); say('Tidying the apartment', 0.8); const place = await loadPlace('lobby');
    this.#lights(place); this.lobbyPlace = place; this.lobby = new Lobby(this, place); this.homes = { regular: { place, lobby: this.lobby } }; loadOnis(asset('onis.bin')); this.self = new Avatar({ name: this.profile.name, color: this.profile.color, cos: this.profile.cos }, { self: true }); this.scene.add(this.self.root); this.laser = { L: new Beam(this.scene, 0xff2a20, 0.0016), R: new Beam(this.scene, 0xff2a20, 0.0016) }; this.hideBeam = { L: new Beam(this.scene, 0x7dffb0, 0.006), R: new Beam(this.scene, 0x7dffb0, 0.006) };
    this.player.onTap = (s, p) => { if (this.time - (this.lastTap || 0) > 0.09) { this.lastTap = this.time; this.sound.play('tap', p); } }; this.player.onFall = () => { const s = this.match ? this.match.w.def.spawn : this.lobby.def.spawn; this.player.spawn(s.x, 0, s.z, s.yaw); }; this.player.col = place.col; const s = LOBBY.spawn; this.player.spawn(s.x, 0, s.z, s.yaw); this.#mode('lobby');
    addEventListener('resize', () => this.#size()); this.#size(); r.compile(this.scene, this.cam); this.net.connect(() => ({ name: this.profile.name, color: this.profile.color, cos: this.profile.cos })); r.setAnimationLoop((t, f) => this.frame(t, f)); say('Ready', 1); this.#menu();
  }
  #size() { if (this.r.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 88 : 74; this.cam.updateProjectionMatrix(); }
  #lights(place) {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x1a1410); const q = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 4.5) })); q.position.set(0, 5, 0); const f = new THREE.Mesh(new THREE.BoxGeometry(20, 1, 20), new THREE.MeshBasicMaterial({ color: 0x4a3018 })); f.position.y = -4; env.add(q, f); this.scene.environment = new THREE.PMREMGenerator(this.r).fromScene(env, 0.03).texture; void place;
    this.lit = new THREE.Group(); const h = new THREE.HemisphereLight(0xffe2ba, 0x6a4a30, 1.15), d = new THREE.DirectionalLight(0xffe0b0, 1.5); d.position.set(0.5, 3, 1.2); this.lit.add(h, d); this.dark = new THREE.Group(); const t = this.torch = new THREE.SpotLight(0xfff0d8, 7, 16, 0.66, 0.85, 1); t.castShadow = true; t.shadow.mapSize.set(1024, 1024); t.shadow.camera.near = 0.12; t.shadow.camera.far = 14; t.shadow.bias = -0.0006; t.shadow.normalBias = 0.012; this.torch2 = new THREE.SpotLight(0xfff0d8, 0, 12, 0.6, 0.85, 1); this.tvLight = new THREE.PointLight(0x9fc4ff, 0, 4.5, 1.6); this.dark.add(t, t.target, this.torch2, this.torch2.target, this.tvLight, this.hemi = new THREE.HemisphereLight(0x8fa8d8, 0x1a1a24, 0.3)); this.scene.add(this.lit, this.dark); this.torchOn = true;
  }
  #mode(m) { const l = m === 'lobby'; this.mode = m; this.lit.visible = l; this.dark.visible = !l; this.lobbyPlace.group.visible = l; this.atmos(m, this.match?.w); this.self.hip.torch.visible = !l; if (!this.sound.ctx) return; this.sound.loop('hum', l ? 0.7 : 0); this.sound.loop('cicada', l ? 0.16 : 0.05); }
  /** light and air: 'lobby', 'match', 'plush' (inside it) or 'oni' (it sees in the dark, in red) */
  atmos(k, w) {
    const l = k === 'lobby', d = w?.def, out = d?.outdoor, big = d?.big, red = k === 'oni' || k === 'plush', F = l ? null : out ? [red ? 0x2a1216 : FOG, 3, red ? 42 : 34] : red ? [0x140405, 6, big ? 40 : 22] : [0x020204, big ? 9 : 5, big ? 32 : 17];
    bakeU.uDirect.value = l ? 0 : 1; bakeU.uBake.value = l ? 1 : (big ? 2.6 : 2.2) * (k === 'plush' ? 5 : red ? 2 : 1); this.scene.environmentIntensity = l ? 0.5 : red ? 0.08 : 0.03; this.scene.fog = F && new THREE.Fog(F[0], F[1], F[2]); this.scene.background.set(F ? F[0] : 0x020204); bakeU.uSight.value.setRGB(...(k === 'oni' ? [0.42, 0.135, 0.115] : k === 'plush' ? [0.3, 0.09, 0.08] : [0, 0, 0])); this.hemi.color.set(red ? 0xff8a70 : 0x8fa8d8); this.hemi.groundColor.set(red ? 0x5a1a18 : 0x1a1a24); this.hemi.intensity = k === 'plush' ? 1.6 : red ? 0.9 : out ? 0.42 : 0.3; this.reach = big ? 1.5 : 1; this.torch.distance = 16 * this.reach; this.scene.fog && (this.scene.fog.far = F[2]);
  }
  /** go to a room of the other game mode */
  setMode(m) { if (this.switching) return; this.toast(m === 'oni' ? 'Going to the Be The Oni lobby...' : 'Going back to the regular lobby...'); this.net.setMode(m); }
  /** show the lobby of this mode, loading it the first time */
  async #home(m) {
    const want = this.wantHome = m === 'oni' ? 'oni' : 'regular', H = this.homes; if (!H[want]) { this.switching = true; this.hud.fadeOut(4); H[want] = loadPlace('onilobby').then((place) => ({ place, lobby: new OniLobby(this, place) })); } const h = await H[want]; H[want] = h; this.switching = false; if (this.wantHome !== want || this.lobby === h.lobby) return;
    this.dropAll(); this.lobbyPlace.group.visible = false; this.lobbyPlace = h.place; this.lobby = h.lobby; this.shopPick = null; if (this.match || this.starting) { h.place.group.visible = false; return; } this.toLobby();
  }
  #menu() {
    $('boot').hidden = true; $('menu').hidden = false; if (globalThis.SOLO_BUILD) $('novr').textContent = 'Solo preview. VR, voice and rooms with friends need the full game on its own server.'; const go = () => { this.sound.start(); this.#mode(this.mode); this.hud.fadeIn(1); if (this.settings.mic !== 'off' && !globalThis.SOLO_BUILD) this.voice.start(); };
    navigator.xr?.isSessionSupported('immersive-vr').then((ok) => { if (ok) { $('vr').hidden = false; $('novr').hidden = true; } }).catch(() => {});
    $('vr').onclick = async () => { go(); try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); $('menu').hidden = true; $('keys').hidden = true; this.vrStart = 3; s.addEventListener('end', () => { this.input.vr = false; $('menu').hidden = false; this.input.head.pos.set(0, 0.62, 0); this.#size(); this.#restand(); }); await this.r.xr.setSession(s); } catch (e) { $('novr').hidden = false; $('novr').textContent = 'Could not start VR: ' + e.message; } };
    $('flat').onclick = () => { go(); $('menu').hidden = true; $('keys').hidden = false; this.input.lock(); }; this.input.onlock = (on) => { if (!on && !this.input.vr) $('menu').hidden = false; else if (on) $('menu').hidden = true; };
  }
  #restand() { const h = this.player.head.pos.clone(), y = this.player.yaw; if (this.player.pin) this.player.pinTo(this.player.pin.p.clone(), y); else this.player.spawn(h.x, Math.max(0, this.player.col.floor(h.x, h.y, h.z)), h.z, y); }

  // ------------------------------------------------ profile and shop
  save() { store.set('profile', this.profile); } setProfile(p) { Object.assign(this.profile, p); this.profile.name = cleanName(this.profile.name); this.save(); this.self.set(this.profile); this.net.send({ t: 'profile', name: this.profile.name, color: this.profile.color, cos: this.profile.cos }); }
  setSettings(s) { Object.assign(this.settings, s); store.set('settings', this.settings); this.voice.mode = this.settings.mic; this.voice.vol = this.settings.voiceVol; this.sound.volume(this.settings.vol); this.player.turn = this.settings.turn; }
  owns(c, id) { return CATALOG[c].find((i) => i.id === id)?.price === 0 || this.profile.owned.includes(c + ':' + id); }
  buyOrEquip(c, id) { const it = CATALOG[c].find((i) => i.id === id); if (!this.owns(c, id)) { if (this.profile.yen < it.price) return; this.profile.yen -= it.price; this.profile.owned.push(c + ':' + id); this.sound.play('buy'); } this.setProfile({ cos: { ...this.profile.cos, [c]: id } }); }
  toast(t, s, c) { this.hud.toast(t, s, c); } nameOf(id) { return id === this.net.id ? this.profile.name : this.players.get(id)?.info.name || 'SOMEONE'; }
  joinRoom(code) { if (this.net.join(code)) this.toast(code ? `Joining ${code}...` : 'Finding a room...'); else this.toast('No server, so rooms are off.'); } setQueue(q, m) { this.net.send({ t: 'q', q, ...m }); } act(a, o = {}) { this.net.send({ t: 'act', a, ...o }); }

  // ------------------------------------------------ messages from the server
  on(m) {
    switch (m.t) {
      case 'room': if (this.match) this.toLobby(); if (m.vote) this.vote = m.vote; this.#home(m.mode); for (const id of [...this.players.keys()]) this.#drop(id); for (const p of m.players) this.#seen(p); if (m.queues.length) this.queues = m.queues; if (this.time > 1) { this.toast(m.code === 'SOLO' ? 'Playing alone. No server found.' : `Room ${m.code}`); const s = this.lobby.def.spawn; if (!this.player.pin) this.player.spawn(s.x, 0, s.z, s.yaw); } break; case 'vote': this.vote = m.v; break; case 'check': this.match?.onCheck?.(m); break; case 'empty': this.match?.onEmpty?.(m); break; case 'clock': this.match?.onClock?.(m); break;
      case 'full': this.toast(`Room ${m.code} is full.`); break; case 'join': this.#seen(m.p); this.toast(`${m.p.name} came in.`, 2.5); break; case 'profile': this.#seen(m.p); break; case 'leave': this.toast(`${this.nameOf(m.id)} left.`, 2.5); this.#drop(m.id); break; case 'queues': if (m.q.length) this.queues = m.q; break;
      case 'poses': for (const [id, p] of m.p) { const q = this.players.get(id); if (q) { q.pose = p; q.seen = this.time; } } break; case 'rtc': this.voice.signal(m.from, m.d); break; case 'start': this.begin(m); break;
      case 'phase': if (this.match) this.match.sync(m); else this.early = m; break; case 'dunk': this.match?.dunked(m.id); break; case 'oni': this.match?.onOni(m); break; case 'caught': this.match?.caught(m); break; case 'left': this.match?.gone(m.id); break; case 'deny': this.toast(m.why, 3, '#ffb0a8'); this.sound.play('deny'); break;
      case 'result': this.pendingMap = null; if (m.yen) { this.profile.yen += m.yen; this.save(); } this.toLobby(); if (!m.quit && m.kind && m.kind !== 'regular') { this.toast(!m.win ? 'The round ended early.' : m.oni ? (m.won ? `You got everyone! +${m.yen} yen` : `The hiders won. +${m.yen} yen`) : m.won ? `You survived! +${m.yen} yen (${m.survivors}/${m.total} made it)` : `The Oni got you. +${m.yen} yen`, 7, m.won ? '#74ff9a' : '#ffb0a8'); this.sound.play(m.won ? 'win' : 'lose'); } else if (!m.quit) { this.toast(m.won ? `You survived! +${m.yen} yen (${m.survivors}/${m.total} made it)` : `The Oni got you. +${m.yen} yen`, 7, m.won ? '#74ff9a' : '#ffb0a8'); this.sound.play(m.won ? 'win' : 'lose'); } break;
      case 'offline': if (this.match && !m.was) break; if (m.was) { this.toast('Lost the server. Playing solo until it is back.', 5); if (this.match) this.toLobby(); } break;
    }
    if (['room', 'join', 'leave'].includes(m.t)) this.voice.sync([...this.players.keys()]);
  }
  #seen(info) { const p = this.players.get(info.id); if (p) { p.info = info; p.av?.set(info); return; } const q = { info, pose: null, av: null }; if (info.id !== this.net.id) { q.av = new Avatar(info); q.av.root.visible = false; this.scene.add(q.av.root); q.h = { hp: V(), hq: new THREE.Quaternion(), L: { pos: V(), quat: new THREE.Quaternion(), hold: { pos: V(), quat: new THREE.Quaternion() } }, R: { pos: V(), quat: new THREE.Quaternion(), hold: { pos: V(), quat: new THREE.Quaternion() } } }; const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 20, 1, true).translate(0, -1.2, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); c.visible = false; q.cone = c; this.scene.add(c); } this.players.set(info.id, q); }
  #drop(id) { const p = this.players.get(id); if (!p) return; p.av?.dispose(); p.cone?.removeFromParent(); this.players.delete(id); }
  prepare(map) { if (map && !this.places[map]) this.places[map] = loadPlace(map); }
  async begin(m) { this.dropAll(true); this.hud.fade = 1; this.hud.fadeOut(9); this.starting = m.id; this.prepare(m.map); const place = await this.places[m.map]; delete this.places[m.map]; if (this.starting !== m.id) { place.dispose(); return; } this.match = new (m.kind && m.kind !== 'regular' ? OniMatchView : MatchView)(this, place, m); this.#mode('match'); this.torchOn = true; if (this.early) { this.match.sync(this.early); this.early = null; } this.r.compile(this.scene, this.cam); this.hud.fadeIn(0.8); this.sound.play('bell'); }
  toLobby() { this.starting = null; this.early = null; if (this.match) { this.match.end(); this.match = null; } this.#mode('lobby'); this.player.col = this.lobbyPlace.col; this.player.unpin(); this.player.frozen = false; const s = this.lobby.def.spawn; this.player.spawn(s.x + (Math.random() - 0.5) * 1.6, 0, s.z, s.yaw); this.input.look.pitch = 0; this.hud.fade = 1; this.hud.fadeIn(1); this.self.waist.plush = this.self.waist.tv = true; }

  // ------------------------------------------------ hands
  holding(k) { return this.held.R?.kind === k ? 'R' : this.held.L?.kind === k ? 'L' : null; }
  release(s, quiet) { const h = this.held[s]; if (!h) return; this.held[s] = null; this.self.hold(s, 'none'); if (h.item) h.item.held = null; if (!quiet || h.item) { if (quiet) { h.item.o.visible = true; this.lobby.sendHome(h.item); } else { const v = this.input.vr ? _b.copy(this.player[s].vel).clampLength(0, 7) : _b.set(0, 0.6, -1.2).applyQuaternion(this.player.head.quat); h.drop(_a.set(0, -0.03, -0.09).applyQuaternion(this.player[s].hold.quat).add(this.player[s].hold.pos).clone(), v.clone()); } } }
  dropAll() { this.release('L', true); this.release('R', true); }
  #take(s, g) { const h = g.take(s); if (!h) return; this.held[s] = h; this.self.hold(s, h.kind); this.input.haptic(s, 0.5, 40); }
  #hands(dt) {
    const I = this.input, P = this.player, list = this.match ? this.match.grabbables() : this.lobby.grabbables(); let hint = ''; for (const s of ['L', 'R']) { this.laser[s].off(); this.hideBeam[s].off(); }
    if (I.vr) for (const s of ['L', 'R']) { const h = I[s]; if (!h.on) continue; if (h.gripDown && !this.held[s]) { _a.copy(P[s].raw); let b = null, bd = 9; for (const g of list) { const d = g.pos.distanceTo(_a); if (d < (g.r || 0.17) && d < bd) { bd = d; b = g; } } if (b) this.#take(s, b); } else if (h.gripUp && this.held[s]) this.release(s); }
    else {
      const f = _b.set(0, 0, -1).applyQuaternion(P.head.quat); let b = null, bs = 0; for (const g of list) { if (g.vrOnly) continue; if (g.key) { if (I.hit(g.key) && !this.held.R) { this.#take('R', g); return; } continue; } const d = _a.copy(g.pos).sub(P.head.pos), l = d.length(); if (l > 2.3) continue; const c = d.dot(f) / l; if (c > 0.955 && c > bs) { bs = c; b = g; } }
      if (this.held.R) { if (I.hit('KeyQ') || I.hit('KeyE')) { if (this.held.R.kind === 'vhs' && this.#atVcr(f)) { const it = this.held.R.item; this.release('R', true); this.lobby.insert(it); } else this.release('R'); } else hint = { remote: 'Click: press a button   E: drop', vhs: this.#atVcr(f) ? 'Click: insert the tape' : 'Look at the video recorder in the square', plush: '', tv: 'Click: put the TV down', torch: '' }[this.held.R.kind]; } else if (b) { hint = `E: ${b.label}`; if (I.hit('KeyE')) this.#take('R', b); }
      P.wantReach = !!this.held.R || !!(this.match && this.match.near.length);
    }
    for (const s of ['L', 'R']) {
      const h = I[s]; if (!h.on) continue; const o = P[s].rayPos, d = _b.set(0, 0, -1).applyQuaternion(P[s].rayQuat).clone(), k = this.held[s]?.kind, tr = h.triggerDown;
      if (k === 'remote' && this.lobby && !this.match) { const hit = this.lobby.aim(o, d); if (hit) { this.laser[s].show(_a.set(0, -0.022, -0.17).applyQuaternion(P[s].hold.quat).add(P[s].hold.pos).clone(), hit.point); if (tr) { const c = hit.screen.click(); this.sound.play(c ? 'click' : c === false ? 'deny' : 'hover'); if (c) I.haptic(s, 0.4, 25); } } else if (I.vr) this.laser[s].show(_a.copy(P[s].pos).clone(), o.clone().addScaledVector(d, 2)); }
      else if (k === 'vhs' && tr && !I.vr && this.#atVcr(d)) { const it = this.held[s].item; this.release(s, true); this.lobby.insert(it); } else if (k === 'tv' && tr && !I.vr) this.release(s); else if (k === 'plush' && this.match) this.match.tryDunk(tr);
      else if (!k && this.match && (I.vr || s === 'R')) { ray.origin.copy(o); ray.direction.copy(d); const w = this.match.hideInput(s, ray, tr); if (w && !I.vr) hint = w === 'tv' ? 'Put your TV down here first (2)' : typeof w === 'string' ? w : 'Click: hide here'; }
    }
    if (I.R.bDown || I.L.bDown) { if (this.match) { if (!this.match.asOni) { this.torchOn = !this.torchOn; this.sound.play('hover'); } } } this.voice.ptt = I.L.a || I.keys.has('KeyT');
    if (!this.lobbyRemote() && !this.match) for (const t of this.lobby.tvs) t.screen.leave(); const el = $('hint'); if (el.textContent !== (hint || '')) el.textContent = hint || ''; void dt;
  }
  lobbyRemote() { return this.held.L?.kind === 'remote' || this.held.R?.kind === 'remote'; }
  #atVcr(d) { const it = this.held.R?.item; if (!it || it.kind !== 'vhs') return false; ray.origin.copy(this.player.head.pos); ray.direction.copy(d); const p = ray.intersectBox(this.lobby.queues[it.queue].box, _a); return !!p && p.distanceTo(ray.origin) < 2.4; }

  // ------------------------------------------------ every frame
  frame(t, xf) {
    const dt = Math.min(0.1, Math.max(0.001, (t - (this.pt ?? t)) / 1000)); this.pt = t; this.step(dt, xf); this.r.render(this.scene, this.cam);
  }
  step(dt, xf) {
    this.time += dt; crtClock.value = this.time % 1000; const I = this.input, P = this.player; const typed = new Set(I.pressed); I.update(xf, dt); I.pressed = typed; if (this.vrStart && I.vr && --this.vrStart === 0) this.#restand();
    P.update(dt); this.#hands(dt); I.pressed.clear(); if (!I.vr) { this.cam.position.copy(I.head.pos); this.cam.quaternion.copy(I.head.quat); } P.seat.updateMatrixWorld(true);
    const M = this.match, script = M?.script(this.net.id), me = M?.me(); if (script) { for (const s of ['L', 'R']) { for (const h of [P[s], P[s].vis, P[s].hold]) { h.pos.copy(script[s].pos); h.quat.copy(script[s].quat); } this.self.hold(s, script['held' + s]); } this.#empty(this.self, script); } else if (M && this.wasScript) { this.self.hold('L', 'none'); this.self.hold('R', 'none'); } this.wasScript = !!script;
    if (M) { this.self.waist.plush = me.step < 4 && !this.holding('plush'); this.self.waist.tv = !M.go && !me.tv && !this.holding('tv'); this.self.hip.torch.visible = !this.holding('torch') && !me.caught; } this.self.root.visible = !(M && (me.hidden != null || M.scare > 0 || M.asOni || script?.warp?.s < 1)); this.self.pose(P.head.pos, P.head.quat, P.L.vis, P.R.vis, dt);
    let near2 = null, nd = 1e9; const crowd = [...this.players.values()].filter((p) => p.av?.root.visible).map((p) => (p.dist = p.h.hp.distanceToSquared(P.head.pos), p)).sort((a, b) => a.dist - b.dist); crowd.forEach((p, i) => p.av.detail(i < 4 && p.dist < 60)); for (const [id, p] of this.players) {
      if (!p.av) continue; const same = (p.info.match ?? null) === (M?.m.id ?? null), mp = M?.pl.get(id), show = same && p.pose && !(mp && (mp.hidden != null || (mp.caught && !me.caught && !M.fallen?.(id)) || M.bodyless?.(id))); p.av.root.visible = !!show; p.cone.visible = false; if (!show) continue; const q = p.pose, h = p.h, k = p.fresh ? 1 - Math.exp(-dt * 14) : 1; p.fresh = true; const c = M?.script(id);
      if (c) { h.hp.copy(c.head); h.hq.setFromAxisAngle(_a.set(0, 1, 0), c.yaw); for (const s of ['L', 'R']) { h[s].pos.copy(c[s].pos); h[s].quat.copy(c[s].quat); p.av.hold(s, c['held' + s]); } this.#empty(p.av, c); } else { if (h.hp.distanceToSquared(_a.set(q[0], q[1], q[2])) > 9) p.fresh = false; h.hp.lerp(_a, k); h.hq.slerp(Q.set(q[3], q[4], q[5], q[6]).normalize(), k); for (const [s, o] of [['L', 7], ['R', 14]]) { h[s].pos.lerp(_a.set(q[o], q[o + 1], q[o + 2]), k); h[s].quat.slerp(Q.set(q[o + 3], q[o + 4], q[o + 5], q[o + 6]).normalize(), k); p.av.hold(s, HELD[(q[21] >> (s === 'L' ? 0 : 3)) & 7] || 'none'); } for (const s of ['L', 'R']) { const a = h[s].hold; if (q[21] & 128 && !c) { aimFromHand(s, h[s].quat, a.quat); a.pos.set(0, 0.03, 0.07).applyQuaternion(a.quat).add(h[s].pos).add(_a.set(0, -0.012, -0.05).applyQuaternion(h[s].quat)); } else { a.pos.copy(h[s].pos); a.quat.copy(h[s].quat); } } }
      p.av.talk = c?.talk ?? this.voice.levelOf(id); if (c?.back) h.hp.copy(c.head); if (mp) { p.av.waist.plush = mp.step < 4 && !['plush'].includes(p.av.held.L) && p.av.held.R !== 'plush'; p.av.waist.tv = !M.go && !mp.tv && p.av.held.L !== 'tv' && p.av.held.R !== 'tv'; } else p.av.waist.plush = p.av.waist.tv = true; p.av.hip.torch.visible = !!M; p.av.pose(h.hp, h.hq, h.L, h.R, dt); if (M?.warp) { M.warp(id, p.av.root, c); p.av.head.visible = p.av.wear.visible = p.av.tag.visible = !c?.headless; }
      if (M && q[21] & 64 && !c?.headless && !(M.asOni && !M.go)) { p.cone.visible = true; const s = p.av.held.L === 'torch' ? 'L' : p.av.held.R === 'torch' ? 'R' : null; p.cone.position.copy(s ? h[s].hold.pos : p.av.hip.torch.getWorldPosition(_a)); p.cone.quaternion.copy(s ? h[s].hold.quat : h.hq); const d = h.hp.distanceTo(P.head.pos); if (d < nd) { nd = d; near2 = p; } }
    }
    if (M) { M.update(dt); if (!this.match) return; const s = this.holding('torch'), T = this.torch, q = s ? P[s].hold.quat : P.head.quat; if (s) T.position.copy(P[s].hold.pos); else T.position.copy(P.head.pos).add(_a.set(0.05, -0.07, -0.02).applyQuaternion(P.head.quat)); T.position.add(_a.set(0, 0, s ? -0.16 : -0.05).applyQuaternion(q)); T.target.position.copy(T.position).add(_a.set(0, 0, -3).applyQuaternion(q)); if (script) T.target.position.copy(script.plush ? script.plush.pos : script.L.pos).y += 0.12; else if (M.scare > 0 && M.face) { T.target.position.copy(M.face); T.intensity = 2.2; T.position.y -= 0.12; } _a.set(0, 0, -1).applyQuaternion(q); const far = P.col.ray(T.position, _a, 7), glare = Math.min(1, 0.2 + far * 0.32); this.glare = (this.glare ?? 1) + (glare - (this.glare ?? 1)) * Math.min(1, dt * 7); T.intensity = this.torchOn && !M.asOni ? 7.5 * this.reach * this.glare * (0.97 + 0.03 * Math.sin(this.time * 23)) : 0; const T2 = this.torch2; T2.intensity = near2 ? (script ? 1.6 : 4) : 0; this.#tune(dt); if (near2) { T2.position.copy(near2.cone.position); T2.target.position.copy(T2.position).add(_a.set(0, 0, -3).applyQuaternion(near2.cone.quaternion)); } if (this.input.keys.has('Backspace') || (I.vr && I.L.click)) { this.quitT = (this.quitT || 0) + dt; if (this.quitT > 0.3) this.toast('Keep holding to leave the round', 0.6); if (this.quitT > 2.2) { this.quitT = 0; this.net.send({ t: 'quit' }); } } else this.quitT = 0; } else { this.lobby.update(dt); this.inQueue = null; for (const q of this.lobby.def.queues) if (Math.abs(P.head.pos.x - q.x) < q.s / 2 && Math.abs(P.head.pos.z - q.z) < q.s / 2) this.inQueue = q.id; }
    this.hud.update(dt, I.vr); this.micBars = Math.round(Math.min(16, this.voice.level * 90)); this.self.talk = this.voice.talking ? this.voice.level : 0;
    this.voice.update((id) => { const p = this.players.get(id); if (!p) return { mode: 'off' }; const same = (p.info.match ?? null) === (M?.m.id ?? null); if (!same) return { mode: 'off' }; const mp = M?.pl.get(id); if (mp?.caught && !me.caught) return { mode: 'off' }; if (mp && mp.hidden != null) return { mode: M.asOni ? 'off' : 'gps' }; return { mode: p.pose ? 'near' : 'off', pos: p.h?.hp }; }); this.sound.listener(this.cam);
    if ((this.sendT = (this.sendT || 0) + dt) > 0.05) { this.sendT %= 0.05; const n = (v, k = 1000) => Math.round(v * k) / k, A = (h, p = h.pos) => [n(p.x), n(p.y), n(p.z), n(h.quat.x, 100), n(h.quat.y, 100), n(h.quat.z, 100), n(h.quat.w, 100)]; this.net.send({ t: 'pose', p: [...A(P.head), ...A(P.L.vis), ...A(P.R.vis), HELD.indexOf(this.self.held.L) | (HELD.indexOf(this.self.held.R) << 3) | (M && this.torchOn && !M.asOni ? 64 : 0) | (I.vr && !script ? 128 : 0)] }); }
  }
  /** If the headset cannot keep up, refresh shadows every other frame. */
  #tune(dt) { const S = this.r.shadowMap; this.avg = (this.avg ?? 0.012) * 0.99 + dt * 0.01; if (this.avg > 0.0165) this.half = true; else if (this.avg < 0.0125) this.half = false; S.autoUpdate = !this.half; if (this.half && (this.odd = !this.odd)) S.needsUpdate = true; }
  #empty(av, c) { const w = av.heldObj.R?.getObjectByName('water'); if (w && c.empty !== undefined) w.visible = c.empty < 0.95; }
}
const Q = new THREE.Quaternion();
const game = new Game(); globalThis.game = game; game.init().catch((e) => { console.error(e); $('load').textContent = 'Could not start: ' + e.message; });
