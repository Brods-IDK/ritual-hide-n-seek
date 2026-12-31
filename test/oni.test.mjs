import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../shared/room.js';
import { checkCooldown, LOBBY_CAP, ONI } from '../shared/config.js';

const pose = (x, y, z, L = [x, y, z], R = [x, y, z]) => [x, y, z, 0, 0, 0, 1, ...L, 0, 0, 0, 1, ...R, 0, 0, 0, 1, 0];
function lobby(n) {
  const log = {}, r = new Room('TEST', (id, m) => (log[id] ||= []).push(structuredClone(m)), 'oni');
  for (let i = 0; i < n; i++) r.add('p' + i, { name: 'p' + i });
  const last = (id, t) => log[id]?.findLast((m) => m.t === t);
  return { r, log, last, run: (s) => { for (let k = 0; k < Math.round(s * 20); k++) r.tick(0.05); }, at: (id, x, y, z, L, R) => r.message(id, { t: 'pose', p: pose(x, y, z, L, R) }), vote: (id, o) => r.message(id, { t: 'vote', o }), act: (id, a, o = {}) => r.message(id, { t: 'act', a, ...o }), me: (id) => last(id, 'phase').players.find((p) => p.id === id), ph: () => last('p0', 'phase')?.phase, match: () => [...r.matches][0] };
}
const start = (L, game, map) => { L.run(0.1); for (const id of L.r.players.keys()) L.vote(id, game); L.run(3.2); for (const id of L.r.players.keys()) L.vote(id, map); L.run(8.5); assert.equal(L.r.matches.size, 1); for (const id of L.r.players.keys()) L.act(id, 'here'); L.run(0.1); };

test('Go Seek waits for slow devices, but not for ever', () => {
  const L = lobby(3); L.run(0.1); for (const id of ['p0', 'p1', 'p2']) L.vote(id, 'goseek'); L.run(3.2); for (const id of ['p0', 'p1', 'p2']) L.vote(id, 'mansion'); L.run(8.5); assert.equal(L.ph(), 'gather'); assert.equal(L.last('p0', 'phase').victim, null); assert.ok(L.last('p0', 'phase').players.every((p) => !p.oni)); L.act('p0', 'here'); L.act('p1', 'here'); L.run(5); assert.equal(L.ph(), 'gather'); L.r.remove('p2'); L.run(0.1); assert.equal(L.ph(), 'cut1');
  const K = lobby(2); K.run(0.1); for (const id of ['p0', 'p1']) K.vote(id, 'goseek'); K.run(3.2); for (const id of ['p0', 'p1']) K.vote(id, 'graveyard'); K.run(8.5 + 15); assert.equal(K.ph(), 'cut1');
});

test('search cooldown: 25 s with two players, 12 s with a full lobby of 15', () => { assert.equal(LOBBY_CAP, 15); assert.deepEqual([2, 3, 6, 14, 15].map(checkCooldown), [25, 24, 21, 13, 12]); });
test('voting needs two players, then picks the game and the map with the most votes', () => {
  const L = lobby(1); L.vote('p0', 'ritual'); L.run(40); assert.equal(L.r.matches.size, 0); assert.equal(L.last('p0', 'vote').v.need, 1);
  L.r.add('p1', { name: 'b' }); L.r.add('p2', { name: 'c' }); L.run(40); assert.equal(L.r.vote.stage, 'mode', 'nobody voted yet');
  L.vote('p0', 'goseek'); L.vote('p1', 'goseek'); L.vote('p2', 'ritual'); L.vote('p2', 'nonsense'); L.run(0.1); assert.equal(Object.values(L.last('p1', 'vote').v.votes).filter((x) => x === 'goseek').length, 2);
  L.run(3); assert.equal(L.r.vote.stage, 'map'); assert.equal(L.r.vote.game, 'goseek'); L.vote('p0', 'house'); assert.equal(L.r.vote.count('house'), 0, 'not a map of this game');
  L.vote('p0', 'graveyard'); L.vote('p1', 'mansion'); L.vote('p1', 'graveyard'); L.run(20.1); assert.equal(L.r.vote.stage, 'start'); L.run(5.1); assert.equal(L.last('p2', 'start').map, 'graveyard'); assert.equal(L.last('p2', 'start').slots.length, 3);
});
test("Ritual n' Seek: beam picks an Oni, searching has a cooldown, secrets stay secret, hiders win at 2:30", () => {
  const L = lobby(3); start(L, 'ritual', 'apartment'); const m = L.match(), { w } = m, b = w.bathSlots[0].stand, ids = ['p0', 'p1', 'p2'];
  for (const id of ids) { L.act(id, 'grab'); L.at(id, b[0], 0.6, b[2]); } L.run(0.1); for (const id of ids) L.act(id, 'dunk'); L.run(0.1); assert.equal(L.ph(), 'cut1'); const oni = m.victim, [h1, h2] = ids.filter((i) => i !== oni); assert.ok(oni);
  L.run(17.1); assert.equal(L.ph(), 'prep'); const liv = w.spots.filter((s) => s.room === 'living');
  L.act(oni, 'tv', { p: [2, 0, 3.4, 0] }); assert.equal(L.me(oni).tv, null, 'the Oni has no TV');
  for (const [id, s, x] of [[h1, liv[0], 2], [h2, liv[1], 2.3]]) { L.act(id, 'tv', { p: [x, 0, 3.4, 0] }); L.at(id, ...s.pos); L.act(id, 'hide', { spot: s.id }); assert.equal(L.me(id).hidden, s.id); }
  const seen = L.last(oni, 'phase').players.find((p) => p.id === h1); assert.equal(seen.hidden, -1); assert.equal(seen.tv, null); L.run(60.1); assert.equal(L.ph(), 'hunt'); assert.ok(Math.abs(L.last(oni, 'phase').left - 150) < 0.2); assert.equal(L.last(oni, 'phase').every, 24);
  L.log[oni].length = 0; L.at(h1, ...liv[0].pos); L.run(0.2); assert.ok(!L.log[oni].some((q) => q.t === 'poses' && q.p.some((e) => e[0] === h1)), 'position of a hidden player leaked');
  const far = liv.find((s) => s.id > 1); L.at(oni, far.stand[0], 1.4, far.stand[2]); L.act(oni, 'check', { spot: far.id }); L.run(2); assert.equal(L.last(oni, 'empty').spot, far.id);
  L.at(oni, liv[0].stand[0], 1.4, liv[0].stand[2]); L.act(oni, 'check', { spot: liv[0].id }); L.run(2); assert.equal(L.me(h1).caught, false, 'still cooling down'); L.run(22); L.act(oni, 'check', { spot: liv[0].id }); L.run(1.7); assert.equal(L.last(h1, 'caught').id, h1);
  L.at(oni, 6, 1.4, 1.2); L.run(2); L.act(h2, 'unhide'); L.run(0.1); const o = L.last(oni, 'phase').players.find((p) => p.id === h2); assert.equal(o.out, true); assert.ok(o.tv, 'TV shows once they are out');
  L.act(h2, 'hide', { spot: liv[1].id }); L.at(h2, ...liv[1].pos); L.act(h2, 'hide', { spot: liv[1].id }); assert.equal(L.me(h2).hidden, liv[1].id); L.run(125); assert.equal(L.ph(), 'return'); assert.equal(L.last(h2, 'phase').win, 'hiders');
  for (const id of [h2, oni]) L.at(id, b[0], 0.6, b[2]); L.run(0.2); assert.equal(L.ph(), 'cut2'); L.run(12.3); assert.equal(L.last(h2, 'result').won, true); assert.equal(L.last(oni, 'result').won, false); assert.equal(L.last(h1, 'result').won, false); assert.equal(L.r.players.get(oni).match, null); assert.equal(L.r.mode, 'oni');
});
test("Ritual n' Seek: touching someone in the open catches them", () => {
  const L = lobby(2); start(L, 'ritual', 'home'); const m = L.match(), b = m.w.bathSlots[0].stand; for (const id of ['p0', 'p1']) { L.act(id, 'grab'); L.at(id, b[0], 0.6, b[2]); } L.run(0.1); for (const id of ['p0', 'p1']) L.act(id, 'dunk'); L.run(0.1 + 17.1); const oni = m.victim, h = oni === 'p0' ? 'p1' : 'p0'; L.at(h, 6, 0.6, 5.35); L.at(oni, b[0], 1.4, b[2]); L.run(60.1); assert.equal(L.me(h).caught, false); L.at(oni, 6.5, 1.4, 5.35); L.run(0.1); assert.equal(L.last(h, 'caught').how, 'touch'); assert.equal(L.ph(), 'lost'); L.run(6.2); assert.equal(L.last(oni, 'result').won, true);
});
test("Ritual n' Go Seek: scene starts at once, 7.5 s head start, grab then rip, 3:30", () => {
  const L = lobby(4); start(L, 'goseek', 'mansion'); assert.equal(L.ph(), 'cut1'); const m = L.match(), oni = m.victim, hs = ['p0', 'p1', 'p2', 'p3'].filter((i) => i !== oni); L.run(10.3 - 0.3); L.run(0.3); assert.equal(L.ph(), 'head'); assert.ok(L.last('p0', 'phase').left <= 7.5); L.run(7.6); assert.equal(L.ph(), 'hunt'); assert.ok(Math.abs(L.last('p0', 'phase').left - 210) < 0.2);
  L.at(oni, 14, 1, 13.5, [14, 1, 13], [14, 1, 13]); L.at(hs[0], 3, 0.6, 3); L.act(oni, 'seize', { id: hs[0], hand: 'L' }); assert.equal(L.me(hs[0]).held, null, 'too far away'); L.act(oni, 'rip', { id: hs[0] }); assert.equal(L.me(hs[0]).caught, false);
  L.at(hs[0], 14, 0.6, 12.6); L.act(oni, 'seize', { id: hs[0], hand: 'L' }); assert.deepEqual(L.me(hs[0]).held, { hand: 'L' }); L.act(oni, 'free', { id: hs[0] }); assert.equal(L.me(hs[0]).held, null); L.act(oni, 'seize', { id: hs[0], hand: 'R' }); L.act(oni, 'rip', { id: hs[0], hand: 'L' }); assert.equal(L.last(hs[1], 'caught').how, 'rip');
  L.act(hs[1], 'rip', { id: oni }); assert.equal(L.me(oni).caught, false, 'hiders cannot rip'); L.run(208.5); assert.equal(L.ph(), 'hunt'); L.run(2); assert.equal(L.ph(), 'over'); assert.equal(L.last('p0', 'phase').win, 'hiders'); L.run(6.2); assert.equal(L.last(hs[1], 'result').won, true); assert.equal(L.last(hs[0], 'result').won, false); assert.equal(L.last(oni, 'result').yen, 15); assert.equal(L.last(hs[1], 'result').yen, 125); assert.equal(L.last(hs[0], 'result').yen, 15);
});
test('the round survives people leaving, and a full lobby of 15 can play', () => {
  const L = lobby(15); start(L, 'goseek', 'graveyard'); const m = L.match(); assert.equal(m.players.size, 15); L.run(20); assert.equal(L.ph() ?? m.phase, 'hunt'); const oni = m.victim; L.r.remove(oni); L.run(0.1); assert.equal(m.phase, 'over'); assert.equal(m.win, 'hiders');
  const K = lobby(2); start(K, 'ritual', 'apartment'); K.r.remove('p1'); K.run(0.2); assert.equal(K.r.players.get('p0').match, null);
  const J = lobby(3); start(J, 'goseek', 'mansion'); J.run(18); const o = J.match().victim; for (const id of ['p0', 'p1', 'p2']) if (id !== o) J.r.remove(id); assert.equal(J.match().phase, 'over'); assert.equal(J.match().win, 'oni');
});

/** a Go Seek hunt that has just begun. The Oni stands in the hall of the mansion, the others far away from it and each other. */
function hunt(n, look = 'akaoni', map = 'mansion') {
  const L = lobby(n); for (const p of L.r.players.values()) p.cos.monster = look; start(L, 'goseek', map); L.run(10.3 + 7.6); assert.equal(L.ph(), 'hunt'); const oni = L.match().victim, hs = [...L.r.players.keys()].filter((i) => i !== oni); L.at(oni, 15, 1, 15.6);
  hs.forEach((id, i) => L.at(id, 2 + i * 0.7, 0.6, 2)); L.near = (id) => L.at(id, 15, 0.6, 14.8); L.away = (id) => L.at(id, 3, 0.6, 3); L.kill = (id) => { L.near(id); L.act(oni, 'seize', { id, hand: 'L' }); L.act(oni, 'rip', { id, hand: 'R' }); L.run(1.5); }; return { L, oni, hs };
}
test('arms: one can be lost, the second is the end', () => {
  const { L, oni, hs } = hunt(4), [a, b] = hs; L.act(oni, 'arm', { id: a, arm: 'L' }); assert.equal(L.me(a).cut, '', 'too far away'); L.near(a); L.act(oni, 'seize', { id: a, hand: 'R' }); L.act(oni, 'arm', { id: a, arm: 'L', hand: 'L' }); assert.deepEqual([L.last(b, 'limb').id, L.last(b, 'limb').arm], [a, 'L']); assert.equal(L.me(a).cut, 'L'); assert.equal(L.me(a).caught, false); assert.equal(L.me(a).held, null, 'dropped');
  L.act(oni, 'arm', { id: a, arm: 'L' }); assert.equal(L.me(a).cut, 'L', 'busy for a moment'); L.run(1.7); L.near(a); L.act(oni, 'arm', { id: a, arm: 'L' }); assert.equal(L.last(b, 'caught').how, 'arms'); assert.equal(L.me(a).caught, true); L.act(b, 'arm', { id: oni }); assert.equal(L.me(oni).cut, '');
});
test('ping: every 45 s, shows everyone who is alive', () => { const { L, oni, hs } = hunt(4); L.run(44); assert.equal(L.last(oni, 'ping'), undefined); L.run(1.5); assert.deepEqual([...L.last(oni, 'ping').ids].sort(), [oni, ...hs].sort()); L.log[oni].length = 0; L.run(44); assert.equal(L.last(oni, 'ping'), undefined); L.run(1.5); assert.ok(L.last(hs[0], 'ping')); });
test('last hider: clock at 1:30, pings every 15 s, 175 yen for making it', () => {
  const { L, oni, hs } = hunt(4), [a, b, c] = hs; L.kill(a); assert.equal(L.last(c, 'last'), undefined); L.kill(b); assert.equal(L.last(c, 'last').id, c); assert.equal(L.last(oni, 'last').id, c); assert.ok(Math.abs(L.last(c, 'clock').left - 90) < 2, 'left ' + L.last(c, 'clock').left);
  L.log[c] = L.log[c].filter((m) => m.t !== 'ping'); L.run(80); assert.equal(L.log[c].filter((m) => m.t === 'ping').length, 5); assert.equal(L.ph(), 'hunt'); L.run(10); assert.equal(L.ph(), 'over'); L.run(6.2); assert.deepEqual([c, a, oni].map((id) => L.last(id, 'result').yen), [175, 15, 15]);
  const { L: K, oni: o, hs: k } = hunt(3); for (const id of k) K.kill(id); K.run(6.2); assert.deepEqual([o, ...k].map((id) => K.last(id, 'result').yen), [150, 15, 15]);
  const { L: J, oni: q, hs: j } = hunt(2); assert.equal(J.last(j[0], 'last').id, j[0], 'one against one is a last stand from the start'); assert.equal(J.last(q, 'last').id, j[0]); J.run(1); assert.ok(J.last(j[0], 'clock').left < 90 && J.last(j[0], 'clock').left > 88); J.run(14.5); assert.ok(J.last(j[0], 'ping')); J.run(76); assert.equal(J.ph(), 'over'); J.run(6.2); assert.equal(J.last(j[0], 'result').yen, 175);
  const { L: G, hs: g } = hunt(3); G.r.remove(g[0]); G.run(0.1); assert.equal(G.last(g[1], 'last').id, g[1], 'also when somebody leaves');
});
test('Ghoul: eats who it holds, 15% faster for 2.5 s, then 35 s of waiting', () => {
  const { L, oni, hs } = hunt(5, 'ghoul'), [a, b] = hs; L.act(oni, 'power', { id: a }); assert.equal(L.me(a).caught, false); L.near(a); L.act(oni, 'seize', { id: a, hand: 'L' }); L.act(oni, 'power', { id: a }); assert.equal(L.last(b, 'caught').how, 'eat'); assert.equal(L.last(oni, 'speed').k, 1.15); L.run(2.3); assert.equal(L.last(oni, 'speed').k, 1.15); L.run(0.4); assert.equal(L.last(oni, 'speed').k, 1);
  L.near(b); L.act(oni, 'seize', { id: b, hand: 'L' }); L.act(oni, 'power', { id: b }); assert.equal(L.me(b).caught, false, 'still full'); L.act(oni, 'free', { id: b }); L.run(33); L.near(b); L.act(oni, 'seize', { id: b, hand: 'L' }); L.act(oni, 'power', { id: b }); assert.equal(L.me(b).caught, true);
});
test('Yurei and Gashadokuro get faster with every kill, until the round ends', () => { for (const [look, k] of [['yurei', 0.01], ['gasha', 0.015]]) { const { L, oni, hs } = hunt(4, look); L.kill(hs[0]); assert.ok(Math.abs(L.last(oni, 'speed').k - 1 - k) < 1e-9); L.kill(hs[1]); assert.ok(Math.abs(L.last(oni, 'speed').k - 1 - 2 * k) < 1e-9); L.kill(hs[2]); assert.equal(L.last(oni, 'speed').k, 1); } });
test('Banshee: slows and blurs whoever is near for 2.75 s, and pings the rest for itself only', () => {
  const { L, oni, hs } = hunt(4, 'banshee'), [a, b, c] = hs; L.near(a); L.act(oni, 'power'); assert.deepEqual(L.last(c, 'screech').hit, [a]); assert.equal(L.last(a, 'speed').k, 0.85); assert.deepEqual([...L.last(oni, 'ping').ids].sort(), [b, c].sort()); assert.equal(L.last(b, 'ping'), undefined); L.run(2.6); assert.equal(L.last(a, 'speed').k, 0.85); L.run(0.3); assert.equal(L.last(a, 'speed').k, 1); L.log[c].length = 0; L.run(41.5); L.act(oni, 'power'); assert.equal(L.last(c, 'screech'), undefined, 'cooling down'); L.run(1); L.act(oni, 'power'); assert.ok(L.last(c, 'screech'), 'ready after 45 s');
});
test('Wraith: a kill gives one soul, which heads for the nearest hider and stops early', () => {
  const { L, oni, hs } = hunt(4, 'wraith'), [a, b, c] = hs; L.act(oni, 'power'); assert.equal(L.last(oni, 'soul'), undefined, 'nobody killed yet'); L.kill(a); L.at(b, 15, 0.6, 3); L.at(c, 3, 0.6, 3); L.act(oni, 'power'); const s = L.last(b, 'soul'); assert.equal(s.id, a); assert.equal(s.s, 1.75); assert.ok(Math.abs(s.to[0] - 15) < 0.01 && s.to[2] < s.from[2] - 3 && s.to[2] > 9, JSON.stringify(s)); L.log[oni].length = 0; L.act(oni, 'power'); assert.equal(L.last(oni, 'soul'), undefined, 'only once');
});
test('the Oni a player picked is the one they turn into, and High School can be voted for', () => { const { L } = hunt(3, 'gasha', 'school'); assert.equal(L.last('p0', 'phase').monster, 'gasha'); assert.equal(L.match().w.def.id, 'school'); assert.equal(ONI.FASTER, 1.025); });
test('El Silbon: one player at a time in the sack, dead after 10 s, heard when somebody is near', () => {
  const { L, oni, hs } = hunt(5, 'silbon'), [a, b, c] = hs; L.act(oni, 'power', { id: a }); assert.equal(L.me(a).bag, false, 'too far away'); L.near(a); L.act(oni, 'seize', { id: a, hand: 'L' }); L.act(oni, 'power', { id: a }); assert.equal(L.me(a).bag, true); assert.equal(L.me(a).held, null); assert.equal(L.last(b, 'bag').id, a);
  L.run(4); assert.equal(L.last(b, 'muffle'), undefined, 'nobody near'); L.near(b); L.act(oni, 'seize', { id: b, hand: 'R' }); assert.ok(L.me(b).held); L.act(oni, 'power', { id: b }); assert.equal(L.me(b).bag, false, 'only one fits'); L.run(0.2); assert.equal(L.last(c, 'muffle').id, a); L.act(oni, 'rip', { id: a }); assert.equal(L.me(a).caught, false, 'out of reach in there');
  L.act(oni, 'free', { id: b }); L.away(b); L.run(5.6); assert.equal(L.me(a).caught, false); L.run(0.4); assert.equal(L.last(b, 'caught').how, 'sack'); assert.equal(L.me(a).caught, true); L.near(b); L.act(oni, 'seize', { id: b, hand: 'R' }); L.act(oni, 'power', { id: b }); assert.equal(L.me(b).bag, true, 'room for the next one');
  const { L: K, oni: o, hs: k } = hunt(3, 'silbon'); K.kill(k[0]); K.run(60); K.near(k[1]); K.act(o, 'seize', { id: k[1], hand: 'L' }); K.act(o, 'power', { id: k[1] }); K.run(9.5); assert.equal(K.me(k[1]).caught, false); K.run(1); assert.equal(K.last(o, 'phase').win, 'oni');
});
test("El Silbon in Ritual n' Seek: whoever is touched goes into the sack", () => {
  const L = lobby(3); for (const p of L.r.players.values()) p.cos.monster = 'silbon'; start(L, 'ritual', 'home'); const m = L.match(), b = m.w.bathSlots[0].stand, ids = ['p0', 'p1', 'p2']; for (const id of ids) { L.act(id, 'grab'); L.at(id, b[0], 0.6, b[2]); } L.run(0.1); for (const id of ids) L.act(id, 'dunk'); L.run(17.2); const oni = m.victim, [h, k] = ids.filter((i) => i !== oni); L.at(h, 6, 0.6, 5.35); L.at(k, 2, 0.6, 5.35); L.at(oni, b[0], 1.4, b[2]); L.run(60.1); L.at(oni, 6.5, 1.4, 5.35); L.run(0.1); assert.equal(L.me(h).bag, true); assert.equal(L.me(h).caught, false); L.run(10.1); assert.equal(L.last(k, 'caught').how, 'sack');
});
test('Yokai: nobody is told who it is, it cannot kill in disguise, and it never turns back', () => {
  const L = lobby(4); for (const p of L.r.players.values()) p.cos.monster = 'yokai'; start(L, 'goseek', 'mansion'); const oni = L.match().victim, hs = [...L.r.players.keys()].filter((i) => i !== oni), secret = () => { for (const id of hs) { const q = L.last(id, 'phase'); assert.equal(q.masked, true); assert.equal(q.victim, null); assert.ok(q.players.every((p) => !p.oni)); } }; secret(); assert.equal(L.me(oni).oni, true);
  L.run(10.3); assert.equal(L.ph(), 'head'); secret(); L.act(oni, 'power'); assert.equal(L.last(oni, 'phase').masked, true, 'not before the head start is over'); L.run(7.6); assert.equal(L.ph(), 'hunt'); secret(); L.at(oni, 15, 0.6, 15.6); L.at(hs[0], 15, 0.6, 15); L.run(1); for (const a of ['seize', 'rip', 'arm']) L.act(oni, a, { id: hs[0], hand: 'L' }); assert.deepEqual([L.me(hs[0]).held, L.me(hs[0]).caught, L.me(hs[0]).cut], [null, false, '']); L.act(hs[0], 'power'); secret();
  L.run(45); assert.ok(L.last(hs[0], 'ping').ids.includes(oni), 'a ping shows it like everybody else'); L.act(oni, 'power'); assert.equal(L.last(hs[1], 'phase').victim, oni); assert.equal(L.last(hs[1], 'phase').masked, false); assert.equal(L.me(oni).oni, true); L.act(oni, 'rip', { id: hs[0] }); assert.equal(L.me(hs[0]).caught, false, 'a moment to run'); L.run(1.2); L.act(oni, 'power'); assert.equal(L.last(hs[1], 'phase').masked, false, 'no way back'); L.act(oni, 'rip', { id: hs[0] }); assert.equal(L.me(hs[0]).caught, true);
  const K = lobby(3); for (const p of K.r.players.values()) p.cos.monster = 'yokai'; start(K, 'goseek', 'mansion'); K.run(10.3 + 7.6 + 211); assert.equal(K.last('p0', 'phase').win, 'hiders', 'never transformed'); assert.ok(K.last('p0', 'phase').victim, 'revealed at the end');
});
test("Yokai in Ritual n' Seek: hides like the others until it transforms, and a touch does nothing before that", () => {
  const L = lobby(3); for (const p of L.r.players.values()) p.cos.monster = 'yokai'; start(L, 'ritual', 'home'); const m = L.match(), b = m.w.bathSlots[0].stand, ids = ['p0', 'p1', 'p2']; for (const id of ids) { L.act(id, 'grab'); L.at(id, b[0], 0.6, b[2]); } L.run(0.1); for (const id of ids) L.act(id, 'dunk'); L.run(17.2); const oni = m.victim, [h, k] = ids.filter((i) => i !== oni), s = m.w.spots[0]; L.at(oni, ...s.pos); L.act(oni, 'tv', { p: [s.stand[0], s.stand[1], s.stand[2], 0] }); L.act(oni, 'hide', { spot: 0 }); assert.equal(L.me(oni).hidden, 0); L.run(60.1); assert.equal(L.ph(), 'hunt');
  L.act(oni, 'unhide'); L.at(h, 6, 0.6, 5.35); L.at(k, 2, 0.6, 5.35); L.at(oni, 6.4, 0.6, 5.35); L.run(1); assert.equal(L.me(h).caught, false); L.act(oni, 'power'); assert.equal(L.me(oni).tv, null); L.run(1.3); assert.equal(L.last(k, 'caught').id, h);
});
