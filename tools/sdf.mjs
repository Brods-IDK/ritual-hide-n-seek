// Small sculpting kit: signed-distance shapes blended together, then meshed with surface nets.
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: (a) => Math.hypot(...a), norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], lerp: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; }

// --- shapes ---
export const ell = (c, r, rx = 0, ry = 0, rz = 0) => {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), turn = rx || ry || rz;
  return (p) => { let x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; if (turn) { let a = x * cz + y * sz, b = -x * sz + y * cz; x = a; y = b; a = x * cy - z * sy; b = x * sy + z * cy; x = a; z = b; a = y * cx + z * sx; b = -y * sx + z * cx; y = a; z = b; } const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
};
export const sph = (c, r) => (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
export const cap = (a, b, ra, rb = ra) => { const d = V.sub(b, a), l = V.dot(d, d) || 1e-9; return (p) => { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], t = clamp((x * d[0] + y * d[1] + z * d[2]) / l); return Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - (ra + (rb - ra) * t); }; };
export const chain = (pts, rs) => { const cs = pts.slice(1).map((p, i) => cap(pts[i], p, rs[i], rs[i + 1])); return (p) => { let m = 1e9; for (const c of cs) m = Math.min(m, c(p)); return m; }; };
export const box = (c, h, r = 0) => (p) => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(0, Math.max(x, y, z)) - r; };
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export class Sculpt {
  constructor() { this.s = []; this.disp = null; this.paint = null; }
  /** o: k blend radius, c colour [r,g,b], m tint mask, cut subtract, tag */
  add(d, o = {}) { this.s.push({ d, k: 0.02, c: null, m: 0, ...o }); return this; }
  mirror(mk, o) { this.add(mk(1), { ...o, side: 1 }); this.add(mk(-1), { ...o, side: -1 }); return this; }
  dist(p) { let r = 1e9; for (const s of this.s) { const d = s.d(p); r = s.cut ? -smin(-r, d, s.k) : smin(r, d, s.k); } return this.disp ? r - this.disp(p) : r; }
  color(p, n) {
    let w = 0, c = [0, 0, 0], m = 0; const base = [];
    let best = 1e9; for (const s of this.s) { if (!s.c) continue; const d = Math.abs(s.d(p)) + (s.bias || 0); base.push(d); best = Math.min(best, d); }
    let i = 0; for (const s of this.s) { if (!s.c) continue; const q = Math.exp(-(base[i++] - best) / (s.soft || 0.004)); w += q; m += q * s.m; for (let j = 0; j < 3; j++) c[j] += q * s.c[j]; }
    const out = { c: c.map((v) => v / w), m: m / w }; if (this.paint) this.paint(p, n, out); return out;
  }
  grad(p, e = 0.0015) { const d = (a, b, c) => this.dist([p[0] + a, p[1] + b, p[2] + c]); return V.norm([d(e, 0, 0) - d(-e, 0, 0), d(0, e, 0) - d(0, -e, 0), d(0, 0, e) - d(0, 0, -e)]); }
  mesh(min, max, h, target, aoR = 0.05) {
    const N = min.map((m, i) => Math.ceil((max[i] - m) / h) + 1), [nx, ny, nz] = N, g = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
    // skip empty space in blocks of 4
    const B = 4; for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const mid = [min[0] + (i + 1.5) * h, min[1] + (j + 1.5) * h, min[2] + (k + 1.5) * h], d = this.dist(mid), far = Math.abs(d) > h * 6;
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) g[at(a, b, c)] = far ? d : this.dist([min[0] + a * h, min[1] + b * h, min[2] + c * h]);
    }
    const id = new Int32Array(g.length).fill(-1), P = [], I = [];
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = []; let mask = 0; for (let q = 0; q < 8; q++) { v[q] = g[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) mask |= 1 << q; }
      if (mask === 0 || mask === 255) continue; let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      id[at(i, j, k)] = P.length / 3; P.push(min[0] + (i + x / n) * h, min[1] + (j + y / n) * h, min[2] + (k + z / n) * h);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = g[at(i, j, k)] < 0;
      if (s !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
      if (s !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
      if (s !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
    }
    for (let it = 0; it < 3; it++) for (let i = 0; i < P.length; i += 3) { const p = [P[i], P[i + 1], P[i + 2]], d = this.dist(p), n = this.grad(p); for (let j = 0; j < 3; j++) P[i + j] -= n[j] * clamp(d, -h, h) * 0.8; }
    let idx = new Uint32Array(I), pos = new Float32Array(P);
    if (target && idx.length / 3 > target) {
      const [s] = MeshoptSimplifier.simplify(idx, pos, 3, target * 3, 0.02, []); const map = new Map(), np = []; idx = s.map((v) => { if (!map.has(v)) { map.set(v, np.length / 3); np.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } return map.get(v); }); pos = new Float32Array(np);
    }
    const m = new Mesh(); m.i = [...idx];
    for (let i = 0; i < pos.length; i += 3) {
      const p = [pos[i], pos[i + 1], pos[i + 2]], n = this.grad(p), { c, m: tint } = this.color(p, n);
      let ao = 0; for (let s = 1; s <= 4; s++) ao += clamp(this.dist(V.add(p, n, (aoR * s) / 4)) / ((aoR * s) / 4)); ao = 0.35 + 0.65 * (ao / 4);
      m.p.push(...p); m.n.push(...n); m.c.push(...c.map((v) => v * ao), tint);
    }
    return m;
  }
}

/** Growable triangle mesh: positions, normals, rgba (a = how much the player's colour tints it), optional skin weights. */
export class Mesh {
  p = []; n = []; c = []; i = []; si = null; sw = null;
  get count() { return this.p.length / 3; }
  tri(a, b, c, col, n) { const N = n || V.norm(V.cross(V.sub(b, a), V.sub(c, a))), o = this.count; for (const [v, k] of [[a, 0], [b, 1], [c, 2]]) { this.p.push(...v); this.n.push(...(Array.isArray(N[0]) ? N[k] : N)); this.c.push(...(Array.isArray(col[0]) ? col[k] : col)); } this.i.push(o, o + 1, o + 2); return o; }
  merge(m, f) { const o = this.count; for (let i = 0; i < m.p.length; i += 3) { let p = [m.p[i], m.p[i + 1], m.p[i + 2]], n = [m.n[i], m.n[i + 1], m.n[i + 2]]; if (f) { p = f(p, 1); n = V.norm(f(n, 0)); } this.p.push(...p); this.n.push(...n); } this.c.push(...m.c); for (const k of m.i) this.i.push(k + o); if (this.si && m.si) { this.si.push(...m.si); this.sw.push(...m.sw); } return this; }
  mirrorX() { const m = new Mesh(); m.p = this.p.map((v, i) => (i % 3 ? v : -v)); m.n = this.n.map((v, i) => (i % 3 ? v : -v)); m.c = [...this.c]; for (let i = 0; i < this.i.length; i += 3) m.i.push(this.i[i], this.i[i + 2], this.i[i + 1]); return m; }
  /** tube along points; r may be a function of t */
  static tube(pts, r, col, seg = 6, caps = true) {
    const m = new Mesh(), n = pts.length; let up = [0.3, 1, 0.2];
    for (let k = 0; k < n; k++) { const t = V.norm(V.sub(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])); let a = V.norm(V.cross(up, t)); if (V.len(V.cross(up, t)) < 1e-4) a = V.norm(V.cross([1, 0, 0.1], t)); const b = V.cross(t, a); up = V.cross(t, a).map((v) => v); const R = typeof r === 'function' ? r(k / (n - 1)) : r, C = typeof col === 'function' ? col(k / (n - 1)) : col; for (let s = 0; s < seg; s++) { const q = (s / seg) * Math.PI * 2, d = V.add(V.mul(a, Math.cos(q)), b, Math.sin(q)); m.p.push(...V.add(pts[k], d, R)); m.n.push(...d); m.c.push(...C); } }
    for (let k = 0; k < n - 1; k++) for (let s = 0; s < seg; s++) { const a = k * seg + s, b = k * seg + ((s + 1) % seg); m.i.push(a, b, a + seg, b, b + seg, a + seg); }
    if (caps) for (const [k, f] of [[0, 1], [n - 1, 0]]) for (let s = 1; s < seg - 1; s++) f ? m.i.push(k * seg, k * seg + s + 1, k * seg + s) : m.i.push(k * seg, k * seg + s, k * seg + s + 1);
    return m;
  }
  static ball(c, r, colFn, seg = 20, rings = 14) { const m = new Mesh(), R = Array.isArray(r) ? r : [r, r, r]; for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const a = (j / rings) * Math.PI, b = (i / seg) * Math.PI * 2, d = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), -Math.cos(a)]; m.p.push(c[0] + d[0] * R[0], c[1] + d[1] * R[1], c[2] + d[2] * R[2]); m.n.push(...V.norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]])); m.c.push(...colFn(a, d)); } for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; m.i.push(a, a + 1, b, a + 1, b + 1, b); } return m; }
  skin(bones, { pow = 6, fix } = {}) {
    this.si = []; this.sw = [];
    for (let i = 0; i < this.p.length; i += 3) {
      const p = [this.p[i], this.p[i + 1], this.p[i + 2]]; let w = fix && fix(p);
      if (!w) w = bones.map((b, k) => [k, 1 / Math.pow(Math.max(0.004, b.seg(p)), pow)]);
      w = w.sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, b) => a + b[1], 0); while (w.length < 4) w.push([0, 0]);
      let q = w.map((x) => Math.round((x[1] / s) * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0); this.si.push(...w.map((x) => x[0])); this.sw.push(...q);
    }
    return this;
  }
  /** Scatter flat hair tufts over the areas where mask(p,n) > 0 gives a length. */
  fluff(count, mask, comb, r, w = 0.006) {
    const src = this.i.length, area = []; let tot = 0; const g = (k) => [this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]], gn = (k) => [this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2]];
    for (let i = 0; i < src; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => g(this.i[i + q])); tot += V.len(V.cross(V.sub(b, a), V.sub(c, a))); area.push(tot); }
    for (let k = 0; k < count; k++) {
      const x = r() * tot; let lo = 0, hi = area.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; area[q] < x ? (lo = q + 1) : (hi = q); }
      const ids = [0, 1, 2].map((q) => this.i[lo * 3 + q]); let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const t = 1 - u - v, mix = (f) => { const [a, b, c] = ids.map(f); return a.map((_, j) => a[j] * t + b[j] * u + c[j] * v); };
      const p = mix(g), n = V.norm(mix(gn)), L = mask(p, n); if (!(L > 0)) continue;
      const cc = mix((q) => this.c.slice(q * 4, q * 4 + 4)); let d = comb(p, n); d = V.norm(V.add(d, n, -V.dot(d, n))); const jit = V.norm([r() - 0.5, r() - 0.5, r() - 0.5]); d = V.norm(V.add(d, jit, 0.35)); const side = V.norm(V.cross(n, d)), len = L * (0.7 + r() * 0.6), lift = 0.35 + r() * 0.3;
      const base = V.add(p, n, -0.002), tip = V.add(V.add(p, d, len), n, len * lift), sh = 0.82 + r() * 0.25, root = [...cc.slice(0, 3).map((q) => q * 0.82 * sh), cc[3]], end = [...cc.slice(0, 3).map((q) => Math.min(1, q * 1.16 * sh)), cc[3]];
      const o = this.tri(V.add(base, side, w), V.add(base, side, -w), tip, [root, root, end], [n, n, V.norm(V.add(n, d, 0.3))]);
      if (this.si) { const s = ids[0] * 4; for (let q = 0; q < 3; q++) { this.si.push(...this.si.slice(s, s + 4)); this.sw.push(...this.sw.slice(s, s + 4)); } } void o;
    }
    return this;
  }
}
/** Pack meshes into one binary: [u32 header length][json][buffers]. */
export function pack(meshes) {
  const head = {}, parts = []; let off = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = off; parts.push(b); off += b.length; const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } return o; };
  for (const [name, m] of Object.entries(meshes)) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; m.p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const sz = hi.map((v, i) => v - lo[i] || 1e-6), n = m.count, big = n > 65535;
    head[name] = { n, t: m.i.length, big, lo, sz, p: put(Uint16Array.from(m.p, (v, i) => ((v - lo[i % 3]) / sz[i % 3]) * 65535)), no: put(Int8Array.from(m.n, (v) => Math.round(clamp(v, -1, 1) * 127))), c: put(Uint8Array.from(m.c, (v) => clamp(v) * 255)), i: put(big ? Uint32Array.from(m.i) : Uint16Array.from(m.i)), ...(m.si ? { si: put(Uint8Array.from(m.si)), sw: put(Uint8Array.from(m.sw)) } : {}) };
  }
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(j.length); return Buffer.concat([l, j, ...parts]);
}
