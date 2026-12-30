import * as THREE from 'three';
import { buildStatic, lampsOf } from './architecture.js';
import { MAT } from './materials.js';
import { buildWorld } from '../../shared/world.js';
import { MAPS, LOBBY, FLOOR_H } from '../../shared/maps.js';
import { Collision } from './physics.js';
export async function asset(name) { if (globalThis.ASSETS?.[name]) { const s = atob(globalThis.ASSETS[name]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b.buffer; } const r = await fetch(name); if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer(); }
/** Builds a place: meshes, collision, and which floor to draw. */
export async function loadPlace(id) {
  const lit = id === 'lobby', world = buildWorld(lit ? LOBBY : MAPS[id]), bake = new Uint8Array(await asset(`light-${id}.bin`)), b = buildStatic(world, { lit }); await new Promise((r) => setTimeout(r)); const geo = b.finish(bake), group = new THREE.Group(), floors = [new THREE.Group(), new THREE.Group()]; group.add(...floors);
  for (const k in geo) { const [m, f] = k.split('@'), o = new THREE.Mesh(geo[k], MAT[m]); o.castShadow = !lit && !['glass', 'glow'].includes(m); o.receiveShadow = !lit && m !== 'glow'; o.matrixAutoUpdate = false; floors[+(f || 0)].add(o); }
  const stairRooms = new Set(world.rooms.filter((r) => world.stairs.some((s) => s.x0 >= r.r[0] && s.x1 <= r.r[2] && s.z0 >= r.r[1] && s.z0 < r.r[3])).map((r) => r.id));
  return { id, world, group, col: new Collision(world.boxes), lamps: lampsOf(world), cull(p) { if (world.floorsN < 2) return; const f = p.y > FLOOR_H - 0.4 ? 1 : 0, room = world.rooms.find((r) => r.f === f && p.x >= r.r[0] && p.x <= r.r[2] && p.z >= r.r[1] && p.z <= r.r[3]), both = !room || stairRooms.has(room.id) || Math.abs(p.z - 6.3) < 2.6; floors[0].visible = both || f === 0; floors[1].visible = both || f === 1; }, dispose() { group.removeFromParent(); for (const k in geo) geo[k].dispose(); } };
}
