// Ways across a big, flat map: a coarse grid, straight lines wherever nothing is in between, and A* where something is.
const C = 0.5;
export class FieldNav {
  constructor(def, boxes) {
    const n = this.n = Math.ceil(def.span / C), N = n * n; this.def = def; this.cell = new Uint8Array(N); this.giant = new Uint8Array(N); this.door = new Uint16Array(N);
    const mark = (a, x0, z0, x1, z1, v = 1) => { for (let j = Math.max(0, Math.ceil(z0 / C - 0.5)); j <= Math.min(n - 1, Math.floor(z1 / C - 0.5)); j++) for (let i = Math.max(0, Math.ceil(x0 / C - 0.5)); i <= Math.min(n - 1, Math.floor(x1 / C - 0.5)); i++) a[j * n + i] = v; };
    for (const b of boxes) if (b.y0 < 1.7 && b.y1 > 0.3 && b.tag !== 'bound') { mark(this.cell, b.x0 - 0.3, b.z0 - 0.3, b.x1 + 0.3, b.z1 + 0.3); mark(this.giant, b.x0 - 0.55, b.z0 - 0.55, b.x1 + 0.55, b.z1 + 0.55); }
    for (const h of def.houses) mark(this.giant, h.x0 - 0.45, h.z0 - 0.45, h.x1 + 0.45, h.z1 + 0.45);
    for (const d of def.doors) { const w = d.w / 2, t = 0.55, x = d.axis === 'x'; mark(this.door, d.x - (x ? w : t), d.z - (x ? t : w), d.x + (x ? w : t), d.z + (x ? t : w), d.id + 1); }
    for (const a of [this.cell, this.giant]) for (let i = 0; i < n; i++) a[i] = a[(n - 1) * n + i] = a[i * n] = a[i * n + n - 1] = 1;
    this.g = new Float32Array(N); this.from = new Int32Array(N); this.seen = new Uint32Array(N); this.stamp = 0;
  }
  at(x, z) { const n = this.n; return Math.min(n - 1, Math.max(0, Math.floor(z / C))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / C))); }
  pos(c) { return [((c % this.n) + 0.5) * C, (Math.floor(c / this.n) + 0.5) * C]; }
  free(x, z, big) { return !(big ? this.giant : this.cell)[this.at(x, z)]; }
  /** the nearest cell one can stand in */
  nearest(x, z, big, max = 14) { const a = big ? this.giant : this.cell, n = this.n, i0 = Math.floor(x / C), j0 = Math.floor(z / C); let best = -1, bd = 1e9; for (let r = 0; r <= max && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const u = i0 + i, v = j0 + j; if (u < 0 || v < 0 || u >= n || v >= n || a[v * n + u]) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = v * n + u; } } return best; }
  /** nothing in between, and no barred door */
  clear(x0, z0, x1, z1, big, bars) { const a = big ? this.giant : this.cell, d = Math.hypot(x1 - x0, z1 - z0), s = Math.ceil(d / 0.22); for (let i = 1; i <= s; i++) { const c = this.at(x0 + ((x1 - x0) * i) / s, z0 + ((z1 - z0) * i) / s); if (a[c] || (this.door[c] && bars?.[this.door[c] - 1] > 0)) return false; } return true; }
  /** list of points to walk along, or null. Ends as near as one can get. bars: strength of the barricade at each door */
  path(x0, z0, x1, z1, { big = false, bars = null, cap = 26000 } = {}) {
    if (this.clear(x0, z0, x1, z1, big, bars)) return [[x1, z1]]; const a = big ? this.giant : this.cell, n = this.n, s = this.nearest(x0, z0, big, 24), e = this.nearest(x1, z1, big, 28); if (s < 0 || e < 0) return null; if (s === e) return [this.pos(e)];
    const T = ++this.stamp, g = this.g, from = this.from, seen = this.seen, ex = e % n, ez = Math.floor(e / n), h = (c) => { const dx = Math.abs((c % n) - ex), dz = Math.abs(Math.floor(c / n) - ez); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const K = [], Q = []; const push = (k, c) => { let i = K.length; K.push(k); Q.push(c); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; Q[i] = Q[p]; i = p; } K[i] = k; Q[i] = c; }, pop = () => { const top = Q[0], k = K.pop(), c = Q.pop(), m = K.length; if (m) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= m) break; if (l + 1 < m && K[l + 1] < K[l]) l++; if (K[l] >= k) break; K[i] = K[l]; Q[i] = Q[l]; i = l; } K[i] = k; Q[i] = c; } return top; };
    g[s] = 0; seen[s] = T; from[s] = -1; push(h(s), s); let best = s, bh = h(s), done = 0; const shut = new Set();
    while (K.length && done++ < cap) {
      const c = pop(); if (shut.has(c)) continue; shut.add(c); if (c === e) { best = e; break; } const hc = h(c); if (hc < bh) { bh = hc; best = c; } const i = c % n, j = (c / n) | 0;
      for (let q = 0; q < 8; q++) { const di = [1, -1, 0, 0, 1, 1, -1, -1][q], dj = [0, 0, 1, -1, 1, -1, 1, -1][q], u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= n || v >= n) continue; const t = v * n + u; if (a[t] || (q > 3 && (a[j * n + u] || a[v * n + i]))) continue; const dr = this.door[t], w = (q > 3 ? 1.414 : 1) + (dr && bars?.[dr - 1] > 0 ? 9 : 0), ng = g[c] + w; if (seen[t] !== T || ng < g[t] - 1e-4) { seen[t] = T; g[t] = ng; from[t] = c; push(ng + h(t) * 1.02, t); } }
    }
    const cells = []; for (let c = best; c >= 0; c = from[c]) cells.push(c); cells.reverse(); const P = cells.map((c) => this.pos(c)), out = []; let i = 0; while (i < P.length - 1) { let k = i + 1, step = 32; while (step >= 1) { while (k + step < P.length && this.clear(...P[i], ...P[k + step], big, bars)) k += step; step >>= 1; } out.push(P[k]); i = k; } return out.length ? out : [P[0]];
  }
}
