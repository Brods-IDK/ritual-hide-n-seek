// Sphere collision against axis-aligned boxes. Everything solid in the game is a box.
const near = [];
export class Collision {
  constructor(boxes) { this.boxes = boxes; }
  #gather(x0, y0, z0, x1, y1, z1, r) { near.length = 0; const a = Math.min(x0, x1) - r, b = Math.max(x0, x1) + r, c = Math.min(y0, y1) - r, d = Math.max(y0, y1) + r, e = Math.min(z0, z1) - r, f = Math.max(z0, z1) + r; for (const q of this.boxes) if (q.x1 > a && q.x0 < b && q.y1 > c && q.y0 < d && q.z1 > e && q.z0 < f) near.push(q); return near; }
  /** nearest surface among gathered boxes: writes n, returns signed distance from point */
  #sd(px, py, pz, n) {
    let best = 1e9;
    for (const b of near) {
      const cx = px < b.x0 ? b.x0 : px > b.x1 ? b.x1 : px, cy = py < b.y0 ? b.y0 : py > b.y1 ? b.y1 : py, cz = pz < b.z0 ? b.z0 : pz > b.z1 ? b.z1 : pz; const dx = px - cx, dy = py - cy, dz = pz - cz; let d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 1e-7) { if (d < best) { best = d; n.x = dx / d; n.y = dy / d; n.z = dz / d; } }
      else { // inside: leave through the closest face
        const f = [px - b.x0, b.x1 - px, py - b.y0, b.y1 - py, pz - b.z0, b.z1 - pz]; let k = 0; for (let i = 1; i < 6; i++) if (f[i] < f[k]) k = i; d = -f[k]; if (d < best) { best = d; n.x = k === 0 ? -1 : k === 1 ? 1 : 0; n.y = k === 2 ? -1 : k === 3 ? 1 : 0; n.z = k === 4 ? -1 : k === 5 ? 1 : 0; }
      }
    } return best;
  }
  /** Sweep a sphere. Returns null or {t (0..1), n}. */
  sweep(p, v, r, out = { t: 1, n: { x: 0, y: 1, z: 0 } }) {
    const L = Math.hypot(v.x, v.y, v.z); if (L < 1e-7) return null; this.#gather(p.x, p.y, p.z, p.x + v.x, p.y + v.y, p.z + v.z, r + 0.01); if (!near.length) return null;
    const dx = v.x / L, dy = v.y / L, dz = v.z / L; let t = 0;
    for (let i = 0; i < 120; i++) { const d = this.#sd(p.x + dx * t, p.y + dy * t, p.z + dz * t, out.n) - r; if (d < 0.0006) { if (dx * out.n.x + dy * out.n.y + dz * out.n.z < -1e-3) { out.t = Math.max(0, t) / L; return out; } t += 0.008; } else t += d; if (t >= L) return null; }
    out.t = Math.min(1, t / L); return out; // ran out of steps: stop here rather than guess
  }
  /** Push a sphere out of walls. Adjusts p in place and calls hit(normal) for each contact. */
  resolve(p, r, hit) { const n = { x: 0, y: 0, z: 0 }; let any = false; for (let i = 0; i < 5; i++) { this.#gather(p.x, p.y, p.z, p.x, p.y, p.z, r); if (!near.length) break; const d = this.#sd(p.x, p.y, p.z, n) - r; if (d >= -1e-5) break; p.x -= n.x * d; p.y -= n.y * d; p.z -= n.z * d; any = true; hit?.(n); } return any; }
  ray(o, d, max) { const h = this.sweep(o, { x: d.x * max, y: d.y * max, z: d.z * max }, 0.004); return h ? h.t * max : Infinity; }
  floor(x, y, z, max = 3) { let best = -Infinity; for (const b of this.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y && b.y1 > y - max && b.y1 > best) best = b.y1; return best; }
}
