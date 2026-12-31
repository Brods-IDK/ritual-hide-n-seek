// One Oni of Survival Of The Fittest: it always knows where everybody is. How it gets there, what its legend lets it do, and what hurts it.
import { HUNTERS, SURV, SURV_DIFFS } from './survival.js';
import { inHouse } from './survmaps.js';
const RUN = SURV.SPEED, near2 = (a, b, x, z) => Math.hypot(a - x, b - z), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
let seq = 0;
export class Hunter {
  constructor(kind, game) { this.id = ++seq; this.kind = kind; this.g = game; this.S = HUNTERS[kind]; this.D = SURV_DIFFS[game.level.diff]; this.max = this.hp = Math.round(this.D.hp * this.S.tough); this.x = this.y = this.z = 0; this.yaw = 0; this.fast = 0; this.told = null; this.arrive(); }
  get night() { return this.g.phase === 'night'; }
  /** comes out of the ground somewhere outdoors: not next to anybody, and not at the other end of the world either */
  arrive(min = 26) {
    const g = this.g, def = g.def, S = def.span, who = g.living(); for (let k = 0; k < 500; k++) { const x = 3 + g.rnd() * (S - 6), z = 3 + g.rnd() * (S - 6), need = min * (1 - k / 520), d = Math.min(...who.map((p) => near2(p.ref.pos[0], p.ref.pos[2], x, z))); if (inHouse(def, x, z, 1.4) || !g.nav.free(x, z, true) || d < need || (k < 250 && who.length && d > min + 16)) continue; this.x = x; this.z = z; break; }
    this.y = 0; this.hp = this.max; this.st = 'rise'; this.t = 0; this.mask = this.kind === 'yokai'; this.fade = false; this.fadeT = 3; this.act = null; this.stun = 0; this.breath = 0; this.cd = 0; this.pow = 4 + g.rnd() * 5; this.path = null; this.over = false; this.repath = 0; this.target = null; this.sure = false; this.eyes = 0; this.look = 0; this.hang = 0; this.climbs = false;
  }
  /** what the clients are told: id, x, z, yaw, state, health 0..1, flags (1 faded, 2 disguised, 4 deep breath or raised club, 8 stunned, 16 rushing, 32 striking, 64 climbing), height */
  snap() { const r = (v) => Math.round(v * 100) / 100; return [this.id, r(this.x), r(this.z), r(this.yaw), this.st, r(this.hp / this.max), (this.fade ? 1 : 0) | (this.mask ? 2 : 0) | (this.act?.k === 'breath' || this.act?.k === 'slam' ? 4 : 0) | (this.stun > 0 ? 8 : 0) | (this.act?.k === 'rush' ? 16 : 0) | (this.act?.k === 'hit' ? 32 : 0) | (this.climbs ? 64 : 0), r(this.y)]; }
  damage(n, by, melee) {
    if (this.st === 'gone' || this.st === 'rise' || this.st === 'down') return 0; let k = 1; if (this.mask) { this.mask = false; this.stun = 3; this.g.fx({ k: 'reveal', id: this.id }); } if (this.kind === 'akaoni' && this.stun > 0) k = 2; if (this.kind === 'yurei' && this.fade) k = 0.5; if (this.kind === 'wraith' && !this.night) k = 1.5; if (this.kind === 'silbon' && melee) { k = 2; const p = by.ref.pos, d = near2(p[0], p[2], this.x, this.z) || 1; this.#to(this.x + ((this.x - p[0]) / d) * 1.8, this.z + ((this.z - p[2]) / d) * 1.8); this.act = null; this.cd = Math.max(this.cd, 0.9); }
    if (this.act?.k === 'breath') { this.act = null; this.pow = 14; this.stun = 0.8; this.g.fx({ k: 'choke', id: this.id }); } n = Math.round(n * k); this.hp -= n; if (this.hp <= 0) { this.hp = 0; this.st = 'down'; this.t = 0; this.act = null; this.g.beaten(this, by); } return n;
  }
  /** a step without a path: only where there is something to stand on */
  #to(x, z) { const g = this.g, S = g.def.span; if (this.S.ghost ? x > 1 && z > 1 && x < S - 1 && z < S - 1 : this.y < 0.1 ? g.nav.free(x, z, this.S.giant) : g.high.stand(x, z).some(([h]) => Math.abs(h - this.y) < 0.2)) { this.x = x; this.z = z; } }
  /** where the feet of a player are */
  #foot(p) { const [x, y, z] = p.ref.pos; return this.g.high.under(x, y, z); }
  #can(p, d, more = 0) { const u = p.ref.pos[1] - this.y, big = this.S.giant; return d < (big ? 2 : 1.45) + more && u > -0.9 && u < (big ? 3.2 : 2.3) + more * 0.6 && this.g.reach(this, p.ref.pos); }
  update(dt) {
    this.t += dt; if (this.st === 'gone') { if (this.t > SURV.AWAY) { this.arrive(20); this.g.fx({ k: 'back', id: this.id, kind: this.kind }); } return; } if (this.st === 'down') { if (this.t > 1.5) { this.st = 'gone'; this.t = 0; } return; } if (this.st === 'rise') { if (this.t > 2) { this.st = 'patrol'; this.t = 0; } return; }
    const g = this.g, live = g.living(), S = this.S, D = this.D; this.cd -= dt; this.pow -= dt; this.fast -= dt; if (this.kind === 'yurei') { this.fadeT -= dt; if (!this.night) this.fade = false; else if (this.fadeT < 0) { this.fade = !this.fade; this.fadeT = this.fade ? 4 : 3; } } if (this.stun > 0) { this.stun -= dt; return; } if (!live.length) return;
    // who to go for: the nearest, and it does not change its mind for a step or two. A ghoul smells who is weakest
    if ((this.eyes -= dt) < 0) {
      this.eyes = 0.2; let b = null, bd = 1e9; for (const p of live) { const q = p.ref.pos, d = (near2(q[0], q[2], this.x, this.z) + Math.abs(q[1] - this.y - 0.6) * 0.7) * (p.id === this.target ? 0.75 : 1) * (this.kind === 'ghoul' ? 0.4 + p.hp / 160 : 1); if (d < bd) { bd = d; b = p; } } if (b.id !== this.target) { this.target = b.id; this.look = 0; }
      const q = b.ref.pos, d = near2(q[0], q[2], this.x, this.z); this.sure = (d < 2.2 && Math.abs(q[1] - this.y) < 2.5) || g.sees(this.x, this.y + 1.75, this.z, ...q); if (this.sure && d < 24 && this.told !== b.id) { this.told = b.id; g.fx({ k: 'spot', id: this.id, to: b.id }); }
    }
    const p = live.find((q) => q.id === this.target) || live[0], pos = p.ref.pos, d = near2(pos[0], pos[2], this.x, this.z);
    // where they are, or on the higher difficulties where they are about to be
    if ((this.look -= dt) < 0) { this.look = D.think; const t = Math.min(D.lead, d / 8), a = [pos[0] + p.vel[0] * t, pos[2] + p.vel[1] * t]; this.last = t > 0.05 && g.nav.free(...a) && g.nav.clear(pos[0], pos[2], ...a) ? a : [pos[0], pos[2]]; } if (d < 3) this.last = [pos[0], pos[2]];
    if (this.act) return this.#acting(dt, p, d); if (this.mask && d < 4 && this.sure) { this.mask = false; g.fx({ k: 'reveal', id: this.id }); this.cd = 0.7; } if (this.sure && !this.climbs && this.#power(p, d)) return;
    if (this.sure && !this.climbs && this.cd <= 0 && this.#can(p, d)) return this.#swing(p);
    // somebody hangs where nobody can stand: it jumps at them
    if (this.stuck && d < 4.5 && pos[1] - this.y > 2.3) { this.hang += dt; if (this.hang > 1.2 && this.cd <= 0) { this.hang = 0; return this.#swing(p, true); } } else this.hang = 0;
    let v = RUN * D.chase * S.speed; if (this.mask) v = RUN * 1.05; if (this.fast > 0) v *= 1.15; if (this.kind === 'gasha' && this.night) v *= 1.15; if (this.kind === 'ghoul' && p.hp < 50) v *= 1.1; this.v = v; this.st = this.mask ? 'patrol' : 'chase';
    if (S.ghost) { const f = this.#foot(p), y = d < 7 ? f : 0; this.y += Math.min(3.5 * dt, Math.max(-3.5 * dt, y - this.y)); this.path = [this.last]; return this.#walk(dt, v, d < 1.1 ? 0 : 1); }
    if ((this.repath -= dt) < 0 && !this.climbs && ++g.plans < 4) this.#plan(p, d);
    const close = d < 1.1 && this.sure && this.#can(p, d); if (this.over) this.#climb(dt, v, close); else this.#walk(dt, v, close ? 0 : 1);
  }
  /** by the ground, or over things when they stand on something */
  #plan(p, d) {
    const g = this.g, big = this.S.giant, [x, , z] = p.ref.pos, foot = this.#foot(p), o = { big, bars: g.bars }, ground = (a, b) => g.nav.free(a, b, big), m = g.def.span - 2, to = this.last.map((v) => Math.min(m, Math.max(2, v))); this.stuck = false; this.repath = Math.min(1.2, Math.max(this.D.think, d * 0.04)) + g.rnd() * 0.1;
    if (this.y > 0.12) { // it is up on something itself
      let w = near2(x, z, this.x, this.z) < 14 ? g.high.way([this.x, this.y, this.z], [x, foot, z]) : null; if (!w?.there) w = g.high.way([this.x, this.y, this.z], [x, 0, z], ground); if (w) { this.path = w.path.slice(1); this.over = true; return; } this.y = 0; const c = g.nav.nearest(this.x, this.z, big, 24); if (c >= 0) [this.x, this.z] = g.nav.pos(c);
    }
    this.over = false; if (foot > 0.3) { const c = g.nav.nearest(x, z, big), q = c >= 0 ? g.nav.pos(c) : [1e9, 0]; if (foot > 1 || near2(q[0], q[1], x, z) > 1.25) { const w = g.high.way([x, foot, z], [this.x, 0, this.z], ground); if (w) { const up = w.path.reverse(), a = up[0]; if (near2(a[0], a[1], this.x, this.z) < 0.8) { this.path = up; this.over = true; } else { this.path = g.nav.path(this.x, this.z, a[0], a[1], o); this.repath = Math.max(this.repath, 0.4); } return; } this.stuck = true; } }
    else if (p.ref.pos[1] > 2.3) this.stuck = true; this.path = g.nav.path(this.x, this.z, to[0], to[1], o);
  }
  #face(x, z, dt, k = 7) { this.yaw += turn(this.yaw, Math.atan2(-(x - this.x), -(z - this.z))) * Math.min(1, dt * k); }
  #walk(dt, v, go) {
    const g = this.g; if (!go) this.#face(this.last[0], this.last[1], dt); let left = v * dt * go; while (left > 0 && this.path?.length) { const [x, z] = this.path[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d < 0.05) { this.path.shift(); continue; } const s = Math.min(left, d), nx = this.x + (dx / d) * s, nz = this.z + (dz / d) * s; this.yaw += turn(this.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 7);
      const door = this.S.ghost || this.S.giant ? 0 : g.nav.door[g.nav.at(nx + (dx / d) * 0.45, nz + (dz / d) * 0.45)]; if (door && g.bars[door - 1] > 0) { this.act = { k: 'break', door: door - 1, t: 0 }; return; } this.x = nx; this.z = nz; left -= s; }
    if (!this.path?.length) { this.path = null; if (go) this.repath = Math.min(this.repath, 0.15); }
  }
  /** along a way that leads over things: up the side of a wall, across a roof, and down again */
  #climb(dt, v, close) {
    let left = dt; const was = this.climbs; this.climbs = false; for (let k = 0; k < 12 && left > 1e-4 && this.path?.length; k++) {
      const [x, z, h] = this.path[0], d = near2(x, z, this.x, this.z), up = h - this.y; if (up > 0.02) { const s = up > 0.45 ? v * 0.62 : v * 1.4, t = Math.min(left, up / s); this.y += s * t; left -= t; if (h - this.y > 0.02 && (was || up > 0.45)) { this.climbs = true; this.#face(x, z, dt, 12); } if (h - this.y < 0.02) this.y = h; continue; }
      if (d > 0.03) { if (close) return; const t = Math.min(left, d / v); this.x += ((x - this.x) / d) * v * t; this.z += ((z - this.z) / d) * v * t; this.#face(x, z, dt); left -= t; if (near2(x, z, this.x, this.z) > 0.03) continue; } if (up < -0.02) { const t = Math.min(left, -up / 9); this.y -= 9 * t; left -= t; if (this.y - h > 0.02) { this.climbs = true; continue; } this.y = h; } this.path.shift();
    }
    if (!this.path?.length) { this.path = null; this.climbs = false; if (this.y < 0.12) { this.y = 0; this.over = false; } this.repath = 0; }
  }
  #swing(p, leap) { this.act = { k: 'hit', t: 0, id: p.id, leap }; this.st = 'grab'; this.g.fx({ k: leap ? 'leap' : 'wind', id: this.id }); }
  /** abilities that start when it has somebody in view */
  #power(p, d) {
    if (this.pow > 0) return false; const c = this.S.cool, g = this.g, level = Math.abs(p.ref.pos[1] - this.y - 0.6) < 1.2; if (this.kind === 'akaoni' && d < 4.2 && level) { this.act = { k: 'slam', t: 0 }; this.st = 'grab'; this.pow = c; g.fx({ k: 'raise', id: this.id }); return true; } if (this.kind === 'banshee' && d < 12) { this.act = { k: 'breath', t: 0 }; this.st = 'search'; this.pow = c; g.fx({ k: 'breath', id: this.id }); return true; }
    if (this.kind === 'silbon' && d > 6 && d < 17 && this.y < 0.1 && level && g.nav.clear(this.x, this.z, p.ref.pos[0], p.ref.pos[2], false, g.bars)) { this.act = { k: 'rush', t: 0, id: p.id }; this.pow = c; g.fx({ k: 'rush', id: this.id }); return true; }
    if (this.kind === 'wraith' && this.night && d > 11 && d < 38) { const [x, , z] = p.ref.pos; for (let k = 0; k < 40; k++) { const a = g.rnd() * 6.283, r = 6 + g.rnd() * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (X < 2 || Z < 2 || X > g.def.span - 2 || Z > g.def.span - 2 || inHouse(g.def, X, Z, 0.8) || !g.nav.free(X, Z)) continue; g.fx({ k: 'step', id: this.id, a: [this.x, this.z], b: [X, Z] }); this.x = X; this.y = 0; this.z = Z; this.path = null; this.over = false; this.repath = 0; this.pow = c; this.cd = 0.8; return true; } this.pow = 3; } return false;
  }
  #hit(p, n) { this.g.hurt(p, Math.round(n * this.D.dmg), this); }
  #acting(dt, p, d) {
    const A = this.act, g = this.g; A.t += dt; if (p && A.k !== 'break') this.#face(p.ref.pos[0], p.ref.pos[2], dt, 6);
    if (A.k === 'hit') {
      if (!A.done && !A.leap && p.id === A.id && d > 1) { const s = (this.v || RUN) * this.D.lunge * dt, [x, , z] = p.ref.pos; this.#to(this.x + ((x - this.x) / d) * s, this.z + ((z - this.z) / d) * s); } // it lunges
      if (!A.done && A.t > (A.leap ? 0.75 : 0.48)) { A.done = true; if (p.id === A.id && (A.leap ? d < 5 : this.#can(p, d, 0.5))) { this.#hit(p, this.S.hungry && p.food < 50 ? this.S.hungry : this.S.dmg); if (this.kind === 'ghoul') { this.hp = Math.min(this.max, this.hp + 25); this.fast = 2.5; } if (this.kind === 'wraith') { p.food = Math.max(0, p.food - 8); p.water = Math.max(0, p.water - 8); } } } if (A.t > 0.95) { this.act = null; this.cd = SURV.COOL; this.st = 'chase'; this.repath = 0; } return;
    }
    if (A.k === 'slam') { if (A.t > 0.95) { g.fx({ k: 'slam', id: this.id, p: [this.x, this.z, this.y] }); for (const q of g.living()) if (near2(q.ref.pos[0], q.ref.pos[2], this.x, this.z) < 4.5 && Math.abs(q.ref.pos[1] - this.y - 0.4) < 1.2) this.#hit(q, 14); if (this.y < 1) for (const o of g.def.doors) if (g.bars[o.id] > 0 && near2(o.x, o.z, this.x, this.z) < 4) g.crack(o.id, 150); this.act = null; this.stun = 2; this.cd = 0.6; this.st = 'search'; } return; }
    if (A.k === 'breath') { if (A.t > 1.4) { this.act = null; g.screech(this, this.night ? 20 : 14); this.cd = 0.5; } return; }
    if (A.k === 'rush') { if (A.t < 1.5) { this.path = [[p.ref.pos[0], p.ref.pos[2]]]; this.st = 'chase'; const k = this.act; this.#walk(dt, (this.v || RUN) * 1.6, d < 1.2 || !g.nav.clear(this.x, this.z, ...this.path[0]) ? 0 : 1); if (this.act !== k) return; if (d < 1.4) this.#swing(p); } else { this.act = null; this.path = null; this.repath = 0; } return; }
    if (A.k === 'break') { this.st = 'grab'; const o = g.def.doors[A.door]; this.#face(o.x, o.z, dt, 8); if (!(g.bars[A.door] > 0)) { this.act = null; this.repath = 0; this.st = 'chase'; } else if (A.t > 1.25) { A.t = 0; g.crack(A.door, 14 + this.S.dmg); } else if (this.sure && this.cd <= 0 && this.#can(p, d)) this.#swing(p); else if (near2(p.ref.pos[0], p.ref.pos[2], o.x, o.z) > 14) { this.act = null; this.repath = 0; } }
  }
}
