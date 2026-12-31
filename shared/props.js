// Collision shapes and hiding data for every piece of furniture.
// Local space: origin on the floor, front faces +z. Boxes are [cx, cy, cz, w, h, d].
// hide.p    = where the player's eyes go when hiding (just outside the front face, looking +z)
// hide.stand= where the Oni stands to search it
// hide.view = shape of the gap the player peeks through
const solid = (w, h, d) => [[0, h / 2, 0, w, h, d]];

// a round tub, boxed in as an octagon
const BASIN = [[0, 0.06, 0, 2.1, 0.12, 2.1], [0, 0.25, 1.33, 1.3, 0.5, 0.24], [0, 0.25, -1.33, 1.3, 0.5, 0.24], [1.33, 0.25, 0, 0.24, 0.5, 1.3], [-1.33, 0.25, 0, 0.24, 0.5, 1.3], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.9, 0.25, b * 0.9, 0.42, 0.5, 0.42]))];

export const PROPS = {
  // ---- hiding places ----
  wardrobe: { label: 'Wardrobe', boxes: solid(1.2, 1.95, 0.6), hide: { p: [0, 0.95, 0.36], view: 'slats' } },
  oshiire: { label: 'Futon Closet', boxes: solid(1.75, 1.95, 0.8), hide: { p: [0, 0.75, 0.46], view: 'crack' } },
  linen: { label: 'Linen Cupboard', boxes: solid(0.6, 1.8, 0.45), hide: { p: [0, 0.6, 0.28], view: 'slats' } },
  bed: { label: 'Under the Bed', boxes: [[0, 0.41, 0, 1.0, 0.28, 2.0], [0, 0.45, -0.96, 1.0, 0.9, 0.08]], hide: { p: [0, 0.2, 1.06], view: 'slit' } },
  kotatsu: { label: 'Kotatsu', boxes: solid(1.2, 0.42, 1.2), hide: { p: [0, 0.22, 0.84], view: 'cloth' } },
  curtain: { label: 'Curtain', boxes: [], hide: { p: [0, 0.75, 0.26], view: 'crack' } },
  sinkcab: { label: 'Sink Cabinet', boxes: solid(1.8, 0.85, 0.62), hide: { p: [0.1, 0.42, 0.37], view: 'crack' } },
  fridge: { label: 'Beside the Fridge', boxes: solid(0.65, 1.75, 0.65), hide: { p: [0.47, 0.55, 0.3], view: 'crack' } },
  sofa: { label: 'Behind the Sofa', boxes: [[0, 0.2, 0.08, 1.8, 0.4, 0.7], [0, 0.4, -0.32, 1.8, 0.8, 0.2], [-0.8, 0.29, 0.08, 0.2, 0.58, 0.7], [0.8, 0.29, 0.08, 0.2, 0.58, 0.7]], hide: { p: [0, 0.9, -0.3], view: 'slit' } },
  desk: { label: 'Under the Desk', boxes: [[0, 0.7, 0, 1.2, 0.05, 0.6], [-0.42, 0.34, 0, 0.36, 0.68, 0.58], [0.58, 0.34, 0, 0.04, 0.68, 0.58]], hide: { p: [0.17, 0.4, 0.36], view: 'slit' } },
  boxes: { label: 'Cardboard Boxes', boxes: [[-0.15, 0.3, 0, 0.7, 0.6, 0.65], [0.38, 0.2, 0.02, 0.34, 0.4, 0.45], [-0.18, 0.75, -0.04, 0.5, 0.3, 0.45]], hide: { p: [-0.15, 0.36, 0.39], view: 'slit' } },
  hamper: { label: 'Laundry Hamper', boxes: solid(0.6, 0.7, 0.5), hide: { p: [0, 0.5, 0.32], view: 'slit' } },
  chest: { label: 'Toy Chest', boxes: solid(0.95, 0.55, 0.55), hide: { p: [0, 0.5, 0.34], view: 'slit' } },
  byobu: { label: 'Folding Screen', boxes: solid(1.8, 1.5, 0.26), hide: { p: [0.1, 0.75, 0.24], view: 'round' } },
  getabako: { label: 'Shoe Cabinet', boxes: solid(1.2, 1.0, 0.4), hide: { p: [0, 0.45, 0.26], view: 'slats' } },
  futon: { label: 'Futon Pile', boxes: solid(1.0, 0.58, 0.7), hide: { p: [0, 0.3, 0.42], view: 'cloth' } },
  washer: { label: 'Washing Machine', boxes: solid(0.6, 0.95, 0.6), hide: { p: [0, 0.5, 0.38], view: 'round' } },
  table: { label: 'Under the Tablecloth', boxes: solid(1.4, 0.72, 0.85), hide: { p: [0, 0.36, 0.5], view: 'cloth' } },
  bookcase: { label: 'Bookcase Cupboard', boxes: solid(1.0, 1.9, 0.35), hide: { p: [0, 0.36, 0.23], view: 'crack' } },
  tansu: { label: 'Tansu Drawer', boxes: solid(1.0, 1.1, 0.45), hide: { p: [0, 0.42, 0.33], view: 'slit' } },
  barrel: { label: 'Sake Barrel', boxes: solid(0.62, 0.72, 0.62), hide: { p: [0, 0.82, 0.16], view: 'slit' } },
  tvstand: { label: 'TV Cabinet', boxes: solid(1.3, 0.5, 0.45), hide: { p: [0, 0.27, 0.28], view: 'slats' } },
  piano: { label: 'Under the Piano', boxes: [[0, 0.6, -0.12, 1.45, 1.2, 0.36], [0, 0.68, 0.16, 1.4, 0.14, 0.3], [-0.66, 0.31, 0.2, 0.08, 0.62, 0.2], [0.66, 0.31, 0.2, 0.08, 0.62, 0.2]], hide: { p: [0, 0.4, 0.36], view: 'slit' } },
  rack: { label: 'Clothes Rack', boxes: solid(1.2, 1.45, 0.4), hide: { p: [0, 0.75, 0.27], view: 'cloth' } },

  // ---- dressing ----
  bath: { label: 'Bath', boxes: [[0, 0.06, 0, 1.9, 0.12, 1.15], [0, 0.2, 0.52, 1.9, 0.4, 0.11], [0, 0.2, -0.52, 1.9, 0.4, 0.11], [0.9, 0.2, 0, 0.1, 0.4, 1.15], [-0.9, 0.2, 0, 0.1, 0.4, 1.15]] },
  counter: { label: 'Counter', boxes: solid(2.7, 0.48, 0.5) },
  stove: { boxes: solid(0.6, 0.85, 0.6) },
  shelf: { boxes: [[0, 0.9, 0, 1.0, 1.8, 0.4]] },
  chabudai: { boxes: [[0, 0.3, 0, 0.95, 0.06, 0.7], [0, 0.14, 0, 0.6, 0.28, 0.4]] },
  chair: { boxes: solid(0.4, 0.44, 0.4) },
  zabuton: { boxes: [] }, rug: { boxes: [] }, stool: { boxes: solid(0.3, 0.24, 0.24) }, bucket: { boxes: [] },
  plant: { boxes: [[0, 0.18, 0, 0.32, 0.36, 0.32]] },
  aircon: { boxes: [] }, clock: { boxes: [] }, calendar: { boxes: [] }, poster: { boxes: [] }, wallshelf: { boxes: [[0, 1.5, 0.1, 0.9, 0.03, 0.2]] },
  lamp: { boxes: [] }, fan: { boxes: [[0, 0.03, 0, 0.3, 0.06, 0.3]] }, mags: { boxes: [] }, frontdoor: { boxes: [] }, papers: { boxes: [] }, umbrella: { boxes: [] },
  beam: { boxes: [[0, 1.75, 0, 2.6, 0.12, 0.12]] },
  vcr: { boxes: solid(0.44, 0.36, 0.34) }, remotestand: { boxes: solid(0.3, 0.24, 0.3) }, queuetvs: { boxes: [[0, 1.06, -0.05, 1.68, 1.28, 0.58]] }, bigtv: { boxes: [[0, 1.02, -0.05, 1.5, 1.2, 0.6]] }, midtv: { boxes: [[0, 0.9, -0.05, 1.2, 0.96, 0.6]] },
  tvbench: { boxes: solid(2.3, 0.42, 0.7) },
  tvtable: { boxes: solid(1.5, 0.42, 0.62) },
  cabinetglass: { boxes: solid(1.5, 1.0, 0.4) },
  altar: { boxes: solid(0.8, 1.3, 0.45) },

  // ---- the mansion and the graveyard ----
  goldbath: { boxes: BASIN }, fountain: { boxes: [...BASIN, [0, 0.95, 0, 0.42, 1.9, 0.42], [0, 1.12, 0, 1.0, 0.14, 1.0]] },
  pillar: { boxes: solid(0.5, 3.7, 0.5) }, chandelier: { boxes: [[0, 0, 0, 1.7, 0.18, 1.7]] },
  longtable: { boxes: [[0, 0.7, 0, 4.2, 0.08, 1.2], [-1.6, 0.33, 0, 0.14, 0.66, 0.9], [1.6, 0.33, 0, 0.14, 0.66, 0.9]] },
  tallcase: { boxes: solid(2.0, 2.9, 0.42) }, fireplace: { boxes: [[0, 0.65, 0, 2.0, 1.3, 0.5], [0, 2.5, -0.07, 1.3, 2.4, 0.34]] }, armor: { boxes: solid(0.66, 1.62, 0.55) },
  grave: { boxes: [[0, 0.08, 0, 0.6, 0.16, 0.6], [0, 0.42, 0, 0.27, 0.56, 0.27]] }, gravebig: { boxes: [[0, 0.14, 0, 1.15, 0.28, 1.15], [0, 0.42, 0, 0.7, 0.28, 0.7], [0, 0.95, 0, 0.38, 0.8, 0.38]] }, slab: { boxes: [[0, 0.33, 0, 0.5, 0.66, 0.13]] },
  jizo: { boxes: solid(0.28, 0.62, 0.26) }, ishidoro: { boxes: [[0, 0.5, 0, 0.3, 1.0, 0.3], [0, 1.3, 0, 0.62, 0.6, 0.62]] },
  deadtree: { boxes: [[0, 1.7, 0, 0.34, 3.4, 0.34], [0.72, 2.35, 0, 1.2, 0.17, 0.17], [-0.66, 2.85, 0, 1.05, 0.15, 0.15], [0, 2.05, 0.62, 0.15, 0.15, 1.0], [0, 3.05, -0.55, 0.14, 0.14, 0.9]] },
  torii: { boxes: [[-1.35, 1.5, 0, 0.26, 3.0, 0.26], [1.35, 1.5, 0, 0.26, 3.0, 0.26], [0, 3.05, 0, 3.7, 0.22, 0.32], [0, 2.5, 0, 3.1, 0.18, 0.18]] },
  onicircle: { boxes: [[0, 0.06, 0, 1.9, 0.12, 1.9]] },

  // ---- the high school ----
  pond: { boxes: BASIN }, sakura: { boxes: [[0, 1.5, 0, 0.42, 3.0, 0.42], [0.85, 2.35, 0, 1.4, 0.22, 0.22], [-0.8, 2.75, 0, 1.3, 0.2, 0.2], [0, 2.1, 0.75, 0.2, 0.2, 1.2], [0, 3.05, -0.65, 0.18, 0.18, 1.1]] },
  sdesk: { boxes: [[0, 0.36, 0, 0.62, 0.72, 0.42], [0, 0.22, 0.5, 0.36, 0.44, 0.36]] }, blackboard: { boxes: [] }, lectern: { boxes: solid(0.75, 1.0, 0.5) }, locker: { boxes: solid(0.5, 1.8, 0.5) }, notice: { boxes: [] }, exitsign: { boxes: [] }, tubelight: { boxes: [] }, extinguisher: { boxes: solid(0.2, 0.5, 0.2) },
  shoelocker: { boxes: solid(2.6, 1.6, 0.62) }, schooldoor: { boxes: [] }, washsink: { boxes: solid(2.6, 0.85, 0.5) }, vending: { boxes: solid(1.0, 1.85, 0.74) }, bench: { boxes: solid(1.6, 0.42, 0.4) },
  labbench: { boxes: solid(2.3, 0.85, 1.0) }, anatomy: { boxes: solid(0.44, 1.72, 0.4) }, easel: { boxes: solid(0.6, 1.4, 0.5) }, pcdesk: { boxes: [[0, 0.36, 0, 1.4, 0.72, 0.65], [0, 0.94, -0.05, 0.46, 0.44, 0.44]] },
  cafetable: { boxes: [[0, 0.7, 0, 2.6, 0.08, 0.8], [0, 0.33, 0, 1.9, 0.66, 0.1], [0, 0.22, 0.72, 2.6, 0.44, 0.32], [0, 0.22, -0.72, 2.6, 0.44, 0.32]] }, serving: { boxes: solid(5.2, 0.95, 0.8) },
  stage: { boxes: [[0, 0.48, 0, 13.9, 0.96, 3.4], [-6.2, 0.32, 1.95, 1.2, 0.64, 0.4], [-6.2, 0.16, 2.35, 1.2, 0.32, 0.4], [6.2, 0.32, 1.95, 1.2, 0.64, 0.4], [6.2, 0.16, 2.35, 1.2, 0.32, 0.4]] }, gymlines: { boxes: [] },
  hoop: { boxes: [[0, 3.2, 0.62, 1.8, 1.1, 0.06], [0, 3.3, 0.3, 0.3, 0.3, 0.6]] }, gallery: { boxes: [[0, 3.32, 0, 1.3, 0.16, 15.0], [0.62, 3.88, 0, 0.06, 0.96, 15.0]] }, vault: { boxes: solid(0.95, 1.15, 0.5) }, mats: { boxes: solid(2.0, 0.5, 1.2) }, ballcart: { boxes: solid(0.95, 0.95, 0.65) },
};
for (const p of Object.values(PROPS)) if (p.hide && !p.hide.stand) {
  let front = 0.3; for (const b of p.boxes) front = Math.max(front, b[2] + b[5] / 2);
  p.hide.stand = [0, front + 0.55];
}
export const rot = (r, x, z) => { switch (((r % 4) + 4) % 4) { case 0: return [x, z]; case 1: return [z, -x]; case 2: return [-x, -z]; default: return [-z, x]; } };
