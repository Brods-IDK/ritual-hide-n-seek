// What is under the fur: the torn end of a neck or a shoulder, and an arm that has come off.
import * as THREE from 'three';
import { GEO } from './models.js';
import { MONKEY as M } from '../../shared/rig.js';
const cache = {}, h = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, k) => a.clone().lerp(b, Math.min(1, Math.max(0, k))), hex = (c) => new THREE.Color(c);
const RIM = hex('#2c0404'), MUSCLE = hex('#8f1414'), DEEP = hex('#4d0808'), FAT = hex('#c79a5c'), BONE = hex('#d9cba6'), MARROW = hex('#7a2318'), PIPE = hex('#c98a84');
export const wet = () => (cache.wet ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, side: THREE.DoubleSide, emissive: 0x120000 }));
/** A torn end facing +y. kind: 'arm' or 'neck' (with windpipe, arteries and a bit of spine) */
export function stumpGeo(r, kind = 'arm') {
  const key = kind + r; if (cache[key]) return cache[key]; const P = [], C = [], I = [], N = 26, K = 7, v = (x, y, z, c) => (P.push(x, y, z), C.push(c.r, c.g, c.b), P.length / 3 - 1);
  // the cut itself: muscle in bundles, a yellow ring of fat, ragged dark skin
  for (let k = 0; k <= K; k++) for (let i = 0; i < N; i++) { const q = k / K, a = (i / N) * Math.PI * 2, n = h(k * 31 + i * 7), rr = r * q * (1 + (k === K ? 0.16 * (h(i * 3.3) - 0.4) : 0.06 * (n - 0.5))), bundle = 0.5 + 0.5 * Math.sin(a * 5 + q * 9), y = r * (0.24 * (1 - q * q) + 0.12 * bundle * (1 - q) + (k === K ? -0.16 - 0.2 * h(i * 9.1) : 0.06 * n)); const c = k === K ? RIM : k === K - 1 ? mix(FAT, MUSCLE, n * 0.8) : mix(DEEP, MUSCLE, bundle * 0.8 + n * 0.3); v(Math.cos(a) * rr, y, Math.sin(a) * rr, c); }
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + ((i + 1) % N), c = a + N, d = b + N; I.push(a, b, c, b, d, c); }
  const tube = (cx, cz, rad, top, col, core, jag = 0.35, n = 12) => { const o = P.length / 3; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = j === 2 ? 0.62 : 1, y = j === 0 ? 0 : top * (1 - (j ? jag * h(i * 5.7 + rad * 900) : 0)) - (j === 2 ? rad * 0.35 : 0); v(cx + Math.cos(a) * rad * u, y, cz + Math.sin(a) * rad * u, j === 2 ? core : mix(col, MUSCLE, j ? 0.08 : 0.55)); } const m = v(cx, top * (1 - jag) - rad * 0.4, cz, core); for (let i = 0; i < n; i++) { const b = (i + 1) % n; I.push(o + i, o + b, o + n + i, o + b, o + n + b, o + n + i, o + n + i, o + n + b, o + 2 * n + i, o + n + b, o + 2 * n + b, o + 2 * n + i, o + 2 * n + i, o + 2 * n + b, m); } };
  if (kind === 'arm') tube(0.05 * r, 0, r * 0.3, r * 1.05, BONE, MARROW); else { tube(0, r * 0.22, r * 0.27, r * 0.85, BONE, MARROW); tube(0, r * 0.22, r * 0.36, r * 0.5, BONE, MARROW, 0.5); tube(0, -r * 0.36, r * 0.17, r * 0.55, PIPE, RIM, 0.25); tube(r * 0.46, -r * 0.18, r * 0.085, r * 0.62, MUSCLE, RIM, 0.3, 8); tube(-r * 0.46, -r * 0.18, r * 0.085, r * 0.4, MUSCLE, RIM, 0.3, 8); }
  // strips of skin and sinew left hanging
  for (let j = 0; j < 11; j++) { const a = (j / 11) * Math.PI * 2 + h(j) * 0.5, L = r * (0.35 + 0.95 * h(j * 7.7)), w = 0.1 + 0.12 * h(j * 2.1), o = P.length / 3, S = 4; for (let k = 0; k <= S; k++) { const q = k / S, rr = r * (0.98 + 0.22 * Math.sin(q * 2.4)), y = -0.12 * r + L * (q - 0.35 * q * q), ww = w * (1 - 0.85 * q); for (const s of [-1, 1]) v(Math.cos(a + s * ww) * rr, y + 0.02 * r * h(j + k * s), Math.sin(a + s * ww) * rr, mix(MUSCLE, RIM, q)); if (k < S) { const b = o + k * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return (cache[key] = g);
}
export const stump = (r, kind) => { const m = new THREE.Mesh(stumpGeo(r, kind), wet()); m.castShadow = true; return m; };
/** the arm part of the body's skin, with the shoulder at the origin and the arm along x */
function armGeo(s) {
  return (cache['arm' + s] ||= (() => {
    const g = GEO.body, A = g.attributes, a = s === 'L' ? 1 : 3, n = A.position.count, w = new Float32Array(n), map = new Int32Array(n).fill(-1), P = [], N = [], C = [], I = [], sh = [(s === 'L' ? -1 : 1) * M.shoulder[0], M.shoulder[1], M.shoulder[2]], ix = g.index.array;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const b = A.skinIndex.array[i * 4 + j]; if (b === a || b === a + 1) w[i] += A.skinWeight.array[i * 4 + j] / 255; }
    for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]]; if (q.some((i) => w[i] < 0.45)) continue; for (const i of q) { if (map[i] < 0) { map[i] = P.length / 3; for (let j = 0; j < 3; j++) { P.push(A.position.array[i * 3 + j] - sh[j]); N.push(A.normal.array[i * 3 + j] / 127); } for (let j = 0; j < 4; j++) C.push(A.color.array[i * 4 + j]); } I.push(map[i]); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); o.setIndex(I); return o;
  })());
}
/** a whole arm that has been pulled off, shoulder at the origin */
export function makeArm(s, fur) {
  const g = new THREE.Group(), k = s === 'L' ? -1 : 1, a = new THREE.Mesh(armGeo(s), fur), hand = new THREE.Mesh(GEO['hand' + s], fur), t = stump(0.052, 'arm'); hand.position.set(k * (M.upper + M.fore + 0.02), 0, 0); hand.rotation.set(0, (-k * Math.PI) / 2, 0); t.rotation.z = (k * Math.PI) / 2; t.position.x = k * 0.035; for (const m of [a, hand]) m.castShadow = true; g.add(a, hand, t); return g;
}
