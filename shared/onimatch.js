// The two Be The Oni games. One player is dragged into their own plush and comes back out as the Oni.
//   ritual: Ritual n' Seek. The full ritual on the regular maps, hiding places, 2:30.
//   goseek: Ritual n' Go Seek. Big maps, nowhere to hide, a giant Oni that tears heads and arms off, 3:30.
import { Match } from './match.js';
import { roomAt, canSee } from './world.js';
import { monster } from './catalog.js';
import { ONI, PREP_TIME, CUT2_TIME, RETURN_LIMIT, RITUAL_LIMIT, checkCooldown } from './config.js';
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class OniMatch extends Match {
  constructor(o, send) {
    super({ diff: 1, time: o.kind === 'goseek' ? ONI.GO_HUNT : ONI.HUNT, ...o }, send);
    this.go = o.kind === 'goseek'; this.avoid = o.avoid; this.victim = null; this.cool = 0; this.search = null; this.busy = 0; this.caughtN = 0; this.rand = o.rand || Math.random; this.here = new Set();
    this.cooldown = checkCooldown(this.players.size); this.sight = this.w.boxes.filter((b) => !b.glass);
    this.mon = monster(); this.power = 0; this.fast = 0; this.soul = null; this.ping = ONI.PING; this.last = null; this.turned = false; this.yell = 0;
    for (const p of this.players.values()) { p.cut = ''; p.slow = 0; p.k = 1; p.bag = 0; }
    if (this.go) { for (const p of this.players.values()) p.step = 4; this.set('gather', ONI.GATHER); }
  }
  get hider() { return [...this.players.values()].filter((p) => !p.oni); }
  alive() { return [...this.players.values()].filter((p) => !p.caught); }
  living() { return this.hider.filter((p) => !p.caught); }
  #choose() { let l = [...this.players.values()]; if (l.length > 2 && l.some((p) => p.id !== this.avoid)) l = l.filter((p) => p.id !== this.avoid); this.victim = l[Math.floor(this.rand() * l.length)].id; const v = this.players.get(this.victim); v.oni = true; this.mon = monster(v.ref.cos?.monster); }
  /** a Yokai that has not shown itself yet: nobody else is told who it is, and it cannot hurt anyone */
  get masked() { return !!this.victim && !!this.mon.mask && !this.turned && !this.win; }
  /** who is in El Silbon's sack */
  get sacked() { return [...this.players.values()].find((p) => p.bag > 0 && !p.caught); }
  /** the Oni is never told who hides where, or where their TVs stand */
  sees(viewer, target) { const v = this.players.get(viewer), t = this.players.get(target); return !(v?.oni && t && t.hidden != null && this.phase !== 'cut2'); }
  sync() {
    const left = Math.max(0, this.limit - this.t), hunt = this.phase === 'hunt' || this.phase === 'prep', secret = !this.go && hunt;
    const list = [...this.players.values()].map((p) => ({ id: p.id, step: p.step, tv: p.tv, hidden: p.hidden, caught: p.caught, back: p.back, oni: p.oni, held: p.held || null, cut: p.cut || '', bag: p.bag > 0, out: this.phase === 'hunt' && !this.go && !p.oni && !p.caught && p.hidden == null && !(p.bag > 0) })), masked = this.masked, crowd = masked && list.map((p) => ({ ...p, oni: false }));
    const blind = secret && list.map((p) => (p.oni ? p : { ...p, hidden: p.hidden == null ? null : -1, tv: p.out ? p.tv : null }));
    for (const p of this.players.values()) this.send(p.id, { t: 'phase', phase: this.phase, left, total: this.limit, victim: masked && !p.oni ? null : this.victim, masked, monster: this.mon?.id, cool: Math.max(0, this.cool), every: this.cooldown, last: this.last, ping: this.ping, win: this.win || null, players: secret && p.oni ? blind : masked && !p.oni ? crowd : list });
  }
  remove(id) {
    const was = this.players.get(id); super.remove(id); if (!was || this.over) return;
    if (this.players.size < 2 && !['hunt', 'over', 'cut2', 'lost'].includes(this.phase)) { this.end(false); return; }
    if (was.oni && ['cut1', 'prep', 'head', 'hunt'].includes(this.phase)) this.#hidersWin();
    else if (this.phase === 'hunt') { if (!this.living().length) this.#oniWins(); else this.#lastOne(); }
  }
  /** how close the nearest running TV is, 0..1. All the Oni ever learns about TVs is this loudness. */
  #hum(o) { let k = 0; for (const p of this.living()) if (p.tv && Math.abs(p.tv.p[1] - (o[1] - 1.5)) < 1.6) k = Math.max(k, 1 - Math.hypot(p.tv.p[0] - o[0], p.tv.p[2] - o[2]) / 3.5); return Math.round(Math.max(0, k) * 10) / 10; }
  #hidersWin() { this.win = 'hiders'; for (const p of this.players.values()) { p.hidden = null; p.held = null; p.bag = 0; p.cut = this.go ? p.cut : ''; } this.search = null; this.#speeds(); if (this.go) this.set('over', 6); else { for (const p of this.players.values()) p.back = false; this.set('return', RETURN_LIMIT); } }
  #oniWins() { this.win = 'oni'; this.#speeds(); this.set(this.go ? 'over' : 'lost', 6); }
  /** Go Seek: only one is left, be it from the first second. The clock drops to 1:30 and the pings come three times as often. */
  #lastOne() {
    const l = this.living(); if (!this.go || this.last || this.phase !== 'hunt' || l.length !== 1) return;
    this.last = l[0].id; this.limit = this.t + ONI.LAST; this.ping = ONI.PING_LAST; this.cast({ t: 'last', id: this.last }); this.sync();
  }
  /** extra speed on top of everyone's base: the Oni's kills and meals, and whoever was screeched at */
  #speeds() { const hunt = this.phase === 'hunt' && !this.win; for (const p of this.players.values()) { const k = !hunt ? 1 : p.oni ? (1 + this.caughtN * (this.mon.perKill || 0)) * (this.fast > 0 ? this.mon.fast : 1) : p.slow > 0 ? p.slowK : 1; if (Math.abs(k - p.k) > 1e-6) { p.k = k; this.send(p.id, { t: 'speed', k }); } } }

  action(id, m) {
    const p = this.players.get(id); if (!p || p.caught) return; if (m.a === 'here') { this.here.add(id); return; }
    if (p.bag > 0) return; if (p.oni && this.masked) { if (m.a !== 'power') { if (!this.go) super.action(id, m); } else if (this.phase === 'hunt') this.#turn(p); return; }
    if (!p.oni || ['return', 'cut2'].includes(this.phase)) { if (!this.go) super.action(id, m); return; }
    if (this.phase !== 'hunt' || this.busy > 0) return; const me = p.ref.pos; if (m.a === 'power') { this.#power(p, m); return; }
    if (m.a === 'check' && !this.go) {
      const s = this.w.spots[m.spot]; if (!s || this.search || this.cool > 0) return; if (flat(me, s.pos) > 2.6 && flat(me, s.stand) > 2.2) { this.send(id, { t: 'deny', why: 'Get closer.' }); return; }
      this.search = { spot: s.id, t: ONI.SEARCH }; this.cool = this.cooldown; this.cast({ t: 'check', spot: s.id, by: id }); this.sync(); return;
    }
    const q = this.players.get(m.id); if (!this.go || !q || q.oni || q.caught || q.bag > 0) return; const H = q.ref.pos;
    if (m.a === 'seize' && (m.hand === 'L' || m.hand === 'R')) {
      const o = m.hand === 'L' ? 7 : 14, h = p.ref.pose ? p.ref.pose.slice(o, o + 3) : me; if (dist(h, H) > 1.5 || [...this.players.values()].some((x) => x.held)) return;
      q.held = { hand: m.hand }; q.heldT = 0; this.sync();
    } else if (m.a === 'free' && q.held) { q.held = null; this.sync(); }
    else if (m.a === 'rip') { if (this.#reach(p, q)) this.#catch(q, { how: 'rip', hand: m.hand === 'L' ? 'L' : 'R' }); }
    else if (m.a === 'arm') { if (this.#reach(p, q)) this.#arm(q, m); }
  }
  #reach(o, q) { return q.held || (dist(o.ref.pos, q.ref.pos) < 3.4 && canSee(this.sight, o.ref.pos, q.ref.pos)); }
  /** an arm comes off. They drop, bleeding, and can still run on one arm. Without any arms they are done for. */
  #arm(q, m) {
    const arm = ['L', 'R'].includes(m.arm) && !q.cut.includes(m.arm) ? m.arm : q.cut.includes('R') ? 'L' : 'R'; q.cut += arm; q.held = null;
    this.cast({ t: 'limb', id: q.id, arm, hand: m.hand === 'L' ? 'L' : 'R' }); if (q.cut.length > 1) this.#catch(q, { how: 'arms', hand: m.hand === 'L' ? 'L' : 'R' }); else { this.busy = 1.6; this.sync(); }
  }
  /** the Yokai drops its disguise, for good */
  #turn(p) { this.turned = true; p.hidden = null; p.tv = null; this.busy = 1.1; this.cool = 0; this.sync(); this.#clock(); }
  /** into the sack. They live for ten more seconds, and there is only room for one */
  #bag(q) { q.bag = this.mon.time; q.held = null; q.hidden = null; this.busy = 1.2; this.yell = 1.2; this.cast({ t: 'bag', id: q.id, s: q.bag }); this.sync(); this.#clock(); }
  /** Ritual n' Seek: somebody was touched or found */
  #found(q, o) { if (this.mon.id === 'silbon' && !this.sacked) this.#bag(q); else this.#catch(q, o); }
  #power(o, m) {
    const M = this.mon, me = o.ref.pos; if (!M.power) return; const no = (why) => this.send(o.id, { t: 'deny', why }); if (this.power > 0) return no(`Ready in ${Math.ceil(this.power)} s.`);
    if (M.id === 'ghoul') {
      if (!this.go) return no('You eat whoever you catch by yourself.'); const q = this.players.get(m.id), vr = !!(o.ref.pose?.[21] & 128); if (!q || q.oni || q.caught || !(vr ? q.held : this.#reach(o, q))) return no('Pick somebody up first.');
      this.#catch(q, { how: 'eat', hand: q.held?.hand || 'R' });
    } else if (M.id === 'silbon') {
      if (!this.go) return no('Whoever you catch goes into the sack by itself.'); if (this.sacked) return no('The sack is full.'); const q = this.players.get(m.id), vr = !!(o.ref.pose?.[21] & 128); if (!q || q.oni || q.caught || !(vr ? q.held : this.#reach(o, q))) return no('Pick somebody up first.');
      this.#bag(q); return;
    } else if (M.id === 'banshee') {
      this.power = M.cool; const L = this.living(), hit = L.filter((p) => dist(p.ref.pos, me) < M.range); for (const p of hit) { p.slow = M.time; p.slowK = M.slow; } this.#speeds(); this.cast({ t: 'screech', by: o.id, hit: hit.map((p) => p.id), s: M.time });
      const far = L.filter((p) => !hit.includes(p) && p.hidden == null).map((p) => p.id); if (far.length) this.send(o.id, { t: 'ping', ids: far, s: M.show, by: 'banshee' });
    } else if (M.id === 'wraith') {
      if (!this.soul) return no('Kill somebody first. Then spit out their soul.'); const near = this.living().sort((a, b) => dist(a.ref.pos, me) - dist(b.ref.pos, me))[0]; if (!near) return;
      const d = near.ref.pos.map((v, i) => v - me[i]), l = Math.hypot(...d) || 1, far = Math.min(l, M.time * M.speed); this.cast({ t: 'soul', id: this.soul, from: me.slice(), to: me.map((v, i) => Math.round((v + (d[i] / l) * far) * 100) / 100), s: M.time }); this.soul = null;
    }
    this.sync(); this.#clock();
  }
  #catch(p, o) {
    p.caught = true; p.hidden = null; p.held = null; p.bag = 0; this.caughtN++; if (o.how !== 'sack') this.busy = o.how === 'touch' || o.how === 'spot' ? 1.8 : 1.4; this.soul = p.id;
    // a Ghoul with an empty stomach eats: with its own button in Go Seek, by itself in Ritual n' Seek, where nobody gets picked up
    if (this.mon.id === 'ghoul' && this.power <= 0 && (o.how === 'eat' || !this.go)) { o.how = 'eat'; this.fast = this.mon.time; this.power = this.mon.cool; }
    this.cast({ t: 'caught', id: p.id, ...o }); this.sync(); this.#speeds(); if (!this.living().length) this.#oniWins(); else this.#lastOne();
  }
  #clock() { const left = Math.max(0, this.limit - this.t); for (const p of this.players.values()) this.send(p.id, { t: 'clock', left, cool: this.cool, sack: this.sacked?.bag || 0, ...(this.go ? { ping: Math.max(0, this.ping) } : {}), ...(p.oni ? { power: Math.max(0, this.power), soul: !!this.soul, ...(this.go ? {} : { hum: this.masked ? 0 : this.#hum(p.ref.pos) }) } : {}) }); }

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
      case 'prep': case 'head': if (this.t > this.limit) { this.cool = 0; this.set('hunt', this.time); this.#lastOne(); } break;
      case 'hunt': {
        this.busy = Math.max(0, this.busy - dt); this.cool = Math.max(0, this.cool - dt); this.power = Math.max(0, this.power - dt); const o = P.find((p) => p.oni); if (!o) { this.#hidersWin(); break; }
        if (this.fast > 0) this.fast -= dt; for (const p of P) if (p.slow > 0) p.slow -= dt; this.#speeds();
        for (const p of P) if (p.held && (p.heldT += dt) > ONI.HOLD) { p.held = null; this.sync(); }
        const s = this.sacked; if (s) { s.bag -= dt; if ((this.yell -= dt) <= 0 && this.living().some((p) => p !== s && dist(p.ref.pos, o.ref.pos) < this.mon.range)) { this.yell = 2.6; this.cast({ t: 'muffle', id: s.id }); } if (s.bag <= 0) { s.bag = 0; this.#catch(s, { how: 'sack' }); if (this.phase !== 'hunt') break; } }
        if (this.search && (this.search.t -= dt) <= 0) { const id = this.search.spot, q = P.find((p) => p.hidden === id); this.search = null; if (q) this.#found(q, { how: 'spot', spot: id }); else this.cast({ t: 'empty', spot: id }); }
        // in Ritual n' Seek a touch is enough for anyone out in the open
        if (!this.go && this.phase === 'hunt' && !this.busy && !this.masked) for (const p of this.living()) if (p.hidden == null && !(p.bag > 0) && flat(p.ref.pos, o.ref.pos) < 0.8 && Math.abs(p.ref.pos[1] - o.ref.pos[1]) < 1.7 && canSee(this.sight, o.ref.pos, p.ref.pos)) { this.#found(p, { how: 'touch' }); break; }
        if (this.phase === 'hunt' && this.go && (this.ping -= dt) <= 0) { this.ping += this.last ? ONI.PING_LAST : ONI.PING; this.cast({ t: 'ping', ids: this.alive().filter((p) => !(p.bag > 0)).map((p) => p.id), s: ONI.PING_SHOW }); }
        if (this.phase === 'hunt' && (this.acc += dt) >= 0.5) { this.acc = 0; this.#clock(); }
        if (this.phase === 'hunt' && this.t > this.limit) this.#hidersWin(); break;
      }
      case 'return': { let ch = false; for (const p of live) { const b = bath(p); if (b !== p.back) { p.back = b; ch = true; } } if (ch) this.sync(); if (!live.length) this.end(true); else if (live.every((p) => p.back) || this.t > this.limit) this.set('cut2', CUT2_TIME + 2); break; }
      case 'cut2': case 'lost': case 'over': if (this.t > this.limit) this.end(true); break;
    }
  }
  end(done) {
    const n = this.hider.length, s = this.living().length, Y = ONI.YEN;
    for (const p of this.players.values()) {
      const won = done && (p.oni ? this.win === 'oni' : !p.caught && this.win === 'hiders'), yen = this.go ? (!won ? Y.lose : p.oni ? Y.oni : this.last === p.id ? Y.last : Y.win) : p.oni ? 40 + this.caughtN * 40 + (won ? 150 : 0) : won ? 220 : 30;
      this.send(p.id, { t: 'result', kind: this.kind, oni: p.oni, win: this.win || null, won, last: this.last === p.id, yen: done ? yen : 0, survivors: s, total: n });
    }
    this.over = true;
  }
}
