// High School: two floors round a big courtyard. Classrooms on the left, the gym and the lunch room on the right.
const D = (x, z, axis, f, w = 1.6, h = 2.3) => ({ x, z, axis, f, w, h });
const W = (x, z, axis, f, w = 2.2, y0 = 0.9, h = 2.4) => ({ x, z, axis, f, w, y0, h, window: true });
const F = (f, list) => list.map(([t, x, z, r = 0, o = {}]) => [t, x, z, r, { f, ...o }]);
/** rows of desks facing -z, with an aisle to the door */
const desks = (x0, z0, nx, nz, k = 0) => Array.from({ length: nx * nz }, (_, i) => [x0 + (i % nx) * 1.75, z0 + Math.floor(i / nx) * 1.75, i]).filter(([, , i]) => (i * 7 + k) % 11 !== 3).map(([x, z, i]) => ['sdesk', Math.round((x + ((i * 13 + k) % 5) * 0.03) * 100) / 100, Math.round((z + ((i * 5 + k) % 4) * 0.04) * 100) / 100, 0]);
const wing = (f, a, b, c) => [{ id: a[0], name: a[1], r: [0, 0, 8.5, 11], f, floor: a[2] || 'schoolwood', wall: 'school' }, { id: b[0], name: b[1], r: [0, 11, 8.5, 21.5], f, floor: b[2] || 'schoolwood', wall: 'school' }, { id: c[0], name: c[1], r: [0, 21.5, 8.5, 32], f, floor: c[2] || 'schoolwood', wall: 'school' }];
const hall = (id, name, r, f) => ({ id: id + f, name, r, f, floor: 'lino', wall: 'school' });
const both = (f) => [
  ...[2, 9, 12.6, 20, 23.2, 30.4].map((z) => D(8.5, z, 'z', f, 1.5)), D(11.5, 9.5, 'z', f, 2.6, 2.7), D(11.5, 3, 'z', f, 1.5), D(11.5, 28.3, 'z', f, 2.4, 2.7), D(21.5, 4, 'z', f, 1.5), D(13.2, 8, 'x', f, 1.5), D(20, 8, 'x', f, 1.5), D(22.9, 8, 'x', f, 1.5),
  D(31.5, 9.5, 'z', f, 2.6, 2.7), D(31.5, 4, 'z', f, 1.5), D(31.5, 28.3, 'z', f, 2.4, 2.7), D(34.5, 22, 'z', f, 1.8), D(34.5, 29, 'z', f, 1.8),
  ...[3.2, 7.4, 14.2, 18.4, 25, 29].map((z) => W(0, z, 'z', f, 2.6)), ...[14.5, 18.5, 24.5, 28.5].map((x) => W(x, 0, 'x', f, 2.4)), ...[22, 26].map((z) => W(48.5, z, 'z', f, 2.6)), W(37.4, 32, 'x', f, 2.4),
  // the windows that look out on the courtyard
  ...[13, 15.3, 21.7, 24].flatMap((z) => [W(11.5, z, 'z', f, 1.9), W(31.5, z, 'z', f, 1.9)]), ...[13.6, 16.4, 26.6, 29.4].map((x) => W(x, 11, 'x', f, 2.3)), ...[13.6, 16.8, 26.2, 29.4].map((x) => W(x, 26, 'x', f, 2.3)),
];
const lights = [[4.2, 5.5], [4.2, 16], [4.2, 27], [10, 4], [10, 14], [10, 24], [16.5, 4], [26.5, 4], [16.5, 9.5], [21.5, 29], [33, 5], [33, 15], [33, 25], [41.5, 25.5]];
export const SCHOOL = {
  id: 'school', name: 'HIGH SCHOOL', jp: '高校', blurb: '2 floors, courtyard, gym, lunch room', go: true, big: true, school: true, wings: [11.5, 31.5], H: 3.4, C: 3.1, sky: [11.5, 11, 31.5, 26],
  rooms: [
    ...wing(0, ['c1a', 'Class 1-A'], ['c1b', 'Class 1-B'], ['staff', 'Staff Room']), hall('west', 'West Corridor', [8.5, 0, 11.5, 32], 0), { id: 'lab', name: 'Science Lab', r: [11.5, 0, 21.5, 8], f: 0, floor: 'lino', wall: 'school' }, { id: 'art', name: 'Art Room', r: [21.5, 0, 31.5, 8], f: 0, floor: 'schoolwood', wall: 'school' }, hall('north', 'North Corridor', [11.5, 8, 31.5, 11], 0),
    { id: 'court', name: 'Courtyard', r: [11.5, 11, 31.5, 26], f: 0, floor: 'grass', wall: 'facade', open: true }, { id: 'entrance', name: 'Entrance Hall', r: [11.5, 26, 31.5, 32], f: 0, floor: 'tile', wall: 'school' }, hall('east', 'East Corridor', [31.5, 0, 34.5, 32], 0), { id: 'gym', name: 'Gym', r: [34.5, 0, 48.5, 19], f: 0, floor: 'gym', wall: 'gym', tall: true }, { id: 'lunch', name: 'Lunch Room', r: [34.5, 19, 48.5, 32], f: 0, floor: 'lino', wall: 'school' },
    ...wing(1, ['c2a', 'Class 2-A'], ['c2b', 'Class 2-B'], ['music', 'Music Room', 'carpet']), hall('west', 'Upper West Corridor', [8.5, 0, 11.5, 32], 1), { id: 'library', name: 'Library', r: [11.5, 0, 21.5, 8], f: 1, floor: 'carpet', wall: 'school' }, { id: 'pcroom', name: 'Computer Room', r: [21.5, 0, 31.5, 8], f: 1, floor: 'carpet', wall: 'school' }, hall('north', 'Upper North Corridor', [11.5, 8, 31.5, 11], 1),
    { id: 'council', name: 'Student Council', r: [11.5, 26, 31.5, 32], f: 1, floor: 'schoolwood', wall: 'school' }, hall('east', 'Upper East Corridor', [31.5, 0, 34.5, 32], 1), { id: 'gymair', name: 'Gym Gallery', r: [34.5, 0, 48.5, 19], f: 1, floor: 'gym', wall: 'gym', air: true }, { id: 'dojo', name: 'Kendo Hall', r: [34.5, 19, 48.5, 32], f: 1, floor: 'gym', wall: 'school' },
  ],
  openings: [
    ...both(0), D(11.5, 18.5, 'z', 0, 2.2, 2.5), D(31.5, 18.5, 'z', 0, 2.2, 2.5), D(21.5, 11, 'x', 0, 2.8, 2.6), D(21.5, 26, 'x', 0, 3.6, 2.7), D(34.5, 6.2, 'z', 0, 2.2, 2.6), D(34.5, 14.5, 'z', 0, 2.2, 2.6), D(44, 19, 'x', 0, 2, 2.4), W(24.6, 32, 'x', 0, 2.4), W(28.6, 32, 'x', 0, 2.4),
    ...both(1), W(11.5, 18.5, 'z', 1, 1.9), W(31.5, 18.5, 'z', 1, 1.9), W(21.5, 11, 'x', 1, 2.3), W(21.5, 26, 'x', 1, 2.3), D(34.5, 10, 'z', 1, 1.6), W(34.5, 4, 'z', 1, 2.2, 1), W(34.5, 15.6, 'z', 1, 2.2, 1), ...[4, 9.5, 15].map((z) => W(48.5, z, 'z', 1, 2.8, 0.7)), W(21.5, 32, 'x', 1, 2.4), W(26, 32, 'x', 1, 2.4),
  ],
  stairs: [{ x0: 12.6, x1: 18.6, z0: 30.5, z1: 31.9, steps: 18, f: 0, wall: 's' }, { x0: 24.6, x1: 30.6, z0: 8.1, z1: 9.5, steps: 18, f: 0, wall: 'n' }, { x0: 41.4, x1: 47.4, z0: 30.5, z1: 31.9, steps: 18, f: 0, wall: 's' }],
  props: [
    ['pond', 21.5, 18.5], ['sakura', 14.2, 13.6], ['sakura', 28.9, 23.5, 2], ['sakura', 28.6, 13.8, 1], ['bench', 14.4, 24.9, 2], ['bench', 26.4, 12.0], ['ishidoro', 17.2, 24.2], ['ishidoro', 25.8, 24.2], ['ishidoro', 17.2, 12.9], ['ishidoro', 25.0, 12.9],
    ...F(0, [
      ['blackboard', 4.2, 0.06], ['lectern', 4.2, 1.3], ...desks(1.2, 3.1, 4, 4), ['locker', 0.6, 10.7, 2], ['locker', 1.12, 10.7, 2], ['notice', 5, 10.93, 2], ['clock', 7.4, 0.06],
      ['blackboard', 4.2, 11.06], ['lectern', 4.2, 12.3], ...desks(1.2, 14.0, 4, 4, 5), ['locker', 0.6, 21.2, 2], ['anatomy', 7.6, 21.1, 2], ['notice', 4.4, 21.43, 2], ['clock', 7.4, 11.06],
      ...[[2, 24.4], [3.5, 24.4], [5, 24.4], [2, 27], [3.5, 27], [5, 27], [2, 29.6], [3.5, 29.6], [5, 29.6]].map(([x, z], i) => ['desk', x, z, i % 2 ? 2 : 0]), ['shelf', 1.4, 21.8], ['shelf', 2.5, 21.8], ['sofa', 6.4, 31.4, 2], ['fridge', 4.6, 31.6, 2], ['plant', 0.4, 31.6],
      ['washsink', 8.8, 5.6, 1], ['washsink', 8.8, 16.4, 1], ['notice', 11.44, 6, 3], ['notice', 8.56, 26.6, 1], ['extinguisher', 8.75, 10.6], ['exitsign', 10, 0.06], ['exitsign', 11.44, 18.5, 3, { up: 0.35 }],
      ['labbench', 14.6, 2.9], ['labbench', 18.4, 2.9], ['labbench', 14.6, 5.4], ['labbench', 18.4, 5.4], ['blackboard', 16.4, 0.06, 0, { short: 1 }], ['anatomy', 12.0, 0.5], ['anatomy', 21.0, 0.5], ['tallcase', 16.6, 7.72, 2], ['tallcase', 12.0, 6.4, 1, { skip: 1 }],
      ['easel', 24, 2.4], ['easel', 25.6, 3.2, 3], ['easel', 27.4, 2.6, 1], ['easel', 28.8, 4.0, 2], ['easel', 25.0, 5.2], ['table', 26.8, 5.6], ['shelf', 29.6, 7.74, 2], ['shelf', 28.4, 7.74, 2], ['armor', 22.1, 0.5], ['stool', 25.0, 4.3], ['stool', 27.2, 3.5],
      ['notice', 17.0, 8.06], ['notice', 14.8, 10.94, 2, { skip: 1 }], ['extinguisher', 21.6, 8.25], ['exitsign', 21.5, 10.94, 2, { up: 0.45 }], ['locker', 18.4, 8.3],
      ['shoelocker', 22.6, 28.2, 1], ['shoelocker', 24.4, 28.2, 1], ['shoelocker', 26.2, 28.2, 1], ['shoelocker', 28.0, 28.2, 1], ['schooldoor', 21.5, 31.94, 2], ['umbrella', 19.4, 31.6], ['umbrella', 23.2, 31.6], ['exitsign', 21.5, 31.94, 2, { up: 0.5 }], ['getabako', 13.0, 26.25], ['plant', 19.4, 26.4], ['notice', 11.56, 26.4, 1, { skip: 1 }], ['tallcase', 14.6, 30.0, 2, { skip: 1 }],
      ['washsink', 34.2, 18.4, 3], ['notice', 31.56, 6.6, 1], ['notice', 34.44, 25.4, 3], ['vending', 34.1, 10.4, 3], ['vending', 34.1, 11.5, 3], ['extinguisher', 34.25, 20.4], ['exitsign', 33, 0.06], ['exitsign', 33, 31.94, 2],
      ['stage', 41.5, 1.75], ['gymlines', 41.5, 11.2], ['hoop', 41.5, 3.6, 0, { hang: 1 }], ['hoop', 41.5, 18.9, 2], ['gallery', 35.2, 11.4], ['gallery', 47.8, 11.4, 2], ['vault', 46.4, 5.0], ['vault', 45.0, 5.0], ['mats', 37.2, 18.2], ['mats', 39.6, 18.3], ['ballcart', 36.2, 9.0, 1], ['bench', 47.0, 9.5, 3], ['bench', 47.0, 13.5, 3], ['exitsign', 34.56, 6.2, 1, { up: 0.45 }], ['exitsign', 34.56, 14.5, 1, { up: 0.45 }],
      ['serving', 38.6, 19.95], ['fridge', 35.0, 19.5], ['stove', 41.6, 19.4], ...[[37.6, 23], [41.5, 23], [45.4, 23], [37.6, 25.6], [41.5, 25.6], [45.4, 25.6], [37.6, 28.2], [41.5, 28.2], [45.4, 28.2]].map(([x, z]) => ['cafetable', x, z]), ['vending', 48.05, 29.2, 3, { skip: 1 }], ['vending', 48.05, 19.8, 3], ['notice', 47.2, 19.06], ['plant', 35.0, 31.5], ['exitsign', 34.56, 29, 1],
    ]),
    ...F(1, [
      ['blackboard', 4.2, 0.06], ['lectern', 4.2, 1.3], ...desks(1.2, 3.1, 4, 4, 2), ['locker', 0.6, 10.7, 2], ['locker', 1.12, 10.7, 2], ['notice', 5, 10.93, 2], ['clock', 7.4, 0.06],
      ['blackboard', 4.2, 11.06], ['lectern', 4.2, 12.3], ...desks(1.2, 14.0, 4, 4, 8), ['locker', 0.6, 21.2, 2], ['locker', 6.4, 21.2, 2], ['notice', 4.4, 21.43, 2], ['clock', 7.4, 11.06],
      ['piano', 2.4, 21.95], ['blackboard', 5.4, 21.56, 0, { short: 1 }], ...[1.6, 2.9, 4.2, 5.5].flatMap((x) => [['chair', x, 26, 2], ['chair', x, 27.4, 2], ['chair', x, 28.8, 2]]), ['shelf', 1.4, 31.72, 2], ['shelf', 2.6, 31.72, 2], ['byobu', 5.4, 31.6, 2],
      ['washsink', 8.8, 5.6, 1], ['washsink', 8.8, 16.4, 1], ['notice', 11.44, 6, 3], ['extinguisher', 8.75, 10.6], ['exitsign', 11.44, 28.3, 3, { up: 0.55 }], ['exitsign', 10, 0.06],
      ['tallcase', 13.6, 2.2], ['tallcase', 13.6, 2.64, 2], ['tallcase', 13.6, 5.0], ['tallcase', 13.6, 5.44, 2], ['tallcase', 19.4, 5.0], ['tallcase', 19.4, 5.44, 2], ['tallcase', 16.6, 7.72, 2], ['table', 18.6, 2.0], ['chair', 18.2, 2.9, 2], ['chair', 19.0, 2.9, 2], ['chair', 18.6, 1.1], ['tallcase', 16.5, 0.28],
      ...[24, 26, 28].flatMap((x) => [['pcdesk', x, 2.0], ['pcdesk', x, 3.9], ['pcdesk', x, 5.8]]), ['blackboard', 26.5, 0.06, 0, { short: 1, skip: 1 }], ['locker', 22.0, 7.7, 2], ['shelf', 29.6, 7.74, 2],
      ['notice', 17.0, 8.06], ['extinguisher', 21.6, 8.25], ['exitsign', 23.2, 8.06, 0, { up: 0.3 }], ['bench', 19.0, 10.7, 2, { skip: 1 }],
      ['longtable', 23.4, 29.0], ...[22, 23, 24, 25].flatMap((x) => [['chair', x, 28.0], ['chair', x, 30.0, 2]]), ['blackboard', 31.44, 30.6, 3, { short: 1, skip: 1 }], ['sofa', 14.4, 26.6], ['shelf', 19.6, 26.3, 0, { skip: 1 }], ['tallcase', 29.4, 31.72, 2], ['tvstand', 21.6, 31.7, 2], ['plant', 30.9, 31.4], ['boxes', 30.9, 26.7],
      ['washsink', 34.2, 18.4, 3], ['notice', 31.56, 6.6, 1], ['notice', 34.44, 25.4, 3], ['extinguisher', 34.25, 20.4], ['exitsign', 33, 0.06], ['exitsign', 34.44, 10, 3, { up: 0.3 }], ['vending', 34.1, 7.6, 3],
      ['armor', 36, 19.5], ['armor', 38, 19.5], ['armor', 40, 19.5], ['altar', 44.4, 19.35], ['zabuton', 42, 22.4], ['zabuton', 44.4, 22.4], ['zabuton', 46.8, 22.4], ['mats', 37.0, 31.2], ['rack', 47.9, 24.4, 3], ['bench', 47.9, 28.0, 3], ['locker', 39.2, 31.7, 2], ['locker', 39.72, 31.7, 2],
    ]),
    ...[0, 1].flatMap((f) => F(f, lights.map(([x, z]) => ['tubelight', x, z, 0]))),
  ],
  basin: { x: 21.5, z: 18.5, y: 0.4, stone: true }, spawn: { x: 21.5, z: 22.8, yaw: 0 },
};
