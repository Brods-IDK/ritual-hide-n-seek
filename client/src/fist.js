// Closes the hands of an Oni. Every body is sculpted with its fingers straight, so a fist is worked out from that shape:
// each finger rolls up joint by joint, and the thumb folds over it. The result is stored as two morph targets, left and right.
import * as THREE from 'three';
const X0 = 0.985, Y0 = 1.558, ZF = [-0.028, -0.001, 0.026, 0.053], LEN = [0.15, 0.18, 0.175, 0.14], T = [0.945, 1.552, -0.052];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a line that starts straight and bends at each joint [distance, angle, width]. Returns u -> [along, down, angle] */
function curl(len, joints) { const N = 64, tab = [[0, 0, 0]], h = (len + 0.03) / N; let a = 0, d = 0; const at = (u) => joints.reduce((s, [q, k, w]) => s + k * ss(q - w, q + w, u), 0); for (let i = 1; i <= N; i++) { const th = at((i - 0.5) * h - 0.015); a += Math.cos(th) * h; d += Math.sin(th) * h; tab.push([a, d, at(i * h - 0.015)]); } return (u) => { const f = Math.min(N - 1e-6, Math.max(0, (u + 0.015) / h)), i = Math.floor(f), k = f - i; return tab[i].map((v, j) => v + (tab[i + 1][j] - v) * k); }; }
export function addFists(g) {
  if (g.morphAttributes.position) return g; const P = g.attributes.position, N = g.attributes.normal, n = P.count; let far = 0; for (let i = 0; i < n; i++) if (P.getY(i) > 1.4 && P.getY(i) < 1.65) far = Math.max(far, Math.abs(P.getX(i)));
  const claw = (far - X0) / 1.16 / 0.18, L = LEN.map((l) => l * claw), K = L.map((l) => Math.min(1, 0.126 / l)), F = L.map((l, f) => { const q = l * K[f]; return curl(q * 1.25, [[0.004, 1.5, 0.013], [q * 0.43, 1.75, 0.012], [q * 0.78, 1.25, 0.012]]); }), TH = curl(0.16, [[0.002, 1.5, 0.018], [0.058, 1.55, 0.02]]), out = [0, 1].map(() => [new Float32Array(n * 3), new Float32Array(n * 3)]), D = [0.76, -0.13, -0.64], tw = Math.hypot(...D); for (let i = 0; i < 3; i++) D[i] /= tw;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), s = Math.sign(x); if (ax < 0.92 || y < 1.4 || y > 1.66) continue; const nx = N.getX(i) * s, ny = N.getY(i), nz = N.getZ(i); let p, q;
    const v = (ax - T[0]) * D[0] + (y - T[1]) * D[1] + (z - T[2]) * D[2];
    if (z < -0.054 - 0.27 * (ax - 0.95) && v > -0.015) { // the thumb: down beside the index finger, then across underneath
      const [a, d, th] = TH(v), k = ss(-0.015, 0.02, v), ex = -D[2], ez = D[0], l = Math.hypot(ex, ez), e = ((ax - T[0]) * ex + (z - T[2]) * ez) / l, h = y - T[1] - D[1] * v, c = Math.cos(th), w = Math.sin(th);
      const X = T[0] + 0.026 * ss(0, 0.06, v) + e * 0.95, Yy = T[1] - d + h * c, Z = T[2] - a - h * w; p = [ax + (X - ax) * k, y + (Yy - y) * k, z + (Z - z) * k]; const na = nx * D[0] + nz * D[2], ne = (nx * ex + nz * ez) / l; q = [ne, ny * c - na * w, -na * c - ny * w];
    } else if (ax > X0 - 0.014) {
      const u = ax - X0; let f = 0, bd = 9, off = 0; for (let j = 0; j < 4; j++) { const c = ZF[j] + (j - 1.5) * 0.04 * Math.min(1.1, Math.max(0, u) / (L[j] * 1.06)), o = z - c, b = Math.abs(o) + (u > L[j] * 1.22 ? 0.05 : 0); if (b < bd) { bd = b; f = j; off = o; } }
      const c0 = Y0 - 0.04 * ss(0.7, 1.16, u / L[f]), [a, d, th] = F[f](u > 0 ? u * K[f] : u), c = Math.cos(th), w = Math.sin(th), h = y - c0; p = [X0 - 0.015 + a + h * w, Y0 - d + h * c, ZF[f] * 0.96 + off]; q = [nx * c + ny * w, ny * c - nx * w, nz];
    } else continue;
    const o = out[s < 0 ? 0 : 1]; o[0].set([(p[0] - ax) * s, p[1] - y, p[2] - z], i * 3); o[1].set([(q[0] - nx) * s, q[1] - ny, q[2] - nz], i * 3);
  }
  g.morphTargetsRelative = true; g.morphAttributes.position = out.map((o) => new THREE.BufferAttribute(o[0], 3)); g.morphAttributes.normal = out.map((o) => new THREE.BufferAttribute(o[1], 3)); return g;
}
