// Grid A* for the Oni. One grid per floor, joined by the stairs.
const C = 0.125, R = 0.24;

export class Nav {
  constructor(world) {
    this.w = world;
    const xs = world.rooms.flatMap((r) => [r.r[0], r.r[2]]), zs = world.rooms.flatMap((r) => [r.r[1], r.r[3]]);
    this.x0 = Math.min(...xs); this.z0 = Math.min(...zs);
    this.W = Math.ceil((Math.max(...xs) - this.x0) / C); this.H = Math.ceil((Math.max(...zs) - this.z0) / C);
    this.n = this.W * this.H; this.F = world.floorsN;
    this.cost = new Float32Array(this.n * this.F).fill(Infinity);
    for (let f = 0; f < this.F; f++) this.#raster(f);
    this.links = [];
    for (const s of world.stairs) {
      const z = (s.z0 + s.z1) / 2, a = this.cell(s.x0 - 0.35, s.f, z), b = this.cell(s.x1 + 0.35, s.f + 1, z);
      const len = Math.hypot(s.x1 - s.x0 + 0.7, world.H) / C;
      this.links.push([a, b, len], [b, a, len]);
    }
    this.g = new Float32Array(this.n * this.F); this.from = new Int32Array(this.n * this.F);
  }
  #raster(f) {
    const y = f * this.w.H, o = f * this.n, { W, H } = this;
    const obs = this.w.boxes.filter((b) => b.y1 > y + 0.1 && b.y0 < y + 1.8 && b.tag !== 'floor' && b.tag !== 'ceil');
    for (const s of this.w.stairs) if (s.f === f - 1) obs.push({ x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 });
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = this.x0 + (i + 0.5) * C, z = this.z0 + (j + 0.5) * C;
      if (!this.w.rooms.some((r) => r.f === f && x > r.r[0] && x < r.r[2] && z > r.r[1] && z < r.r[3])) continue;
      let d = 9;
      for (const b of obs) { const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1); const q = Math.hypot(dx, dz); if (q < d) d = q; }
      if (d >= R) this.cost[o + j * W + i] = 1 + Math.max(0, 0.5 - d) * 4;   // prefer the middle of the room
    }
  }
  cell(x, f, z) { return f * this.n + Math.min(this.H - 1, Math.max(0, Math.floor((z - this.z0) / C))) * this.W + Math.min(this.W - 1, Math.max(0, Math.floor((x - this.x0) / C))); }
  point(c) { const f = Math.floor(c / this.n), k = c % this.n; return [this.x0 + ((k % this.W) + 0.5) * C, f * this.w.H, this.z0 + (Math.floor(k / this.W) + 0.5) * C]; }
  floorOf(y) { return Math.min(this.F - 1, Math.max(0, Math.floor(y / this.w.H + 0.5))); }
  /** nearest walkable cell to a point */
  snap(x, y, z) {
    const f = this.floorOf(y), c = this.cell(x, f, z); if (this.cost[c] < Infinity) return c;
    const k = c % this.n, ci = k % this.W, cj = Math.floor(k / this.W); let best = -1, bd = 1e9;
    for (let r = 1; r < 14 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= this.W || b >= this.H) continue;
      const q = f * this.n + b * this.W + a, d = i * i + j * j; if (this.cost[q] < Infinity && d < bd) { bd = d; best = q; }
    }
    return best;
  }
  path(from, to) {
    const s = this.snap(...from), e = this.snap(...to); if (s < 0 || e < 0) return null;
    const { g, from: came, W, H, n, cost } = this; g.fill(Infinity); came.fill(-1); g[s] = 0;
    const heap = [[0, s]];
    const push = (p, c) => { let i = heap.length; heap.push([p, c]); while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[i][0] <= heap[a][0]) break; [heap[a], heap[i]] = [heap[i], heap[a]]; i = a; } } return t; };
    const same = Math.floor(s / n) === Math.floor(e / n) && !this.links.length, ex = (e % n) % W, ez = Math.floor((e % n) / W);
    const h = (c) => (same || this.F === 1 ? Math.hypot(((c % n) % W) - ex, Math.floor((c % n) / W) - ez) : 0);
    push(h(s), s);
    while (heap.length) {
      const [p, c] = pop(); if (c === e) break; if (p - h(c) > g[c] + 1e-3) continue;
      const f = Math.floor(c / n), k = c % n, i = k % W, j = Math.floor(k / W);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= H) continue;
        const q = f * n + b * W + a; if (cost[q] === Infinity) continue;
        const ng = g[c] + (di && dj ? 1.414 : 1) * cost[q]; if (ng < g[q] - 1e-4) { g[q] = ng; came[q] = c; push(ng + h(q), q); }
      }
      for (const [a, b, l] of this.links) if (a === c && g[c] + l < g[b]) { g[b] = g[c] + l; came[b] = c; push(g[b] + h(b), b); }
    }
    if (g[e] === Infinity) return null;
    const cells = []; for (let c = e; c >= 0; c = came[c]) cells.push(c); cells.reverse();
    // straighten, never across a staircase
    const out = [cells[0]]; let i = 0;
    while (i < cells.length - 1) {
      let k = i + 1;
      while (k + 1 < cells.length && Math.floor(cells[k + 1] / n) === Math.floor(cells[i] / n) && this.#clear(cells[i], cells[k + 1])) k++;
      out.push(cells[k]); i = k;
    }
    return { points: out.map((c) => this.point(c)), length: g[e] * C };
  }
  #clear(a, b) {
    const n = this.n, o = Math.floor(a / n) * n, W = this.W; const x0 = (a - o) % W, y0 = Math.floor((a - o) / W), x1 = (b - o) % W, y1 = Math.floor((b - o) / W);
    const s = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 1; i < s; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / s), y = Math.round(y0 + ((y1 - y0) * i) / s); if (!(this.cost[o + y * W + x] < 1.9)) return false; }
    return true;
  }
}
