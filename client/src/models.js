// Loads the sculpted models (public/models.bin) into three.js geometries.
import * as THREE from 'three';
export const GEO = {};
export async function loadModels(url, onProgress) {
  const res = await fetch(url); if (!res.ok) throw new Error('models.bin ' + res.status);
  parseModels(await res.arrayBuffer()); onProgress?.(1);
}
export function parseModels(buf) {
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), o = 4 + hl;
  for (const [name, m] of Object.entries(head)) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(buf, o + m.p, m.n * 3), p = new Float32Array(m.n * 3);
    for (let i = 0; i < p.length; i++) p[i] = m.lo[i % 3] + (q[i] / 65535) * m.sz[i % 3];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o + m.no, m.n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, o + m.c, m.n * 4), 4, true));
    if (m.si !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, o + m.si, m.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, o + m.sw, m.n * 4), 4, true)); }
    g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(buf, o + m.i, m.t) : new Uint16Array(buf, o + m.i, m.t), 1));
    g.computeBoundingSphere(); GEO[name] = g;
  }
  return GEO;
}
