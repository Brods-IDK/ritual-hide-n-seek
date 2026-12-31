import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Collision } from '../client/src/physics.js';
import { Player } from '../client/src/player.js';
import { mapWorld } from '../shared/match.js';
import { ONI } from '../shared/config.js';
import { SURV, SURV_DIFFS } from '../shared/survival.js';
import { survWorld } from '../shared/survmatch.js';

function vrRig(boxes, x, z, yaw = 0) {
  const hand = () => ({ on: true, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), aim: new THREE.Quaternion(), rayPos: new THREE.Vector3(), rayQuat: new THREE.Quaternion(), stick: [0, 0] });
  const input = { vr: true, L: hand(), R: hand(), head: { pos: new THREE.Vector3(0, 1.2, 0), quat: new THREE.Quaternion() }, look: { yaw: 0, pitch: 0 }, keys: new Set(), haptic() {} };
  input.L.pos.set(-0.2, 0.9, -0.2); input.R.pos.set(0.2, 0.9, -0.2);
  const p = new Player(input); p.col = new Collision(boxes); p.spawn(x, 0.9, z, yaw); return { p, input };
}
/** Swing both arms: plant in front, pull back, lift, repeat. */
function swing(input, t, { depth = 0.72, sw = 0.34, hz = 1.4 } = {}) { const c = (t * hz) % 1, plant = c < 0.55, k = plant ? c / 0.55 : (c - 0.55) / 0.45, z = plant ? -0.42 + 2 * sw * k * 1 : -0.42 + 2 * sw * (1 - k), y = plant ? -depth : -depth + 0.22 * Math.sin(k * Math.PI) + 0.03; for (const [h, s] of [[input.L, -1], [input.R, 1]]) h.pos.set(s * 0.2, 1.2 + y, z); }

test('body settles on the floor with the eyes about half a metre up', () => {
  const { w } = mapWorld('home'), { p, input } = vrRig(w.boxes, 7.6, 5.35); for (const h of [input.L, input.R]) h.pos.y = 1.1; for (let i = 0; i < 300; i++) p.update(1 / 72);
  assert.ok(p.head.pos.y > 0.5 && p.head.pos.y < 0.65, 'eye height ' + p.head.pos.y); assert.ok(p.vel.length() < 0.2);
});
test('pushing back against the floor moves you forward', () => {
  const { w } = mapWorld('home'), { p, input } = vrRig(w.boxes, 1, 5.35, -Math.PI / 2); for (let i = 0; i < 100; i++) p.update(1 / 72); const x = p.head.pos.x;
  for (let i = 0; i < 72 * 3; i++) { swing(input, i / 72); p.update(1 / 72); }
  assert.ok(p.head.pos.x - x > 2, 'moved ' + (p.head.pos.x - x).toFixed(2) + ' m'); assert.ok(p.head.pos.y > 0.3 && p.head.pos.y < 1.6);
});
test('both hands slammed down makes a jump', () => {
  const { w } = mapWorld('home'), { p, input } = vrRig(w.boxes, 7.6, 5.35); for (let i = 0; i < 100; i++) p.update(1 / 72); let top = 0; const y0 = p.head.pos.y;
  for (let i = 0; i < 100; i++) { const d = Math.min(1, i / 9); for (const h of [input.L, input.R]) h.pos.y = 1.2 - 0.35 - d * 0.6; if (i > 12) for (const h of [input.L, input.R]) h.pos.y = 1.1; p.update(1 / 72); top = Math.max(top, p.head.pos.y); }
  assert.ok(top - y0 > 0.35, 'jumped ' + (top - y0).toFixed(2));
});
test('nobody can get out of any map by flailing', () => {
  for (const id of ['apartment', 'home', 'house']) {
    const { w } = mapWorld(id), s = w.def.spawn; let seed = 5; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
    for (let run = 0; run < 4; run++) {
      const { p, input } = vrRig(w.boxes, s.x, s.z, r() * 6); let fell = false; p.onFall = () => { fell = true; }; let ph = [r(), r(), r(), r()];
      for (let i = 0; i < 72 * 40; i++) { const t = i / 72; if (i % 90 === 0) { ph = [r(), r(), r(), r()]; input.R.stick = [r() > 0.5 ? 1 : 0, 0]; } input.L.pos.set(-0.2 + 0.5 * Math.sin(t * (4 + 9 * ph[0])), 1.0 + 0.7 * Math.sin(t * (5 + 12 * ph[1])), -0.2 + 0.6 * Math.cos(t * (4 + 9 * ph[0]))); input.R.pos.set(0.2 + 0.5 * Math.sin(t * (4 + 9 * ph[2])), 1.0 + 0.7 * Math.sin(t * (5 + 12 * ph[3])), -0.2 + 0.6 * Math.cos(t * (4 + 9 * ph[2]))); input.head.pos.set(0.15 * Math.sin(t * 2), 1.2 + 0.1 * Math.sin(t * 3), 0.15 * Math.cos(t * 1.7)); p.update(1 / 72); assert.ok(!fell, `${id} run ${run}: fell out at t=${t.toFixed(1)}`); }
      const h = p.head.pos; assert.ok(w.rooms.some((q) => h.x > q.r[0] - 0.1 && h.x < q.r[2] + 0.1 && h.z > q.r[1] - 0.1 && h.z < q.r[3] + 0.1), `${id} left the building at ${h.toArray().map((v) => v.toFixed(2))}`); assert.ok(h.y < 5.4 && h.y > 0.1);
    }
  }
});
test('desktop walking climbs the stairs and is stopped by walls', () => {
  const { w } = mapWorld('house'), { p, input } = vrRig(w.boxes, 4.4, 7.05, -Math.PI / 2); input.vr = false; input.head.pos.set(0, 0.62, 0); p.spawn(4.4, 0, 7.05, -Math.PI / 2); input.keys.add('KeyW'); for (let i = 0; i < 72 * 2.6; i++) p.update(1 / 72); assert.ok(p.rig.position.y > 2.6, 'height ' + p.rig.position.y); for (let i = 0; i < 400; i++) p.update(1 / 72); assert.ok(p.head.pos.x < 13);
});
test('the giant Oni of Go Seek swings along like a player, only bigger', () => {
  const { w } = mapWorld('mansion'), { p, input } = vrRig(w.boxes, 15, 16.4); p.form({ scale: 1.75, ...ONI.SWING.oni }); p.spawn(12, 0, 15.6, -Math.PI / 2); for (const h of [input.L, input.R]) h.pos.y = 1.1; for (let i = 0; i < 200; i++) p.update(1 / 72); assert.ok(p.head.pos.y > 0.85 && p.head.pos.y < 1.2, 'eye height ' + p.head.pos.y); const x = p.head.pos.x, z = p.head.pos.z;
  for (let i = 0; i < 72 * 2; i++) { swing(input, i / 72); p.update(1 / 72); } assert.ok(Math.hypot(p.head.pos.x - x, p.head.pos.z - z) > 1.5, 'moved ' + (p.head.pos.z - z)); assert.ok(p.head.pos.y > 0.4 && p.head.pos.y < 3);
});
test("the Oni of Ritual n' Seek walks with the left stick, upright, and does not pass walls", () => {
  const { w } = mapWorld('home'), { p, input } = vrRig(w.boxes, 7.6, 5.35); p.form({ tall: 1.56, speed: 2.35 }); p.spawn(7.6, 0, 5.35, 0); for (let i = 0; i < 30; i++) p.update(1 / 72); assert.ok(Math.abs(p.head.pos.y - 1.56) < 0.03, 'eye height ' + p.head.pos.y);
  const x = p.head.pos.x; input.L.stick = [1, 0]; for (let i = 0; i < 72; i++) p.update(1 / 72); assert.ok(p.head.pos.x - x > 1.2, 'moved ' + (p.head.pos.x - x)); for (let i = 0; i < 72 * 8; i++) p.update(1 / 72); const R = w.rooms.map((r) => r.r[2]); assert.ok(p.head.pos.x < Math.max(...R)); assert.ok(Math.abs(p.head.pos.y - 1.56) < 0.5);
  input.L.stick = [0, 0]; p.form(); p.spawn(7.6, 0, 5.35, 0); for (let i = 0; i < 300; i++) p.update(1 / 72); assert.ok(p.head.pos.y < 0.75, 'back to monkey size ' + p.head.pos.y);
});

/** one push with both hands, then let go: the speed it leaves you with */
function launch(form, secs) { const { p, input } = vrRig([{ x0: -500, x1: 500, y0: -1, y1: 0, z0: -500, z1: 500, tag: 'floor' }], 0, 0), set = (y, z) => { input.L.pos.set(-0.2, y, z); input.R.pos.set(0.2, y, z); }; p.form(form); set(1.1, -0.35); p.spawn(0, 0, 0, 0); for (let i = 0; i < 100; i++) p.update(1 / 72); for (let i = 1; i <= 14; i++) { set(1.1 - (0.62 * i) / 14, -0.35); p.update(1 / 72); } const n = Math.round(secs * 72); for (let i = 1; i <= n; i++) { set(0.48, -0.35 + (0.65 * i) / n); p.update(1 / 72); } set(1, -0.1); p.update(1 / 72); return p.vel.length(); }
test('Go Seek in VR: a push sends the giant Oni off 2.5% faster than the same push sends a hider', () => {
  for (const s of [0.4, 0.3, 0.22, 0.14]) { const h = launch(ONI.SWING.hider, s), o = launch({ scale: ONI.SCALE, ...ONI.SWING.oni }, s); assert.ok(o / h > 1.01 && o / h < 1.05, `${s} s: ${h.toFixed(2)} and ${o.toFixed(2)}`); }
});
test('walking: the Oni is 2.5% faster, and effects change the speed', () => {
  const go = (form, mult = 1) => { const { p, input } = vrRig([{ x0: -500, x1: 500, y0: -1, y1: 0, z0: -500, z1: 500, tag: 'floor' }], 0, 0); input.vr = false; input.head.pos.set(0, 0.62, 0); p.form(form); p.mult = mult; p.spawn(0, 0, 0, 0); input.keys.add('KeyW'); for (let i = 0; i < 72; i++) p.update(1 / 72); const z = p.head.pos.z; for (let i = 0; i < 144; i++) p.update(1 / 72); return Math.abs(p.head.pos.z - z) / 2; };
  for (const k of ['ritual', 'goseek']) { const h = go({ speed: ONI.WALK[k] }), o = go(k === 'goseek' ? { scale: ONI.SCALE, speed: ONI.WALK[k] * ONI.FASTER } : { tall: 1.56, speed: ONI.WALK[k] * ONI.FASTER }); assert.ok(Math.abs(o / h - 1.025) < 0.002, `${k} ${o / h}`); assert.ok(Math.abs(go({ speed: ONI.WALK[k] }, 0.85) / h - 0.85) < 0.002); }
});
test('a lost arm no longer pushes', () => { const { p, input } = vrRig([{ x0: -500, x1: 500, y0: -1, y1: 0, z0: -500, z1: 500, tag: 'floor' }], 0, 0); p.spawn(0, 0, 0, 0); p.cut = 'L'; for (const h of [input.L, input.R]) h.pos.y = 1.1; for (let i = 0; i < 100; i++) p.update(1 / 72); for (let i = 0; i < 144; i++) { swing(input, i / 72); input.R.pos.y = 1.3; p.update(1 / 72); } assert.ok(Math.abs(p.head.pos.z) < 0.15, 'moved ' + p.head.pos.z); for (let i = 0; i < 144; i++) { swing(input, i / 72); p.update(1 / 72); } assert.ok(Math.abs(p.head.pos.z) > 0.8, 'one arm is enough to crawl'); });

// ---- keyboard players
const box = (x0, y0, z0, x1, y1, z1, tag = 'wall') => ({ x0, y0, z0, x1, y1, z1, tag }), FLOOR = box(-500, -1, -500, 500, 0, 500, 'floor');
function pc(boxes, x, z, form, y = 0) {
  const { p, input } = vrRig(boxes, x, z); input.vr = false; input.head.pos.set(0, 0.62, 0); input.pressed = new Set(); if (form) p.form(form); p.spawn(x, y, z, 0); const K = input.keys;
  const run = (t, f) => { for (let i = 0; i < t * 72; i++) { input.head.quat.setFromEuler(new THREE.Euler(input.look.pitch, 0, 0)); p.update(1 / 72); input.pressed.clear(); if (f?.()) return true; } return false; };
  return { p, input, K, run, tap: () => input.pressed.add('Space'), face: (yaw, pitch) => { p.yaw = yaw; input.look.pitch = pitch; } };
}
const topOf = (q, form) => { let top = 0; q.run(0.2); q.tap(); q.run(1.2, () => { top = Math.max(top, q.p.rig.position.y); }); void form; return top; };
test('keyboard: Shift sprints, in survival no faster than an Oni', () => {
  const v = (form, shift) => { const q = pc([FLOOR], 0, 0, form); q.K.add('KeyW'); if (shift) q.K.add('ShiftLeft'); q.run(1); return Math.hypot(q.p.vel.x, q.p.vel.z); }; assert.ok(Math.abs(v({}, true) / v({}, false) - 1.5) < 0.01);
  const s = v({ speed: SURV.SPEED, sprint: SURV.SPRINT }, true); assert.ok(s > SURV.SPEED * 1.2 && s < SURV.SPEED * SURV_DIFFS[0].chase); for (const k of ['ritual', 'goseek']) assert.ok(Math.abs(v({ speed: ONI.WALK[k] * ONI.FASTER }, true) / v({ speed: ONI.WALK[k] }, true) - 1.025) < 0.002);
});
test('keyboard: jumps go 35% higher than before', () => { const h = topOf(pc([FLOOR], 0, 0)), old = 3.9 ** 2 / 19.6; assert.ok(Math.abs(h / old - 1.35) < 0.05, `${h} against ${old}`); });
test('keyboard: jumping at a wall sticks to it, and the next jump goes where you look', () => {
  const W = [FLOOR, box(-5, 0, -3, 5, 6, -2.8), box(-5, 0, 4, 5, 6, 4.2)], q = pc(W, 0, -2); q.K.add('KeyW'); q.run(0.4); assert.ok(!q.p.cling, 'walking into a wall does nothing'); q.tap(); assert.ok(q.run(1.5, () => q.p.cling), 'sticks'); q.K.clear(); const y = q.p.head.pos.y; assert.ok(y > 1.2); q.run(3); assert.ok(q.p.cling && Math.abs(q.p.head.pos.y - y) < 1e-6, 'stays there');
  // to a point on the opposite wall
  q.p.cling.n.clone(); const T = new THREE.Vector3(1.2, 2.6, 4), h = q.p.head.pos.clone(), d = T.clone().sub(h); assert.ok(d.length() > 5); q.face(Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))); q.run(0.05); q.tap(); q.run(0.05); assert.ok(!q.p.cling); assert.ok(q.run(1.5, () => q.p.cling), 'sticks to the other wall'); assert.ok(q.p.cling.n.z < -0.9); const e = q.p.head.pos; assert.ok(Math.hypot(e.x - T.x, e.y - T.y) < 0.75, `landed at ${e.toArray().map((v) => v.toFixed(2))}`);
  q.K.add('KeyS'); q.run(1.5); assert.ok(!q.p.cling && q.p.grounded && q.p.rig.position.y < 0.05, 'S lets go');
});
test('keyboard: climbing a wall by jumping, and over its top', () => { const q = pc([FLOOR, box(-5, 0, -8, 5, 3, -2.8)], 0, -2); q.K.add('KeyW'); q.face(0, 0.7); q.run(0.3); for (let i = 0; i < 14 && q.p.rig.position.y < 2.9; i++) { q.tap(); q.run(0.7); } q.run(1); assert.ok(q.p.rig.position.y > 2.95 && q.p.head.pos.z < -3, `at ${q.p.head.pos.toArray().map((v) => v.toFixed(2))}`); });
test('keyboard: jumping onto a crate or along a wall does not stick', () => {
  const a = pc([FLOOR, box(-1, 0, -4, 1, 0.8, -2.8)], 0, -1.6); a.K.add('KeyW'); a.run(0.1); a.tap(); let stuck = false; a.run(0.7, () => { stuck ||= !!a.p.cling; }); assert.ok(!stuck); assert.ok(a.p.rig.position.y > 0.75, 'on top of it');
  const b = pc([FLOOR, box(-9, 0, -0.4, 90, 4, -0.2)], 0, 0); b.face(-Math.PI / 2, 0); b.K.add('KeyW'); b.run(0.3); b.tap(); b.run(1.2, () => { stuck ||= !!b.p.cling; }); assert.ok(!stuck && b.p.head.pos.x > 2);
});
for (const id of ['apartment', 'home', 'house', 'mansion', 'school', 'graveyard', 'wheat-big', 'city-big']) test(`keyboard: nobody gets out of ${id} by jumping from wall to wall`, () => {
  const w = /-/.test(id) ? survWorld(id).w : mapWorld(id).w, s = w.def.spawn, R = w.rooms.map((r) => r.r), B = [Math.min(...R.map((r) => r[0])), Math.min(...R.map((r) => r[1])), Math.max(...R.map((r) => r[2])), Math.max(...R.map((r) => r[3]))]; let seed = 11, clung = 0; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  for (let n = 0; n < 3; n++) { const q = pc(w.boxes, s.x, s.z, n === 2 ? { scale: ONI.SCALE, speed: 3.6, jump: 4.9 } : { speed: 3.5 }), h = q.p.head.pos; let fell = false; q.p.onFall = () => { fell = true; }; q.K.add('ShiftLeft'); for (let i = 0; i < 110; i++) { q.K.delete('KeyW'); if (r() < 0.85) q.K.add('KeyW'); q.face(r() * 6.283, r() * 1.9 - 0.5); q.run(0.12); q.tap(); q.run(0.25 + r() * 0.6); if (q.p.cling) clung++; assert.ok(!fell && h.x > B[0] - 0.2 && h.z > B[1] - 0.2 && h.x < B[2] + 0.2 && h.z < B[3] + 0.2 && h.y > 0.1, `out at ${h.toArray().map((v) => v.toFixed(2))}`); } } assert.ok(clung > 5, 'clung ' + clung);
});
