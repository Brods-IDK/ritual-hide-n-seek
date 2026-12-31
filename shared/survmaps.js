// The places of Survival Of The Fittest: its lobby, and wheat fields and ruined cities of any size, laid out from a seed.
import { ONI_LOBBY } from './onimaps.js';
const W = (x, z, axis, w = 1.8) => ({ x, z, axis, f: 0, w, y0: 0.85, h: 2.0, window: true });
const MAIN = ONI_LOBBY.props.filter((p) => p[1] <= 6.4);
export const SURV_LOBBY = {
  id: 'survlobby', name: 'Apartment 505',
  rooms: [{ id: 'main', name: 'Main Room', r: [0, 0, 6.4, 5.6], floor: 'tatami', wall: 'forest' }, { id: 'docs', name: 'Documents', r: [-5, 0, 0, 5.6], floor: 'wood', wall: 'forest' }, { id: 'queue', name: 'Expeditions', r: [6.4, -0.8, 17, 6.8], floor: 'wood', wall: 'forest' }],
  openings: [{ x: 6.4, z: 4.0, axis: 'z', f: 0, w: 1.4, h: 2.02, noren: 7 }, { x: 0, z: 4.4, axis: 'z', f: 0, w: 1.3, h: 2.02, noren: 6 }, W(1.4, 0, 'x', 0.9), W(5.0, 0, 'x', 0.9), W(-5, 2.8, 'z', 1.8), W(11.7, 6.8, 'x', 2.6), W(17, 3, 'z', 1.8)],
  props: [
    ...MAIN.map((p) => (p[0] === 'clock' ? ['clock', 0.07, 1.6, 1] : p[0] === 'bookcase' ? ['bookcase', 0.24, 2.6, 1] : p[0] === 'papers' && p[1] < 2 ? ['papers', 1.3, 1.7, 1] : p[0] === 'tansu' ? ['tansu', 1.6, 5.32, 2] : p)),
    ['tvtable', -2.5, 0.42, 0], ['midtv', -2.5, 0.42, 0], ['remotestand', -1.55, 1.5, 0], ['lamp', -2.5, 2.8, 0, { v: 1 }],
    ...[9.2, 14.2].flatMap((x) => [['tvbench', x, -0.38, 0], ['queuetvs', x, -0.38, 0], ['vcr', x + 0.95, 1.12, 0], ['remotestand', x - 0.98, 1.12, 0], ['lamp', x, 2.4, 0]]),
    ['boxes', 7.0, 6.35, 2], ['barrel', 8.2, 6.3, 2], ['chest', 16.6, 5.6, 3], ['sofa', 14.4, 6.0, 2], ['plant', 16.6, -0.4, 0], ['papers', 11.7, 4.6, 0], ['papers', 9.0, 4.9, 1], ['beam', 11.7, 4.4, 0], ['armor', 6.9, -0.4, 0], ['shelf', 11.7, -0.55, 0],
  ],
  spawn: { x: 3.2, z: 4.1, yaw: 0 }, noHide: true, palette: 'forest',
  queues: [{ id: 0, x: 9.2, z: 2.1, s: 2.6, color: '#7dff5a' }, { id: 1, x: 14.2, z: 2.1, s: 2.6, color: '#ffb03a' }],
};

// ---------------------------------------------------------------- the maps
export const SPAN = { wheat: { big: [84, 4], large: [120, 5], xl: [160, 7] }, city: { big: [84, 5], large: [120, 7], xl: [160, 9] } };
const rng = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; };
const r2 = (v) => Math.round(v * 100) / 100;

/** Builds one house in its own frame (front faces +z) and turns it into place. parts: solid boxes with a tag that says what they look like */
class House {
  constructor(def, x, z, r, w, d, kind) { this.def = def; this.x = x; this.z = z; this.r = r; this.w = w; this.d = d; this.id = def.houses.length; this.ways = []; const q = r % 2, W2 = (q ? d : w) / 2, D2 = (q ? w : d) / 2; this.h = { id: this.id, kind, x, z, r, w, d, x0: x - W2, x1: x + W2, z0: z - D2, z1: z + D2, spots: 0 }; def.houses.push(this.h); }
  at(x, z) { const [a, b] = [[x, z], [z, -x], [-x, -z], [-z, x]][this.r]; return [this.x + a, this.z + b]; }
  box(tag, x, y, z, w, h, d, o = {}) { const [X, Z] = this.at(x, z), q = this.r % 2; this.def.parts.push({ tag, x: r2(X), y: r2(y), z: r2(Z), w: r2(q ? d : w), h: r2(h), d: r2(q ? w : d), b: this.id, r: this.r, ...o }); }
  /** a wall along x (axis 'x') or z, from a to b at c, with holes [{ at, w, y0, y1, door }] */
  wall(tag, axis, c, a, b, y0, y1, t, holes = [], o = {}) {
    const put = (p, q, u, v) => { if (q - p < 0.02 || v - u < 0.02) return; axis === 'x' ? this.box(tag, (p + q) / 2, (u + v) / 2, c, q - p, v - u, t, o) : this.box(tag, c, (u + v) / 2, (p + q) / 2, t, v - u, q - p, o); };
    let p = a; for (const h of [...holes].sort((m, n) => m.at - n.at)) { const l = h.at - h.w / 2, r = h.at + h.w / 2; put(p, l, y0, y1); put(l, r, y0, h.y0 || y0); put(l, r, h.y1, y1); p = r; if (h.y0 && !h.way) { const [X, Z] = axis === 'x' ? this.at(h.at, c) : this.at(c, h.at); (this.h.wins ||= []).push([r2(X), r2((h.y0 + h.y1) / 2), r2(Z), h.w, r2(h.y1 - h.y0), (axis === 'x') === !(this.r % 2) ? 'x' : 'z']); } if (h.door || h.way) this.ways.push(axis === 'x' ? [h.at, c, h.w, 'x'] : [c, h.at, h.w, 'z']); if (h.door) { const [X, Z] = axis === 'x' ? this.at(h.at, c) : this.at(c, h.at); this.def.doors.push({ id: this.def.doors.length, x: r2(X), z: r2(Z), w: h.w, h: h.y1, axis: (axis === 'x') === !(this.r % 2) ? 'x' : 'z', b: this.id, t }); } } put(p, b, y0, y1);
  }
  /** somewhere an item can lie */
  spot(x, y, z) { const [X, Z] = this.at(x, z); this.def.items.push({ id: this.def.items.length, x: r2(X), y: r2(y), z: r2(Z), b: this.id }); this.h.spots++; }
}
const DOOR = (at, w, y1) => ({ at, w, y0: 0, y1, door: true }), WIN = (at, w, y0, y1) => ({ at, w, y0, y1 });
const FOOT = { crate: [0.7, 0.6], crates: [1.44, 0.62], table: [1.5, 0.7], shelf: [1.4, 0.42], hay: [1.1, 0.6], hay3: [2.24, 0.6], barrel: [0.58, 0.58], drum: [0.58, 0.58], cabinet: [0.9, 0.45], floor: [0.1, 0.1], counter: [2.2, 0.6] };
/** crates, tables and shelves along the walls, each with room for items. Whatever would stand in a doorway or in something else is left out */
function furnish(H, R, list) {
  const put = []; for (const [t, x, z, turn = 0] of list) {
    const [fw, fd] = turn ? [...FOOT[t]].reverse() : FOOT[t], hit = (a, b, w, d, m) => Math.abs(a - x) < (w + fw) / 2 + m && Math.abs(b - z) < (d + fd) / 2 + m; if (H.ways.some(([a, b, w, ax]) => (ax === 'x' ? hit(a, b, w, 1.9, 0.12) : hit(a, b, 1.9, w, 0.12))) || put.some(([a, b, w, d]) => hit(a, b, w, d, 0.02)) || (H.pz !== undefined && Math.abs(H.pz - z) < fd / 2 + 0.1) || Math.abs(x) + fw / 2 > H.w / 2 - 0.1 || Math.abs(z) + fd / 2 > H.d / 2 - 0.1) continue; if (t !== 'floor') put.push([x, z, fw, fd]);
    const b = (tag, cx, y, cz, w, h, d) => (turn ? H.box(tag, x + cz, y, z + cx, d, h, w) : H.box(tag, x + cx, y, z + cz, w, h, d)), s = (cx, y, cz = 0) => (turn ? H.spot(x + cz, y, z + cx) : H.spot(x + cx, y, z + cz));
    if (t === 'crate') { b('crate', 0, 0.32, 0, 0.7, 0.64, 0.6); s(0, 0.64); } if (t === 'crates') { b('crate', -0.36, 0.32, 0, 0.68, 0.64, 0.6); b('crate', 0.36, 0.28, 0.02, 0.62, 0.56, 0.56); b('crate', -0.3, 0.86, 0, 0.5, 0.44, 0.46); s(0.36, 0.56); s(-0.3, 1.08); }
    if (t === 'table') { b('table', 0, 0.38, 0, 1.5, 0.76, 0.7); s(-0.42, 0.76); s(0.42, 0.76); } if (t === 'shelf') { b('shelf', 0, 0.9, 0, 1.4, 1.8, 0.42); s(-0.35, 0.62); s(0.35, 1.06); }
    if (t === 'hay') { b('hay', 0, 0.24, 0, 1.1, 0.48, 0.6); s(0.1, 0.48); } if (t === 'hay3') { b('hay', -0.56, 0.24, 0, 1.1, 0.48, 0.6); b('hay', 0.56, 0.24, 0, 1.1, 0.48, 0.6); b('hay', 0, 0.72, 0, 1.1, 0.48, 0.6); s(0.1, 0.96); s(-0.85, 0.48); }
    if (t === 'barrel') { b('barrel', 0, 0.44, 0, 0.58, 0.88, 0.58); s(0, 0.88); } if (t === 'drum') { b('drum', 0, 0.44, 0, 0.58, 0.88, 0.58); s(0, 0.88); } if (t === 'cabinet') { b('cabinet', 0, 0.55, 0, 0.9, 1.1, 0.45); s(0, 1.1); } if (t === 'floor') s(0, 0.02);
    if (t === 'counter') { b('counter', 0, 0.48, 0, 2.2, 0.96, 0.6); s(-0.7, 0.96); s(0.1, 0.96); s(0.75, 0.96); }
  } void R;
}
function barn(def, x, z, r, R) {
  const w = 7.6 + R() * 1.4, d = 9.6 + R() * 2, h = 3.3, t = 0.18, H = new House(def, r2(x), r2(z), r, r2(w), r2(d), 'barn'), X = w / 2, Z = d / 2; H.h.h = h; H.h.red = R() < 0.6;
  H.wall('plank', 'x', Z - t / 2, -X, X, 0, h, t, [DOOR(0, 2.4, 2.75)]); H.wall('plank', 'x', -Z + t / 2, -X, X, 0, h, t, [DOOR(X * 0.32, 1.4, 2.25)]);
  for (const s of [-1, 1]) H.wall('plank', 'z', s * (X - t / 2), -Z + t, Z - t, 0, h, t, [WIN(-Z * 0.45, 1.0, 1.15, 2.0), WIN(Z * 0.35, 1.0, 1.15, 2.0)]);
  // the roof is a pair of slopes; its solid part is a flight of thin boxes
  const rise = 2.5, N = 6; H.h.rise = rise; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = (X + 0.35) * (1 - i / N), b = (X + 0.35) * (1 - (i + 1) / N), y = h + rise * ((i + 0.5) / N) - 0.05; H.box('roof', (s * (a + b)) / 2, y, 0, a - b + 0.02, 0.32, d + 0.7, { hide: true }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = X * (1 - (i + 0.5) / 4); H.box('gable', 0, h + (rise * (i + 0.5)) / 4, s * (Z - t / 2), q * 2, rise / 4, t, { hide: true }); }
  for (const s of [-1, 1]) for (const u of [-0.18, 0.62]) H.box('post', s * (X - 1.9), h / 2, u * Z, 0.2, h, 0.2);
  furnish(H, R, [['hay3', -X + 1.35, -Z + 0.62], ['hay', -X + 0.62, -Z + 1.9, 1], ['table', X - 0.62, Z * 0.3, 1], ['shelf', X - 0.5, -Z * 0.42, 1], [R() < 0.5 ? 'crates' : 'hay3', -X + 0.65, Z * 0.42, 1], ['barrel', X - 0.6, Z - 0.75], ['barrel', -X + 0.6, Z - 0.7], ['floor', 0, -Z * 0.3], ['crate', X * 0.05, 0.6 - Z * 0.02]]); return H;
}
function shed(def, x, z, r, R) {
  const w = 4.4 + R(), d = 4.8 + R(), h = 2.65, t = 0.14, H = new House(def, r2(x), r2(z), r, r2(w), r2(d), 'shed'), X = w / 2, Z = d / 2; H.h.h = h;
  H.wall('plank2', 'x', Z - t / 2, -X, X, 0, h, t, [DOOR(-X * 0.25, 1.4, 2.25)]); H.wall('plank2', 'x', -Z + t / 2, -X, X, 0, h, t, []); H.wall('plank2', 'z', X - t / 2, -Z + t, Z - t, 0, h, t, [WIN(0, 1.1, 1.05, 1.95)]); H.wall('plank2', 'z', -X + t / 2, -Z + t, Z - t, 0, h, t, [DOOR(-Z * 0.2, 1.3, 2.25)]);
  H.box('tin', 0, h + 0.07, 0, w + 0.5, 0.14, d + 0.5, { hide: true }); furnish(H, R, [['shelf', X - 0.4, -Z * 0.5, 1], ['table', 0.1, -Z + 0.6], ['crates', X - 0.62, Z * 0.55, 1], ['barrel', -X + 0.55, Z - 0.65], ['floor', 0, 0.2]]); return H;
}
/** a concrete building that has seen better days: open holes for windows, part of the ceiling down, walls ending in a ragged edge */
function ruin(def, x, z, r, R, max) {
  const w = r2(max - R() * 2.2), d = r2(max - R() * 2.2), floors = 1 + Math.floor(R() * 3), F = 3.1, t = 0.26, H = new House(def, r2(x), r2(z), r, w, d, 'ruin'), X = w / 2, Z = d / 2; H.h.h = F; H.h.floors = floors; H.h.tone = Math.floor(R() * 4); const tag = R() < 0.35 ? 'brickwall' : 'concrete';
  const side = (axis, c, L, first) => { for (let f = 0; f < floors; f++) { const y0 = f * F, holes = [], n = Math.max(2, Math.floor((L * 2) / 2.7)), step = (L * 2) / n; for (let i = 0; i < n; i++) { const at = -L + (i + 0.5) * step; if (!f && first.includes(i % n)) holes.push(DOOR(at, i === first[1] ? 2.2 : 1.5, i === first[1] ? 2.6 : 2.3)); else if (R() < 0.72) holes.push(WIN(at, 1.35, y0 + 1.0, y0 + 2.2)); }
    if (f < floors - 1 || !f) H.wall(tag, axis, c, -L, L, y0, y0 + F, t, holes); else for (let i = 0; i < n; i++) { const a = -L + i * step, q = R(), top = y0 + 0.4 + q * (F - 0.4), hs = holes.filter((h) => Math.abs(h.at - (a + step / 2)) < 0.1 && h.y1 < top - 0.15); H.wall(tag, axis, c, a, a + step, y0, top, t, hs, { torn: 1 }); } } };
  side('x', Z - t / 2, X, [Math.floor(R() * 2), -1]); side('x', -(Z - t / 2), X, R() < 0.6 ? [-1, 1] : [1, -1]); side('z', X - t / 2, Z - t, R() < 0.5 ? [1, -1] : []); side('z', -(X - t / 2), Z - t, []);
  // the slab over the ground floor, with a corner that fell in
  const hx = X * (0.25 + 0.3 * R()), hz = Z * (0.2 + 0.3 * R()); H.box('slab', -hx / 2 - t / 2, F - 0.12, 0, w - hx - t, 0.24, d - 2 * t); H.box('slab', X - hx / 2 - t, F - 0.12, -hz / 2, hx, 0.24, d - hz - 2 * t); H.h.hole = [X - hx - t, Z - hz - t, X - t, Z - t];
  const pz = R() < 0.65 ? [-0.12, 0.08, -0.3, 0.26].map((k) => k * Z).find((q) => !H.ways.some(([, b, w, ax]) => ax === 'z' && Math.abs(b - q) < w / 2 + 0.55)) : undefined; H.pz = pz; if (pz !== undefined) H.wall('plasterwall', 'x', pz, -X + t, X - t, 0, F - 0.24, 0.14, [{ at: X * (R() < 0.5 ? 0.35 : -0.35), w: 1.6, y0: 0, y1: 2.3, way: true }]);
  furnish(H, R, [['counter', -X + 1.9, Z * 0.42 + 0.35], ['shelf', -X + 0.52, -Z * 0.55, 1], ['cabinet', X - 0.55, -Z * 0.5, 1], ['table', 0.2, -Z + 0.85], [R() < 0.5 ? 'crates' : 'drum', X - 0.8, Z * 0.32, 1], ['drum', -X + 0.65, Z - 0.75], ['floor', 0.4, Z * 0.2], ['floor', -0.6, -Z * 0.5], ['crate', X * 0.4, -Z * 0.3], ['crates', X - 0.62, Z * 0.66, 1], ['cabinet', -X + 0.55, Z * 0.18, 1]]); return H;
}
const near = (def, x, z, m) => def.houses.some((h) => x > h.x0 - m && x < h.x1 + m && z > h.z0 - m && z < h.z1 + m);
const base = (id, kind, size, S) => ({ id, name: kind === 'wheat' ? 'WHEAT FIELD' : 'ABANDONED CITY', survival: kind, size, outdoor: true, big: true, span: S, rooms: [{ id: 'out', name: 'Outside', r: [0, 0, S, S], floor: 'ground', wall: 'none' }], openings: [], stairs: [], props: [], houses: [], doors: [], items: [], parts: [], deco: [], noHide: true, spawn: { x: S / 2, z: S / 2, yaw: 0 } });

function wheatMap(size) {
  const [S, g] = SPAN.wheat[size], def = base('wheat-' + size, 'wheat', size, S), R = rng(1201 + g * 77), c = S / g, M = S / 2; def.cell = c; def.trails = [];
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) {
    let x = (i + 0.5) * c + (R() - 0.5) * c * 0.22, z = (j + 0.5) * c + (R() - 0.5) * c * 0.22; if (g % 2 && i === (g - 1) / 2 && j === i) { def.well = [r2(M + 3.6), r2(M - 2.6)]; continue; }
    const dx = M - x, dz = M - z, r = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 0 : 2, big = (i + j) % 2 === 0 || R() < 0.3, H = big ? barn(def, x, z, r, R) : shed(def, x, z, r, R); if (big) { const [sx, sz] = H.at(H.w / 2 + 3.4, -H.d * 0.2); if (R() < 0.7) def.deco.push({ t: 'silo', x: r2(sx), z: r2(sz), r: 0, s: 1.25 }); const [tx, tz] = H.at(-H.w / 2 - 2.4, H.d * 0.18); if (R() < 0.6) def.deco.push({ t: 'tractor', x: r2(tx), z: r2(tz), r: (r + 1) % 4, s: 1.3 }); }
    // a trail from the front door to the nearest lane between the fields
    const [ax, az] = H.at(big ? 0 : -H.w * 0.125, H.d / 2 + 0.5), k = [ax, az]; const go = r % 2 ? [Math.round(ax / c) * c, az] : [ax, Math.round(az / c) * c]; def.trails.push([k[0], k[1], Math.min(S - 1.5, Math.max(1.5, go[0])), Math.min(S - 1.5, Math.max(1.5, go[1]))]);
  }
  if (!def.well) def.well = [r2(M + 3.2), r2(M + 3.2)]; def.deco.push({ t: 'well', x: def.well[0], z: def.well[1], r: 0, s: 0.9 });
  for (let k = 0, n = 0; k < 300 && n < g * g; k++) { const x = 4 + R() * (S - 8), z = 4 + R() * (S - 8); if (near(def, x, z, 4) || Math.hypot(x - M, z - M) < 6 || def.deco.some((q) => Math.hypot(q.x - x, q.z - z) < 7) || laneAt(def, x, z) < 1.5) continue; def.deco.push({ t: 'scarecrow', x: r2(x), z: r2(z), r: Math.floor(R() * 4), s: 0.2 }); n++; }
  for (const q of def.deco) { if (q.t === 'silo') def.parts.push({ tag: 'silo', x: q.x, y: 3.2, z: q.z, w: 2.3, h: 6.4, d: 2.3, hide: true }); if (q.t === 'tractor') def.parts.push({ tag: 'tractor', x: q.x, y: 0.75, z: q.z, w: q.r % 2 ? 2.8 : 1.6, h: 1.5, d: q.r % 2 ? 1.6 : 2.8, hide: true }); if (q.t === 'well') def.parts.push({ tag: 'well', x: q.x, y: 0.4, z: q.z, w: 1.5, h: 0.8, d: 1.5, hide: true }); if (q.t === 'scarecrow') def.parts.push({ tag: 'scarecrow', x: q.x, y: 0.9, z: q.z, w: 0.14, h: 1.8, d: 0.14, hide: true }); }
  return def;
}
/** distance to the middle of the nearest lane or trail of a wheat field */
export function laneAt(def, x, z) {
  const c = def.cell, S = def.span, wob = 0.8 * Math.sin(x * 0.13 + z * 0.05) + 0.6 * Math.sin(z * 0.17 - x * 0.04); let best = 1e9; for (let k = 0; k * c <= S + 0.1; k++) { const l = Math.min(S - 1.3, Math.max(1.3, k * c)), e = k * c < 0.5 || k * c > S - 0.5 ? 0 : wob; best = Math.min(best, Math.abs(x - l - e), Math.abs(z - l - e)); }
  for (const [a, b, p, q] of def.trails) { const dx = p - a, dz = q - b, L = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / L)); best = Math.min(best, Math.hypot(x - a - dx * t, z - b - dz * t)); } return best;
}
/** does wheat stand here? It hides whoever is in it */
export function wheatAt(def, x, z) { if (def.survival !== 'wheat' || x < 0.6 || z < 0.6 || x > def.span - 0.6 || z > def.span - 0.6) return false; if (Math.hypot(x - def.spawn.x, z - def.spawn.z) < 5.5 || near(def, x, z, 1.7)) return false; for (const q of def.deco) if (q.t !== 'scarecrow' && Math.hypot(q.x - x, q.z - z) < q.s + 1.3) return false; return laneAt(def, x, z) > 1.15; }

function cityMap(size) {
  const [S, g] = SPAN.city[size], def = base('city-' + size, 'city', size, S), R = rng(9107 + g * 131), c = S / g, M = S / 2, mid = (g - 1) / 2; def.cell = c; def.lots = [];
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) {
    const x = (i + 0.5) * c, z = (j + 0.5) * c; if (i === mid && j === mid) { def.lots.push({ x, z, t: 'plaza' }); def.deco.push({ t: 'statue', x: r2(M), z: r2(M - 3.4), r: 0, s: 1.2 }); continue; }
    if (R() < 0.2) { def.lots.push({ x, z, t: R() < 0.5 ? 'rubble' : 'park' }); for (let k = 0; k < 3; k++) def.deco.push({ t: k ? 'rubble' : 'car', x: r2(x + (R() - 0.5) * c * 0.45), z: r2(z + (k - 1) * c * 0.2), r: Math.floor(R() * 4), s: 1.3 }); continue; }
    ruin(def, x + (R() - 0.5) * 0.8, z + (R() - 0.5) * 0.8, Math.abs(M - x) > Math.abs(M - z) ? (M > x ? 1 : 3) : M > z ? 0 : 2, R, Math.min(11.2, c - 5.8));
  }
  // cars, lamp posts and vending machines along the streets
  const free = (x, z, m) => !near(def, x, z, m) && Math.hypot(x - M, z - M) > 5 && !def.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 2.6 + m) && def.deco.every((q) => Math.hypot(q.x - x, q.z - z) > q.s + m + 1.6);
  for (let k = 0, n = 0; k < 900 && n < g * 3; k++) { const l = (1 + Math.floor(R() * (g - 1))) * c, along = 3 + R() * (S - 6), ns = R() < 0.5, o = (R() < 0.5 ? -1 : 1) * 1.2, x = ns ? l + o : along, z = ns ? along : l + o; if (!free(x, z, 1.1)) continue; def.deco.push({ t: 'car', x: r2(x), z: r2(z), r: ns ? (R() < 0.5 ? 0 : 2) : R() < 0.5 ? 1 : 3, s: 1.6 }); n++; }
  for (let k = 0, n = 0; k < 900 && n < g * 3; k++) { const l = (1 + Math.floor(R() * (g - 1))) * c, m = (Math.floor(R() * g) + 0.5) * c + (R() - 0.5) * 3, s = R() < 0.5 ? -1 : 1, ns = R() < 0.5, x = ns ? l + s * 2.5 : m, z = ns ? m : l + s * 2.5; if (!free(x, z, 0.15)) continue; def.deco.push({ t: 'lamppost', x: r2(x), z: r2(z), r: ns ? (s > 0 ? 3 : 1) : s > 0 ? 2 : 0, s: 0.2 }); n++; }
  for (const q of def.deco) { const t = q.r % 2; if (q.t === 'car') { def.parts.push({ tag: 'car', x: q.x, y: 0.42, z: q.z, w: t ? 3.9 : 1.65, h: 0.84, d: t ? 1.65 : 3.9, hide: true }); const o = [[0, -0.1], [-0.1, 0], [0, 0.1], [0.1, 0]][q.r]; def.parts.push({ tag: 'car', x: q.x + o[0], y: 1.1, z: q.z + o[1], w: t ? 2.1 : 1.45, h: 0.52, d: t ? 1.45 : 2.1, hide: true }); } if (q.t === 'lamppost') def.parts.push({ tag: 'lamppost', x: q.x, y: 2.4, z: q.z, w: 0.16, h: 4.8, d: 0.16, hide: true }); if (q.t === 'rubble') { def.parts.push({ tag: 'rubble', x: q.x, y: 0.2, z: q.z, w: 2.2, h: 0.4, d: 1.7, hide: true }); def.parts.push({ tag: 'rubble', x: q.x + 0.1, y: 0.55, z: q.z, w: 1.1, h: 0.32, d: 0.9, hide: true }); } if (q.t === 'statue') def.parts.push({ tag: 'statue', x: q.x, y: 0.5, z: q.z, w: 1.5, h: 1, d: 1.5, hide: true }, { tag: 'statue', x: q.x, y: 1.8, z: q.z, w: 0.7, h: 1.7, d: 0.6, hide: true }); }
  return def;
}
/** 'wheat-big', 'city-xl' and so on. Made when first asked for, and the same every time */
const made = {};
export const survMap = (id) => { const [k, s] = String(id).split('-'); if (!SPAN[k]?.[s]) return null; return (made[id] ||= k === 'wheat' ? wheatMap(s) : cityMap(s)); };
export const inHouse = (def, x, z, m = 0) => near(def, x, z, m);
