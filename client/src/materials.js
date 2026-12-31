import * as THREE from 'three';
import { TEX, printAtlas } from './textures.js';

// Static scenery carries baked light in a per-vertex attribute (rgb = light, a = ambient occlusion).
export const bakeU = { uBake: { value: 1 }, uDirect: { value: 0 }, uSight: { value: new THREE.Color(0, 0, 0) }, uTint: { value: new THREE.Color(1, 1, 1) } };
export const FONT = '"DotGothic16", monospace';

export function patchStatic(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uBake = bakeU.uBake; s.uniforms.uDirect = bakeU.uDirect; s.uniforms.uSight = bakeU.uSight; s.uniforms.uTint = bakeU.uTint; // uTint: colour of the sky over the fields and the city. uSight: night vision of the Oni
    s.vertexShader = 'attribute vec4 aBake;\nvarying vec4 vBake;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = vec4(aBake.rgb * aBake.rgb * 4.0, aBake.a);');
    s.fragmentShader = 'uniform float uBake; uniform float uDirect; uniform vec3 uSight, uTint;\nvarying vec4 vBake;\n' + s.fragmentShader
      .replace('#include <lights_fragment_end>', `
        #if defined( RE_IndirectDiffuse )
          irradiance = vec3(0.0);
        #endif
        #if defined( RE_IndirectSpecular )
          radiance *= vBake.a * vBake.a * (0.25 + 0.75 * min(1.0, dot(vBake.rgb, vec3(0.6))) );
        #endif
        #include <lights_fragment_end>
        reflectedLight.directDiffuse *= uDirect * (0.45 + 0.55 * vBake.a);
        reflectedLight.directSpecular *= 0.3 + 0.7 * vBake.a;
        reflectedLight.indirectDiffuse += (vBake.rgb * uTint * uBake + uSight * vBake.a * (0.3 + 0.7 * saturate(dot(normal, normalize(vViewPosition))))) * diffuseColor.rgb;`);
  };
  m.customProgramCacheKey = () => 'static'; return m;
}
export const MAT = {}, LIVE = {};
const DEF = {
  woodfloor: { roughness: 1, tex: 1 }, tatami: { roughness: 0.92, tex: 1 }, plaster: { roughness: 0.95, tex: 1 }, tile: { roughness: 1, tex: 1 }, mosaic: { roughness: 1, tex: 1 }, wood: { roughness: 0.55, tex: 1 }, lacquer: { roughness: 0.16, tex: 'wood' },
  paper: { roughness: 0.95, tex: 1 }, fabric: { roughness: 0.98, tex: 1 }, asanoha: { roughness: 0.98, tex: 1 }, lino: { roughness: 1, tex: 1 }, carpet: { roughness: 1, tex: 1 }, cardboard: { roughness: 0.95, tex: 1 }, wicker: { roughness: 0.8, tex: 1 },
  marble: { roughness: 1, tex: 1 }, parquet: { roughness: 1, tex: 1 }, brick: { roughness: 0.96, tex: 1 }, stone: { roughness: 0.92, tex: 1 }, ground: { roughness: 0.98, tex: 1 }, blade: { roughness: 0.9, side: THREE.DoubleSide },
  metal: { roughness: 1, metalness: 0.9, tex: 1 }, plastic: { roughness: 0.42, tex: 1 }, gloss: { roughness: 0.1 }, matte: { roughness: 0.9 }, print: { roughness: 0.75 }, glass: { roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false }, leaf: { roughness: 0.6, side: THREE.DoubleSide }, cloth: { roughness: 0.98, tex: 'fabric', side: THREE.DoubleSide }, glow: { basic: 1 }, printglow: { basic: 'print' }, water: { roughness: 0.03, transparent: true, opacity: 0.62, depthWrite: false },
};
/** Builds all shared materials. MAT = baked scenery, LIVE = same look for things that move. */
export async function buildMaterials(step) {
  const tex = {}, keys = Object.keys(TEX); let i = 0;
  for (const k of keys) { tex[k] = TEX[k](); step?.(++i / (keys.length + 1)); await new Promise((r) => setTimeout(r)); }
  const atlas = printAtlas(FONT);
  for (const [k, { tex: t, basic, ...o }] of Object.entries(DEF)) {
    if (basic) { MAT[k] = LIVE[k] = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true, ...(basic === 'print' ? { map: atlas, color: 0x8a8a8a } : {}) }); continue; }
    const p = { ...o, vertexColors: true, ...(t ? tex[t === 1 ? k : t] : {}), ...(k === 'print' ? { map: atlas } : {}) };
    MAT[k] = patchStatic(new THREE.MeshStandardMaterial(p)); LIVE[k] = new THREE.MeshStandardMaterial(p); MAT[k].name = LIVE[k].name = k;
  }
}
/** Material for sculpted models: vertex alpha says how strongly the player's colour tints that spot. */
export function tinted(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, ...o }); m.userData.tint = { value: new THREE.Color(color) };
  m.onBeforeCompile = (s) => { s.uniforms.tint = m.userData.tint; s.fragmentShader = 'uniform vec3 tint;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * mix(vec3(1.0), tint, vColor.a);'); };
  m.customProgramCacheKey = () => 'tinted'; return m;
}
/** A rim that ignores walls. gold: somebody the Oni can catch. white and red: hiders and the Oni while a ping shows them. */
const SEE = { gold: '#ff5a22', white: '#dfe9ff', red: '#ff0a12' }, sights = {}, clock = { value: 0 };
export const seeThrough = (kind = 'gold') => (sights[kind] ||= new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: clock, c: { value: new THREE.Color(SEE[kind]) } },
  vertexShader: '#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvarying vec3 vN; varying vec3 vV; varying float vY;\nvoid main(){\n#include <beginnormal_vertex>\n#include <morphnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\nvec4 p = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = normalize(-p.xyz); vY = (modelMatrix * vec4(transformed, 1.0)).y; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float t; uniform vec3 c; varying vec3 vN; varying vec3 vV; varying float vY;\nvoid main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); float s = 0.75 + 0.25 * sin(vY * 60.0 - t * 9.0); gl_FragColor = vec4(c * (0.16 + 1.15 * f) * s, 1.0); }' }));
seeThrough.time = clock; seeThrough.color = (k) => SEE[k];
