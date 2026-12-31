import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Collision } from '../client/src/physics.js';
import { Player } from '../client/src/player.js';
import { mapWorld } from '../shared/match.js';
import { ONI } from '../shared/config.js';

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
