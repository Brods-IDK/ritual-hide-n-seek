import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_LIST, MAPS, LOBBY } from '../shared/maps.js';
import { buildWorld, roomAt } from '../shared/world.js';
import { MANSION, GRAVEYARD, ONI_LOBBY } from '../shared/onimaps.js';
import { SCHOOL } from '../shared/school.js';
import { CATALOG, MONSTERS, cleanCosmetics, monster } from '../shared/catalog.js';
import { Nav } from '../shared/nav.js';
import { mapWorld } from '../shared/match.js';
import { Room } from '../shared/room.js';
import { Oni } from '../shared/oni.js';

for (const m of MAP_LIST) test(`${m.id}: ${m.spots} hiding spots, all reachable and inside a room`, () => {
  const { w, nav } = mapWorld(m.id);
  assert.equal(w.spots.length, m.spots);
  for (const s of w.spots) {
    const at = `${m.id} spot ${s.id} ${s.type} in ${s.room}`;
    assert.ok(s.room && s.room !== 'bath', at);
    assert.equal(roomAt(w, s.pos[0], s.pos[1], s.pos[2])?.id, s.room, at + ' eye point left its room');
    const c = nav.snap(...s.stand), p = nav.point(c); assert.ok(Math.hypot(p[0] - s.stand[0], p[2] - s.stand[2]) < 0.6, at + ' stand point blocked');
    assert.ok(nav.path(w.oniSpawn, s.stand), at + ' unreachable');
    for (const b of w.boxes) if (!b.glass) assert.ok(!(s.pos[0] > b.x0 && s.pos[0] < b.x1 && s.pos[1] > b.y0 && s.pos[1] < b.y1 && s.pos[2] > b.z0 && s.pos[2] < b.z1), at + ' eye point inside ' + b.tag);
  }
  for (const s of [...w.bathSlots, ...w.counterSlots]) assert.equal(roomAt(w, s.stand[0], 0.5, s.stand[2])?.id, 'bath');
});
test('furniture does not overlap other furniture, doors or walls', () => {
  const bad = [];
  for (const def of [...MAP_LIST, LOBBY, MANSION, GRAVEYARD, ONI_LOBBY]) {
    const w = buildWorld(def), f = w.boxes.filter((b) => !['wall', 'floor', 'ceil', 'window', 'stair', 'rail', 'beam', 'bound', 'brick', 'timber'].includes(b.tag));
    const hit = (a, b, e) => a.x0 < b.x1 - e && a.x1 > b.x0 + e && a.y0 < b.y1 - e && a.y1 > b.y0 + e && a.z0 < b.z1 - e && a.z1 > b.z0 + e;
    for (let i = 0; i < f.length; i++) {
      for (let j = i + 1; j < f.length; j++) if (f[i].tag !== f[j].tag && hit(f[i], f[j], 0.02)) bad.push(`${def.id}: ${f[i].tag} x ${f[j].tag}`);
      for (const b of w.boxes) if (['wall', 'stair', 'rail', 'brick', 'bound'].includes(b.tag) && hit(f[i], b, 0.02)) bad.push(`${def.id}: ${f[i].tag} x ${b.tag} @${f[i].x0.toFixed(2)},${f[i].z0.toFixed(2)}`);
      for (const o of def.openings) if (!o.window) { const y = (o.f || 0) * w.H, h = o.w / 2; const d = o.axis === 'x' ? { x0: o.x - h, x1: o.x + h, z0: o.z - 0.55, z1: o.z + 0.55 } : { x0: o.x - 0.55, x1: o.x + 0.55, z0: o.z - h, z1: o.z + h }; if (hit(f[i], { ...d, y0: y, y1: y + 2 }, 0.02)) bad.push(`${def.id}: ${f[i].tag} blocks door ${o.x},${o.z}`); }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('mansion, graveyard and high school: every room and floor can be reached from the bath', () => {
  for (const def of [MANSION, GRAVEYARD, SCHOOL]) {
    const w = buildWorld(def), nav = new Nav(w); assert.equal(w.basinSlots.length, 15);
    for (const s of w.basinSlots) for (const b of w.boxes) if (b.tag !== 'floor' && b.tag !== 'bound') assert.ok(!(s.stand[0] > b.x0 - 0.12 && s.stand[0] < b.x1 + 0.12 && s.stand[2] > b.z0 - 0.12 && s.stand[2] < b.z1 + 0.12 && b.y0 < 1), def.id + ' slot blocked by ' + b.tag);
    for (const r of w.rooms) { if (r.air) continue; let ok = 0; for (const [u, v] of [[0.5, 0.5], [0.3, 0.62], [0.7, 0.3], [0.1, 0.1], [0.92, 0.9]]) if (nav.path(w.oniSpawn, [r.r[0] + (r.r[2] - r.r[0]) * u, r.y, r.r[1] + (r.r[3] - r.r[1]) * v])) ok++; assert.ok(ok >= 2, `${def.id} ${r.id} ${ok}`); }
    for (const q of def.ruins || []) assert.ok(nav.path(w.oniSpawn, [q.x, 0, q.z]), 'ruin at ' + q.x + ',' + q.z);
  }
});
test('the regular bathrooms fit 15 players', () => { for (const m of MAP_LIST) { const w = buildWorld(m); for (const l of [w.bathAll, w.counterAll, w.starts]) assert.equal(l.length, 15, m.id); for (const s of [...w.bathAll, ...w.counterAll]) assert.equal(roomAt(w, s.stand[0], 0.5, s.stand[2])?.id, 'bath'); let g = 9; for (const l of [w.bathAll, w.counterAll]) for (const a of l) for (const b of l) if (a !== b) g = Math.min(g, Math.hypot(a.stand[0] - b.stand[0], a.stand[2] - b.stand[2])); console.log(m.id, 'closest pair', g.toFixed(2)); } });
const pose = (x, y, z) => [x, y, z, 0, 0, 0, 1, x, y, z, 0, 0, 0, 1, x, y, z, 0, 0, 0, 1, 0];
function lobby(n) {
  const log = {}, r = new Room('TEST', (id, m) => (log[id] ||= []).push(structuredClone(m)));
  for (let i = 0; i < n; i++) r.add('p' + i, { name: 'p' + i });
  return { r, log, last: (id, t) => log[id].findLast((m) => m.t === t), run: (s) => { for (let k = 0; k < s * 20; k++) r.tick(0.05); }, at: (id, x, y, z) => r.message(id, { t: 'pose', p: pose(x, y, z) }) };
}
test('queue: first player in is host, others join only after the tape goes in, starts after 15 s', () => {
  const { r, last, run, at } = lobby(3), q = LOBBY.queues[0];
  at('p1', q.x, 0.6, q.z); run(0.1); at('p0', q.x, 0.6, q.z); run(0.1);
  assert.equal(r.queues[0].host, 'p1'); assert.deepEqual(r.queues[0].members, ['p1']); assert.equal(r.queues[0].waiting, 1);
  r.message('p0', { t: 'q', q: 0, map: 'house' }); assert.equal(r.queues[0].map, null, 'only the host may choose');
  r.message('p1', { t: 'q', q: 0, ready: true }); assert.equal(r.queues[0].ready, false, 'needs a map');
  r.message('p1', { t: 'q', q: 0, map: 'home', diff: 2, max: 2, time: 999 }); assert.equal(r.queues[0].time, 180);
  r.message('p1', { t: 'q', q: 0, time: 240 }); r.message('p1', { t: 'q', q: 0, ready: true }); run(0.1);
  assert.deepEqual(r.queues[0].members, ['p1', 'p0']);
  at('p2', q.x, 0.6, q.z); run(1); assert.equal(r.queues[0].members.length, 2, 'max players respected');
  run(12); assert.equal(r.matches.size, 0); run(3); assert.equal(r.matches.size, 1);
  assert.equal(last('p0', 'start').map, 'home'); assert.equal(last('p2', 'start'), undefined);
});
test('host leaving before ready resets the queue', () => {
  const { r, run, at } = lobby(2), q = LOBBY.queues[1];
  at('p0', q.x, 0.6, q.z); run(0.1); r.message('p0', { t: 'q', q: 1, map: 'house' }); at('p0', 0, 0.6, 0); at('p1', q.x, 0.6, q.z); run(0.2);
  assert.equal(r.queues[1].host, 'p1'); assert.equal(r.queues[1].map, null);
});
test('a whole round, every step in order', () => {
  const { r, last, log, run, at } = lobby(2), q = LOBBY.queues[0], act = (id, a, o = {}) => r.message(id, { t: 'act', a, ...o });
  at('p0', q.x, 0.6, q.z); run(0.1); r.message('p0', { t: 'q', q: 0, map: 'apartment', diff: 0, time: 120 }); r.message('p0', { t: 'q', q: 0, ready: true }); at('p1', q.x, 0.6, q.z); run(15.5);
  const m = [...r.matches][0], me = (id) => last(id, 'phase').players.find((p) => p.id === id), ph = () => last('p0', 'phase').phase;
  act('p0', 'dunk'); assert.equal(me('p0').step, 1, 'cannot skip steps');
  act('p0', 'grab'); act('p1', 'grab'); assert.equal(me('p0').step, 2);
  const b = m.w.bathSlots[0].stand; at('p0', b[0], 0.6, b[2]); run(0.1); assert.equal(me('p0').step, 3); assert.equal(me('p1').step, 2);
  act('p0', 'dunk'); run(1); assert.equal(ph(), 'ritual', 'waits for everyone');
  at('p1', b[0], 0.6, b[2]); run(0.1); act('p1', 'dunk'); run(0.1); assert.equal(ph(), 'cut1');
  run(13.1); assert.equal(ph(), 'prep'); assert.ok(Math.abs(last('p0', 'phase').left - 60) < 0.1);
  act('p0', 'hide', { spot: 0 }); assert.equal(me('p0').hidden, null, 'TV first');
  act('p0', 'tv', { p: [5.7, 0, 7, 0] }); assert.equal(me('p0').tv, null, 'not in the bathroom');
  const s = m.w.spots.find((x) => x.room === 'living'), o = m.w.spots.find((x) => x.room === 'kitchen');
  act('p0', 'tv', { p: [2, 0, 3.4, 0] }); assert.equal(me('p0').tv.room, 'living');
  at('p0', ...o.pos); act('p0', 'hide', { spot: o.id }); assert.equal(me('p0').hidden, null, 'must share a room with the TV');
  at('p0', ...s.pos); act('p0', 'hide', { spot: s.id }); assert.equal(me('p0').hidden, s.id);
  act('p1', 'tv', { p: [2.2, 0, 3.4, 0] }); at('p1', ...s.pos); act('p1', 'hide', { spot: s.id }); assert.equal(me('p1').hidden, null, 'one per spot');
  const s2 = m.w.spots.filter((x) => x.room === 'living')[1]; at('p1', ...s2.pos); act('p1', 'hide', { spot: s2.id });
  run(60.1); assert.equal(ph(), 'hunt'); m.oni.nextCheck = 1e9;   // keep luck out of the test
  run(5); assert.ok(last('p0', 'oni')); run(115.2); assert.equal(ph(), 'return'); assert.equal(me('p0').hidden, null, 'forced out');
  at('p0', b[0], 0.6, b[2]); run(1); assert.equal(ph(), 'return'); at('p1', b[0], 0.6, b[2]); run(0.2); assert.equal(ph(), 'cut2');
  run(10.2); assert.equal(last('p0', 'result').won, true); assert.ok(last('p0', 'result').yen > 0); run(0.2); assert.equal(r.players.get('p0').match, null);
  assert.ok(log.p0.length < 6000);
});
test('the Oni catches someone standing in the open, and searches more often on harder settings', () => {
  const { w, nav } = mapWorld('apartment');
  const o = new Oni(w, nav, 1); let got = []; for (let i = 0; i < 20 * 120 && !got.length; i++) got = o.update(0.05, [{ id: 'a', pos: [5.6, 0.6, 4.7], hidden: null }]); assert.equal(got[0]?.id, 'a');
  const rate = (map, d) => { const { w, nav } = mapWorld(map); let n = 0, rooms = new Set(); for (let k = 0; k < 6; k++) { const x = new Oni(w, nav, d); let prev = ''; for (let i = 0; i < 20 * 180; i++) { x.update(0.05, []); rooms.add(x.room); if (x.state === 'search' && prev !== 'search') n++; prev = x.state; } } return { n: n / 6, rooms: rooms.size }; };
  for (const m of Object.keys(MAPS)) { const r = [0, 1, 2, 3].map((d) => rate(m, d)); console.log(m, 'searches per 3 min:', r.map((x) => x.n.toFixed(1)).join(' / '), 'rooms', r.map((x) => x.rooms).join('/')); for (let i = 1; i < 4; i++) assert.ok(r[i].n > r[i - 1].n); assert.ok(r[2].rooms >= MAPS[m].rooms.length - 1); }
});
test('garbage input is ignored', () => {
  const { r, at } = lobby(1); at('p0', NaN, 1, 1); r.message('p0', { t: 'pose', p: 'x' }); r.message('p0', { t: 'q', q: 99 }); r.message('p0', { t: 'rtc', to: 'nobody' }); r.message('p0', null); r.message('nobody', { t: 'pose' }); r.tick(0.05);
});

test('each Oni needs the one before it, at the agreed prices', () => { assert.deepEqual(MONSTERS.map((m) => [m.name, m.price]), [['Oni', 0], ['Ghoul', 750], ['Yurei', 800], ['Banshee', 850], ['Wraith', 875], ['Gashadokuro', 1000], ['El Silbon', 1050], ['Yokai', 1250]]); assert.deepEqual(CATALOG.oni.slice(-2).map((i) => [i.name, i.price]), [['El Silbon', 1150], ['Yokai', 1300]]); assert.deepEqual(CATALOG.oni.map((i) => i.id), MONSTERS.map((m) => m.id)); MONSTERS.forEach((m, i) => assert.equal(m.needs, i ? MONSTERS[i - 1].id : null)); assert.equal(cleanCosmetics({ monster: 'x' }).monster, 'akaoni'); assert.equal(cleanCosmetics({ oni: 'ghoul' }).monster, 'akaoni', 'the regular skin does not change the monster'); assert.equal(monster('gasha').silent, true); });
