import * as THREE from 'three';
import { buildStatic, lampsOf } from './architecture.js';
import { MAT } from './materials.js';
import { buildWorld } from '../../shared/world.js';
import { PLACES } from '../../shared/places.js';
import { skyFor } from './sky.js';
import { Collision } from './physics.js';
export async function asset(name) { if (globalThis.ASSETS?.[name]) { const s = atob(globalThis.ASSETS[name]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b.buffer; } const r = await fetch(name); if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer(); }
/** Builds a place: meshes, collision, and which floor to draw. */
export async function loadPlace(id) {
  if (!PLACES[id]) return (await import('./survscenery.js')).loadWild(id);
  const lit = /lobby$/.test(id), world = buildWorld(PLACES[id]), bake = new Uint8Array(await asset(`light-${id}.bin`)), b = buildStatic(world, { lit }); await new Promise((r) => setTimeout(r)); const geo = b.finish(bake), group = new THREE.Group(), parts = {}, H = world.H, sky = world.def.outdoor || world.def.sky ? skyFor(world) : null; if (sky) group.add(sky.group);
  for (const k in geo) { const [m, f] = k.split('@'), o = new THREE.Mesh(geo[k], MAT[m]); o.castShadow = !lit && !['glass', 'glow', 'blade'].includes(m); o.receiveShadow = !lit && m !== 'glow'; o.matrixAutoUpdate = false; const key = f || '0'; if (!parts[key]) { parts[key] = new THREE.Group(); parts[key].userData = { f: parseInt(key), s: key.replace(/\d/g, '') }; group.add(parts[key]); } parts[key].add(o); }
  const stairRooms = new Set(world.rooms.filter((r) => world.stairs.some((s) => s.x0 >= r.r[0] && s.x1 <= r.r[2] && s.z0 >= r.r[1] && s.z0 < r.r[3])).map((r) => r.id));
  return { id, world, group, col: new Collision(world.boxes), lamps: lampsOf(world), sky, cull(p) {
    if (world.floorsN < 2) return; const f = Math.min(world.floorsN - 1, Math.max(0, Math.floor((p.y + 0.4) / H))), room = world.rooms.find((r) => r.f === f && p.x >= r.r[0] && p.x <= r.r[2] && p.z >= r.r[1] && p.z <= r.r[3]);
    // big house: the middle is open from floor to floor; the wings only show another floor where stairs lead to it
    if (world.def.big) { const D = world.def, [A, B] = D.wings || [9, 19], wing = (x) => (x < A ? 'w' : x < B ? 'c' : 'e'), all = room && (room.open || room.tall || room.air); for (const g of Object.values(parts)) { const u = g.userData; g.visible = u.f === f || (D.sky ? u.s === 'k' || (all && (room.open || u.s === 'e')) : u.s === 'c') || world.stairs.some((q) => wing(q.x0) === u.s && Math.min(u.f, f) === q.f && Math.abs(u.f - f) === 1 && p.x > q.x0 - 4 && p.x < q.x1 + 4 && Math.abs(p.z - q.z0) < 11); } return; }
    const both = !room || stairRooms.has(room.id) || Math.abs(p.z - 6.3) < 2.6; for (const g of Object.values(parts)) g.visible = both || g.userData.f === f;
  }, dispose() { sky?.dispose(); group.removeFromParent(); for (const k in geo) geo[k].dispose(); } };
}
