// The two Be The Oni games. One player is dragged into their own plush and comes back out as the Oni.
//   ritual: Ritual n' Seek. The full ritual on the regular maps, hiding places, 2:30.
//   goseek: Ritual n' Go Seek. Big maps, nowhere to hide, a giant Oni that tears heads off, 3:30.
import { Match } from './match.js';
import { roomAt, canSee } from './world.js';
import { ONI, PREP_TIME, CUT2_TIME, RETURN_LIMIT, RITUAL_LIMIT, checkCooldown } from './config.js';
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class OniMatch extends Match {
  constructor(o, send) {
    super({ diff: 1, time: o.kind === 'goseek' ? ONI.GO_HUNT : ONI.HUNT, ...o }, send);
    this.go = o.kind === 'goseek'; this.avoid = o.avoid; this.victim = null; this.cool = 0; this.search = null; this.busy = 0; this.caughtN = 0; this.rand = o.rand || Math.random; this.here = new Set();
    this.cooldown = checkCooldown(this.players.size); this.sight = this.w.boxes.filter((b) => !b.glass);
    if (this.go) { for (const p of this.players.values()) p.step = 4; this.set('gather', ONI.GATHER); }
  }
  get hider() { return [...this.players.values()].filter((p) => !p.oni); }
  alive() { return [...this.players.values()].filter((p) => !p.caught); }
  living() { return this.hider.filter((p) => !p.caught); }
  #choose() { let l = [...this.players.values()]; if (l.length > 2 && l.some((p) => p.id !== this.avoid)) l = l.filter((p) => p.id !== this.avoid); this.victim = l[Math.floor(this.rand() * l.length)].id; this.players.get(this.victim).oni = true; }
  /** the Oni is never told who hides where, or where their TVs stand */
  sees(viewer, target) { const v = this.players.get(viewer), t = this.players.get(target); return !(v?.oni && t && t.hidden != null && this.phase !== 'cut2'); }
  sync() {
    const left = Math.max(0, this.limit - this.t), hunt = this.phase === 'hunt' || this.phase === 'prep', secret = !this.go && hunt;
    const list = [...this.players.values()].map((p) => ({ id: p.id, step: p.step, tv: p.tv, hidden: p.hidden, caught: p.caught, back: p.back, oni: p.oni, held: p.held || null, out: this.phase === 'hunt' && !this.go && !p.oni && !p.caught && p.hidden == null }));
    const blind = secret && list.map((p) => (p.oni ? p : { ...p, hidden: p.hidden == null ? null : -1, tv: p.out ? p.tv : null }));
    for (const p of this.players.values()) this.send(p.id, { t: 'phase', phase: this.phase, left, total: this.limit, victim: this.victim, cool: Math.max(0, this.cool), every: this.cooldown, win: this.win || null, players: secret && p.oni ? blind : list });
  }
  remove(id) {
    const was = this.players.get(id); super.remove(id); if (!was || this.over) return;
    if (this.players.size < 2 && !['hunt', 'over', 'cut2', 'lost'].includes(this.phase)) { this.end(false); return; }
    if (was.oni && ['cut1', 'prep', 'head', 'hunt'].includes(this.phase)) this.#hidersWin();
    else if (this.phase === 'hunt' && !this.living().length) this.#oniWins();
  }
  /** how close the nearest running TV is, 0..1. All the Oni ever learns about TVs is this loudness. */
  #hum(o) { let k = 0; for (const p of this.living()) if (p.tv && Math.abs(p.tv.p[1] - (o[1] - 1.5)) < 1.6) k = Math.max(k, 1 - Math.hypot(p.tv.p[0] - o[0], p.tv.p[2] - o[2]) / 3.5); return Math.round(Math.max(0, k) * 10) / 10; }
  #hidersWin() { this.win = 'hiders'; for (const p of this.players.values()) { p.hidden = null; p.held = null; } this.search = null; if (this.go) this.set('over', 6); else { for (const p of this.players.values()) p.back = false; this.set('return', RETURN_LIMIT); } }
  #oniWins() { this.win = 'oni'; this.set(this.go ? 'over' : 'lost', 6); }

  action(id, m) {
    const p = this.players.get(id); if (!p || p.caught) return; if (m.a === 'here') { this.here.add(id); return; }
    if (!p.oni || ['return', 'cut2'].includes(this.phase)) { if (!this.go) super.action(id, m); return; }
    if (this.phase !== 'hunt' || this.busy > 0) return; const me = p.ref.pos;
    if (m.a === 'check' && !this.go) {
      const s = this.w.spots[m.spot]; if (!s || this.search || this.cool > 0) return; if (flat(me, s.pos) > 2.6 && flat(me, s.stand) > 2.2) { this.send(id, { t: 'deny', why: 'Get closer.' }); return; }
      this.search = { spot: s.id, t: ONI.SEARCH }; this.cool = this.cooldown; this.cast({ t: 'check', spot: s.id, by: id }); this.sync(); return;
    }
    const q = this.players.get(m.id); if (!this.go || !q || q.oni || q.caught) return; const H = q.ref.pos;
    if (m.a === 'seize' && (m.hand === 'L' || m.hand === 'R')) {
      const o = m.hand === 'L' ? 7 : 14, h = p.ref.pose ? p.ref.pose.slice(o, o + 3) : me; if (Math.hypot(h[0] - H[0], h[1] - H[1], h[2] - H[2]) > 1.5 || [...this.players.values()].some((x) => x.held)) return;
      q.held = { hand: m.hand }; q.heldT = 0; this.sync();
    } else if (m.a === 'free' && q.held) { q.held = null; this.sync(); }
    else if (m.a === 'rip') { if (q.held || (Math.hypot(me[0] - H[0], me[1] - H[1], me[2] - H[2]) < 3.4 && canSee(this.sight, me, H))) this.#catch(q, { how: 'rip', hand: m.hand === 'L' ? 'L' : 'R' }); }
  }
  #catch(p, o) { p.caught = true; p.hidden = null; p.held = null; this.caughtN++; this.busy = o.how === 'rip' ? 1.4 : 1.8; this.cast({ t: 'caught', id: p.id, ...o }); this.sync(); if (!this.living().length) this.#oniWins(); }

  tick(dt) {
    if (this.over) return; this.t += dt; const P = [...this.players.values()], live = this.alive(), bath = (p) => roomAt(this.w, ...p.ref.pos)?.id === this.w.def.bathRoom;
    switch (this.phase) {
      // the scene of Go Seek is the first thing to happen, so it waits until everyone has the map on their screen
      case 'gather': if (P.every((p) => this.here.has(p.id)) || this.t > this.limit) { this.#choose(); this.set('cut1', ONI.GO_CUT); } break;
      case 'ritual': {
        let ch = false; for (const p of live) if (p.step === 2 && bath(p)) { p.step = 3; ch = true; } if (ch) this.sync();
        const done = live.filter((p) => p.step === 4); if (done.length === live.length || (this.t > RITUAL_LIMIT && done.length)) { this.#choose(); this.set('cut1', ONI.CUT1); } else if (this.t > RITUAL_LIMIT + 120) this.end(false); break;
      }
      case 'cut1': if (this.t > this.limit) this.set(this.go ? 'head' : 'prep', this.go ? ONI.HEADSTART : PREP_TIME); break;
      case 'prep': case 'head': if (this.t > this.limit) { this.cool = 0; this.set('hunt', this.time); } break;
      case 'hunt': {
        this.busy = Math.max(0, this.busy - dt); this.cool = Math.max(0, this.cool - dt); const o = P.find((p) => p.oni); if (!o) { this.#hidersWin(); break; }
        for (const p of P) if (p.held && (p.heldT += dt) > ONI.HOLD) { p.held = null; this.sync(); }
        if (this.search && (this.search.t -= dt) <= 0) { const id = this.search.spot, q = P.find((p) => p.hidden === id); this.search = null; if (q) this.#catch(q, { how: 'spot', spot: id }); else this.cast({ t: 'empty', spot: id }); }
        // in Ritual n' Seek a touch is enough for anyone out in the open
        if (!this.go && this.phase === 'hunt' && !this.busy) for (const p of this.living()) if (p.hidden == null && flat(p.ref.pos, o.ref.pos) < 0.8 && Math.abs(p.ref.pos[1] - o.ref.pos[1]) < 1.7 && canSee(this.sight, o.ref.pos, p.ref.pos)) { this.#catch(p, { how: 'touch' }); break; }
        if (this.phase === 'hunt' && (this.acc += dt) >= 0.5) { this.acc = 0; for (const p of P) this.send(p.id, { t: 'clock', left: Math.max(0, this.limit - this.t), cool: this.cool, ...(p.oni && !this.go ? { hum: this.#hum(p.ref.pos) } : {}) }); }
        if (this.phase === 'hunt' && this.t > this.limit) this.#hidersWin(); break;
      }
      case 'return': { let ch = false; for (const p of live) { const b = bath(p); if (b !== p.back) { p.back = b; ch = true; } } if (ch) this.sync(); if (!live.length) this.end(true); else if (live.every((p) => p.back) || this.t > this.limit) this.set('cut2', CUT2_TIME + 2); break; }
      case 'cut2': case 'lost': case 'over': if (this.t > this.limit) this.end(true); break;
    }
  }
  end(done) {
    const n = this.hider.length, s = this.living().length;
    for (const p of this.players.values()) { const won = done && (p.oni ? this.win === 'oni' : !p.caught && this.win === 'hiders'); this.send(p.id, { t: 'result', kind: this.kind, oni: p.oni, win: this.win || null, won, yen: !done ? 0 : p.oni ? 40 + this.caughtN * 40 + (won ? 150 : 0) : won ? 220 : 30, survivors: s, total: n }); }
    this.over = true;
  }
}
