// Floor plans. rooms: [x0,z0,x1,z1], f = floor. doors: centre point on a wall line. axis 'x' = wall runs along x.
// props: [type, x, z, quarterTurns, options]
const D = (x, z, axis, f = 0, o = {}) => ({ x, z, axis, f, w: 0.95, h: 2.02, ...o });
const W = (x, z, axis, f = 0, o = {}) => ({ x, z, axis, f, w: 1.5, y0: 0.85, h: 2.0, window: true, ...o });
export const FLOOR_H = 2.75, CEIL = 2.45, WALL_T = 0.1;

export const MAPS = {
  apartment: {
    id: 'apartment', name: 'SMALL APARTMENT', jp: '四畳半', blurb: '1 floor · 16 hiding spots', spots: 16,
    rooms: [
      { id: 'living', name: 'Living Room', r: [0, 0, 4.2, 4], floor: 'wood', wall: 'cream' },
      { id: 'kitchen', name: 'Kitchen', r: [4.2, 0, 7.4, 4], floor: 'lino', wall: 'tilehalf' },
      { id: 'hall', name: 'Hallway', r: [0, 4, 7.4, 5.4], floor: 'wood', wall: 'cream' },
      { id: 'bedroom', name: 'Bedroom', r: [0, 5.4, 4, 9], floor: 'tatami', wall: 'sand' },
      { id: 'bath', name: 'Bathroom', r: [4, 5.4, 7.4, 9], floor: 'tile', wall: 'tile' },
    ],
    openings: [D(1.2, 4, 'x'), D(4.2, 3.2, 'z'), D(5.6, 4, 'x'), D(2.9, 5.4, 'x'), D(5.7, 5.4, 'x'), W(1.2, 0, 'x'), W(5.4, 0, 'x', 0, { y0: 1.15, w: 1.2 }), W(1.9, 9, 'x', 0, { y0: 1.0, w: 1.2 })],
    props: [
      ['curtain', 1.2, 0.07, 0], ['tvstand', 3.35, 0.3, 0], ['sofa', 0.78, 1.95, 1], ['kotatsu', 2.55, 1.95, 0], ['bookcase', 2.9, 3.76, 2],
      ['sinkcab', 5.45, 0.37, 0], ['fridge', 7.01, 1.35, 3], ['table', 5.7, 2.15, 0], ['washer', 7.03, 3.35, 3],
      ['getabako', 6.72, 4.26, 0], ['linen', 0.3, 4.7, 1],
      ['oshiire', 0.47, 6.55, 1], ['bed', 3.42, 7.92, 2], ['desk', 1.9, 8.63, 2], ['futon', 0.42, 8.4, 1], ['tansu', 1.6, 5.7, 0],
      ['bath', 5.7, 8.36, 2], ['counter', 4.32, 6.95, 1], ['stove', 6.7, 0.37, 0], ['frontdoor', 7.33, 4.75, 3], ['stool', 7.0, 6.4, 3], ['bucket', 7.05, 6.95, 0],
      ['aircon', 3.2, 0.06, 0], ['clock', 4.13, 1.6, 3], ['calendar', 4.27, 1.4, 1], ['poster', 0.06, 0.6, 1, { v: 1 }], ['mags', 2.5, 3.0, 0], ['papers', 3.0, 4.9, 1], ['chair', 5.35, 2.95, 2],
      ['lamp', 2.1, 2, 0], ['lamp', 5.8, 2, 0, { v: 1 }], ['lamp', 2, 7.2, 0], ['plant', 3.95, 0.75, 0], ['umbrella', 7.1, 5.2, 0], ['poster', 3.94, 6.6, 3, { v: 2 }],
    ],
    bath: { x: 5.7, z: 8.36, r: 2 }, counter: { x: 4.32, z: 6.95, r: 1 }, bathRoom: 'bath',
    spawn: { x: 3.7, z: 4.75, yaw: -Math.PI / 2 },
  },
  home: {
    id: 'home', name: 'MEDIUM HOME', jp: '平屋', blurb: '1 floor · 24 hiding spots', spots: 24,
    rooms: [
      { id: 'living', name: 'Living Room', r: [0, 0, 5, 4.6], floor: 'wood', wall: 'green' },
      { id: 'kitchen', name: 'Kitchen', r: [5, 0, 8.6, 4.6], floor: 'lino', wall: 'tilehalf' },
      { id: 'bath', name: 'Bathroom', r: [8.6, 0, 12, 4.6], floor: 'tile', wall: 'tile' },
      { id: 'hall', name: 'Hallway', r: [0, 4.6, 12, 6.1], floor: 'wood', wall: 'cream' },
      { id: 'tatami', name: 'Tatami Room', r: [0, 6.1, 4, 10.1], floor: 'tatami', wall: 'sand' },
      { id: 'bedroom', name: 'Bedroom', r: [4, 6.1, 8, 10.1], floor: 'carpet', wall: 'rose' },
      { id: 'study', name: 'Study', r: [8, 6.1, 12, 10.1], floor: 'wood', wall: 'cream' },
    ],
    openings: [D(1.5, 4.6, 'x'), D(5, 3.7, 'z'), D(6.8, 4.6, 'x'), D(10.3, 4.6, 'x'), D(2.9, 6.1, 'x'), D(5, 6.1, 'x'), D(9, 6.1, 'x'),
      W(1.5, 0, 'x'), W(6.1, 0, 'x', 0, { y0: 1.15, w: 1.2 }), W(5.6, 10.1, 'x', 0, { y0: 1.0, w: 1.2 }), W(10, 10.1, 'x', 0, { y0: 1.0, w: 1.2 }), W(12, 7.05, 'z')],
    props: [
      ['curtain', 1.5, 0.07, 0], ['piano', 3.75, 0.38, 0], ['sofa', 0.8, 2.25, 1], ['kotatsu', 2.95, 2.45, 0], ['bookcase', 3.5, 4.36, 2],
      ['sinkcab', 6.1, 0.37, 0], ['fridge', 8.21, 1.5, 3], ['table', 6.65, 2.4, 0], ['barrel', 8.2, 3.75, 3],
      ['getabako', 3.0, 4.86, 0], ['linen', 5.2, 4.89, 0], ['boxes', 11.6, 5.35, 3],
      ['oshiire', 0.47, 7.3, 1], ['byobu', 2.05, 9.75, 2], ['tansu', 3.7, 7.8, 3], ['futon', 0.42, 9.2, 1],
      ['bed', 7.42, 9.02, 2], ['wardrobe', 7.63, 7.05, 3], ['desk', 5.6, 9.73, 2], ['rack', 4.3, 8.4, 1],
      ['desk', 10, 9.73, 2], ['curtain', 11.93, 7.05, 3], ['bookcase', 11.76, 8.7, 3], ['chest', 8.35, 8.4, 1],
      ['bath', 10.3, 0.65, 0], ['counter', 11.68, 3.0, 3], ['stove', 7.35, 0.37, 0], ['frontdoor', 0.07, 5.35, 1], ['chabudai', 2.2, 8.0, 0], ['zabuton', 2.2, 8.75, 0], ['zabuton', 1.5, 7.95, 1],
      ['stool', 8.9, 2.4, 1], ['bucket', 8.9, 3.0, 0], ['aircon', 3.7, 0.06, 0], ['clock', 4.93, 1.4, 3], ['calendar', 5.07, 1.5, 1], ['mags', 3.0, 3.6, 0], ['papers', 9.3, 7.6, 0], ['poster', 4.06, 7.0, 1, { v: 1 }], ['poster', 8.06, 7.2, 1, { v: 2 }],
      ['lamp', 2.5, 2.3, 0], ['lamp', 6.8, 2.3, 0, { v: 1 }], ['lamp', 2, 8, 0], ['lamp', 6, 8, 0, { v: 1 }], ['lamp', 10, 8, 0, { v: 1 }], ['plant', 4.72, 0.35, 0], ['umbrella', 0.3, 4.95, 0], ['rug', 5.7, 7.7, 0], ['altar', 1.5, 6.4, 0], ['chair', 9.9, 9.1, 0], ['fan', 0.5, 3.95, 1],
    ],
    bath: { x: 10.3, z: 0.65, r: 0 }, counter: { x: 11.68, z: 3.0, r: 3 }, bathRoom: 'bath',
    spawn: { x: 7.6, z: 5.35, yaw: -Math.PI / 2 },
  },
  house: {
    id: 'house', name: 'LARGE HOUSE', jp: '二階建て', blurb: '2 floors · 32 hiding spots', spots: 32,
    rooms: [
      { id: 'living', name: 'Living Room', r: [0, 0, 5.5, 5], floor: 'wood', wall: 'green' },
      { id: 'kitchen', name: 'Kitchen', r: [5.5, 0, 9.4, 5], floor: 'lino', wall: 'tilehalf' },
      { id: 'bath', name: 'Bathroom', r: [9.4, 0, 13, 5], floor: 'tile', wall: 'tile' },
      { id: 'hall', name: 'Hallway', r: [0, 5, 13, 7.6], floor: 'wood', wall: 'cream' },
      { id: 'tatami', name: 'Tatami Room', r: [0, 7.6, 6.5, 11.6], floor: 'tatami', wall: 'sand' },
      { id: 'storage', name: 'Storage Room', r: [6.5, 7.6, 13, 11.6], floor: 'wood', wall: 'grey' },
      { id: 'landing', name: 'Upstairs Hall', r: [0, 5, 13, 7.6], f: 1, floor: 'wood', wall: 'cream' },
      { id: 'master', name: 'Master Bedroom', r: [0, 0, 6.5, 5], f: 1, floor: 'carpet', wall: 'rose' },
      { id: 'kids', name: "Children's Room", r: [6.5, 0, 13, 5], f: 1, floor: 'carpet', wall: 'blue' },
      { id: 'study', name: 'Study', r: [0, 7.6, 6.5, 11.6], f: 1, floor: 'wood', wall: 'cream' },
      { id: 'guest', name: 'Guest Room', r: [6.5, 7.6, 13, 11.6], f: 1, floor: 'tatami', wall: 'sand' },
    ],
    openings: [D(1.5, 5, 'x'), D(5.5, 4.1, 'z'), D(7.3, 5, 'x'), D(11.2, 5, 'x'), D(2.5, 7.6, 'x'), D(10.5, 7.6, 'x'),
      D(2.5, 5, 'x', 1), D(10.5, 5, 'x', 1), D(2.5, 7.6, 'x', 1), D(10.5, 7.6, 'x', 1),
      W(1.5, 0, 'x'), W(6.6, 0, 'x', 0, { y0: 1.15, w: 1.2 }), W(0, 9.2, 'z', 1, { w: 1.2 }), W(1.9, 0, 'x', 1), W(9.5, 0, 'x', 1), W(3.2, 11.6, 'x', 1, { y0: 1.0, w: 1.2 }), W(13, 6.3, 'z', 1, { w: 1.2 })],
    props: [
      ['curtain', 1.5, 0.07, 0], ['piano', 4.1, 0.38, 0], ['sofa', 0.8, 2.4, 1], ['kotatsu', 3.05, 2.65, 0], ['bookcase', 3.95, 4.76, 2],
      ['sinkcab', 6.6, 0.37, 0], ['fridge', 9.01, 1.5, 3], ['table', 7.25, 2.6, 0], ['barrel', 9.0, 4.0, 3],
      ['getabako', 3.2, 5.26, 0], ['linen', 9.2, 5.29, 0],
      ['oshiire', 0.47, 9.0, 1], ['byobu', 3.2, 11.25, 2], ['tansu', 6.2, 9.4, 3], ['futon', 0.42, 10.9, 1],
      ['boxes', 8.0, 11.2, 2], ['washer', 9.8, 11.24, 2], ['chest', 6.85, 9.3, 1],
      ['bed', 1.08, 2.2, 1, { f: 1 }], ['wardrobe', 4.1, 0.37, 0, { f: 1 }], ['curtain', 1.9, 0.07, 0, { f: 1 }], ['tansu', 6.2, 2.7, 3, { f: 1 }],
      ['bed', 11.92, 1.3, 3, { f: 1 }], ['chest', 8.0, 0.36, 0, { f: 1 }], ['desk', 6.87, 2.4, 1, { f: 1 }], ['hamper', 12.68, 3.6, 3, { f: 1 }],
      ['desk', 3.2, 11.23, 2, { f: 1 }], ['bookcase', 0.24, 10.6, 1, { f: 1 }], ['sofa', 5.75, 9.6, 3, { f: 1 }], ['tvstand', 0.29, 8.6, 1, { f: 1 }],
      ['oshiire', 12.53, 9.5, 3, { f: 1 }], ['rack', 8.2, 11.32, 2, { f: 1 }],
      ['bath', 11.2, 0.65, 0], ['counter', 12.68, 3.2, 3], ['stove', 7.85, 0.37, 0], ['frontdoor', 0.07, 6.3, 1], ['chabudai', 3.2, 9.3, 0], ['zabuton', 3.2, 10.0, 0], ['zabuton', 2.4, 9.3, 1],
      ['shelf', 12.73, 9.4, 3], ['stool', 9.75, 2.6, 1], ['bucket', 9.75, 3.2, 0], ['aircon', 4.1, 0.06, 0], ['clock', 5.43, 1.8, 3], ['calendar', 5.57, 1.8, 1], ['mags', 3.0, 3.9, 0], ['papers', 11.2, 9.4, 0],
      ['lamp', 2.7, 2.5, 0], ['lamp', 7.4, 2.5, 0, { v: 1 }], ['lamp', 3.2, 9.6, 0], ['lamp', 9.7, 9.6, 0, { v: 1 }], ['lamp', 3.2, 2.5, 0, { f: 1, v: 1 }], ['lamp', 9.7, 2.5, 0, { f: 1, v: 1 }], ['lamp', 3.2, 9.6, 0, { f: 1, v: 1 }], ['lamp', 9.7, 9.6, 0, { f: 1 }],
      ['plant', 5.2, 0.35, 0], ['umbrella', 0.3, 7.3, 0], ['altar', 5.4, 7.9, 0], ['fan', 0.5, 4.3, 1], ['rug', 3.4, 2.8, 0, { f: 1 }], ['rug', 9.6, 2.6, 0, { f: 1 }], ['poster', 6.56, 3.9, 1, { f: 1, v: 1 }], ['poster', 6.44, 8.4, 3, { f: 1, v: 2 }], ['chair', 3.1, 10.6, 0, { f: 1 }], ['zabuton', 9.6, 9.5, 0, { f: 1 }], ['mags', 9.2, 3.4, 1, { f: 1 }], ['papers', 11.5, 6.4, 1, { f: 1 }], ['plant', 12.6, 5.4, 0, { f: 1 }],
    ],
    stairs: [{ x0: 5.0, x1: 8.6, z0: 6.5, z1: 7.55, steps: 14 }],
    bath: { x: 11.2, z: 0.65, r: 0 }, counter: { x: 12.68, z: 3.2, r: 3 }, bathRoom: 'bath',
    spawn: { x: 3.6, z: 6.4, yaw: -Math.PI / 2 },
  },
};
export const MAP_LIST = [MAPS.apartment, MAPS.home, MAPS.house];

export const LOBBY = {
  id: 'lobby', name: 'Apartment 203',
  rooms: [
    { id: 'main', name: 'Main Room', r: [0, 0, 6.4, 5.6], floor: 'tatami', wall: 'sand' },
    { id: 'cosmetics', name: 'Cosmetics', r: [-5.4, 0, 0, 5.6], floor: 'wood', wall: 'cream' },
    { id: 'modes', name: 'Game Modes', r: [0.8, 5.6, 5.6, 9.6], floor: 'tatami', wall: 'green' },
    { id: 'maps', name: 'Maps', r: [6.4, -0.8, 16, 6.8], floor: 'wood', wall: 'cream' },
  ],
  openings: [D(0, 4.0, 'z', 0, { w: 1.2, noren: 1 }), D(3.2, 5.6, 'x', 0, { w: 1.2, noren: 2 }), D(6.4, 4.0, 'z', 0, { w: 1.2, noren: 3 }),
    W(1.0, 0, 'x', 0, { w: 1.1 }), W(5.4, 0, 'x', 0, { w: 1.1 }), W(-5.4, 2.8, 'z', 0, { w: 1.8 }), W(11.2, 6.8, 'x', 0, { w: 2.6 }), W(16, 3, 'z', 0, { w: 1.8 }), W(5.6, 7.6, 'z', 0, { w: 1.5 })],
  props: [
    ['tvtable', 3.2, 0.42, 0], ['bigtv', 3.2, 0.42, 0], ['chabudai', 3.2, 2.7, 0], ['zabuton', 2.35, 2.75, 1], ['zabuton', 4.05, 2.7, 3], ['plant', 6.05, 0.35, 0], ['fan', 0.5, 1.2, 1], ['mags', 1.2, 2.3, 1], ['clock', 0.07, 1.6, 1], ['calendar', 6.33, 1.9, 3], ['poster', 6.34, 2.6, 3, { v: 1 }], ['aircon', 3.2, 0.06, 0], ['lamp', 3.2, 2.8, 0], ['bookcase', 0.24, 2.6, 1], ['tansu', 1.2, 5.32, 2], ['altar', 5.4, 5.32, 2], ['frontdoor', 0.0, 0.0, 0, { skip: 1 }],
    ['tvtable', -2.7, 0.42, 0], ['midtv', -2.7, 0.42, 0], ['remotestand', -1.75, 1.35, 0], ['remotestand', 2.2, 8.25, 2], ['cabinetglass', -4.35, 0.27, 0], ['cabinetglass', -1.0, 0.27, 0], ['rack', -4.6, 5.3, 2], ['wardrobe', -3.0, 5.23, 2], ['rug', -2.7, 2.6, 0], ['poster', -0.06, 2.2, 3, { v: 2 }], ['lamp', -2.7, 2.8, 0, { v: 1 }], ['plant', -0.4, 5.2, 0], ['chair', -5.0, 4.4, 1], ['wallshelf', -1.5, 5.55, 2],
    ['tvtable', 3.2, 9.18, 2], ['midtv', 3.2, 9.18, 2], ['zabuton', 2.6, 7.6, 2], ['zabuton', 3.8, 7.6, 2], ['futon', 1.23, 6.4, 1], ['bookcase', 5.36, 9.0, 3], ['lamp', 3.2, 7.6, 0], ['mags', 4.5, 6.3, 0], ['poster', 0.87, 8.2, 1, { v: 1 }], ['fan', 1.2, 8.9, 1],
    ...[8.2, 11.2, 14.2].flatMap((x) => [['tvbench', x, -0.38, 0], ['queuetvs', x, -0.38, 0], ['vcr', x + 0.82, 1.02, 0], ['remotestand', x - 0.85, 1.02, 0]]), ['sofa', 9.0, 6.0, 2], ['sofa', 13.6, 6.0, 2], ['plant', 15.6, 6.4, 0], ['plant', 6.8, -0.4, 0], ['chabudai', 11.3, 5.4, 0], ['lamp', 8.2, 2.2, 0], ['lamp', 11.2, 2.2, 0], ['lamp', 14.2, 2.2, 0], ['clock', 6.47, 1.6, 1], ['poster', 15.94, 5.2, 3, { v: 2 }], ['beam', 9.7, 4.3, 0], ['beam', 12.7, 4.3, 0], ['shelf', 15.7, 0.6, 3], ['umbrella', 6.8, 6.4, 0], ['mags', 10.4, 5.9, 0],
  ],
  spawn: { x: 3.2, z: 4.3, yaw: 0 },
  // the three glowing squares players step into
  queues: [
    { id: 0, x: 8.2, z: 1.95, s: 2.3, color: '#ff4a3d' },
    { id: 1, x: 11.2, z: 1.95, s: 2.3, color: '#ffb03a' },
    { id: 2, x: 14.2, z: 1.95, s: 2.3, color: '#42d6c4' },
  ],
  noHide: true,
};
