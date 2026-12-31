// Bakes soft light into the scenery: public/light-<map>.bin holds sqrt-encoded rgb + ambient occlusion per vertex.
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildWorld } from '../shared/world.js';
import { PLACES } from '../shared/places.js';
import { buildStatic, lampsOf } from '../client/src/architecture.js';
const ALB = { woodfloor: [0.32, 0.16, 0.07], tatami: [0.5, 0.42, 0.2], tile: [0.7, 0.72, 0.72], mosaic: [0.4, 0.5, 0.5], lino: [0.45, 0.35, 0.2], cardboard: [0.45, 0.3, 0.15], wicker: [0.4, 0.25, 0.1], print: [0.5, 0.45, 0.4], leaf: [0.6, 0.6, 0.6], brick: [0.35, 0.22, 0.18], stone: [0.45, 0.45, 0.42], ground: [0.2, 0.19, 0.12], marble: [0.7, 0.67, 0.6], parquet: [0.35, 0.18, 0.09], blade: [1, 1, 1] };
const MOON = new THREE.Vector3(-0.45, 0.72, -0.53).normalize();

function bake(id) {
  const def = PLACES[id], lobby = /lobby$/.test(id), night = !!(def.outdoor || def.sky), FAR = def.sky ? 45 : 12, world = buildWorld(def), b = buildStatic(world, { lit: lobby });
  const P = [], N = [], C = [], I = [], TM = []; const skip = new Set(['glass', 'water']), keys = Object.keys(b.b), start = {};
  for (const k of keys) { const q = b.b[k], o = P.length / 3; start[k] = o; for (const v of q.p) P.push(v); for (const v of q.n) N.push(v); const base = k.split('@')[0], a = ALB[base] || [0.72, 0.72, 0.72]; for (let i = 0; i < q.c.length; i++) C.push(base === 'glow' || base === 'printglow' ? 0 : q.c[i] * a[i % 3]); if (!skip.has(base)) for (let i = 0; i < q.i.length; i++) I.push(q.i[i] + o); }
  const n = P.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I.slice()); const bvh = new MeshBVH(g, { targetLeafSize: 8 }), ix = g.index.array;
  const lamps = lobby ? lampsOf(world).map((l) => ({ ...l, i: 2.1 })) : [];
  if (lobby) { for (const q of def.queues) { lamps.push({ x: q.x, y: 0.05, z: q.z, r: 0.9, c: new THREE.Color(q.color).toArray(), i: 0.35 }); lamps.push({ x: q.x, y: 1.1, z: 0.55, r: 0.5, c: [0.45, 0.65, 1], i: 0.35 }); } for (const [x, z] of id === 'lobby' ? [[3.2, 1.1], [-2.7, 1.1], [3.2, 8.5]] : id === 'survlobby' ? [[3.2, 1.1], [-2.5, 1.1], [9.2, 0.35], [14.2, 0.35]] : [[3.2, 1.1], [9.2, -0.5], [12.2, -0.5], [15.2, -0.5]]) lamps.push({ x, y: 1.0, z, r: 0.4, c: [0.4, 0.62, 1], i: 0.5 }); }
  if (night) for (const p of world.props) if (p.type === 'ishidoro') lamps.push({ x: p.x, y: 1.35, z: p.z, r: 0.42, c: [1, 0.5, 0.17], i: 0.16 });
  if (id === 'onilobby') { for (const x of def.onis.x) lamps.push({ x, y: 1.0, z: -0.5, r: 0.4, c: [0.4, 0.62, 1], i: 0.3, d: 6 }); lamps.push({ x: 24.2, y: 0.3, z: 5.2, r: 0.8, c: [1, 0.45, 0.16], i: 0.5, d: 6 }); }
  for (const p of world.props) { const a = (p.r * Math.PI) / 2, at = (d, y, r, c, i) => lamps.push({ x: p.x + Math.sin(a) * d, y: p.y + y, z: p.z + Math.cos(a) * d, r, c, i, d: 7 }); if (p.type === 'exitsign') at(0.2, 2.38 + (p.up || 0), 0.16, [0.12, 1, 0.42], 0.06); if (p.type === 'vending') at(0.6, 1.25, 0.35, [0.7, 0.85, 1], 0.11); }
  const windows = world.def.openings.filter((o) => o.window).map((o) => ({ x: o.x, y: (o.f || 0) * world.H + (o.y0 + o.h) / 2, z: o.z, w: o.w, h: o.h - o.y0, axis: o.axis }));
  let s = 1234567; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; };
  const ray = new THREE.Ray(), O = ray.origin, D = ray.direction, irr = new Float32Array(n * 3), ao = new Float32Array(n).fill(1);
  // identical positions + normals share one result
  const map = new Map(), rep = new Int32Array(n), uniq = []; for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 200)},${Math.round(P[i * 3 + 1] * 200)},${Math.round(P[i * 3 + 2] * 200)},${Math.round(N[i * 3] * 3)},${Math.round(N[i * 3 + 1] * 3)},${Math.round(N[i * 3 + 2] * 3)}`; if (!map.has(k)) { map.set(k, i); uniq.push(i); } rep[i] = map.get(k); }
  const shadow = (px, py, pz, lx, ly, lz) => { const dx = lx - px, dy = ly - py, dz = lz - pz, d = Math.hypot(dx, dy, dz); O.set(px, py, pz); D.set(dx / d, dy / d, dz / d); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, d - 0.02); return !h; };
  const direct = new Float32Array(n * 3);
  for (const i of uniq) {
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], px = P[i * 3] + nx * 0.012, py = P[i * 3 + 1] + ny * 0.012, pz = P[i * 3 + 2] + nz * 0.012;
    for (const l of lamps) { if (Math.hypot(l.x - px, l.y - py, l.z - pz) > (l.d || 9.5)) continue; const S = 20; let vis = 0; for (let k = 0; k < S; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * l.r, lx = l.x + Math.cos(a) * r, lz = l.z + Math.sin(a) * r, ly = l.y - 0.09 + rnd() * 0.1 * 0, dx = lx - px, dy = ly - py, dz = lz - pz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = Math.max(0, (dx * nx + dy * ny + dz * nz) / d); if (c > 0 && shadow(px, py, pz, lx, ly, lz)) vis += c / (d2 + 0.25); } for (let k = 0; k < 3; k++) direct[i * 3 + k] += (vis / S) * l.i * l.c[k]; }
    if (night) { const c = nx * MOON.x + ny * MOON.y + nz * MOON.z; if (c > 0) { let v = 0; for (let k = 0; k < 6; k++) if (shadow(px, py, pz, px + MOON.x * 30 + (rnd() - 0.5) * 1.6, py + MOON.y * 30, pz + MOON.z * 30 + (rnd() - 0.5) * 1.6)) v++; const m = (c * v) / 6; direct[i * 3] += m * 0.05; direct[i * 3 + 1] += m * 0.068; direct[i * 3 + 2] += m * 0.105; } }
    for (const w of windows) { if (Math.hypot(w.x - px, w.y - py, w.z - pz) > 8) continue; const S = 8; let vis = 0; for (let k = 0; k < S; k++) { const a = (rnd() - 0.5) * w.w * 0.9, h = (rnd() - 0.5) * w.h * 0.9, lx = w.x + (w.axis === 'x' ? a : 0), lz = w.z + (w.axis === 'z' ? a : 0), ly = w.y + h, dx = lx - px, dy = ly - py, dz = lz - pz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = Math.max(0, (dx * nx + dy * ny + dz * nz) / d), wc = Math.abs(w.axis === 'x' ? dz : dx) / d; if (c > 0 && shadow(px, py, pz, lx, ly, lz)) vis += (c * wc) / (d2 + 0.1); } const col = lobby ? [0.25, 0.2, 0.3] : [0.035, 0.055, 0.1]; for (let k = 0; k < 3; k++) direct[i * 3 + k] += (vis / S) * w.w * w.h * col[k]; }
  }
  for (let i = 0; i < n; i++) if (rep[i] !== i) for (let k = 0; k < 3; k++) direct[i * 3 + k] = direct[rep[i] * 3 + k];
  irr.set(direct);
  const RAYS = lobby ? 72 : def.big ? 24 : 32, passes = lobby ? 3 : 1;
  for (let pass = 0; pass < passes; pass++) {
    const next = new Float32Array(n * 3);
    for (const i of uniq) {
      const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], px = P[i * 3] + nx * 0.008, py = P[i * 3 + 1] + ny * 0.008, pz = P[i * 3 + 2] + nz * 0.008; let open = 0, sky = 0, r = 0, gg = 0, bb = 0; const off = rnd();
      for (let k = 0; k < RAYS; k++) { const z = 1 - (2 * (k + 0.5)) / RAYS, a = (k + off) * 2.39996, q = Math.sqrt(1 - z * z); D.set(nx * 1.001 + q * Math.cos(a), ny * 1.001 + q * Math.sin(a), nz * 1.001 + z).normalize(); O.set(px, py, pz); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, FAR); if (!h) { open++; if (night && D.y > 0) { sky += 0.35 + 0.65 * D.y; } continue; } open += Math.min(1, h.distance / 0.55); const f = h.faceIndex * 3; for (let t = 0; t < 3; t++) { const v = ix[f + t]; r += irr[v * 3] * C[v * 3]; gg += irr[v * 3 + 1] * C[v * 3 + 1]; bb += irr[v * 3 + 2] * C[v * 3 + 2]; } }
      ao[i] = open / RAYS; next[i * 3] = (r / 3 + sky * 0.016) / RAYS; next[i * 3 + 1] = (gg / 3 + sky * 0.021) / RAYS; next[i * 3 + 2] = (bb / 3 + sky * 0.034) / RAYS;
    }
    for (let i = 0; i < n; i++) { ao[i] = ao[rep[i]]; for (let k = 0; k < 3; k++) irr[i * 3 + k] = direct[i * 3 + k] + next[rep[i] * 3 + k]; }
  }
  const out = Buffer.alloc(n * 4), amb = lobby ? [0.05, 0.045, 0.045] : [0.0045, 0.0055, 0.0085]; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.min(255, Math.sqrt((irr[i * 3 + k] + amb[k] * ao[i]) / 4) * 255); out[i * 4 + 3] = ao[i] * 255; }
  writeFileSync(new URL(`../public/light-${id}.bin`, import.meta.url), out);
  return `${id}: ${n} verts, ${(I.length / 3) | 0} tris, ${keys.length} materials`;
}
if (isMainThread) await Promise.all((process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PLACES)).map((id) => new Promise((r, j) => { const w = new Worker(new URL(import.meta.url), { workerData: id }); w.on('message', (m) => { console.log(m); r(); }); w.on('error', j); })));
else parentPort.postMessage(bake(workerData));
