// Places used by the Be The Oni game mode: its lobby, the mansion, the graveyard and the high school.
import { MAPS, LOBBY } from './maps.js';
import { SCHOOL } from './school.js';
const D = (x, z, axis, f, w = 1.6, h = 2.6) => ({ x, z, axis, f, w, h });
const W = (x, z, axis, f, w = 1.8) => ({ x, z, axis, f, w, y0: 0.9, h: 2.8, window: true });
const rng = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; };

// ---------------------------------------------------------------- mansion: seven big rooms on each of three floors, round an open hall
const FL = [
  [['ballroom', 'Ballroom', 'parquet', 'red'], ['dining', 'Dining Hall', 'wood', 'forest'], ['kitchen', 'Kitchen', 'marble', 'tilehalf'], ['hall', 'Grand Hall', 'marble', 'ivory'], ['foyer', 'Foyer', 'marble', 'ivory'], ['library', 'Library', 'wood', 'forest'], ['parlour', 'Parlour', 'carpet', 'red']],
  [['master', 'Master Bedroom', 'carpet', 'red'], ['music', 'Music Room', 'parquet', 'navy'], ['north', 'North Gallery', 'wood', 'ivory'], ['balcony', 'Balcony', 'wood', 'ivory'], ['upper', 'Upper Foyer', 'wood', 'ivory'], ['portraits', 'Portrait Gallery', 'parquet', 'red'], ['guest', 'Guest Suite', 'carpet', 'navy']],
  [['nursery', 'Nursery', 'carpet', 'navy'], ['study', 'Study', 'wood', 'forest'], ['trophy', 'Trophy Room', 'wood', 'red'], ['topring', 'Top Balcony', 'wood', 'ivory'], ['attic', 'Attic Store', 'wood', 'ivory'], ['observatory', 'Observatory', 'parquet', 'navy'], ['shrine', 'Shrine Room', 'wood', 'red']],
];
// The lists below were laid out round a 10 m hall. The middle is 12 m now: mx and mz slide everything outwards from it.
const mx = (x) => (x <= 11 ? x : x >= 17 ? x + 2 : x + 1), mz = (z) => (z <= 8 ? z : z >= 13 ? z + 2 : z + 1), r2 = (v) => Math.round(v * 100) / 100;
const GRID = [[0, 0, 9, 13], [0, 13, 9, 22], [9, 0, 21, 5], [9, 5, 21, 17], [9, 17, 21, 22], [21, 0, 30, 11], [21, 11, 30, 22]], VOID = [11.6, 7.6, 18.4, 14.4];
const F = (f, list) => list.map(([t, x, z, r = 0, o = {}]) => (o.at ? [t, x, z, r, { f }] : [t, r2(mx(x)), r2(mz(z)), r, { f, ...o }]));
const POSTS = [[11.3, 7.3], [18.7, 7.3], [11.3, 14.7], [18.7, 14.7]].map(([x, z]) => ['pillar', x, z, 0, { at: 1 }]);
export const MANSION = {
  id: 'mansion', name: 'MANSION', jp: '洋館', blurb: '3 floors, big open rooms', go: true, big: true, wings: [9, 21], H: 4, C: 3.7,
  rooms: FL.flatMap((l, f) => l.map(([id, name, floor, wall], i) => ({ id, name, r: GRID[i], f, floor, wall }))),
  openings: [0, 1, 2].flatMap((f) => [D(9, 8.5, 'z', f, 2.4, 2.9), D(4.5, 12, 'x', f, 2), D(9, 16.2, 'z', f), D(14, 15, 'x', f, 3.6, 2.9), D(14, 5, 'x', f, 2.4, 2.9), D(9, 3.2, 'z', f, 1.3), D(19, 3.6, 'z', f, 1.3), D(19, 8, 'z', f, 2), D(24.5, 10, 'x', f, 2), D(19, 12.5, 'z', f), D(19, 16.2, 'z', f),
    W(0, 3.4, 'z', f), W(0, 12.9 + (f === 2 ? 0.2 : 0), 'z', f, 1.2), W(2.2, 20, 'x', f, 1.8), W(28, 1.9, 'z', f, 1.4), W(28, 18.6, 'z', f, 1.4), W(20.6, 20, 'x', f), W(7.2, 0, 'x', f)].filter((o) => !(f === 1 && o.window && o.z === 20 && o.x < 9))).map((o) => ({ ...o, x: r2(mx(o.x)), z: r2(mz(o.z)) })),
  stairs: [{ x0: 11.6, x1: 17.6, z0: 20.5, z1: 21.9, steps: 20, f: 0, wall: 's' }, { x0: 22.6, x1: 28.6, z0: 0.1, z1: 1.5, steps: 20, f: 0, wall: 'n' }, { x0: 11.6, x1: 17.6, z0: 0.1, z1: 1.5, steps: 20, f: 1, wall: 'n' }, { x0: 1.5, x1: 7.5, z0: 20.5, z1: 21.9, steps: 20, f: 1, wall: 's' }],
  voids: [{ f: 1, r: VOID }, { f: 2, r: VOID }],
  props: [
    ...F(0, [['goldbath', 14, 10], ...POSTS, ['plant', 9.5, 14.5], ['plant', 18.5, 14.5], ['plant', 9.5, 5.5], ['plant', 18.5, 5.5],
      ['piano', 4.5, 0.4], ['pillar', 2.3, 2.6], ['pillar', 6.8, 3.2], ['pillar', 2.3, 9.6], ['pillar', 6.8, 9.6], ['fireplace', 0.31, 6.2, 1], ['sofa', 3.5, 6.2, 3], ['rug', 5.2, 6.4, 1], ['tallcase', 1.7, 11.72, 2], ['tallcase', 7.2, 11.72, 2], ['armor', 8.6, 10.7, 3], ['armor', 8.6, 6.4, 3],
      ['longtable', 4.5, 16], ...[3, 4, 5, 6].flatMap((x) => [['chair', x, 15.0], ['chair', x, 17.0, 2]]), ['tallcase', 0.27, 16.2, 1], ['byobu', 5.6, 19.75, 2], ['barrel', 8.5, 19.5, 2], ['barrel', 7.8, 19.55, 2], ['plant', 8.5, 12.5],
      ['sinkcab', 11.4, 0.37], ['stove', 12.7, 0.37], ['sinkcab', 16.4, 0.37], ['fridge', 18.6, 1.3, 3], ['table', 14, 2.5], ['barrel', 9.45, 0.45], ['shelf', 13.8, 0.27],
      ['rug', 14, 16.7], ['getabako', 17.7, 15.28], ['bookcase', 10.6, 15.25], ['umbrella', 9.35, 15.3], ['frontdoor', 17.9, 19.93, 2],
      ['tallcase', 22.2, 4.0], ['tallcase', 24.3, 4.0], ['tallcase', 22.2, 4.44, 2], ['tallcase', 24.3, 4.44, 2], ['tallcase', 22.2, 7.0], ['tallcase', 24.3, 7.0], ['tallcase', 22.2, 7.44, 2], ['tallcase', 24.3, 7.44, 2], ['tallcase', 27.72, 4.2, 3], ['tallcase', 27.72, 6.5, 3], ['tallcase', 20.9, 9.72, 2], ['chest', 27.6, 8.6, 3],
      ['fireplace', 27.69, 15, 3], ['sofa', 24.9, 15, 1], ['rug', 26.3, 15, 1], ['piano', 22.6, 19.6, 2], ['byobu', 21.2, 13.1], ['table', 22.2, 16.6], ['wardrobe', 26.8, 10.37], ['bookcase', 25.4, 19.76, 2], ['plant', 19.5, 19.5]]),
    ...F(1, [...POSTS, ['plant', 9.5, 14.5], ['plant', 18.5, 5.5], ['armor', 9.4, 12.6, 1], ['armor', 18.55, 10.3, 3],
      ['bed', 1.1, 5.4, 1], ['bed', 1.1, 7.0, 1], ['wardrobe', 3.0, 0.37], ['wardrobe', 4.6, 0.37], ['tansu', 8.7, 5.8, 3], ['sofa', 4.6, 5.6], ['rug', 4.6, 7.0], ['byobu', 4.8, 9.4], ['chest', 0.36, 9.8, 1], ['pillar', 7.0, 3.4], ['tallcase', 1.6, 11.72, 2], ['desk', 7.4, 11.64, 2],
      ['piano', 1.7, 12.4], ['piano', 0.42, 15.4, 1], ...[3, 4.2, 5.4].flatMap((x) => [['chair', x, 14.6, 2], ['chair', x, 15.8, 2]]), ['rack', 7.0, 12.35], ['tallcase', 8.72, 18.7, 3, {}], ['byobu', 6.8, 16.9],
      ['armor', 18.0, 0.42], ['chest', 9.9, 4.65, 2], ['bookcase', 17.5, 4.77, 2],
      ['tansu', 10.4, 15.29], ['chest', 17.8, 15.34], ['plant', 18.6, 19.5],
      ['sofa', 23.6, 5.0, 2], ['sofa', 23.6, 5.95], ['armor', 27.6, 3.6, 3], ['armor', 27.6, 5.9, 3], ['armor', 27.6, 8.2, 3], ['byobu', 21.0, 9.7, 2], ['pillar', 21.2, 5.4], ['pillar', 26.0, 5.4],
      ['bed', 26.9, 12.6, 3], ['bed', 26.9, 14.4, 3], ['wardrobe', 27.64, 16.6, 3], ['oshiire', 22.9, 19.54, 2], ['desk', 25.2, 19.64, 2], ['table', 22, 14.5], ['byobu', 24.0, 16.9], ['tallcase', 21.4, 10.28]]),
    ...F(2, [...POSTS, ['chandelier', 14, 10, 0, { y: 8.7 }], ['plant', 18.5, 14.5], ['plant', 9.5, 5.5],
      ['bed', 1.6, 1.12], ['bed', 3.2, 1.12], ['bed', 4.8, 1.12], ['kotatsu', 4.5, 5.6], ['rug', 4.5, 8.2], ['chest', 0.36, 6.0, 1], ['boxes', 0.5, 8.0, 1], ['hamper', 8.6, 5.6, 3], ['tansu', 0.3, 10.4, 1], ['tallcase', 7.4, 11.72, 2], ['pillar', 7.0, 3.4],
      ['tallcase', 0.27, 15.8, 1], ['desk', 4.0, 15.4], ['chair', 4.1, 16.1, 2], ['tallcase', 1.7, 12.28], ['tallcase', 7.2, 12.28], ['sofa', 6.8, 15.8, 3],
      ['armor', 9.55, 0.45], ['chest', 10.6, 4.65, 2], ['tansu', 17.6, 4.71, 2], ['armor', 18.55, 2.0, 3, {}],
      ['shelf', 10.6, 15.27], ['shelf', 17.6, 15.27], ['barrel', 11.2, 19.6, 2], ['barrel', 12.0, 19.6, 2], ['boxes', 14.0, 19.6, 2], ['boxes', 16.2, 19.6, 2], ['wardrobe', 18.0, 19.62, 2], ['boxes', 12.4, 17.4], ['washer', 9.36, 18.9, 1],
      ['table', 23.4, 5.2], ['tallcase', 27.72, 4.2, 3], ['tallcase', 27.72, 6.5, 3], ['sofa', 23.4, 0.6], ['pillar', 21.4, 3.2], ['pillar', 25.8, 3.2], ['pillar', 21.4, 7.4], ['pillar', 25.8, 7.4], ['chest', 20.6, 9.66, 2],
      ['altar', 23.6, 19.7, 2], ['zabuton', 23.6, 18.4, 2], ['zabuton', 22.6, 17.4, 2], ['zabuton', 24.6, 17.4, 2], ['byobu', 21.2, 14.4], ['byobu', 26.2, 14.4], ['pillar', 21.4, 17.2], ['pillar', 26.2, 17.2], ['armor', 27.6, 12.4, 3], ['ishidoro', 25.2, 19.5], ['ishidoro', 22.0, 19.5]]),
  ],
  basin: { x: 15, z: 11, y: 0.4, gold: true }, spawn: { x: 15, z: 14.9, yaw: 0 },
};

// ---------------------------------------------------------------- graveyard
const S = 46, MID = S / 2;
const RUINS = [[7, 7, 4.5, 4, 's'], [15.5, 6, 3.6, 3.6, 's'], [31, 6.5, 5, 4, 's'], [39.5, 8, 4, 4.6, 'w'], [6.2, 16.5, 4, 4.6, 'e'], [14.5, 14.6, 3.6, 3.2, 'e'], [32.4, 15, 4, 3.6, 'w'], [40.4, 19, 3.8, 4.4, 'w'], [5.8, 28.4, 3.8, 4, 'e'], [13.4, 31, 4.4, 3.8, 'n'], [31.6, 31.4, 4, 4.2, 'n'], [40, 30, 4.4, 3.8, 'w'], [8.2, 39.4, 4.6, 4, 'n'], [17, 39.6, 3.6, 3.8, 'n'], [30.4, 40, 4.6, 3.8, 'n'], [39.4, 39.4, 4, 4, 'n']].map(([x, z, w, d, door], i) => ({ x, z, w, d, door, h: 2.1 + (i % 3) * 0.25 }));
function graveProps() {
  const r = rng(4242), out = [['fountain', MID, MID, 0], ['torii', MID, 41.5, 0], ['torii', MID, 4.5, 0]], used = [[MID, MID, 4.2], [MID, 41.5, 2.2], [MID, 4.5, 2.2]];
  const free = (x, z, q) => x > 1.4 && z > 1.4 && x < S - 1.4 && z < S - 1.4 && !(Math.abs(x - MID) < 1.7 + q) && !(Math.abs(z - MID) < 1.7 + q) && RUINS.every((b) => Math.abs(x - b.x) > b.w / 2 + q + 0.75 || Math.abs(z - b.z) > b.d / 2 + q + 0.75) && used.every((u) => Math.hypot(u[0] - x, u[1] - z) > u[2] + q);
  const put = (t, x, z, q, k = 0) => { if (!free(x, z, q)) return false; out.push([t, Math.round(x * 100) / 100, Math.round(z * 100) / 100, k]); used.push([x, z, q]); return true; };
  for (const [x, z] of [[MID - 2.4, 12], [MID + 2.4, 12], [MID - 2.4, 34], [MID + 2.4, 34], [12, MID - 2.4], [12, MID + 2.4], [34, MID - 2.4], [34, MID + 2.4]]) { out.push(['ishidoro', x, z, 0]); used.push([x, z, 0.6]); }
  for (let i = 0, n = 0; i < 400 && n < 13; i++) if (put('deadtree', 2.5 + r() * (S - 5), 2.5 + r() * (S - 5), 1.7, Math.floor(r() * 4))) n++;
  // little plots of little graves
  for (let i = 0, n = 0; i < 300 && n < 15; i++) { const x = 3 + r() * (S - 6), z = 3 + r() * (S - 6), k = r() < 0.5 ? 0 : 2; if (!put(['gravebig', 'jizo', 'grave'][Math.floor(r() * 3)], x, z, 0.62, k)) continue; n++; const m = 2 + Math.floor(r() * 4); for (let j = 0; j < m; j++) put(['grave', 'slab', 'grave', 'jizo'][Math.floor(r() * 4)], x + ((j % 3) + 1) * 1.15 * (j > 2 ? -1 : 1), z + (j % 2) * 1.2, 0.36, k); }
  return out;
}
export const GRAVEYARD = {
  id: 'graveyard', name: 'GRAVEYARD', jp: '墓地', blurb: 'Outside, foggy, broken buildings', go: true, big: true, outdoor: true,
  rooms: [{ id: 'yard', name: 'Graveyard', r: [0, 0, S, S], floor: 'ground', wall: 'none' }], openings: [], ruins: RUINS, props: graveProps(),
  basin: { x: MID, z: MID, y: 0.4, stone: true }, spawn: { x: MID, z: MID + 4, yaw: 0 },
};

// ---------------------------------------------------------------- the Be The Oni lobby
export const ONI_LOBBY = {
  id: 'onilobby', name: 'Apartment 404',
  rooms: [{ id: 'main', name: 'Main Room', r: [0, 0, 6.4, 5.6], floor: 'tatami', wall: 'oxblood' }, { id: 'vote', name: 'Voting Hall', r: [6.4, -2, 18, 8.4], floor: 'wood', wall: 'oxblood' }, { id: 'onis', name: 'Oni Room', r: [18, -2, 30.4, 8.4], floor: 'wood', wall: 'oxblood' }],
  openings: [{ x: 6.4, z: 3.8, axis: 'z', f: 0, w: 1.7, h: 2.02, noren: 8 }, { x: 1.0, z: 0, axis: 'x', f: 0, w: 1.1, y0: 0.85, h: 2.0, window: true }, { x: 5.4, z: 0, axis: 'x', f: 0, w: 1.1, y0: 0.85, h: 2.0, window: true }, { x: 18, z: 3.6, axis: 'z', f: 0, w: 2.0, h: 2.1, noren: 4 }, { x: 30.4, z: 3.2, axis: 'z', f: 0, w: 2.6, y0: 0.85, h: 2.0, window: true }, { x: 21.2, z: 8.4, axis: 'x', f: 0, w: 2.2, y0: 0.85, h: 2.0, window: true }, { x: 27.2, z: 8.4, axis: 'x', f: 0, w: 2.2, y0: 0.85, h: 2.0, window: true }, { x: 9.6, z: 8.4, axis: 'x', f: 0, w: 2.2, y0: 0.85, h: 2.0, window: true }, { x: 14.8, z: 8.4, axis: 'x', f: 0, w: 2.2, y0: 0.85, h: 2.0, window: true }],
  props: [
    ['tvtable', 3.2, 0.42, 0], ['bigtv', 3.2, 0.42, 0], ['chabudai', 3.2, 2.7, 0], ['zabuton', 2.35, 2.75, 1], ['zabuton', 4.05, 2.7, 3], ['armor', 0.6, 0.65, 0], ['altar', 5.8, 0.3, 0, { skip: 1 }], ['altar', 3.2, 5.32, 2], ['tansu', 1.4, 5.32, 2], ['byobu', 5.2, 5.4, 2], ['lamp', 3.2, 2.8, 0], ['calendar', 6.33, 1.9, 3], ['papers', 1.1, 3.5, 1], ['papers', 4.9, 3.9, 0], ['plant', 6.05, 0.35, 0], ['clock', 0.07, 2.2, 1], ['bookcase', 0.24, 3.6, 1],
    ...[8.35, 10.75, 13.15, 15.55].map((x) => ['tvbench', x, -1.58, 0]), ...[9.2, 12.2, 15.2].flatMap((x) => [['remotestand', x - 0.5, 1.35, 0], ['remotestand', x + 0.5, 1.35, 0]]),
    ...[9.2, 12.2, 15.2].flatMap((x) => [['zabuton', x, 2.6, 2], ['zabuton', x + 1.1, 3.1, 2]]), ['beam', 10.7, 5.0, 0], ['beam', 13.7, 5.0, 0], ['armor', 6.84, -1.6, 0], ['armor', 17.4, -1.6, 0], ['sofa', 12.2, 7.7, 2], ['sofa', 17.3, 6.6, 3], ['altar', 6.72, 6.6, 1], ['byobu', 12.2, 6.2, 0, { skip: 1 }], ['plant', 17.5, 8.0, 0], ['plant', 6.8, 8.0, 0], ['lamp', 9.2, 2.2, 0], ['lamp', 12.2, 2.2, 0], ['lamp', 15.2, 2.2, 0], ['lamp', 12.2, 6.2, 0], ['papers', 8.0, 5.2, 0], ['papers', 16.0, 4.9, 1], ['chest', 17.62, 0.6, 3], ['poster', 6.47, 1.2, 1, { v: 1 }],
    ...[19.45, 21.8, 24.2, 26.6, 28.95].map((x) => ['tvbench', x, -1.58, 0]), ...[20.2, 24.2, 28.2].map((x) => ['remotestand', x, 1.2, 0]), ['onicircle', 24.2, 5.2, 0], ['lamp', 20.2, 2.2, 0], ['lamp', 24.2, 2.2, 0], ['lamp', 28.2, 2.2, 0], ['armor', 18.6, 7.6, 1], ['armor', 29.8, 7.6, 3], ['altar', 24.2, 8.1, 2], ['chest', 18.4, 6.2, 1], ['plant', 30.0, 0.2, 0], ['papers', 21.6, 3.6, 0], ['papers', 26.8, 3.2, 1],
  ],
  spawn: { x: 3.2, z: 4.1, yaw: 0 }, noHide: true, queues: [],
  // where the voting TVs stand: two for a pair of choices, three for the maps of Ritual n' Seek
  vote: { z: -1.24, y: 0.42, two: [10.4, 14.0], three: [9.2, 12.2, 15.2] },
  // the TVs of the Oni room, and where the one you picked stands
  onis: { z: -1.24, y: 0.42, x: [18.95, 20.45, 21.95, 23.45, 24.95, 26.45, 27.95, 29.45], stage: [24.2, 5.2] },
};
export const GO_LIST = [MANSION, GRAVEYARD, SCHOOL];
export const ALL_MAPS = { ...MAPS, mansion: MANSION, graveyard: GRAVEYARD, school: SCHOOL };
export const PLACES = { ...ALL_MAPS, lobby: LOBBY, onilobby: ONI_LOBBY };
export const lobbyOf = (mode) => (mode === 'oni' ? ONI_LOBBY : LOBBY);
export const GAMES = {
  ritual: { id: 'ritual', name: "RITUAL N' SEEK", rules: ['DO THE RITUAL. ONE PLUSH PULLS', 'ITS OWNER IN: THAT IS THE ONI.', 'HIDE FOR 2:30.'], maps: ['apartment', 'home', 'house'] },
  goseek: { id: 'goseek', name: "RITUAL N' GO SEEK", rules: ['NO HIDING PLACES. RUN AND CLIMB', 'FROM A GIANT ONI FOR 3:30.', '7.5 SECOND HEAD START.'], maps: ['mansion', 'graveyard', 'school'] },
};
