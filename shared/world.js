// Turns a floor plan into walls, collision boxes, rooms and hiding spots. Used by server and client.
import { PROPS, rot } from './props.js';
import { FLOOR_H, CEIL, WALL_T } from './maps.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
export const aabb = (cx, cy, cz, w, h, d) => ({ x0: cx - w / 2, y0: cy - h / 2, z0: cz - d / 2, x1: cx + w / 2, y1: cy + h / 2, z1: cz + d / 2 });

function wallPieces(def) {
  const lines = new Map();
  for (const room of def.rooms) {
    const [x0, z0, x1, z1] = room.r, f = room.f || 0;
    const put = (axis, c, a, b, side) => { const k = `${f}|${axis}|${r3(c)}`; if (!lines.has(k)) lines.set(k, { f, axis, c, edges: [] }); lines.get(k).edges.push({ a, b, side, room }); };
    put('x', z0, x0, x1, 1); put('x', z1, x0, x1, -1); put('z', x0, z0, z1, 1); put('z', x1, z0, z1, -1);
  }
  const out = [];
  for (const L of lines.values()) {
    const ops = (def.openings || []).filter((o) => (o.f || 0) === L.f && o.axis === L.axis && Math.abs((L.axis === 'x' ? o.z : o.x) - L.c) < 0.01)
      .map((o) => { const m = L.axis === 'x' ? o.x : o.z; return { o, a: m - o.w / 2, b: m + o.w / 2 }; });
    const cuts = [...new Set([...L.edges.flatMap((e) => [e.a, e.b]), ...ops.flatMap((o) => [o.a, o.b])].map(r3))].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
      const pos = L.edges.find((e) => e.side === 1 && e.a <= m && e.b >= m)?.room, neg = L.edges.find((e) => e.side === -1 && e.a <= m && e.b >= m)?.room;
      if (!pos && !neg) continue;
      const op = ops.find((o) => o.a <= m && o.b >= m)?.o;
      const base = { axis: L.axis, c: L.c, a, b, f: L.f, pos, neg };
      if (!op) out.push({ ...base, y0: 0, y1: CEIL });
      else { out.push({ ...base, y0: op.h, y1: CEIL, op }); if (op.window) out.push({ ...base, y0: 0, y1: op.y0, op }); }
    }
  }
  return out;
}
// rect minus one void rect
function slab(r, v) {
  if (!v || v[0] >= r[2] || v[2] <= r[0] || v[1] >= r[3] || v[3] <= r[1]) return [r];
  const o = [], [x0, z0, x1, z1] = r, a = Math.max(x0, v[0]), b = Math.min(x1, v[2]), c = Math.max(z0, v[1]), d = Math.min(z1, v[3]);
  if (a > x0) o.push([x0, z0, a, z1]); if (b < x1) o.push([b, z0, x1, z1]);
  if (c > z0) o.push([a, z0, b, c]); if (d < z1) o.push([a, d, b, z1]);
  return o;
}

export function buildWorld(def) {
  const w = { def, id: def.id, rooms: def.rooms.map((r) => ({ ...r, f: r.f || 0, y: (r.f || 0) * FLOOR_H })), walls: wallPieces(def), boxes: [], spots: [], floors: [], ceilings: [], floorsN: 1, stairs: def.stairs || [] };
  w.floorsN = 1 + Math.max(...w.rooms.map((r) => r.f));
  const add = (b, tag) => { b.tag = tag; w.boxes.push(b); return b; };
  for (const p of w.walls) {
    const y = p.f * FLOOR_H, h = p.y1 - p.y0, cy = y + (p.y0 + p.y1) / 2, len = p.b - p.a + (p.op ? 0 : 0.0), m = (p.a + p.b) / 2;
    add(p.axis === 'x' ? aabb(m, cy, p.c, len, h, WALL_T) : aabb(p.c, cy, m, WALL_T, h, len), 'wall');
    if (p.op?.window && p.y0 === 0) { const wy = y + (p.op.y0 + p.op.h) / 2, wh = p.op.h - p.op.y0; const b = add(p.axis === 'x' ? aabb(m, wy, p.c, len, wh, 0.05) : aabb(p.c, wy, m, 0.05, wh, len), 'window'); b.glass = true; }
  }
  const v = def.stairs?.[0], vr = v && [v.x0, v.z0 - 0.02, v.x1, v.z1 + 0.1];
  for (const r of w.rooms) {
    const hole = vr && r.f === 1 ? vr : null, up = vr && r.f === 0 ? vr : null;
    for (const s of slab(r.r, hole)) { w.floors.push({ r: s, y: r.y, room: r }); add(aabb((s[0] + s[2]) / 2, r.y - 0.1, (s[1] + s[3]) / 2, s[2] - s[0], 0.2, s[3] - s[1]), 'floor'); }
    for (const s of slab(r.r, up)) { w.ceilings.push({ r: s, y: r.y + CEIL, room: r }); add(aabb((s[0] + s[2]) / 2, r.y + CEIL + 0.05, (s[1] + s[3]) / 2, s[2] - s[0], 0.1, s[3] - s[1]), 'ceil'); }
  }
  if (v) {
    const n = v.steps, rise = FLOOR_H / n, run = (v.x1 - v.x0) / n;
    for (let i = 0; i < n; i++) { const h = rise * (i + 1); add(aabb(v.x0 + run * (i + 0.5), h / 2, (v.z0 + v.z1) / 2, run, h, v.z1 - v.z0), 'stair'); }
    add(aabb((v.x0 + v.x1) / 2, FLOOR_H + 0.45, v.z0 - 0.03, v.x1 - v.x0, 0.9, 0.06), 'rail');
    add(aabb(v.x0 - 0.03, FLOOR_H + 0.45, (v.z0 + v.z1) / 2, 0.06, 0.9, v.z1 - v.z0), 'rail');
  }
  w.props = def.props.filter((p) => !p[4]?.skip).map(([type, x, z, r = 0, o = {}]) => ({ type, x, z, r, y: (o.f || 0) * FLOOR_H, f: o.f || 0, ...o }));
  for (const p of w.props) {
    const d = PROPS[p.type]; if (!d) throw new Error('unknown prop ' + p.type);
    for (const b of d.boxes) { const [cx, cz] = rot(p.r, b[0], b[2]); const q = p.r % 2; add(aabb(p.x + cx, p.y + b[1], p.z + cz, q ? b[5] : b[3], b[4], q ? b[3] : b[5]), p.type); }
    if (d.hide && !def.noHide) {
      const [hx, hz] = rot(p.r, d.hide.p[0], d.hide.p[2]), [sx, sz] = rot(p.r, d.hide.stand[0], d.hide.stand[1]);
      const c = [p.x + hx, p.z + hz];
      w.spots.push({ id: w.spots.length, type: p.type, label: d.label, prop: p, room: roomAt(w, p.x + sx * 0.6, p.y + 0.5, p.z + sz * 0.6)?.id, pos: [c[0], p.y + d.hide.p[1], c[1]], yaw: (p.r * Math.PI) / 2 + Math.PI, view: d.hide.view, stand: [p.x + sx, p.y, p.z + sz], f: p.f, aim: [p.x, p.y + Math.min(0.9, d.hide.p[1]), p.z] });
    }
  }
  if (def.bath) {
    const at = (o, x, z) => { const [a, b] = rot(o.r, x, z); return [o.x + a, 0, o.z + b]; };
    // six places around the tub (four in front, one at each end), and six along the counter
    w.bathSlots = [[-0.27, 0.84], [0.27, 0.84], [-0.8, 0.84], [0.8, 0.84], [-1.3, 0.1], [1.3, 0.1]].map(([x, z], i) => {
      const side = i > 3, wx = side ? Math.sign(x) * 0.68 : x, wz = side ? 0.05 : 0.27;
      return { stand: at(def.bath, x, z), water: at(def.bath, wx, wz).map((v, k) => (k === 1 ? 0.3 : v)) };
    });
    w.counterSlots = [-0.22, 0.22, -0.66, 0.66, -1.1, 1.1].map((x) => ({ stand: at(def.counter, x, 0.56), top: at(def.counter, x, 0.02).map((v, k) => (k === 1 ? 0.48 : v)) }));
    const q = def.bath.r % 2; w.water = aabb(def.bath.x, 0.24, def.bath.z, q ? 0.95 : 1.7, 0.24, q ? 1.7 : 0.95);
    w.bathCenter = [def.bath.x, 0, def.bath.z];
    const [ox, oz] = rot(def.bath.r, 0, 1.2); w.oniSpawn = [def.bath.x + ox, 0, def.bath.z + oz];
  }
  return w;
}
export function roomAt(w, x, y, z) {
  const f = w.floorsN > 1 && y > FLOOR_H - 0.35 ? 1 : 0;
  return w.rooms.find((r) => r.f === f && x >= r.r[0] && x <= r.r[2] && z >= r.r[1] && z <= r.r[3]) || null;
}
/** Segment test against the solid boxes. Returns the distance to the first hit, or Infinity. */
export function rayBoxes(boxes, ox, oy, oz, dx, dy, dz, max, skip) {
  let best = Infinity;
  for (const b of boxes) {
    if (skip && skip(b)) continue;
    let t0 = 0, t1 = max;
    if (Math.abs(dx) < 1e-9) { if (ox < b.x0 || ox > b.x1) continue; } else { let a = (b.x0 - ox) / dx, c = (b.x1 - ox) / dx; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y0 || oy > b.y1) continue; } else { let a = (b.y0 - oy) / dy, c = (b.y1 - oy) / dy; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-9) { if (oz < b.z0 || oz > b.z1) continue; } else { let a = (b.z0 - oz) / dz, c = (b.z1 - oz) / dz; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
    if (t0 < best) best = t0;
  }
  return best;
}
export function canSee(boxes, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-6;
  return rayBoxes(boxes, a[0], a[1], a[2], dx / d, dy / d, dz / d, d) > d - 0.05;
}
