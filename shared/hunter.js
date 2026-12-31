// One Oni of Survival Of The Fittest: how it looks for people, what its legend lets it do, and what hurts it.
import { HUNTERS, SURV_DIFFS } from './survival.js';
import { wheatAt, inHouse } from './survmaps.js';
const WALK = 3.5, near2 = (a, b, x, z) => Math.hypot(a - x, b - z), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
let seq = 0;
export class Hunter {
  constructor(kind, game) { this.id = ++seq; this.kind = kind; this.g = game; this.S = HUNTERS[kind]; this.D = SURV_DIFFS[game.level.diff]; this.max = this.hp = Math.round(this.D.hp * this.S.tough); this.x = this.z = 0; this.yaw = 0; this.st = 'gone'; this.t = 0; this.path = null; this.repath = 0; this.target = null; this.lost = 9; this.cd = 0; this.pow = 4 + game.rnd() * 5; this.fast = 0; this.stun = 0; this.breath = 0; this.act = null; this.fade = false; this.fadeT = 3; this.mask = kind === 'yokai'; this.above = 0; this.arrive(); }
  get night() { return this.g.phase === 'night'; }
  /** comes out of the ground somewhere outdoors, not next to anybody */
  arrive(min = 26) {
    const g = this.g, def = g.def, S = def.span; for (let k = 0; k < 400; k++) { const x = 3 + g.rnd() * (S - 6), z = 3 + g.rnd() * (S - 6), need = min * (1 - k / 420); if (inHouse(def, x, z, 1.4) || !g.nav.free(x, z, true) || g.living().some((p) => near2(p.ref.pos[0], p.ref.pos[2], x, z) < need)) continue; this.x = x; this.z = z; break; }
    this.hp = this.max; this.st = 'rise'; this.t = 0; this.path = null; this.target = null; this.lost = 9; this.mask = this.kind === 'yokai'; this.fade = false; this.act = null; this.stun = 0; this.pow = 4 + g.rnd() * 5;
  }
  /** what the clients are told: id, x, z, yaw, state, health 0..1, flags (1 faded, 2 disguised, 4 deep breath or raised club, 8 stunned, 16 rushing, 32 striking) */
  snap() { const r = (v) => Math.round(v * 100) / 100; return [this.id, r(this.x), r(this.z), r(this.yaw), this.st, r(this.hp / this.max), (this.fade ? 1 : 0) | (this.mask ? 2 : 0) | (this.act?.k === 'breath' || this.act?.k === 'slam' ? 4 : 0) | (this.stun > 0 ? 8 : 0) | (this.act?.k === 'rush' ? 16 : 0) | (this.act?.k === 'hit' ? 32 : 0)]; }
  damage(n, by, melee) {
    if (this.st === 'gone' || this.st === 'rise' || this.st === 'down') return 0; let k = 1; if (this.mask) { this.mask = false; this.stun = 3; this.g.fx({ k: 'reveal', id: this.id }); } if (this.kind === 'akaoni' && this.stun > 0) k = 2; if (this.kind === 'yurei' && this.fade) k = 0.5; if (this.kind === 'wraith' && !this.night) k = 1.5; if (this.kind === 'silbon' && melee) { k = 2; const p = by.ref.pos, d = near2(p[0], p[2], this.x, this.z) || 1; this.#to(this.x + ((this.x - p[0]) / d) * 1.8, this.z + ((this.z - p[2]) / d) * 1.8); this.act = null; this.cd = Math.max(this.cd, 0.9); }
    if (this.act?.k === 'breath') { this.act = null; this.pow = 14; this.stun = 0.8; this.g.fx({ k: 'choke', id: this.id }); } n = Math.round(n * k); this.hp -= n; this.target = by.id; this.last = [by.ref.pos[0], by.ref.pos[2]]; this.lost = 0; if (this.hp <= 0) { this.hp = 0; this.st = 'down'; this.t = 0; this.act = null; this.g.beaten(this, by); } return n;
  }
  #to(x, z) { const g = this.g; if (this.S.ghost ? x > 1 && z > 1 && x < g.def.span - 1 && z < g.def.span - 1 : g.nav.free(x, z, this.S.giant)) { this.x = x; this.z = z; } }
  /** does it notice this player right now */
  #sees(p) {
    const [x, y, z] = p.ref.pos, d = near2(x, z, this.x, this.z), D = this.D; let far = D.sight * (this.night ? 0.62 : 1); if (this.night && p.ref.pose?.[21] & 64) far *= 1.5; if (y < 1.05 && wheatAt(this.g.def, x, z)) far = 4.5; if (d > far) return false; if (d > 7 && Math.abs(turn(this.yaw, Math.atan2(-(x - this.x), -(z - this.z)))) > 1.9) return false; return this.g.sees(this.x, 1.75, this.z, x, y, z);
  }
  /** knows where they are without seeing them */
  #feels(p) { return (this.kind === 'ghoul' && p.hp < 50) || (this.kind === 'banshee' && p.hp < 30); }
  hear(x, z, r) { if (near2(x, z, this.x, this.z) < r && this.lost > 1.5) { this.last = [x + (this.g.rnd() - 0.5) * 5, z + (this.g.rnd() - 0.5) * 5]; this.lost = Math.min(this.lost, 2); this.repath = 0; } }
  update(dt) {
    this.t += dt; if (this.st === 'gone') { if (this.t > this.D.away) { this.arrive(20); this.g.fx({ k: 'back', id: this.id, kind: this.kind }); } return; } if (this.st === 'down') { if (this.t > 1.5) { this.st = 'gone'; this.t = 0; } return; } if (this.st === 'rise') { if (this.t > 2) { this.st = 'patrol'; this.t = 0; } return; }
    const g = this.g, live = g.living(), S = this.S, D = this.D; this.cd -= dt; this.pow -= dt; this.fast -= dt; if (this.kind === 'yurei') { this.fadeT -= dt; if (!this.night) this.fade = false; else if (this.fadeT < 0) { this.fade = !this.fade; this.fadeT = this.fade ? 4 : 3; } } if (this.stun > 0) { this.stun -= dt; return; }
    // who to go for: whoever it sees, nearest first
    if ((this.eyes = (this.eyes || 0) - dt) < 0) { this.eyes = 0.2; let b = null, bd = 1e9; for (const p of live) { if (!this.#sees(p) && !this.#feels(p)) continue; const d = near2(p.ref.pos[0], p.ref.pos[2], this.x, this.z) * (p.id === this.target ? 0.75 : 1); if (d < bd) { bd = d; b = p; } } if (b) { if (this.lost > 5) g.fx({ k: 'spot', id: this.id, to: b.id }); this.target = b.id; this.last = [b.ref.pos[0], b.ref.pos[2]]; this.lost = 0; this.sure = true; } else this.sure = false; } this.lost += dt;
    const p = live.find((q) => q.id === this.target), chase = p && this.lost < 7, pos = p?.ref.pos, d = p ? near2(pos[0], pos[2], this.x, this.z) : 1e9; if (chase && this.lost < 1.2) this.last = [pos[0], pos[2]];
    if (this.act) return this.#acting(dt, p, d); if (chase && this.mask && d < 4 && this.sure) { this.mask = false; g.fx({ k: 'reveal', id: this.id }); this.cd = 0.7; }
    if (chase && this.sure && this.#power(p, d)) return;
    // a player up on a roof is not out of reach for long
    if (chase && pos[1] > 2.3 && d < 4.5) { this.above += dt; if (this.above > 2.6 && this.cd <= 0) { this.above = 0; return this.#swing(p, true); } } else this.above = 0;
    if (chase && this.sure && this.cd <= 0 && d < (S.giant ? 2 : 1.45) && pos[1] < (S.giant ? 3.2 : 2.3) && g.reach(this, pos)) return this.#swing(p);
    // where to go
    if ((this.repath -= dt) < 0 || !this.path) {
      let to = chase ? this.last : null; if (!to) { if (this.last && this.lost < 16) { if (!this.path?.length) to = [this.last[0] + (g.rnd() - 0.5) * 12, this.last[1] + (g.rnd() - 0.5) * 12]; } else if (!this.path?.length) { const q = live[Math.floor(g.rnd() * live.length)]; const a = g.rnd() * 6.283, r = q && g.rnd() < 0.75 ? 6 + g.rnd() * D.near : 0; to = r ? [q.ref.pos[0] + Math.cos(a) * r, q.ref.pos[2] + Math.sin(a) * r] : [g.rnd() * g.def.span, g.rnd() * g.def.span]; } }
      if (to) { const m = g.def.span - 2, q = to.map((v) => Math.min(m, Math.max(2, v))); this.path = S.ghost ? [q] : g.nav.path(this.x, this.z, q[0], q[1], { big: S.giant, bars: g.bars }); } this.repath = chase ? 0.45 + g.rnd() * 0.15 : 1.2;
    }
    let v = WALK * (chase ? D.chase : D.walk) * S.speed; if (this.fast > 0) v *= 1.15; if (this.kind === 'gasha' && this.night) v *= 1.15; this.st = chase && !this.mask ? 'chase' : 'patrol'; this.#walk(dt, v, chase && d < 1.1 ? 0 : 1);
  }
  #walk(dt, v, go) {
    const g = this.g; let left = v * dt * go; while (left > 0 && this.path?.length) { const [x, z] = this.path[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d < 0.05) { this.path.shift(); continue; } const s = Math.min(left, d), nx = this.x + (dx / d) * s, nz = this.z + (dz / d) * s; this.yaw += turn(this.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 7);
      const door = this.S.ghost || this.S.giant ? 0 : g.nav.door[g.nav.at(nx + (dx / d) * 0.45, nz + (dz / d) * 0.45)]; if (door && g.bars[door - 1] > 0) { this.act = { k: 'break', door: door - 1, t: 0 }; return; } this.x = nx; this.z = nz; left -= s; }
    if (!this.path?.length) this.path = null;
  }
  #swing(p, leap) { this.act = { k: 'hit', t: 0, id: p.id, leap }; this.st = 'grab'; this.g.fx({ k: leap ? 'leap' : 'wind', id: this.id }); }
  /** abilities that start when it has somebody in view */
  #power(p, d) {
    if (this.pow > 0) return false; const c = this.S.cool, g = this.g; if (this.kind === 'akaoni' && d < 4.2) { this.act = { k: 'slam', t: 0 }; this.st = 'grab'; this.pow = c; g.fx({ k: 'raise', id: this.id }); return true; } if (this.kind === 'banshee' && d < 12) { this.act = { k: 'breath', t: 0 }; this.st = 'search'; this.pow = c; g.fx({ k: 'breath', id: this.id }); return true; }
    if (this.kind === 'silbon' && d > 6 && d < 17 && g.nav.clear(this.x, this.z, p.ref.pos[0], p.ref.pos[2], false, g.bars)) { this.act = { k: 'rush', t: 0, id: p.id }; this.pow = c; g.fx({ k: 'rush', id: this.id }); return true; }
    if (this.kind === 'wraith' && this.night && d > 11 && d < 38) { const [x, , z] = p.ref.pos; for (let k = 0; k < 40; k++) { const a = g.rnd() * 6.283, r = 6 + g.rnd() * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (X < 2 || Z < 2 || X > g.def.span - 2 || Z > g.def.span - 2 || inHouse(g.def, X, Z, 0.8) || !g.nav.free(X, Z)) continue; g.fx({ k: 'step', id: this.id, a: [this.x, this.z], b: [X, Z] }); this.x = X; this.z = Z; this.path = null; this.pow = c; this.cd = 0.8; return true; } this.pow = 3; } return false;
  }
  #acting(dt, p, d) {
    const A = this.act, g = this.g; A.t += dt; if (p) this.yaw += turn(this.yaw, Math.atan2(-(p.ref.pos[0] - this.x), -(p.ref.pos[2] - this.z))) * Math.min(1, dt * 6);
    if (A.k === 'hit') { if (!A.done && A.t > (A.leap ? 0.75 : 0.48)) { A.done = true; const y = p?.ref.pos[1]; if (p && p.id === A.id && (A.leap ? d < 5 : d < (this.S.giant ? 2.5 : 1.95) && y < (this.S.giant ? 3.6 : 2.6) && g.reach(this, p.ref.pos))) { const n = this.S.hungry && p.food < 50 ? this.S.hungry : this.S.dmg; g.hurt(p, n, this); if (this.kind === 'ghoul') { this.hp = Math.min(this.max, this.hp + 25); this.fast = 2.5; } if (this.kind === 'wraith') { p.food = Math.max(0, p.food - 8); p.water = Math.max(0, p.water - 8); } } } if (A.t > 0.95) { this.act = null; this.cd = this.D.cool; this.st = 'chase'; } return; }
    if (A.k === 'slam') { if (A.t > 0.95) { g.fx({ k: 'slam', id: this.id, p: [this.x, this.z] }); for (const q of g.living()) if (near2(q.ref.pos[0], q.ref.pos[2], this.x, this.z) < 4.5 && q.ref.pos[1] < 1.6) g.hurt(q, 14, this); for (const o of g.def.doors) if (g.bars[o.id] > 0 && near2(o.x, o.z, this.x, this.z) < 4) g.crack(o.id, 150); this.act = null; this.stun = 2; this.cd = 0.6; this.st = 'search'; } return; }
    if (A.k === 'breath') { if (A.t > 1.4) { this.act = null; g.screech(this, 14); this.cd = 0.5; } return; }
    if (A.k === 'rush') { if (p && A.t < 1.5) { this.path = [[p.ref.pos[0], p.ref.pos[2]]]; this.st = 'chase'; const k = this.act; this.#walk(dt, WALK * 1.9, d < 1.2 ? 0 : 1); if (this.act !== k) return; if (d < 1.4) this.#swing(p); } else { this.act = null; this.path = null; } return; }
    if (A.k === 'break') { this.st = 'grab'; const o = g.def.doors[A.door]; this.yaw += turn(this.yaw, Math.atan2(-(o.x - this.x), -(o.z - this.z))) * Math.min(1, dt * 8); if (!(g.bars[A.door] > 0)) { this.act = null; this.st = 'patrol'; } else if (A.t > 1.25) { A.t = 0; g.crack(A.door, 14 + this.S.dmg); } else if (p && this.sure && d < 1.45 && this.cd <= 0 && g.reach(this, p.ref.pos)) { this.#swing(p); } }
  }
}
