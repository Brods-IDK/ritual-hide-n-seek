// Collects geometry into one mesh per material. The light-baking tool runs this same code, so vertex order must stay deterministic.
import * as THREE from 'three';
import { UVM } from './uvm.js';
import { ATLAS, ATLAS_H } from './atlas.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n = new THREE.Matrix3();
const cache = new Map(); export const rgb = (h) => { if (Array.isArray(h)) return h; if (!cache.has(h)) { _c.set(h); cache.set(h, [_c.r, _c.g, _c.b]); } return cache.get(h); };
export const h01 = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** point at fraction u round a rounded rectangle with half sizes w,d; evenly spaced, starting mid-front */
export function rrect(u, w, d, r) {
  const a = 2 * (w - r), b = 2 * (d - r), q = (Math.PI / 2) * r, L = 2 * a + 2 * b + 4 * q; let s = (((u % 1) + 1) % 1) * L;
  const seg = [[a, (t) => [-w + r + t, d]], [q, (t) => [w - r + r * Math.sin(t / r), d - r + r * Math.cos(t / r)]], [b, (t) => [w, d - r - t]], [q, (t) => [w - r + r * Math.cos(t / r), -d + r - r * Math.sin(t / r)]], [a, (t) => [w - r - t, -d]], [q, (t) => [-w + r - r * Math.sin(t / r), -d + r - r * Math.cos(t / r)]], [b, (t) => [-w, -d + r + t]], [q, (t) => [-w + r - r * Math.cos(t / r), d - r + r * Math.sin(t / r)]]];
  for (const [l, f] of seg) { if (s <= l) return f(s); s -= l; } return [-w + r, d];
}
export class Builder {
  constructor() { this.b = {}; this.sector = ''; this.coarse = 1; this.floor = 0; this.stack = [new THREE.Matrix4()]; }
  get m() { return this.stack[this.stack.length - 1]; }
  /** run f with a nested transform */
  at(x, y, z, ry, f, rx = 0, rz = 0) { const m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(1, 1, 1)); this.stack.push(m.premultiply(this.m)); f(); this.stack.pop(); }
  bucket(k) { if (this.floor || this.sector) k += '@' + this.floor + (this.sector || ''); return (this.b[k] ||= { p: [], n: [], c: [], u: [], i: [] }); }
  /** raw triangles. p,n flat arrays; u flat or null for box projection; c [r,g,b] or per-vertex function */
  raw(mat, p, n, idx, u, c, { grain = 0 } = {}) {
    const b = this.bucket(mat), o = b.p.length / 3, m = this.m, s = 1 / (UVM[mat] || 1); _n.setFromMatrix4(m); const col = typeof c === 'function' ? null : rgb(c || [1, 1, 1]);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], d = n[i + 1], e = n[i + 2];
      if (u) b.u.push(u[(i / 3) * 2], u[(i / 3) * 2 + 1]); else { let q, r; const A = Math.abs(a), D = Math.abs(d), E = Math.abs(e); if (D >= A && D >= E) { q = x; r = z; } else if (A >= E) { q = z; r = y; } else { q = x; r = y; } if (grain) [q, r] = [r, q]; b.u.push(q * s, r * s); }
      _v.set(x, y, z).applyMatrix4(m); b.p.push(_v.x, _v.y, _v.z); const C = col || rgb(c(_v.x, _v.y, _v.z)); b.c.push(C[0], C[1], C[2]); _v.set(a, d, e).applyMatrix3(_n).normalize(); b.n.push(_v.x, _v.y, _v.z);
    }
    for (const k of idx) b.i.push(k + o); return this;
  }
  geo(mat, g, c, o = {}) { const m = new THREE.Matrix4().compose(_v.set(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]))), _s.set(...(o.scale || [1, 1, 1]))); this.stack.push(m.premultiply(this.m)); const idx = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; this.raw(mat, g.attributes.position.array, g.attributes.normal.array, idx, o.uv ? g.attributes.uv.array : null, c, o); this.stack.pop(); return this; }
  /** bevelled box centred at x,y,z. The bevel shades between the face normals, so edges catch light like real ones. */
  box(mat, w, h, d, x, y, z, c, o = {}) {
    const r = Math.min(o.r ?? 0.006, w / 2.01, h / 2.01, d / 2.01), P = [], N = [], I = [], X = w / 2, Y = h / 2, Z = d / 2, cut = (o.cut ?? 0.45) * this.coarse, corner = {};
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 0, 1, 1], [2, 0, 1, -1], [1, 2, 0, 1], [1, 2, 0, -1]], H = [X, Y, Z];
    faces.forEach(([a, b, k, s]) => {
      const na = Math.max(1, Math.round((2 * H[a]) / cut)), nb = Math.max(1, Math.round((2 * H[b]) / cut)), o0 = P.length / 3;
      for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const p = [0, 0, 0]; p[a] = (-1 + (2 * i) / na) * (H[a] - r); p[b] = (-1 + (2 * j) / nb) * (H[b] - r); p[k] = s * H[k]; const n = [0, 0, 0]; n[k] = s; P.push(...p); N.push(...n); if ((i === 0 || i === na) && (j === 0 || j === nb)) { const sg = [0, 0, 0]; sg[a] = i ? 1 : -1; sg[b] = j ? 1 : -1; sg[k] = s; corner[k + ':' + sg] = P.length / 3 - 1; } }
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = o0 + j * (na + 1) + i, t = q + na + 1; s > 0 ? I.push(q, q + 1, t + 1, q, t + 1, t) : I.push(q, t + 1, q + 1, q, t, t + 1); }
    });
    const tri = (a, b, e) => { const u = [0, 1, 2].map((i) => P[b * 3 + i] - P[a * 3 + i]), v = [0, 1, 2].map((i) => P[e * 3 + i] - P[a * 3 + i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = n[0] * N[a * 3] + n[1] * N[a * 3 + 1] + n[2] * N[a * 3 + 2] + n[0] * N[e * 3] + n[1] * N[e * 3 + 1] + n[2] * N[e * 3 + 2] + n[0] * N[b * 3] + n[1] * N[b * 3 + 1] + n[2] * N[b * 3 + 2]; q >= 0 ? I.push(a, b, e) : I.push(a, e, b); };
    if (r > 0.0005) for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const s1 = [0, 0, 0], s2 = [0, 0, 0]; s1[k] = -1; s2[k] = 1; s1[a] = s2[a] = sa; s1[b] = s2[b] = sb; const q = [corner[a + ':' + s1], corner[a + ':' + s2], corner[b + ':' + s2], corner[b + ':' + s1]]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); if (k === 0) for (const sk of [-1, 1]) { const g = [0, 0, 0]; g[0] = sk; g[a] = sa; g[b] = sb; tri(corner['0:' + g], corner['1:' + g], corner['2:' + g]); } } }
    if (o.ry || o.rx || o.rz) this.at(x, y, z, o.ry || 0, () => this.raw(mat, P, N, I, null, c, o), o.rx || 0, o.rz || 0); else { for (let i = 0; i < P.length; i += 3) { P[i] += x; P[i + 1] += y; P[i + 2] += z; } this.raw(mat, P, N, I, null, c, o); } return this;
  }
  cyl(mat, r0, r1, h, x, y, z, c, o = {}) { return this.geo(mat, new THREE.CylinderGeometry(r1, r0, h, o.seg || 16, 1, !!o.open), c, { at: [x, y, z], ...o }); }
  ball(mat, r, x, y, z, c, o = {}) { return this.geo(mat, new THREE.SphereGeometry(r, o.seg || 16, o.rings || 12), c, { at: [x, y, z], ...o }); }
  /** profile [[r,y],...] spun round y. Sharp corners: repeat the point. */
  lathe(mat, pts, x, y, z, c, o = {}) { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 24); return this.geo(mat, g, c, { at: [x, y, z], ...o }); }
  tube(mat, pts, r, c, o = {}) { return this.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed), o.n || pts.length * 5, r, o.seg || 6, !!o.closed), c, o); }
  extrude(mat, pts, depth, c, o = {}) { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); return this.geo(mat, new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: o.bevel !== 0, bevelSize: o.bevel ?? 0.003, bevelThickness: o.bevel ?? 0.003, bevelSegments: 1, steps: 1 }), c, o); }
  /** f(u,v)->[x,y,z] grid with smooth normals */
  sheet(mat, f, nu, nv, c, o = {}) {
    // winding is chosen so the surface faces outwards, or towards o.face for open sheets
    const P = [], I = [], U = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push((i / nu) * (o.us || 1), (j / nv) * (o.vs || 1)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    let s = 0; const c0 = [0, 0, 0], N = P.length / 3; for (let i = 0; i < P.length; i++) c0[i % 3] += P[i] / N; for (let i = 0; i < I.length; i += 3) { const [A, B, C] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], f = o.face || [P[A] - c0[0], P[A + 1] - c0[1], P[A + 2] - c0[2]]; s += (uy * vz - uz * vy) * f[0] + (uz * vx - ux * vz) * f[1] + (ux * vy - uy * vx) * f[2]; } if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.raw(mat, P, g.attributes.normal.array, I, o.us ? U : null, c, o);
  }
  /** picture from the print atlas on a flat card facing +z */
  print(key, w, h, x, y, z, o = {}) { const [a, b, cw, ch] = ATLAS[key], [s0, t0, s1, t1] = o.sub || [0, 0, 1, 1], e = 0.0015, X = (s) => (a + e + (cw - 2 * e) * s) / 8, Y = (t) => 1 - (b + e + (ch - 2 * e) * t) / ATLAS_H, W = w / 2, H = h / 2; const f = () => this.raw(o.glow ? 'printglow' : 'print', [-W, -H, 0, W, -H, 0, W, H, 0, -W, H, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], [X(s0), Y(t1), X(s1), Y(t1), X(s1), Y(t0), X(s0), Y(t0)], o.c || [1, 1, 1]); this.at(x, y, z, o.ry || 0, f, o.rx || 0, o.rz || 0); return this; }
  /** flat rectangle split into a grid, so baked light has somewhere to live. origin + two edge vectors */
  plane(mat, o, a, b, n, c, cell = 0.22, uvf) { const la = Math.hypot(...a), lb = Math.hypot(...b), na = Math.max(1, Math.round(la / cell)), nb = Math.max(1, Math.round(lb / cell)), P = [], N = [], I = [], U = uvf ? [] : null; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const p = [0, 1, 2].map((k) => o[k] + (a[k] * i) / na + (b[k] * j) / nb); P.push(...p); N.push(...n); if (U) U.push(...uvf(...p)); } const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ok = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0; for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = j * (na + 1) + i, t = q + na + 1; ok ? I.push(q, q + 1, t + 1, q, t + 1, t) : I.push(q, t + 1, q + 1, q, t, t + 1); } return this.raw(mat, P, N, I, U, c); }
  /** -> { material: BufferGeometry }; bake = Uint8Array rgba per vertex across buckets in key order */
  finish(bake) {
    const out = {}; let off = 0; const total = Object.values(this.b).reduce((s, b) => s + b.p.length / 3, 0), use = bake && bake.length === total * 4; if (bake && !use) console.warn('baked light does not match geometry; run npm run light');
    for (const [k, b] of Object.entries(this.b)) {
      const n = b.p.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(b.n, (v) => Math.round(v * 127)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(b.c, (v) => Math.min(1, v) * 65535), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
      g.setAttribute('aBake', new THREE.BufferAttribute(use ? bake.subarray(off, off + n * 4) : new Uint8Array(n * 4).fill(110).map((v, i) => (i % 4 === 3 ? 255 : v)), 4, true)); off += n * 4; g.computeBoundingSphere(); out[k] = g;
    } return out;
  }
  /** Quick group for movable objects */
  group(mats) { const g = new THREE.Group(), geos = this.finish(); for (const k in geos) { geos[k].deleteAttribute('aBake'); const m = new THREE.Mesh(geos[k], mats[k]); m.castShadow = k !== 'glass' && k !== 'glow'; g.add(m); } return g; }
}
