// The sky over the big maps, and the sun, moon and air that go with the hour.
import * as THREE from 'three';
import { bakeU } from './materials.js';
const c = (h) => new THREE.Color(h);
// one entry per hour of the game. sun: where it stands [height, direction] in radians. I: sunlight, H: sky light on moving things, A: sky light on scenery, far: where the haze closes
const HOURS = {
  dawn: { top: c('#5b7fb4'), low: c('#f2c08a'), fog: c('#d9b792'), sun: [0.42, 2.2], sc: c('#ffcf94'), I: 2.6, hs: c('#b9cdf0'), hg: c('#6a5238'), H: 0.95, A: 1.15, tint: c('#ffe9d2'), far: 74, stars: 0 },
  noon: { top: c('#4d82c2'), low: c('#b4c6d2'), fog: c('#a3b5c2'), sun: [1.0, 2.7], sc: c('#fff1d8'), I: 3.1, hs: c('#cfe0f6'), hg: c('#7a684a'), H: 1.15, A: 1.45, tint: c('#f4f8ff'), far: 78, stars: 0 },
  dusk: { top: c('#3a3a66'), low: c('#f0713a'), fog: c('#a8543a'), sun: [0.13, 4.2], sc: c('#ff7a35'), I: 2.3, hs: c('#a08ab8'), hg: c('#4a2c20'), H: 0.7, A: 0.8, tint: c('#ffc8a8'), far: 62, stars: 0.12 },
  night: { top: c('#060b1c'), low: c('#141d30'), fog: c('#0c1220'), sun: [0.85, 0.9], sc: c('#8fb0ff'), I: 0.34, hs: c('#6a86c8'), hg: c('#12141c'), H: 0.26, A: 0.26, tint: c('#9db8ff'), far: 38, stars: 1 },
};
const COL = ['top', 'low', 'fog', 'sc', 'hs', 'hg', 'tint'], NUM = ['I', 'H', 'A', 'far', 'stars'];
export function skyOver(def) {
  const now = {}; for (const k of COL) now[k] = HOURS.dawn[k].clone(); for (const k of NUM) now[k] = HOURS.dawn[k]; now.dir = new THREE.Vector3(0, 1, 0); const t = { value: 0 }, group = new THREE.Group();
  const U = { t, top: { value: now.top }, low: { value: now.low }, fogC: { value: now.fog }, sc: { value: now.sc }, dir: { value: now.dir }, stars: { value: 0 }, city: { value: def.survival === 'city' ? 1 : 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform float t, stars, city; uniform vec3 top, low, fogC, sc, dir; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ return n(p) * 0.52 + n(p * 2.1 + 3.0) * 0.27 + n(p * 4.3 + 7.0) * 0.14 + n(p * 8.9) * 0.07; }
      void main(){ vec3 v = normalize(d); float up = max(0.0, v.y), a = max(0.0, dot(v, dir)); vec3 c = mix(low, top, pow(smoothstep(0.0, 0.62, up), 0.62));
        vec3 g = floor(v * 95.0); float s = h(g); vec3 o = fract(v * 95.0) - 0.5; c += stars * step(0.991, s) * smoothstep(0.35, 0.05, length(o)) * (0.4 + 0.3 * sin(t * 2.0 + s * 900.0)) * vec3(0.8, 0.88, 1.0) * smoothstep(0.08, 0.35, up);
        c += sc * (pow(a, 12.0) * 0.22 + pow(a, 90.0) * 0.4) * (1.0 - 0.72 * stars); vec2 cp = v.xz / (up + 0.16) * 1.15 + vec2(t * 0.006, t * 0.002); float q = fb(cp), cl = smoothstep(0.46, 0.8, q) * smoothstep(0.015, 0.2, up), lit = smoothstep(0.0, 0.32, fb(cp + dir.xz * 0.22) - q + 0.16);
        vec3 cc = mix(mix(fogC, top, 0.35) * 0.72, mix(low, sc, 0.55) * 1.08 + 0.05 * (1.0 - stars), lit); c = mix(c, cc, cl * mix(0.82, 0.55, stars));
        float r = acos(clamp(dot(v, dir), -1.0, 1.0)); vec3 disc = mix(sc * 3.2, vec3(0.95, 0.94, 0.86) * (0.72 + 0.4 * n(v.xy * 60.0) * n(v.yx * 24.0) * 2.0), step(0.5, stars)); c = mix(c, disc, smoothstep(0.052, 0.046, r) * (1.0 - cl * 0.75) * smoothstep(-0.02, 0.03, v.y));
        c = mix(fogC, c, smoothstep(0.0, 0.2, v.y)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); dome.frustumCulled = false; dome.renderOrder = -10; group.add(dome);
  const sun = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1), R = 26; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 }); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035; group.add(sun, sun.target, hemi); const A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), at = ([e, a], o) => o.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  return { group, sun, hemi, now, fog: new THREE.Fog(0xffffff, 6, 70),
    /** between two hours of the day. dark: 0 by day, 1 at night */
    set(a, b, k) { const P = HOURS[a], Q = HOURS[b]; for (const n of COL) now[n].copy(P[n]).lerp(Q[n], k); for (const n of NUM) now[n] = P[n] + (Q[n] - P[n]) * k; U.stars.value = now.stars; if (a === 'night' || b === 'night') { const w = a === 'night' ? 1 - k : k; at(w > 0.5 ? HOURS.night.sun : (a === 'night' ? Q : P).sun, now.dir); now.I *= Math.abs(w - 0.5) * 2; } else now.dir.copy(at(P.sun, A)).lerp(at(Q.sun, B), k).normalize(); sun.color.copy(now.sc); sun.intensity = now.I; hemi.color.copy(now.hs); hemi.groundColor.copy(now.hg); hemi.intensity = now.H; bakeU.uBake.value = now.A; bakeU.uTint.value.copy(now.tint); this.fog.color.copy(now.fog); this.fog.far = now.far; this.fog.near = now.far * 0.16; const day = now.stars < 0.5; if (sun.castShadow !== day) sun.castShadow = day; },
    update(dt, p) { t.value += dt; dome.position.copy(p); // the shadow box moves in whole texels, so edges do not crawl
      X.crossVectors(UP, now.dir).normalize(); Y.crossVectors(now.dir, X); const s = (2 * R) / 2048, u = Math.round(p.dot(X) / s) * s, v = Math.round(p.dot(Y) / s) * s, w = p.dot(now.dir); sun.target.position.set(0, 0, 0).addScaledVector(X, u).addScaledVector(Y, v).addScaledVector(now.dir, w); sun.position.copy(sun.target.position).addScaledVector(now.dir, 45); },
    dispose() { dome.geometry.dispose(); dome.material.dispose(); sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); } };
}
