// Turns a floor plan into walls, collision boxes, rooms and hiding spots. Used by server and client.
import { PROPS, rot } from './props.js';
import { FLOOR_H, CEIL, WALL_T } from './maps.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
export const aabb = (cx, cy, cz, w, h, d) => ({ x0: cx - w / 2, y0: cy - h / 2, z0: cz - d / 2, x1: cx + w / 2, y1: cy + h / 2, z1: cz + d / 2 });

function wallPieces(def, CEIL) {
  if (def.outdoor) return [];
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
      if (!op) out.push({ ...base, y0: 0, y1: CEIL });   // y1 at the ceiling: buildWorld closes it up to the next floor
      else { out.push({ ...base, y0: op.h, y1: CEIL, op }); if (op.window) out.push({ ...base, y0: 0, y1: op.y0, op }); }
    }
  }
  return out;
}
// rect minus a list of void rects
function slab(r, voids) {
  let list = [r];
  for (const v of voids) list = list.flatMap((q) => {
    if (v[0] >= q[2] || v[2] <= q[0] || v[1] >= q[3] || v[3] <= q[1]) return [q];
    const o = [], [x0, z0, x1, z1] = q, a = Math.max(x0, v[0]), b = Math.min(x1, v[2]), c = Math.max(z0, v[1]), d = Math.min(z1, v[3]);
    if (a > x0) o.push([x0, z0, a, z1]); if (b < x1) o.push([b, z0, x1, z1]);
    if (c > z0) o.push([a, z0, b, c]); if (d < z1) o.push([a, d, b, z1]);
    return o;
  });
  return list;
}
const h01 = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
/** A small brick building that has mostly fallen down: short wall pieces of uneven height, one doorway, a few roof beams. */
function ruin(q, k) {
  const out = [], T = 0.24, { x, z, w, d, h = 2.3 } = q;
  const side = (axis, c, a0, a1, door, s) => {
    const n = Math.round((a1 - a0) / 0.5), L = (a1 - a0) / n, dm = (n - 1) / 2 + (h01(k, s) - 0.5) * 1.5;
    for (let i = 0; i < n; i++) {
      if (door && Math.abs(i - dm) < 1.1) continue;
      const corner = Math.min(i, n - 1 - i), wave = 0.5 + 0.5 * Math.sin(i * 0.9 + k * 2.3 + s * 1.7), hh = Math.max(0.25, h * Math.min(1, 0.3 + 0.55 * wave + 0.25 * h01(i, k, s) + (corner < 1 ? 0.35 : 0)));
      const m = a0 + L * (i + 0.5); out.push({ ...(axis === 'x' ? aabb(m, hh / 2, c, L, hh, T) : aabb(c, hh / 2, m, T, hh, L)), tag: 'brick' });
    }
  };
  side('x', z - d / 2, x - w / 2, x + w / 2, q.door === 'n', 1); side('x', z + d / 2, x - w / 2, x + w / 2, q.door === 's', 2);
  side('z', x - w / 2, z - d / 2 + T / 2, z + d / 2 - T / 2, q.door === 'w', 3); side('z', x + w / 2, z - d / 2 + T / 2, z + d / 2 - T / 2, q.door === 'e', 4);
  for (let i = 0; i < 2; i++) if (h01(k, i, 9) > 0.35) out.push({ ...aabb(x + (i - 0.5) * w * 0.5, h - 0.09, z, 0.14, 0.16, d), tag: 'timber' });
  return out;
}

export function buildWorld(def) {
  const FH = def.H || FLOOR_H, CH = def.C || CEIL, many = def.rooms.some((r) => r.f);
  const w = { def, id: def.id, H: FH, C: CH, rooms: def.rooms.map((r) => ({ ...r, f: r.f || 0, y: (r.f || 0) * FH })), walls: wallPieces(def, CH).map((p) => ({ ...p, top: p.y1 === CH && many ? FH : p.y1 })), boxes: [], spots: [], floors: [], ceilings: [], rails: [], floorsN: 1, stairs: (def.stairs || []).map((s) => ({ f: 0, wall: 's', ...s })) };
  w.floorsN = 1 + Math.max(...w.rooms.map((r) => r.f));
  const add = (b, tag) => { b.tag = tag; w.boxes.push(b); return b; };
  for (const p of w.walls) {
    const y = p.f * FH, h = p.top - p.y0, cy = y + (p.y0 + p.top) / 2, len = p.b - p.a, m = (p.a + p.b) / 2;
    add(p.axis === 'x' ? aabb(m, cy, p.c, len, h, WALL_T) : aabb(p.c, cy, m, WALL_T, h, len), 'wall');
    if (p.op?.window && p.y0 === 0) { const wy = y + (p.op.y0 + p.op.h) / 2, wh = p.op.h - p.op.y0; const b = add(p.axis === 'x' ? aabb(m, wy, p.c, len, wh, 0.05) : aabb(p.c, wy, m, 0.05, wh, len), 'window'); b.glass = true; }
  }
  // holes in the floor of level f (and the ceiling below it): stairwells and open galleries
  const holes = (f) => [...w.stairs.filter((s) => s.f === f - 1).map((s) => (s.wall === 's' ? [s.x0, s.z0 - 0.02, s.x1, s.z1 + 0.1] : [s.x0, s.z0 - 0.1, s.x1, s.z1 + 0.02])), ...(def.voids || []).filter((v) => v.f === f).map((v) => v.r)];
  for (const r of w.rooms) {
    if (!r.air) for (const s of slab(r.r, holes(r.f))) { w.floors.push({ r: s, y: r.y, room: r }); add(aabb((s[0] + s[2]) / 2, r.y - 0.1, (s[1] + s[3]) / 2, s[2] - s[0], 0.2, s[3] - s[1]), 'floor'); }
    if (def.outdoor || r.open || r.tall) continue;   // open: a courtyard. tall: goes on up into the 'air' room above it
    for (const s of slab(r.r, holes(r.f + 1))) { w.ceilings.push({ r: s, y: r.y + CH, room: r }); add(aabb((s[0] + s[2]) / 2, r.y + CH + (FH - CH - 0.2) / 2, (s[1] + s[3]) / 2, s[2] - s[0], FH - CH - 0.2, s[3] - s[1]), 'ceil'); }
  }
  const rail = (x0, z0, x1, z1, y) => { w.rails.push({ x0, z0, x1, z1, y }); add(aabb((x0 + x1) / 2, y + 0.45, (z0 + z1) / 2, Math.max(0.06, x1 - x0), 0.9, Math.max(0.06, z1 - z0)), 'rail'); };
  for (const v of w.stairs) {
    const n = v.steps, rise = FH / n, run = (v.x1 - v.x0) / n, y = v.f * FH;
    for (let i = 0; i < n; i++) { const h = rise * (i + 1); add(aabb(v.x0 + run * (i + 0.5), y + h / 2, (v.z0 + v.z1) / 2, run, h, v.z1 - v.z0), 'stair'); }
    const e = v.wall === 's' ? v.z0 - 0.03 : v.z1 + 0.03; rail(v.x0, e, v.x1, e, y + FH); rail(v.x0 - 0.03, v.z0, v.x0 - 0.03, v.z1, y + FH);
  }
  for (const v of def.voids || []) { const [a, b, c, d] = v.r, y = v.f * FH; rail(a, b, c, b, y); rail(a, d, c, d, y); rail(a, b, a, d, y); rail(c, b, c, d, y); }
  if (def.outdoor) {
    const [x0, z0, x1, z1] = w.rooms[0].r, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, H = 9; for (const b of [aabb(X, H / 2, z0, x1 - x0, H, 0.3), aabb(X, H / 2, z1, x1 - x0, H, 0.3), aabb(x0, H / 2, Z, 0.3, H, z1 - z0), aabb(x1, H / 2, Z, 0.3, H, z1 - z0)]) add(b, 'bound');
    for (const q of def.parts || []) add(aabb(q.x, q.y, q.z, q.w, q.h, q.d), q.tag);
    (def.ruins || []).forEach((q, k) => { for (const b of ruin(q, k + 1)) add(b, b.tag); });
  }
  else { // a shell round the building, and a lid on it: whatever happens, nobody ends up outside
    const R = w.rooms.map((r) => r.r), x0 = Math.min(...R.map((r) => r[0])), z0 = Math.min(...R.map((r) => r[1])), x1 = Math.max(...R.map((r) => r[2])), z1 = Math.max(...R.map((r) => r[3])), t = WALL_T / 2, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, W = x1 - x0 + 3, D = z1 - z0 + 3, H = w.floorsN * FH + 2, y = H / 2 - 1;
    for (const b of [aabb(x0 - t - 0.75, y, Z, 1.5, H, D), aabb(x1 + t + 0.75, y, Z, 1.5, H, D), aabb(X, y, z0 - t - 0.75, W, H, 1.5), aabb(X, y, z1 + t + 0.75, W, H, 1.5), aabb(X, w.floorsN * FH + 0.75, Z, W, 1.5, D), aabb(X, -0.95, Z, W, 1.5, D)]) add(b, 'bound');
  }
  w.props = def.props.filter((p) => !p[4]?.skip).map(([type, x, z, r = 0, o = {}]) => ({ type, x, z, r, y: (o.f || 0) * FH, f: o.f || 0, ...o }));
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
    // Be The Oni fits up to 15 in here. Everyone past the first six stands behind, plush in hand.
    const room = w.rooms.find((r) => r.id === def.bathRoom), crowd = (slots, tx, tz, top) => standees(w, room.r, tx, tz, 9, slots.map((s) => s.stand)).forEach(([x, z], i) => { const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz) || 1; slots.push({ stand: [x, 0, z], water: [x + (dx / l) * 0.36, 0.62, z + (dz / l) * 0.36], top: [x + (dx / l) * 0.36, 0.62, z + (dz / l) * 0.36], rest: top(i + 6), far: true }); });
    w.bathAll = w.bathSlots.slice(); w.counterAll = w.counterSlots.slice(); const cx = def.counter;
    crowd(w.bathAll, ...[...rot(def.bath.r, 0, 0.3)].map((v, k) => v + (k ? def.bath.z : def.bath.x)), (i) => at(def.bath, -0.62 + ((i - 6) % 5) * 0.31, i > 10 ? -0.02 : -0.27).map((v, k) => (k === 1 ? 0.3 : v)));
    crowd(w.counterAll, cx.x, cx.z, (i) => at(cx, -0.88 + (i - 6) * 0.22, -0.13).map((v, k) => (k === 1 ? 0.48 : v)));
    w.starts = standees(w, w.rooms.find((r) => def.spawn.x >= r.r[0] && def.spawn.x <= r.r[2] && def.spawn.z >= r.r[1] && def.spawn.z <= r.r[3]).r, def.spawn.x, def.spawn.z, 15, []);
  }
  if (def.basin) {
    // a round basin in the middle of the map with room for the whole lobby around it
    const B = def.basin; w.bathCenter = [B.x, 0, B.z]; w.basin = B; w.oniSpawn = [B.x, 0, B.z + 2.3];
    w.basinSlots = Array.from({ length: 15 }, (_, i) => { const a = (i * 7 * Math.PI * 2) / 15, s = Math.sin(a), c = Math.cos(a); return { stand: [B.x + s * 1.82, 0, B.z + c * 1.82], water: [B.x + s * 1.06, B.y + 0.05, B.z + c * 1.06], eye: 0.95 }; });
  }
  return w;
}
export function roomAt(w, x, y, z) {
  const f = Math.min(w.floorsN - 1, Math.max(0, Math.floor((y + 0.35) / w.H)));
  return w.rooms.find((r) => r.f === f && x >= r.r[0] && x <= r.r[2] && z >= r.r[1] && z <= r.r[3]) || null;
}
/** Free standing places on the ground floor, nearest to (tx, tz) first. */
export function standees(w, r, tx, tz, n, taken, gap = 0.44) {
  const obs = w.boxes.filter((b) => b.y0 < 1 && b.y1 > 0.05), c = [];
  for (let x = r[0] + 0.3; x < r[2] - 0.28; x += 0.13) for (let z = r[1] + 0.3; z < r[3] - 0.28; z += 0.13) if (!obs.some((b) => x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2)) c.push([x, z, Math.hypot(x - tx, z - tz)]);
  c.sort((a, b) => a[2] - b[2]); const out = [], far = (x, z) => out.every((q) => Math.hypot(q[0] - x, q[1] - z) >= gap) && taken.every((q) => Math.hypot(q[0] - x, q[2] - z) >= gap);
  for (const q of c) { if (out.length >= n) break; if (far(q[0], q[1])) out.push([q[0], q[1]]); }
  return out.length < n && gap > 0.15 ? standees(w, r, tx, tz, n, taken, gap * 0.86) : out;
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
