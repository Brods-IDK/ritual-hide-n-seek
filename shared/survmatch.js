// A game of Survival Of The Fittest: time to prepare, a day, a night, and again, until nobody is left.
import { buildWorld, rayBoxes, canSee } from './world.js';
import { FieldNav } from './survnav.js';
import { Heights } from './survclimb.js';
import { survMap } from './survmaps.js';
import { Hunter } from './hunter.js';
import { SURV, GEAR, HUNTERS, levelOf, stock, dayYen } from './survival.js';
const cache = {}, fin = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v));
export const survWorld = (id) => (cache[id] ||= (() => { const w = buildWorld(survMap(id)); let n, h; return { w, get nav() { return (n ||= new FieldNav(w.def, w.boxes)); }, get heights() { return (h ||= new Heights(w.def, w.boxes)); } }; })());

/** can somebody whose eyes are at pos reach this thing, and not through a wall. They may stretch up to see onto a shelf */
export const inReach = (all, [x, y, z], it) => { if (Math.hypot(it.x - x, it.y - y, it.z - z) >= SURV.REACH + 0.4) return false; const to = [it.x, it.y + 0.14, it.z], boxes = all.filter((b) => !(it.x > b.x0 - 0.05 && it.x < b.x1 + 0.05 && it.z > b.z0 - 0.05 && it.z < b.z1 + 0.05 && it.y + 0.1 > b.y0 && b.y1 < 2)); /* not the shelf it stands on */ return (canSee(boxes, [x, y, z], to) || canSee(boxes, [x, Math.max(y, 1.5), z], to)); };
export class SurvivalMatch {
  constructor({ id, map, diff, prep, players, rnd = Math.random }, send) {
    this.id = id; this.kind = 'survival'; this.map = map; this.start = diff; this.prep = prep; this.send = send; this.rnd = rnd; const W = survWorld(map); this.w = W.w; this.plans = 0; this.nav = W.nav; this.high = W.heights; this.def = this.w.def; this.over = false; this.day = 1; this.onis = []; this.bars = {}; this.items = new Map(); this.nextId = 1; this.used = new Set(); this.acc = 0; this.dirty = true; this.dirtyT = 0;
    this.players = new Map(players.map((p, i) => [p.id, { id: p.id, ref: p, slot: i, hp: 100, food: 100, water: 100, dead: false, slots: Array(SURV.SLOTS).fill(null), held: -1, days: 0, yen: 0, next: 0, hf: SURV.HUNGER, wf: SURV.THIRST, sf: 0, wait: 0 }]));
    this.cast({ t: 'start', id, kind: 'survival', map, diff, prep, slots: players.map((p) => p.id) }); this.#stock(); this.#set('prep', prep);
  }
  cast(m) { for (const p of this.players.values()) this.send(p.id, m); }
  fx(m) { this.cast({ t: 'sv', e: 'fx', ...m }); }
  living() { return [...this.players.values()].filter((p) => !p.dead); }
  get level() { return levelOf(this.day, this.start); }
  #set(phase, limit) { this.phase = phase; this.t = 0; this.limit = limit; this.dirty = true; this.dirtyT = 0; }
  state() { const l = this.level; return { t: 'sv', e: 'state', phase: this.phase, left: Math.max(0, this.limit - this.t), total: this.limit, day: this.day, diff: l.diff, bars: this.bars, onis: this.onis.map((o) => [o.id, o.kind]), players: [...this.players.values()].map((p) => ({ id: p.id, hp: Math.ceil(p.hp), food: p.food, water: p.water, dead: p.dead, held: p.held, days: p.days, slots: p.slots, re: p.re > 0 ? 1 : 0 })) }; }
  /** new things in new places */
  #stock() {
    const P = this.players.size, all = this.def.items, size = { big: 0, large: 8, xl: 18 }[this.def.size] || 0, mix = stock(Math.min(Math.floor(all.length * 0.35), 16 + 4 * P + size), this.def.survival, this.day === 1, this.rnd), free = all.filter((s) => !this.used.has(s.id)); for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    for (const [id, it] of this.items) if (it.spot !== undefined) this.items.delete(id); this.used = new Set(); mix.forEach((t, i) => { const s = free[i]; if (!s) return; this.used.add(s.id); const id = this.nextId++, G = GEAR[t]; this.items.set(id, { id, t, x: s.x, y: s.y, z: s.z, n: G.n || 1, spot: s.id, ...(G.mag ? { mag: G.mag } : {}) }); });
    this.cast({ t: 'sv', e: 'items', list: [...this.items.values()] });
  }
  remove(id) { const p = this.players.get(id); if (!p) return; p.slots.forEach((s, i) => { if (s) this.#lay(p, i); }); this.players.delete(id); this.cast({ t: 'left', id }); if (!this.players.size) this.over = true; else { this.dirty = true; if (!this.living().length && this.phase !== 'over') this.#set('over', 6); } }

  // ------------------------------------------------ what the Onis ask and do
  /** with six numbers: is anything between two points. With two ids: may one player be told where the other is */
  sees(x, y, z, a, b, c) { return a === undefined ? true : canSee(this.w.boxes, [x, y, z], [a, b, c]); }
  /** nothing solid between an Oni and somebody close by; a barricade counts */
  reach(o, p) { if (o.S.ghost) return true; const h = Math.min(o.y + 1.5, Math.max(o.y + 0.5, p[1])); if (!canSee(this.w.boxes, [o.x, o.y + 1.5, o.z], p) && !canSee(this.w.boxes, [o.x, o.y + 0.6, o.z], [p[0], h, p[2]])) return false; if (o.y > 1.5) return true; for (const d of this.def.doors) { if (!(this.bars[d.id] > 0) || Math.hypot(d.x - o.x, d.z - o.z) > 3) continue; const k = d.axis === 'x' ? (o.z - d.z) * (p[2] - d.z) : (o.x - d.x) * (p[0] - d.x); if (k < 0) return false; } return true; }
  crack(id, n) { const b = (this.bars[id] || 0) - n; if (b > 0) this.bars[id] = b; else delete this.bars[id]; this.dirty = true; this.fx({ k: b > 0 ? 'crack' : 'smash', door: id }); }
  hurt(p, n, o) { if (p.dead || this.phase === 'over') return; p.hp -= n; this.dirty = true; this.fx({ k: 'hurt', id: p.id, n, by: o?.id ?? null }); if (p.hp <= 0) this.#die(p, o); }
  #die(p, o) { p.hp = 0; p.dead = true; p.held = -1; p.slots.forEach((s, i) => { if (s) this.#lay(p, i); }); this.fx({ k: 'dead', id: p.id, by: o?.kind ?? null }); if (!this.living().length) this.#set('over', 7); }
  screech(o, r) { const hit = []; for (const p of this.living()) if (Math.hypot(p.ref.pos[0] - o.x, p.ref.pos[2] - o.z) < r) { hit.push(p.id); p.slow = 2.75; } this.fx({ k: 'screech', id: o.id, hit }); }
  beaten(o, by) { by.yen += 10; this.fx({ k: 'beaten', id: o.id, kind: o.kind, by: by.id }); this.send(by.id, { t: 'sv', e: 'pay', yen: 10, why: 'beaten' }); }

  // ------------------------------------------------ what players do
  #floor(x, y, z) { let f = 0; for (const b of this.w.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y && b.y1 > f && b.tag !== 'bound') f = b.y1; return f; }
  #lay(p, i) { const s = p.slots[i]; if (!s) return; p.slots[i] = null; if (p.held === i) { p.held = -1; p.re = 0; } const a = i * 1.7 + p.slot, x = p.ref.pos[0] + Math.sin(a) * 0.35, z = p.ref.pos[2] + Math.cos(a) * 0.35, id = this.nextId++, it = { id, t: s.t, n: s.n, x: Math.round(x * 100) / 100, y: Math.round(this.#floor(x, p.ref.pos[1], z) * 100) / 100, z: Math.round(z * 100) / 100, ...(s.mag !== undefined ? { mag: s.mag } : {}) }; this.items.set(id, it); this.cast({ t: 'sv', e: 'item', it }); this.dirty = true; }
  #spend(p, i) { const s = p.slots[i]; if (--s.n <= 0) { p.slots[i] = null; if (p.held === i) p.held = -1; } this.dirty = true; }
  #load(p, s) { const G = GEAR[s.t]; if (p.re > 0 || s.mag >= G.mag || !p.slots.some((q) => q?.t === 'ammo')) return; p.re = G.reload; p.reOf = s; this.dirty = true; this.fx({ k: 'reload', id: p.id, gun: s.t }); }
  action(id, m) {
    const p = this.players.get(id); if (!p || p.dead || this.phase === 'over') return; const pos = p.ref.pos, deny = (why) => this.send(id, { t: 'deny', why }), H = p.slots[p.held], G = H && GEAR[H.t];
    if (m.a === 'slot') { const i = m.i; if (i !== -1 && !(Number.isInteger(i) && p.slots[i])) return; if (p.held !== i) { p.held = i; p.re = 0; p.next = Math.max(p.next, 0.2); this.dirty = true; this.dirtyT = 0; } }
    else if (m.a === 'get') {
      const it = this.items.get(m.id); if (!it) return; if (!inReach(this.w.boxes, pos, it)) return deny('You cannot reach that from here.'); const g = GEAR[it.t], same = g.max > 1 ? p.slots.find((s) => s?.t === it.t && s.n < g.max) : null;
      if (same) { const n = Math.min(g.max - same.n, it.n); same.n += n; it.n -= n; } else { const i = p.slots.indexOf(null); if (i < 0) return deny('Your waist is full. Use or drop something first.'); p.slots[i] = { t: it.t, n: it.n, ...(it.mag !== undefined ? { mag: it.mag } : {}) }; it.n = 0; }
      if (it.n <= 0) { this.items.delete(it.id); this.cast({ t: 'sv', e: 'gone', id: it.id, by: id }); } else this.cast({ t: 'sv', e: 'item', it }); this.dirty = true; this.dirtyT = 0;
    } else if (m.a === 'drop') { if (Number.isInteger(m.i) && p.slots[m.i]) this.#lay(p, m.i); }
    else if (m.a === 'use' && G && p.next <= 0) { const k = { heal: 'hp', food: 'food', water: 'water' }[G.kind]; if (!k) return; if (p[k] >= 100) return deny(k === 'hp' ? 'You are not hurt.' : k === 'food' ? 'You are not hungry.' : 'You are not thirsty.'); p[k] = Math.min(100, p[k] + G.add); p.next = 0.9; this.fx({ k: 'use', id, item: H.t }); this.#spend(p, p.held); }
    else if (m.a === 'fire' && G?.kind === 'gun' && p.next <= 0 && !(p.re > 0) && fin(m.o, 3) && fin(m.d, 3)) this.#fire(p, H, G, m);
    else if (m.a === 'swing' && G?.kind === 'melee' && p.next <= 0) { p.next = G.rate; const at = fin(m.p, 3) && Math.hypot(m.p[0] - pos[0], m.p[1] - pos[1], m.p[2] - pos[2]) < 1.9 ? m.p : pos, vr = at !== pos; let b = null, bd = vr ? 0.95 : 2.5; for (const o of this.onis) { if (['gone', 'rise', 'down'].includes(o.st)) continue; const d = Math.hypot(o.x - at[0], o.z - at[2]); if (d > bd || at[1] - o.y > 3.2 || at[1] - o.y < -0.8) continue; if (!vr && fin(m.d, 3) && d > 0.7 && ((o.x - pos[0]) * m.d[0] + (o.z - pos[2]) * m.d[2]) / d < 0.55) continue; bd = d; b = o; } if (b && !canSee(this.w.boxes, pos, [b.x, b.y + 1.4, b.z])) b = null; const n = b ? b.damage(G.dmg, p, true) : 0; this.fx({ k: 'swing', id, hit: b?.id ?? null, n }); }
    else if (m.a === 'bar') { const d = this.def.doors[m.door]; if (!d) return; if (G?.kind !== 'boards') return deny('You need boards in your hand.'); if (p.next > 0) return; if (Math.hypot(d.x - pos[0], d.z - pos[2]) > 3.4) return deny('Get closer to the doorway.'); if ((this.bars[d.id] || 0) > SURV.BAR_MAX - SURV.BAR) return deny('This doorway cannot take more boards.'); p.next = 0.7; this.bars[d.id] = (this.bars[d.id] || 0) + SURV.BAR; this.fx({ k: 'nail', door: d.id }); this.#spend(p, p.held); }
    else if (m.a === 'unbar') { const d = this.def.doors[m.door]; if (!d || !(this.bars[d.id] > 0) || p.next > 0 || Math.hypot(d.x - pos[0], d.z - pos[2]) > 3.4) return; p.next = 0.7; this.crack(d.id, SURV.BAR); }
  }
  #fire(p, H, G, m) {
    if (H.mag <= 0) { this.#load(p, H); if (!(p.re > 0)) { p.next = 0.5; this.send(p.id, { t: 'deny', why: 'No ammo left.' }); } return; } const pos = p.ref.pos; let o = m.o; if (Math.hypot(o[0] - pos[0], o[1] - pos[1], o[2] - pos[2]) > 1.9) o = pos; const L = Math.hypot(...m.d) || 1, D = m.d.map((v) => v / L); H.mag--; p.next = G.rate; const hits = [], dmg = new Map();
    for (let k = 0; k < (G.pellets || 1); k++) {
      const s = G.spread, d = D.map((v) => v + (this.rnd() - 0.5) * 2 * s), l = Math.hypot(...d), [x, y, z] = d.map((v) => v / l); let far = Math.min(G.range, rayBoxes(this.w.boxes, ...o, x, y, z, G.range)), who = null, head = false; if (y < 0) far = Math.min(far, o[1] / -y);
      for (const q of this.onis) { if (['gone', 'rise', 'down'].includes(q.st)) continue; const big = q.S.giant, R = big ? 0.55 : 0.36, top = big ? 2.75 : 2.1, a = x * x + z * z || 1e-9, fx = q.x - o[0], fz = q.z - o[2], t = (fx * x + fz * z) / a, c = (fx - x * t) ** 2 + (fz - z * t) ** 2; if (t < 0 || c > R * R) continue; const at = Math.max(0, t - Math.sqrt((R * R - c) / a)), h = o[1] + y * at - q.y; if (at < far && h > 0 && h < top) { far = at; who = q; head = h > top - 0.42; } }
      if (who) dmg.set(who, (dmg.get(who) || 0) + G.dmg * (head ? 1.6 : 1)); hits.push([...[x, y, z].map((v, i) => Math.round((o[i] + v * far) * 100) / 100), who ? 1 : far < G.range - 0.01 ? 0 : 2]);
    }
    const n = [...dmg].reduce((q, [w, v]) => q + w.damage(v, p, false), 0); this.fx({ k: 'shot', id: p.id, gun: H.t, o: o.map((v) => Math.round(v * 100) / 100), hits, n }); this.dirty = true; if (H.mag <= 0) this.#load(p, H);
  }

  // ------------------------------------------------ the clock
  tick(dt) {
    if (this.over) return; this.t += dt; if (this.phase === 'over') { if (this.t > this.limit) this.#end(); else this.#tell(dt); return; }
    for (const p of this.living()) {
      const [X, , Z] = p.ref.pos, o = p.was || [X, Z], q = Math.min(1, dt * 5); p.was = [X, Z]; p.vel = [X - o[0], Z - o[1]].map((v, i) => { const u = (p.vel?.[i] || 0); return u + (Math.min(8, Math.max(-8, v / dt)) - u) * q; }); // which way they are running
      p.next -= dt; if (p.slow > 0) p.slow -= dt; if (p.re > 0 && (p.re -= dt) <= 0) { const s = p.reOf, G = GEAR[s.t]; for (let i = 0; i < p.slots.length; i++) { const a = p.slots[i]; if (a?.t !== 'ammo' || s.mag >= G.mag) continue; const n = Math.min(G.mag - s.mag, a.n); s.mag += n; a.n -= n; if (a.n <= 0) p.slots[i] = null; } this.dirty = true; } const h = p.slots[p.held]; if (h && h.mag === 0 && !(p.re > 0)) this.#load(p, h);
      if ((p.hf -= dt) <= 0) { p.hf += SURV.HUNGER; if (p.food > 0) { p.food--; this.dirty = true; } } if ((p.wf -= dt) <= 0) { p.wf += SURV.THIRST; if (p.water > 0) { p.water--; this.dirty = true; } }
      const e = (p.food <= 0 ? 1 : 0) + (p.water <= 0 ? 1 : 0); if (e && (p.sf += dt * e) >= SURV.STARVE) { p.sf = 0; p.hp--; this.dirty = true; if (p.hp <= 0) this.#die(p, null); }
    }
    if (this.phase === 'over') return this.#tell(dt); this.plans = 0; /* only a few look for a way at once */ for (const o of this.onis) o.update(dt);
    if (this.phase !== 'over' && this.t >= this.limit) { if (this.phase === 'prep') this.#dawn(); else if (this.phase === 'day') this.#set('night', SURV.NIGHT); else this.#survived(); } this.#tell(dt);
  }
  #tell(dt) { if ((this.acc += dt) >= 0.1 && this.onis.length) { this.acc = 0; this.cast({ t: 'sv', e: 'onis', o: this.onis.map((o) => o.snap()) }); } if ((this.dirtyT -= dt) <= 0 && (this.dirty || this.dirtyT < -2)) { this.dirty = false; this.dirtyT = 0.15; this.cast(this.state()); } }
  /** the day breaks and they come: never the same one twice */
  #dawn() { const l = this.level, kinds = Object.keys(HUNTERS); for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; } if (l.onis < kinds.length && this.lastKind === kinds[0]) kinds.push(kinds.shift()); this.lastKind = kinds[0]; this.#set('day', SURV.DAY); this.onis = []; for (const k of kinds.slice(0, l.onis)) this.onis.push(new Hunter(k, this)); this.fx({ k: 'dawn', kinds: this.onis.map((o) => o.kind) }); }
  #survived() {
    const l = this.level, kinds = this.onis.map((o) => o.kind); for (const p of this.living()) { p.days++; const yen = dayYen(l.diff); p.yen += yen; this.send(p.id, { t: 'sv', e: 'lived', day: this.day, kinds, yen }); } this.onis = []; this.day++; const up = this.level; if (up.diff !== l.diff || up.onis !== l.onis) this.fx({ k: 'harder', diff: up.diff, onis: up.onis, more: up.diff !== l.diff });
    for (const p of this.players.values()) if (p.dead) { p.dead = false; p.hp = SURV.BACK; p.food = Math.max(p.food, 50); p.water = Math.max(p.water, 50); this.send(p.id, { t: 'sv', e: 'fx', k: 'again', id: p.id }); } this.#stock(); this.#set('prep', this.prep);
  }
  #end() { for (const p of this.players.values()) this.send(p.id, { t: 'result', kind: 'survival', won: p.days > 0, yen: 0, earned: p.yen, days: p.days, day: this.day, survivors: 0, total: this.players.size }); this.over = true; }
}
