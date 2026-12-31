// Walls, floors, ceilings, stairs, door frames and windows, plus placement of all props.
import * as THREE from 'three';
import { Builder, h01 } from './builder.js';
import { FURNITURE } from './furniture.js';
import { WALL_T } from '../../shared/maps.js';
import { outside } from './outside.js';
import { courtyard } from './schoolprops.js';
const T = WALL_T / 2, WOOD = '#5a3822', TRIM = '#6b4529';
const WALLS = { cream: '#d9ccb0', sand: '#c2ab7e', green: '#a9ab86', rose: '#c9a596', blue: '#a3b2ba', grey: '#a8a49a', tile: '#ffffff', tilehalf: '#d6cdb6', red: '#7d2f2c', forest: '#3f5a44', ivory: '#d8cba8', navy: '#34466a', oxblood: '#6e3a34', school: '#d9d3c0', gym: '#d3c9b0', facade: '#c4bca6' }, PANEL = new Set(['red', 'forest', 'ivory', 'navy']);
const FLOORC = { wood: ['woodfloor', '#ffffff'], tatami: ['tatami', '#ffffff'], lino: ['lino', '#ffffff'], tile: ['mosaic', '#ffffff'], carpet: ['carpet', '#8d8474'], parquet: ['parquet', '#ffffff'], marble: ['marble', '#ffffff'], schoolwood: ['woodfloor', '#ffe9c4'], gym: ['parquet', '#fff0d0'], grass: ['ground', '#8fa878'] };
const lin = {}; const L = (h) => (lin[h] ||= (() => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; })());

const rail = (b, x0, z0, x1, z1, y, fancy) => {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / (fancy ? 0.2 : 0.12)), ax = Math.abs(x1 - x0) > 0.1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; if (fancy && i % n) b.lathe('wood', [[0.02, 0], [0.032, 0.04], [0.018, 0.1], [0.04, 0.3], [0.016, 0.6], [0.03, 0.72], [0.02, 0.86]], x, y, z, WOOD, { seg: 6 }); else b.box('wood', fancy ? 0.09 : 0.025, fancy ? 1.02 : 0.86, fancy ? 0.09 : 0.025, x, y + (fancy ? 0.51 : 0.43), z, WOOD, { r: 0.004, cut: 1 }); }
  b.box('wood', ax ? l + 0.06 : 0.06, 0.05, ax ? 0.06 : l + 0.06, (x0 + x1) / 2, y + 0.88, (z0 + z1) / 2, TRIM, { r: 0.016, grain: ax ? 1 : 0 });
};
export function buildStatic(world, { lit = false } = {}) {
  const b = new Builder(), def = world.def, FLOOR_H = world.H, CEIL = world.C, cell = def.big ? 0.5 : 0.22; if (def.outdoor) { outside(b, world); return b; }
  // big buildings are cut in three from west to east, so the parts out of sight are skipped
  const [WA, WB] = def.wings || [9, 19], sec = (x) => { if (def.big) b.sector = x < WA ? 'w' : x < WB ? 'c' : 'e'; }, S = def.school, sky = def.sky, inSky = (x, z) => sky && x > sky[0] && x < sky[2] && z > sky[1] && z < sky[3]; if (def.big) b.coarse = 3;
  // age and damp: darker near the floor, the corners and in blotches
  const grime = (hex, y0, k = 1) => (x, y, z) => { const c = L(hex), n = h01(Math.round(x * 4), Math.round(y * 4), Math.round(z * 4)), low = Math.max(0, 1 - (y - y0) / 0.5), top = Math.max(0, 1 - (y0 + CEIL - y) / 0.35), f = 1 - k * (0.1 * n + 0.16 * low * low + 0.12 * top); return [c[0] * f, c[1] * f * (1 - 0.02 * low * k), c[2] * f * (1 - 0.06 * low * k)]; };
  for (const p of world.walls) {
    b.floor = p.f; sec(p.axis === 'x' ? (p.a + p.b) / 2 : p.c - 0.01); const y = p.f * FLOOR_H, h = p.y1 - p.y0;
    for (const [room, s] of [[p.pos, 1], [p.neg, -1]]) {
      const c = p.c + s * T, n = p.axis === 'x' ? [0, 0, s] : [s, 0, 0], P = (m, yy) => (p.axis === 'x' ? [m, yy, c] : [c, yy, m]), len = p.b - p.a, A = p.axis === 'x' ? [len, 0, 0] : [0, 0, len];
      const mid = (p.a + p.b) / 2, qx = p.axis === 'x' ? mid : p.c + s * 0.3, qz = p.axis === 'x' ? p.c + s * 0.3 : mid;
      if (inSky(qx, qz) && (!room || room.wall === 'facade')) { const k = b.sector; b.sector = 'k'; b.plane('plaster', P(p.a, y + p.y0), A, [0, p.top - p.y0, 0], n, grime(WALLS.facade, y, p.f ? 0.4 : 1.4), 0.6); b.sector = k; continue; } // the face of the building towards the courtyard
      if (!room) { b.plane('plaster', P(p.a, y + p.y0), A, [0, p.top - p.y0, 0], n, '#6b665c', 1.2); continue; }
      if (p.top > p.y1) b.plane('plaster', P(p.a, y + p.y1), A, [0, p.top - p.y1, 0], n, WALLS[room.wall === 'gym' ? 'gym' : 'cream'], 1.2); // up to the next floor: seen at stairwells
      const w = room.wall, put = (mat, a0, a1, col) => { if (a1 > a0 + 0.001) b.plane(mat, P(p.a, y + a0), A, [0, a1 - a0, 0], n, col, cell); };
      if (w === 'tile') put('tile', p.y0, p.y1, grime('#ffffff', y, 0.5)); else if (w === 'tilehalf') { put('tile', p.y0, Math.min(p.y1, 1.45), grime('#f4eeda', y, 0.6)); put('plaster', Math.max(p.y0, 1.45), p.y1, grime(WALLS.tilehalf, y)); } else if (PANEL.has(w)) { // big rooms: panelling below, papered wall above
        put('wood', p.y0, Math.min(p.y1, 1.05), grime(w === 'ivory' ? '#a58a63' : '#6d452c', y, 0.7)); put('plaster', Math.max(p.y0, 1.05), p.y1, grime(WALLS[w], y));
      } else if (w === 'school') { put('plaster', p.y0, Math.min(p.y1, 1.15), grime('#8fa394', y)); put('plaster', Math.max(p.y0, 1.15), p.y1, grime(WALLS.school, y)); } else if (w === 'gym') { put('wood', p.y0, Math.min(p.y1, room.air ? 0 : 2.4), grime('#b98c56', y, 0.6)); put('plaster', Math.max(p.y0, room.air ? 0 : 2.4), p.y1, grime(WALLS.gym, y)); } else put('plaster', p.y0, p.y1, grime(WALLS[w] || WALLS.cream, y));
      const strip = (yy, hh, d, col, mat = 'wood') => { const m = (p.a + p.b) / 2; p.axis === 'x' ? b.box(mat, len, hh, d, m, y + yy, c + (s * d) / 2, col, { r: 0.002, grain: 1 }) : b.box(mat, d, hh, len, c + (s * d) / 2, y + yy, m, col, { r: 0.002, grain: 0 }); };
      if (S) { if (p.y0 === 0 && !room.air) strip(0.05, 0.1, 0.012, '#5c5148'); if (w === 'school' && p.y0 < 1.15 && p.y1 >= 1.15) strip(1.15, 0.035, 0.014, '#6d7f72'); } else if (w !== 'tile') { if (p.y0 === 0) strip(0.04, 0.08, 0.012, WOOD); if (p.y1 === CEIL) strip(CEIL - 0.02, 0.04, 0.02, TRIM); if (room.floor === 'tatami' && !p.op) strip(1.95, 0.075, 0.018, TRIM);
        if (PANEL.has(w)) { if (p.y0 < 1.05 && p.y1 >= 1.05) strip(1.06, 0.07, 0.03, WOOD); if (p.y1 === CEIL) { strip(CEIL - 0.1, 0.12, 0.05, '#b59a66', 'plaster'); strip(CEIL - 0.5, 0.03, 0.015, '#b8954a', 'metal'); } if (p.y0 === 0 && !p.op) for (let k = 0, m = Math.max(1, Math.round(len / 1.1)); k < m; k++) { const q = p.a + (len * (k + 0.5)) / m, W = len / m - 0.16; if (W < 0.2) continue; p.axis === 'x' ? b.box('wood', W, 0.72, 0.014, q, y + 0.56, c + s * 0.007, w === 'ivory' ? '#b99c70' : '#7e5236', { r: 0.006, cut: 1.2 }) : b.box('wood', 0.014, 0.72, W, c + s * 0.007, y + 0.56, q, w === 'ivory' ? '#b99c70' : '#7e5236', { r: 0.006, cut: 1.2 }); } } }
    }
    // posts at the corners of tatami rooms
  }
  for (const r of world.rooms) if (r.floor === 'tatami') { b.floor = r.f; const [x0, z0, x1, z1] = r.r; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) b.box('wood', 0.15, CEIL, 0.15, x, r.y + CEIL / 2, z, TRIM, { cut: 0.5 }); }
  for (const f of world.floors) { b.floor = f.room.f; sec(f.r[0]); const [x0, z0, x1, z1] = f.r, [mat, col] = FLOORC[f.room.floor]; const org = f.room.r; b.plane(mat, [x0, f.y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], (x, y, z) => { const c = L(col), e = Math.min(x - org[0], org[2] - x, z - org[1], org[3] - z), k = 1 - 0.18 * Math.max(0, 1 - e / 0.35); return [c[0] * k, c[1] * k, c[2] * k]; }, cell, mat === 'tatami' ? (x, y, z) => [(x - org[0]) / 1.8, (z - org[1]) / 1.8] : null); }
  for (const f of world.ceilings) { b.floor = f.room.f; sec(f.r[0]); const [x0, z0, x1, z1] = f.r, t = f.room.floor === 'tatami'; b.plane(t ? 'wood' : 'plaster', [x0, f.y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], t ? '#a8835a' : grime(S ? '#d8d6cc' : '#cfc8b8', f.y - CEIL, 0.3), def.big ? 0.75 : 0.3); if (f.room.air) for (let z = z0 + 1.6; z < z1; z += 2.6) { for (const [yy, q] of [[f.y - 0.06, 0.09], [f.y - 0.62, 0.07]]) b.box('metal', x1 - x0, q, q, (x0 + x1) / 2, yy, z, '#6a7678', { r: 0.004, cut: 1.5 }); for (let i = 0; i < 14; i++) { const a = x0 + ((x1 - x0) * i) / 14, w = (x1 - x0) / 14; b.tube('metal', [[a, f.y - (i % 2 ? 0.62 : 0.06), z], [a + w, f.y - (i % 2 ? 0.06 : 0.62), z]], 0.02, '#6a7678', { n: 1, seg: 5 }); } } else if (S) { for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1; x += 1.2) b.box('matte', 0.012, 0.004, z1 - z0, x, f.y - 0.002, (z0 + z1) / 2, '#9a988e', { r: 0, cut: 2 }); } else if (def.big) for (let x = Math.ceil((x0 + 0.3) / 3) * 3; x < x1 - 0.2; x += 3) b.box('wood', 0.2, 0.16, z1 - z0, x, f.y - 0.08, (z0 + z1) / 2, '#5a3a24', { r: 0.01, cut: 1.2 }); if (t) for (let x = x0 + 0.45; x < x1 - 0.1; x += 0.45) b.box('wood', 0.03, 0.025, z1 - z0, x, f.y - 0.0125, (z0 + z1) / 2, TRIM, { r: 0.002, cut: 0.8 }); }

  for (const o of def.openings) {
    const sk = sky && o.x > sky[0] - 0.1 && o.x < sky[2] + 0.1 && o.z > sky[1] - 0.1 && o.z < sky[3] + 0.1, FR = S ? '#8b8f8c' : TRIM, FM = S ? 'metal' : 'wood';
    b.floor = o.f || 0; sec(o.x - 0.01); if (sk) b.sector = 'k'; const y = (o.f || 0) * FLOOR_H; b.at(o.x, y, o.z, o.axis === 'x' ? 0 : Math.PI / 2, () => {
      const w = o.w, d = WALL_T + 0.05;
      if (!o.window) {
        for (const s of [-1, 1]) b.box(FM, 0.045, o.h, d, s * (w / 2 - 0.0225), o.h / 2, 0, FR); b.box(FM, w + 0.02, 0.05, d, 0, o.h - 0.025, 0, FR, { grain: 1 }); if (S && w < 1.7) for (const q of [-1, 1]) b.at(q * (w / 2 + 0.36), 0, T + 0.022, 0, () => { b.box('wood', 0.76, 2.2, 0.03, 0, 1.11, 0, '#b58a56', { r: 0.004, cut: 0.9 }); b.box('glass', 0.46, 0.7, 0.036, 0, 1.6, 0, '#9ab0b4', { r: 0 }); b.box('matte', 0.46, 0.7, 0.032, 0, 1.6, 0, '#141a1c', { r: 0 }); b.box('metal', 0.03, 0.14, 0.036, q * -0.3, 1.0, 0, '#c9ccd0', { r: 0.004 }); }); b.box('wood', w, 0.012, d - 0.02, 0, 0.004, 0, WOOD, { grain: 1 });
        if (o.noren) { // hanging sign cloth, both sides
          b.cyl('wood', 0.012, 0.012, w - 0.06, 0, 1.95, 0, '#cbb083', { rot: [0, 0, Math.PI / 2], seg: 8 });
          for (const s of [1, -1]) b.at(0, 0, s * 0.02, s > 0 ? 0 : Math.PI, () => { for (let i = 0; i < 2; i++) b.print('sign' + o.noren, w / 2 - 0.035, 0.5, (i - 0.5) * (w / 2 - 0.025), 1.69, 0, { c: Array(3).fill(o.noren === 6 || o.noren === 7 ? 4 : o.noren > 3 ? 2.4 : 1.2), sub: [i / 2, 0.06, (i + 1) / 2, 0.94] }); });
        }
      } else {
        const h = o.h - o.y0, cy = (o.h + o.y0) / 2; for (const s of [-1, 1]) { b.box(FM, 0.04, h, d, s * (w / 2 - 0.02), cy, 0, FR); b.box(FM, w, 0.04, d, 0, cy + s * (h / 2 - 0.02), 0, FR, { grain: 1 }); }
        const panes = Math.max(2, Math.round(w / 0.75)); for (let i = 0; i < panes; i++) { const pw = (w - 0.08) / panes, x = -w / 2 + 0.04 + pw * (i + 0.5); for (const s of [-1, 1]) { b.box('metal', 0.022, h - 0.08, 0.025, x + s * (pw / 2 - 0.011), cy, 0, '#8d8a80'); b.box('metal', pw, 0.022, 0.025, x, cy + s * (h / 2 - 0.05), 0, '#8d8a80'); } }
        b.box('glass', w - 0.08, h - 0.08, 0.004, 0, cy, 0, '#8fa6b8', { r: 0 });
        if (sk || (o.f === 1 && S && o.x === 34.5)) return; // looks onto the courtyard or into the gym
        // the night outside, on the side with no room
        const out = [1, -1].find((s) => { const X = o.axis === 'x' ? o.x : o.x + s * 0.4, Z = o.axis === 'x' ? o.z + s * 0.4 : o.z; return !world.rooms.some((r) => r.f === (o.f || 0) && X > r.r[0] && X < r.r[2] && Z > r.r[1] && Z < r.r[3]); }) || 1;
        // not so wide that it shows up in the room next door
        const pokes = (e) => world.rooms.some((r) => { const X = o.axis === 'x', a = X ? o.x : o.z, c = (X ? o.z : o.x) + out * 0.6, L = w / 2 + e, [a0, a1, c0, c1] = X ? [r.r[0], r.r[2], r.r[1], r.r[3]] : [r.r[1], r.r[3], r.r[0], r.r[2]]; return r.f === (o.f || 0) && a - L < a1 - 0.04 && a + L > a0 + 0.04 && c > c0 + 0.05 && c < c1 - 0.05; }); let more = 0.8; while (more > 0.3 && pokes(more)) more -= 0.05;
        b.at(0, 0, out * 0.6, out > 0 ? Math.PI : 0, () => { b.sheet('glow', (u, v) => [(u - 0.5) * (w + more * 2), cy - 0.8 + v * 1.8, -Math.abs(u - 0.5) * 0], 12, 12, (x, yy) => { const t = Math.min(1, Math.max(0, (yy - (y + cy - 0.8)) / 1.8)); return lit ? [0.03 + 0.2 * (1 - t) ** 2, 0.045 + 0.09 * (1 - t) ** 2, 0.12 + 0.08 * (1 - t)] : [0.012 + 0.006 * (1 - t), 0.02 + 0.008 * (1 - t), 0.045 + 0.01 * (1 - t)]; }, { face: [0, 0, 1] });
          for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * (w + more * 2 - 0.3), hh = 0.5 + h01(i, o.x) * 0.7; b.box('glow', 0.24, hh, 0.02, x, cy - 0.9 + hh / 2, 0.03, lit ? '#0b0d18' : '#020306', { r: 0 }); for (let k = 0; k < 5; k++) if (h01(i, k, o.x) > 0.62) b.box('glow', 0.03, 0.04, 0.004, x - 0.07 + (k % 3) * 0.07, cy - 0.86 + hh - 0.1 - Math.floor(k / 3) * 0.12, 0.042, lit ? (k % 2 ? '#e0a850' : '#9fb8d8') : '#241a0c', { r: 0 }); } });
      }
    });
  }
  for (const s of world.stairs) {
    const Y = s.f * FLOOR_H; b.floor = s.f; sec(s.x0); const run = (s.x1 - s.x0) / s.steps, rise = FLOOR_H / s.steps, w = s.z1 - s.z0, z = (s.z0 + s.z1) / 2;
    b.at(0, Y, 0, 0, () => {
      for (let i = 0; i < s.steps; i++) { const h = rise * (i + 1), x = s.x0 + run * (i + 0.5); b.box(S ? 'plaster' : 'wood', run, h - 0.03, w, x, (h - 0.03) / 2, z, S ? '#a5a294' : '#7a5232', { r: 0.001, cut: def.big ? 0.7 : 0.45 }); b.box(S ? 'lino' : 'wood', run + 0.025, 0.03, w, x - 0.01, h - 0.015, z, S ? '#b8b4a4' : '#9a6a3e', { r: 0.006, grain: 1 }); b.box('matte', 0.02, 0.004, w - 0.1, x - run / 2 + 0.02, h + 0.001, z, '#1e1a16', { r: 0 }); }
      const e = s.wall === 's' ? s.z0 - 0.03 : s.z1 + 0.03; rail(b, s.x0, e, s.x1, e, FLOOR_H); rail(b, s.x0 - 0.03, s.z0, s.x0 - 0.03, s.z1, FLOOR_H);
      b.box('plaster', s.x1 - s.x0, FLOOR_H - CEIL, 0.02, (s.x0 + s.x1) / 2, (FLOOR_H + CEIL) / 2, e, WALLS.cream); b.box('plaster', 0.02, FLOOR_H - CEIL, s.z1 - s.z0, s.x0 - 0.01, (FLOOR_H + CEIL) / 2, z, WALLS.cream); b.box('plaster', 0.02, FLOOR_H - CEIL, s.z1 - s.z0, s.x1 + 0.01, (FLOOR_H + CEIL) / 2, z, WALLS.cream);
    });
  }
  // open galleries: railings, and the edge of the floor
  for (const v of def.voids || []) { const [x0, z0, x1, z1] = v.r, y = v.f * FLOOR_H, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, h = FLOOR_H - CEIL + 0.06; b.floor = v.f; sec(X); for (const z of [z0, z1]) { rail(b, x0, z, x1, z, y, 1); b.box('wood', x1 - x0 + 0.1, h, 0.08, X, y - h / 2 + 0.012, z, TRIM, { grain: 1, r: 0.01 }); } for (const x of [x0, x1]) { rail(b, x, z0, x, z1, y, 1); b.box('wood', 0.08, h, z1 - z0 + 0.1, x, y - h / 2 + 0.012, Z, TRIM, { r: 0.01 }); } }
  if (sky) { b.floor = 0; b.sector = 'k'; b.coarse = 1.6; courtyard(b, world); }
  if (def.big) b.coarse = 1.6;
  for (const p of world.props) { b.floor = p.f; sec(p.x); if (inSky(p.x, p.z)) b.sector = 'k'; b.at(p.x, p.y, p.z, (p.r * Math.PI) / 2, () => FURNITURE[p.type](b, { ...p, lit })); }
  return b;
}
/** Lights used by the baking tool and by the live lights on moving things. */
export function lampsOf(world) { return world.props.filter((p) => p.type === 'lamp').map((p) => ({ x: p.x, y: p.y + (p.v ? 1.98 : 1.93), z: p.z, r: p.v ? 0.16 : 0.25, c: p.v ? [1, 0.93, 0.8] : [1, 0.78, 0.5] })); }
