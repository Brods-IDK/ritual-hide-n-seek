// Night sky and drifting ground mist for outdoor maps.
import * as THREE from 'three';
const MOON = new THREE.Vector3(-0.45, 0.72, -0.53).normalize();
export const FOG = new THREE.Color('#121a26');
export function skyFor(world) {
  const [x0, z0, x1, z1] = world.def.sky || world.rooms[0].r, group = new THREE.Group(), t = { value: 0 };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t, moon: { value: MOON }, fogC: { value: FOG } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform float t; uniform vec3 moon, fogC; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float up = max(0.0, v.y); vec3 c = mix(vec3(0.028, 0.042, 0.07), vec3(0.006, 0.009, 0.022), smoothstep(0.0, 0.7, up));
        vec3 g = floor(v * 95.0); float s = h(g); vec3 o = fract(v * 95.0) - 0.5; c += step(0.9925, s) * smoothstep(0.35, 0.05, length(o)) * (0.35 + 0.3 * sin(t * 2.0 + s * 900.0)) * vec3(0.8, 0.88, 1.0) * smoothstep(0.08, 0.35, up);
        float a = dot(v, moon); vec3 q = normalize(cross(moon, vec3(0, 1, 0))), r = cross(q, moon); vec2 m = vec2(dot(v, q), dot(v, r)); float disc = smoothstep(0.052, 0.049, length(m)) * step(0.0, a); float crater = 0.72 + 0.28 * n(m * 90.0) * n(m * 34.0 + 4.0) * 2.0;
        vec2 cp = v.xz / (up + 0.18) * 1.6 + vec2(t * 0.012, 0.0); float cl = smoothstep(0.42, 0.95, n(cp) * 0.6 + n(cp * 2.3 + 3.0) * 0.3 + n(cp * 5.0) * 0.14) * smoothstep(0.02, 0.2, up); float halo = pow(max(0.0, a), 60.0) * 0.16 + pow(max(0.0, a), 700.0) * 0.4;
        c = mix(c, vec3(0.032, 0.04, 0.058) + halo * vec3(0.5, 0.56, 0.62), cl * 0.75); c += disc * vec3(0.95, 0.93, 0.82) * crater * (1.0 - cl * 0.6) + halo * vec3(0.55, 0.62, 0.72); c = mix(fogC * 0.8, c, smoothstep(-0.02, 0.2, v.y)); gl_FragColor = vec4(c, 1.0); 
        #include <colorspace_fragment>
      }` })); dome.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); dome.frustumCulled = false; dome.renderOrder = -10; group.add(dome);
  if (world.def.sky) return { group, update(dt) { t.value += dt; }, dispose() { dome.geometry.dispose(); dome.material.dispose(); } }; // a courtyard: only the sky
  // flat sheets of mist, each a soft noise pattern that drifts
  const N = 46, geo = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); geo.index = pl.index; geo.setAttribute('position', pl.attributes.position); const at = new Float32Array(N * 4); let s = 77; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; for (let i = 0; i < N; i++) { at[i * 4] = x0 + r() * (x1 - x0); at[i * 4 + 1] = 0.25 + r() * 0.55; at[i * 4 + 2] = z0 + r() * (z1 - z0); at[i * 4 + 3] = r(); } geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); geo.instanceCount = N;
  const mist = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, w: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) } }, vertexShader: 'attribute vec4 at; uniform float t; uniform vec4 w; varying vec2 p; varying float k, z; void main(){ p = position.xy; k = at.w; vec3 c = at.xyz; c.x = w.x + mod(c.x - w.x + t * (0.12 + 0.16 * k), w.z); vec4 v = viewMatrix * vec4(c, 1.0); v.xy += position.xy * vec2(7.5 + 4.0 * k, 1.7 + 0.9 * k); z = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float t; varying vec2 p; varying float k, z; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ float r = 1.0 - smoothstep(0.1, 0.5, length(p)); float c = n(p * vec2(6.0, 3.0) + k * 40.0 + t * 0.07) * 0.6 + n(p * vec2(13.0, 7.0) + k * 9.0) * 0.4; float a = r * smoothstep(0.25, 0.8, c) * 0.2 * smoothstep(1.0, 4.0, z) * (1.0 - smoothstep(20.0, 34.0, z)); gl_FragColor = vec4(vec3(0.34, 0.4, 0.5) * 0.55, a); }' })); mist.frustumCulled = false; mist.renderOrder = 4; group.add(mist);
  return { group, update(dt) { t.value += dt; }, dispose() { dome.geometry.dispose(); dome.material.dispose(); geo.dispose(); mist.material.dispose(); } };
}
