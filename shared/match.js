// One round of the ritual, step by step. The server owns the clock and every rule.
import { ALL_MAPS } from './onimaps.js';
import { buildWorld, roomAt } from './world.js';
import { Nav } from './nav.js';
import { Oni } from './oni.js';
import { PREP_TIME, CUT1_TIME, CUT2_TIME, RETURN_LIMIT, RITUAL_LIMIT } from './config.js';

const cache = {};
export function mapWorld(id) { return (cache[id] ||= (() => { const w = buildWorld(ALL_MAPS[id]); let n; return { w, get nav() { return (n ||= new Nav(w)); } }; })()); }

export class Match {
  constructor({ id, map, diff, time, players, kind = 'regular', look = 'akaoni' }, send) {
    this.id = id; this.map = map; this.diff = diff; this.time = time; this.send = send;
    this.kind = kind; this.w = mapWorld(map).w;
    // step: 1 grab plush, 2 reach bathroom, 3 plush into water, 4 done
    this.players = new Map(players.map((p, i) => [p.id, { id: p.id, ref: p, slot: i, step: 1, tv: null, hidden: null, caught: false, back: false, oni: false }]));
    this.oni = null; this.phase = 'ritual'; this.t = 0; this.limit = RITUAL_LIMIT; this.over = false; this.acc = 0;
    this.cast({ t: 'start', id, kind, look, map, diff, time, slots: players.map((p) => p.id) });
    this.sync();
  }
  /** should `viewer` be told where `target` is? */
  sees() { return true; }
  cast(m) { for (const p of this.players.values()) this.send(p.id, m); }
  alive() { return [...this.players.values()].filter((p) => !p.caught); }
  set(phase, limit) { this.phase = phase; this.t = 0; this.limit = limit; this.sync(); }
  sync() {
    this.cast({ t: 'phase', phase: this.phase, left: Math.max(0, this.limit - this.t), total: this.limit, players: [...this.players.values()].map((p) => ({ id: p.id, step: p.step, tv: p.tv, hidden: p.hidden, caught: p.caught, back: p.back })) });
  }
  remove(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); this.cast({ t: 'left', id }); if (!this.players.size) this.over = true; else this.sync(); }

  action(id, m) {
    const p = this.players.get(id); if (!p || p.caught) return;
    const pos = p.ref.pos;
    if (m.a === 'grab' && this.phase === 'ritual' && p.step === 1) { p.step = 2; this.sync(); }
    else if (m.a === 'dunk' && this.phase === 'ritual' && p.step === 3) { p.step = 4; this.cast({ t: 'dunk', id }); this.sync(); }
    else if (m.a === 'tv' && (this.phase === 'prep' || this.phase === 'hunt') && p.hidden == null) {
      const q = m.p; if (!Array.isArray(q) || q.length < 4 || !q.every(Number.isFinite)) return;
      const r = roomAt(this.w, q[0], q[1] + 0.2, q[2]);
      if (!r || !this.w.spots.some((s) => s.room === r.id)) { this.send(id, { t: 'deny', why: r?.id === this.w.def.bathRoom ? 'Not in the bathroom. Pick another room.' : 'There is nowhere to hide in this room.' }); return; }
      p.tv = { p: q.slice(0, 4), room: r.id }; this.sync();
    } else if (m.a === 'liftTv' && p.tv && p.hidden == null && (this.phase === 'prep' || this.phase === 'hunt')) { p.tv = null; this.sync(); }
    else if (m.a === 'hide' && (this.phase === 'prep' || this.phase === 'hunt') && p.hidden == null) {
      const s = this.w.spots[m.spot]; if (!s) return;
      const deny = (why) => this.send(id, { t: 'deny', why });
      if (!p.tv) return deny('Put your box TV on the floor first.');
      if (s.room !== p.tv.room) return deny('Hide in the same room as your TV.');
      if ([...this.players.values()].some((q) => q.hidden === s.id)) return deny('Someone is already hiding there.');
      if (Math.hypot(pos[0] - s.pos[0], pos[1] - s.pos[1], pos[2] - s.pos[2]) > 3.6) return deny('Get closer.');
      p.hidden = s.id; this.sync();
    } else if (m.a === 'unhide' && p.hidden != null) { p.hidden = null; this.sync(); }
  }

  tick(dt) {
    if (this.over) return;
    this.t += dt; const live = this.alive();
    if (this.phase === 'ritual') {
      let ch = false;
      for (const p of live) if (p.step === 2 && roomAt(this.w, ...p.ref.pos)?.id === this.w.def.bathRoom) { p.step = 3; ch = true; }
      if (ch) this.sync();
      const done = live.filter((p) => p.step === 4);
      if (live.length && (done.length === live.length || (this.t > this.limit && done.length))) this.set('cut1', CUT1_TIME);
      else if (this.t > this.limit + 120) this.end(false);
    } else if (this.phase === 'cut1') { if (this.t > this.limit) this.set('prep', PREP_TIME); }
    else if (this.phase === 'prep') { if (this.t > this.limit) { this.oni = new Oni(this.w, mapWorld(this.map).nav, this.diff); this.set('hunt', this.time); } }
    else if (this.phase === 'hunt') {
      const caught = this.oni.update(dt, live.map((p) => ({ id: p.id, pos: p.ref.pos, hidden: p.hidden })));
      for (const c of caught) { const p = this.players.get(c.id); p.caught = true; p.hidden = null; this.cast({ t: 'caught', id: c.id, spot: c.spot }); this.sync(); }
      if ((this.acc += dt) >= 0.1) { this.acc = 0; this.cast({ t: 'oni', o: this.oni.snapshot(), left: Math.max(0, this.limit - this.t) }); }
      if (!this.alive().length) { this.set('lost', 5); }
      else if (this.t > this.limit) { this.oni = null; for (const p of live) p.hidden = null; this.set('return', RETURN_LIMIT); }
    } else if (this.phase === 'lost') { if (this.t > this.limit) this.end(false); }
    else if (this.phase === 'return') {
      let ch = false;
      for (const p of live) { const b = roomAt(this.w, ...p.ref.pos)?.id === this.w.def.bathRoom; if (b !== p.back) { p.back = b; ch = true; } }
      if (ch) this.sync();
      if (!live.length) this.end(false);
      else if (live.every((p) => p.back) || this.t > this.limit) this.set('cut2', CUT2_TIME);
    } else if (this.phase === 'cut2') { if (this.t > this.limit) this.end(true); }
  }
  end(won) {
    const base = 100 + this.diff * 60 + Math.round((this.time - 120) / 30) * 15;
    for (const p of this.players.values()) this.send(p.id, { t: 'result', won: won && !p.caught, yen: won && !p.caught ? base : 25, survivors: this.alive().length, total: this.players.size });
    this.over = true;
  }
}
