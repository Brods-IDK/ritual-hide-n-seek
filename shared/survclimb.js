// Everything one can stand on, storey by storey, and the ways up and down between them. Onis use it to get at players who climbed something.
const C = 0.5, R = 0.2, GAP = 1.05, HEAD = 0.95;   // cell size; half a body; the lowest gap one squeezes through; room needed above while climbing
export class Heights {
  constructor(def, boxes) {
    this.n = Math.ceil(def.span / C); this.cols = new Map(); this.grid = new Map(); this.boxes = boxes.filter((b) => b.tag !== 'bound' && b.y1 > 0.02);
    for (const b of this.boxes) for (let j = Math.floor((b.z0 - R) / 2); j <= Math.floor((b.z1 + R) / 2); j++) for (let i = Math.floor((b.x0 - R) / 2); i <= Math.floor((b.x1 + R) / 2); i++) { const k = j * 4096 + i; let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(b); }
  }
  at(x, z) { const n = this.n; return Math.min(n - 1, Math.max(0, Math.floor(z / C))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / C))); }
  pos(c) { return [((c % this.n) + 0.5) * C, (Math.floor(c / this.n) + 0.5) * C]; }
  /** the surfaces above one spot, from the ground up: [height, height of whatever is above it] */
  stand(x, z, r = R) {
    const l = [[-1, 0]]; for (const b of this.grid.get(Math.floor(z / 2) * 4096 + Math.floor(x / 2)) || []) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) l.push([b.y0, b.y1]); l.sort((a, b) => a[0] - b[0]);
    const out = []; let top = 0; for (const [a, b] of l) { if (a > top + GAP) out.push([top, a]); if (b > top) top = b; } out.push([top, 1e9]); return out;
  }
  col(c) { let l = this.cols.get(c); if (!l) { const [x, z] = this.pos(c); this.cols.set(c, (l = this.stand(x, z))); } return l; }
  /** height of the floor under somebody's eyes */
  under(x, y, z) { let f = 0; for (const b of this.grid.get(Math.floor(z / 2) * 4096 + Math.floor(x / 2)) || []) if (x > b.x0 - 0.16 && x < b.x1 + 0.16 && z > b.z0 - 0.16 && z < b.z1 + 0.16 && b.y1 < y - 0.12 && b.y1 > f) f = b.y1; return f; }
  /** the surface at or next to a place that is nearest to a height: [cell, index], or null */
  #near(x, y, z, tol = 0.8) { const n = this.n, c = this.at(x, z); let b = null, bd = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const u = (c % n) + i, v = Math.floor(c / n) + j; if (u < 0 || v < 0 || u >= n || v >= n) continue; const q = v * n + u, [px, pz] = this.pos(q); this.col(q).forEach(([h], k) => { const e = Math.abs(h - y); if (e > tol) return; const d = Math.hypot(px - x, pz - z) + e * 1.5; if (d < bd) { bd = d; b = [q, k]; } }); } return b; }
  /**
   * A way over things from a to b, both [x, foot height, z]. ground(x, z): when given, the way may also end at any place on the ground where this is true.
   * Returns { path: [[x, z, height], ...], there: reached b itself } or null.
   */
  way(a, b, ground, cap = 7000) {
    const s = this.#near(...a), e = this.#near(...b); if (!s) return null; const n = this.n, K = 8, id = ([c, k]) => c * K + k, goal = e ? id(e) : -1, h = (c) => { const [x, z] = this.pos(c); return Math.hypot(x - b[0], z - b[2]) * 0.7; };
    const cost = new Map([[id(s), 0]]), from = new Map(), shut = new Set(), Q = [[h(s[0]), id(s)]], push = (q) => { let i = Q.length; Q.push(q); while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= q[0]) break; Q[i] = Q[p]; i = p; } Q[i] = q; }, pop = () => { const top = Q[0], q = Q.pop(), m = Q.length; if (m) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= m) break; if (l + 1 < m && Q[l + 1][0] < Q[l][0]) l++; if (Q[l][0] >= q[0]) break; Q[i] = Q[l]; i = l; } Q[i] = q; } return top; };
    let end = -1, done = 0; while (Q.length && done++ < cap) {
      const at = pop()[1]; if (shut.has(at)) continue; shut.add(at); const c = Math.floor(at / K), [y, roof] = this.col(c)[at % K]; if (at === goal) { end = at; break; } if (ground && y < 0.12 && ground(...this.pos(c))) { end = at; break; } const g = cost.get(at), i = c % n, j = Math.floor(c / n);
      for (let q = 0; q < 8; q++) {
        const di = [1, -1, 0, 0, 1, 1, -1, -1][q], dj = [0, 0, 1, -1, 1, -1, 1, -1][q], u = i + di, v = j + dj; if (u < 1 || v < 1 || u >= n - 1 || v >= n - 1) continue; const t = v * n + u, L = this.col(t);
        for (let k = 0; k < L.length && k < K; k++) { const [Y, top] = L[k], dy = Y - y; if (dy > 0 ? Y + HEAD > roof : y + HEAD > top) continue; if (q > 3 && (Math.abs(dy) > 0.45 || !this.#flat(j * n + u, y) || !this.#flat(v * n + i, y))) continue; const to = t * K + k, w = g + (q > 3 ? 0.707 : 0.5) + (dy > 0 ? dy * 1.4 : -dy * 0.5); if (shut.has(to) || w >= (cost.get(to) ?? 1e9)) continue; cost.set(to, w); from.set(to, at); push([w + h(t), to]); }
      }
    }
    if (end < 0) return null; const ids = []; for (let q = end; q !== undefined; q = from.get(q)) ids.push(q); ids.reverse(); const P = ids.map((q) => { const c = Math.floor(q / K), [x, z] = this.pos(c); return [x, z, this.col(c)[q % K][0]]; });
    // cut corners where it stays level
    const out = [P[0]]; let i = 0; while (i < P.length - 1) { let k = i + 1; while (k + 1 < P.length && this.#level(P[i], P[k + 1])) k++; out.push(P[k]); i = k; } return { path: out, there: end === goal };
  }
  #flat(c, y) { return this.col(c).some(([h]) => Math.abs(h - y) < 0.45); }
  #level(a, b) { if (Math.abs(a[2] - b[2]) > 0.06) return false; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.ceil(d / 0.25); for (let i = 1; i < s; i++) if (!this.col(this.at(a[0] + ((b[0] - a[0]) * i) / s, a[1] + ((b[1] - a[1]) * i) / s)).some(([h]) => Math.abs(h - a[2]) < 0.06)) return false; return true; }
}
