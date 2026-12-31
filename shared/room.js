// A lobby room: the players in it, the three queues (or, in Be The Oni, the vote), and any matches started from it.
import { MAP_LIST } from './maps.js';
import { lobbyOf } from './places.js';
import { Match } from './match.js';
import { OniMatch } from './onimatch.js';
import { SurvivalMatch } from './survmatch.js';
import { SIZES, SURV, SURV_DIFFS, SURV_MAPS } from './survival.js';
import { cleanMode } from './modes.js';
import { Vote } from './vote.js';
import { DIFFICULTIES, MAX_PLAYERS, QUEUE_COUNTDOWN, TIMES } from './config.js';
import { cleanColor, cleanCosmetics, cleanName } from './catalog.js';

const fin = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 5e3);
const freshQueue = (id, mode) => (mode === 'survival' ? { id, host: null, map: null, diff: 0, max: SURV.MAX, prep: 90, size: 'big', ready: false, left: QUEUE_COUNTDOWN, members: [], waiting: 0 } : { id, host: null, map: null, diff: 1, max: MAX_PLAYERS, time: 180, ready: false, left: QUEUE_COUNTDOWN, members: [], waiting: 0 });

export class Room {
  constructor(code, send, mode = 'regular') { this.code = code; this.mode = cleanMode(mode); const L = this.lobby = lobbyOf(this.mode); this.vote = this.mode === 'oni' ? new Vote() : null; this.vsig = ''; this.lastOni = null;  this.send = send; this.players = new Map(); this.queues = L.queues.map((q) => freshQueue(q.id, this.mode)); this.matches = new Set(); this.mid = 0; this.qsig = ''; }
  home() { const s = this.lobby.spawn; return [s.x, 0.7, s.z]; }
  get size() { return this.players.size; }
  cast(m, except) { for (const p of this.players.values()) if (p.id !== except) this.send(p.id, m); }
  #info(p) { return { id: p.id, name: p.name, color: p.color, cos: p.cos, match: p.match?.id ?? null }; }
  add(id, m) {
    const p = { id, name: cleanName(m.name), color: cleanColor(m.color), cos: cleanCosmetics(m.cos), pos: this.home(), pose: null, match: null, inQ: null };
    this.players.set(id, p);
    this.send(id, { t: 'room', code: this.code, mode: this.mode, vote: this.vote?.view(), you: id, players: [...this.players.values()].map((q) => this.#info(q)), queues: this.queues });
    this.cast({ t: 'join', p: this.#info(p) }, id);
  }
  remove(id) {
    const p = this.players.get(id); if (!p) return;
    p.match?.remove(id); this.players.delete(id); this.cast({ t: 'leave', id });
  }
  message(id, m) {
    const p = this.players.get(id); if (!p || !m) return;
    switch (m.t) {
      case 'pose': if (fin(m.p, 22)) { p.pose = m.p; p.pos = [m.p[0], m.p[1], m.p[2]]; p.dirty = true; } break;
      case 'profile': p.name = cleanName(m.name); p.color = cleanColor(m.color); p.cos = cleanCosmetics(m.cos); this.cast({ t: 'profile', p: this.#info(p) }); break;
      case 'q': this.#queueSet(p, m); break;
      case 'vote': if (this.vote && !p.match) this.vote.cast(id, m.o); break;
      case 'act': p.match?.action(id, m); break;
      case 'quit': if (p.match) { const k = p.match; k.remove(id); p.match = null; p.pos = this.home(); this.send(id, { t: 'result', kind: k.kind, won: false, quit: true, yen: 0, survivors: 0, total: 0 }); this.cast({ t: 'profile', p: this.#info(p) }); } break;
      case 'rtc': if (this.players.has(m.to)) this.send(m.to, { t: 'rtc', from: id, d: m.d }); break;
      case 'talk': this.cast({ t: 'talk', id, on: !!m.on }, id); break;
    }
  }
  #queueSet(p, m) {
    const q = this.queues[m.q]; if (!q || q.host !== p.id || q.ready) return;
    if (this.mode === 'survival') {
      if (SURV_MAPS.some((x) => x.id === m.map)) q.map = m.map; if (SIZES.some((x) => x.id === m.size)) q.size = m.size; if (SURV.PREPS.includes(m.prep)) q.prep = m.prep;
      if (Number.isInteger(m.diff) && SURV_DIFFS[m.diff]) q.diff = m.diff; if (Number.isInteger(m.max) && m.max >= 1 && m.max <= SURV.MAX) q.max = m.max; if (m.ready && q.map) { q.ready = true; q.left = QUEUE_COUNTDOWN; } return;
    }
    if (m.map !== undefined && MAP_LIST.some((x) => x.id === m.map)) q.map = m.map;
    if (Number.isInteger(m.diff) && DIFFICULTIES[m.diff]) q.diff = m.diff;
    if (Number.isInteger(m.max) && m.max >= 1 && m.max <= MAX_PLAYERS) q.max = m.max;
    if (TIMES.includes(m.time)) q.time = m.time;
    if (m.ready && q.map) { q.ready = true; q.left = QUEUE_COUNTDOWN; }
  }
  tick(dt) {
    // who is standing in which square
    for (const p of this.players.values()) {
      if (p.match?.over) { p.match = null; p.inQ = null; p.pos = this.home(); this.cast({ t: 'profile', p: this.#info(p) }); }
      const was = p.inQ; p.inQ = null; if (p.match) continue;
      for (const q of this.lobby.queues) { const h = q.s / 2 + (was === q.id ? 0.15 : 0); if (Math.abs(p.pos[0] - q.x) < h && Math.abs(p.pos[2] - q.z) < h) p.inQ = q.id; }
    }
    for (const q of this.queues) {
      const inside = [...this.players.values()].filter((p) => p.inQ === q.id).map((p) => p.id);
      q.members = q.members.filter((id) => inside.includes(id));
      if (q.host && !q.members.includes(q.host)) {
        if (q.ready && q.members.length) q.host = q.members[0]; else Object.assign(q, freshQueue(q.id, this.mode));
      }
      if (!q.host && inside.length) { q.host = inside[0]; q.members = [inside[0]]; }
      if (q.ready) {
        for (const id of inside) if (!q.members.includes(id) && q.members.length < q.max) q.members.push(id);
        q.left -= dt; if (q.left <= 0) { this.#begin(q); continue; }
      }
      q.waiting = inside.length - q.members.length;
    }
    if (this.vote) {
      const free = [...this.players.values()].filter((p) => !p.match), go = this.vote.tick(dt, free.map((p) => p.id));
      if (go) { const m = new OniMatch({ id: ++this.mid, kind: go.game, map: go.map, players: free, avoid: this.lastOni }, this.send); this.#enter(m, free); }
      const v = this.vote.view(), sg = JSON.stringify(v); if (sg !== this.vsig) { this.vsig = sg; this.cast({ t: 'vote', v }); }
    }
    const sig = JSON.stringify(this.queues.map((q) => [q.host, q.map, q.diff, q.max, q.time, q.prep, q.size, q.ready, Math.ceil(q.left), q.members, q.waiting]));
    if (sig !== this.qsig) { this.qsig = sig; this.cast({ t: 'queues', q: this.queues }); }
    for (const m of this.matches) { m.tick(dt); if (m.victim) this.lastOni = m.victim; if (m.over) this.matches.delete(m); }
    // poses go only to people in the same place
    const groups = new Map();
    for (const p of this.players.values()) if (p.dirty && p.pose) { const k = p.match?.id ?? 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([p.id, p.pose]); p.dirty = false; }
    if (groups.size) for (const p of this.players.values()) { const g = groups.get(p.match?.id ?? 0)?.filter((e) => e[0] !== p.id && (!p.match || p.match.sees(p.id, e[0]))); if (g?.length) this.send(p.id, { t: 'poses', p: g }); }
  }
  #begin(q) {
    const players = q.members.map((id) => this.players.get(id)).filter(Boolean);
    this.#enter(this.mode === 'survival' ? new SurvivalMatch({ id: ++this.mid, map: q.map + '-' + q.size, diff: q.diff, prep: q.prep, players }, this.send) : new Match({ id: ++this.mid, map: q.map, diff: q.diff, time: q.time, players }, this.send), players);
    Object.assign(q, freshQueue(q.id, this.mode));
  }
  #enter(m, players) {
    const s = m.w.def.spawn;
    players.forEach((p) => { p.match = m; p.inQ = null; p.pos = [s.x, 0.7, s.z]; this.cast({ t: 'profile', p: this.#info(p) }); });
    this.matches.add(m);
  }
}
