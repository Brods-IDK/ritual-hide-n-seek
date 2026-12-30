// The Oni's brain. Runs on the server (or in the browser for solo play).
import { roomAt, canSee } from './world.js';
import { DIFFICULTIES } from './config.js';

export class Oni {
  constructor(world, nav, diff, rand = Math.random) {
    this.w = world; this.nav = nav; this.d = DIFFICULTIES[diff]; this.rand = rand;
    this.pos = [...world.oniSpawn]; this.yaw = 0; this.state = 'rise'; this.t = 0; this.path = null; this.i = 0;
    this.sinceCheck = 0; this.nextCheck = this.d.interval * 0.8; this.visited = new Map(); this.checked = new Map(); this.time = 0;
    this.sightBoxes = world.boxes.filter((b) => !b.glass); this.target = null; this.spot = null;
    this.room = world.def.bathRoom;
  }
  #go(p) { const r = this.nav.path(this.pos, p); this.path = r?.points || null; this.i = 1; return !!r; }
  #follow(speed, dt) {
    if (!this.path || this.i >= this.path.length) return true;
    let left = speed * dt;
    while (left > 0 && this.i < this.path.length) {
      const q = this.path[this.i], dx = q[0] - this.pos[0], dy = q[1] - this.pos[1], dz = q[2] - this.pos[2], d = Math.hypot(dx, dy, dz);
      if (d < 1e-4) { this.i++; continue; }
      this.#face(dx, dz, dt);
      const s = Math.min(1, left / d); this.pos[0] += dx * s; this.pos[1] += dy * s; this.pos[2] += dz * s; left -= d; if (s === 1) this.i++;
    }
    return this.i >= this.path.length;
  }
  #face(dx, dz, dt) { if (Math.hypot(dx, dz) < 1e-4) return; const want = Math.atan2(-dx, -dz); let e = want - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += e * Math.min(1, dt * 7); }
  /** The next room to wander into: whichever it has not seen for longest, with some randomness, near ones first. */
  #pickRoom() {
    const here = roomAt(this.w, ...[this.pos[0], this.pos[1] + 0.5, this.pos[2]]);
    const opts = this.w.rooms.filter((r) => r.id !== this.w.def.bathRoom && r !== here && this.w.spots.some((s) => s.room === r.id));
    let best = null, bs = -1e9;
    for (const r of opts) { const ago = this.time - (this.visited.get(r.id) ?? -90); const s = ago + this.rand() * 45 - (r.f !== this.nav.floorOf(this.pos[1]) ? 18 : 0); if (s > bs) { bs = s; best = r; } }
    return best;
  }
  #floorPoint(r) {
    for (let k = 0; k < 20; k++) { const x = r.r[0] + 0.5 + this.rand() * (r.r[2] - r.r[0] - 1), z = r.r[1] + 0.5 + this.rand() * (r.r[3] - r.r[1] - 1); if (this.nav.cost[this.nav.cell(x, r.f, z)] < Infinity) return [x, r.y, z]; }
    return [(r.r[0] + r.r[2]) / 2, r.y, (r.r[1] + r.r[3]) / 2];
  }
  #setState(s) { this.state = s; this.t = 0; }
  #checkSpot(s, sure) { this.spot = s; this.sure = !!sure; if (!this.#go(s.stand)) { this.#setState('wander'); this.path = null; return; } this.#setState('approach'); }

  /** players: [{id, pos:[x,y,z], hidden: spotId|null}]. Returns an array of caught {id, spot}. */
  update(dt, players) {
    this.t += dt; this.time += dt; this.sinceCheck += dt;
    const out = [], d = this.d;
    const r = roomAt(this.w, this.pos[0], this.pos[1] + 0.5, this.pos[2]);
    if (r) { this.room = r.id; this.visited.set(r.id, this.time); }
    if (this.state === 'rise') { if (this.t > 3) this.#setState('wander'); return out; }
    if (this.state === 'grab') { if (this.t > 2.4) { this.#setState('wander'); this.path = null; } return out; }

    const eye = [this.pos[0], this.pos[1] + 1.6, this.pos[2]];
    let seen = null, sd = 1e9;
    for (const p of players) {
      if (p.hidden != null) continue;
      const dx = p.pos[0] - this.pos[0], dz = p.pos[2] - this.pos[2], dy = p.pos[1] - eye[1], dist = Math.hypot(dx, dz);
      const front = (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / (dist || 1);
      if (dist < d.sight && Math.abs(dy) < 2 && (front > -0.1 || dist < 1.3) && dist < sd && canSee(this.sightBoxes, eye, p.pos)) { seen = p; sd = dist; }
      if (dist < 0.75 && Math.abs(dy) < 1.9 && canSee(this.sightBoxes, eye, p.pos)) { out.push({ id: p.id, spot: null }); this.#setState('grab'); this.#face(dx, dz, 1); this.target = null; return out; }
    }
    if (seen) { if (this.state !== 'chase') { this.#setState('chase'); this.path = null; } this.target = seen.id; this.last = [...seen.pos]; this.lost = 0; }

    switch (this.state) {
      case 'chase': {
        const p = players.find((q) => q.id === this.target);
        this.lost += dt;
        if (!p) { this.#setState('wander'); this.path = null; break; }
        // it watched them climb in, so it knows exactly where to look
        if (p.hidden != null) { if (this.lost < 0.8) this.#checkSpot(this.w.spots[p.hidden], true); else { this.#setState('wander'); this.path = null; } break; }
        if (!this.path || this.t > 0.4) { this.t = 0; this.#go([this.last[0], this.last[1] > 2.4 ? 2.75 : 0, this.last[2]]); }
        const done = this.#follow(d.chase, dt);
        if (done && this.lost > 1.5) { this.#setState('wander'); this.path = null; }
        break;
      }
      case 'wander': {
        if (!this.path) { const room = this.#pickRoom(); if (room) this.#go(this.#floorPoint(room)); if (!this.path) break; }
        const here = r && this.w.spots.filter((s) => s.room === r.id);
        if (this.sinceCheck > this.nextCheck && here?.length) {
          // avoid places it searched recently
          const fresh = here.filter((s) => this.time - (this.checked.get(s.id) ?? -99) > 40), list = fresh.length ? fresh : here;
          this.#checkSpot(list[Math.floor(this.rand() * list.length)]); break;
        }
        if (this.#follow(d.walk, dt)) this.#setState('listen');
        break;
      }
      case 'listen': this.yaw += Math.sin(this.t * 2.2) * dt * 1.2; if (this.t > 1.6 + this.rand()) { this.path = null; this.#setState('wander'); } break;
      case 'approach':
        if (this.#follow(this.sure ? d.chase : d.walk, dt)) this.#setState('search');
        break;
      case 'search': {
        const s = this.spot; this.#face(s.aim[0] - this.pos[0], s.aim[2] - this.pos[2], dt);
        if (this.t > d.look) {
          this.checked.set(s.id, this.time); this.sinceCheck = 0; this.nextCheck = d.interval * (0.65 + this.rand() * 0.7);
          const p = players.find((q) => q.hidden === s.id);
          if (p) { out.push({ id: p.id, spot: s.id }); this.#setState('grab'); } else { this.path = null; this.#setState('wander'); }
          this.spot = null;
        }
        break;
      }
    }
    return out;
  }
  /** x, y, z, yaw, state, room, spot */
  snapshot() { const q = (v) => Math.round(v * 100) / 100; return [q(this.pos[0]), q(this.pos[1]), q(this.pos[2]), q(this.yaw), this.state, this.room, this.state === 'search' || this.state === 'approach' ? this.spot?.id ?? -1 : -1]; }
}
