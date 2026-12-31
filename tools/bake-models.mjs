// Sculpts every organic model and writes public/models.bin. Run with: npm run models
import { writeFileSync, mkdirSync } from 'node:fs';
import { Sculpt, Mesh, V, ell, sph, cap, chain, box, noise, rng, clamp, ss, pack } from './sdf.mjs';
import { MONKEY as M, ONI_BONES } from '../shared/rig.js';
const out = {}, hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)); // stored linear
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const save = (n, m) => { out[n] = m; console.log(n.padEnd(14), m.count, 'verts', m.i.length / 3, 'tris'); };

// ---------------------------------------------------------------- macaque
// Fur is stored near-white with mask 1, so the player's colour multiplies it. Skin keeps its own colour.
const FUR = [0.78, 0.78, 0.78], BELLY = [1, 0.98, 0.94], SKIN = hex('#d58a78'), SKIN_D = hex('#b0675a'), HANDC = hex('#7d5f58');
const fur = { c: FUR, m: 1 };
{
  const s = new Sculpt();
  s.add(ell([0, 0.032, 0.062], [0.082, 0.078, 0.09]), { ...fur, k: 0.03 });
  s.mirror((d) => ell([d * 0.062, -0.03, 0.045], [0.04, 0.058, 0.045], 0.2, 0, d * 0.2), { ...fur, k: 0.035 });
  s.add(ell([0, -0.08, 0.06], [0.06, 0.05, 0.055]), { ...fur, k: 0.04 });
  s.add(ell([0, -0.012, -0.004], [0.05, 0.05, 0.03]), { c: SKIN, k: 0.02 });                       // face plate
  s.mirror((d) => cap([d * 0.008, 0.019, -0.03], [d * 0.043, 0.015, -0.012], 0.0095, 0.007), { c: SKIN_D, k: 0.012 }); // brow
  s.add(ell([0, -0.044, -0.028], [0.031, 0.026, 0.036]), { c: SKIN, k: 0.022 });                    // muzzle
  s.add(cap([0, -0.004, -0.03], [0, -0.028, -0.058], 0.007, 0.0095), { c: SKIN, k: 0.014 });        // nose
  s.mirror((d) => ell([d * 0.037, -0.022, -0.012], [0.015, 0.014, 0.014]), { c: SKIN_D, k: 0.014 }); // cheekbones
  s.mirror((d) => sph([d * 0.0225, 0.0, -0.033], 0.0125), { c: SKIN_D, k: 0.006, cut: true, bias: 0.001 });
  // heavy upper lids and a thin lower lid, wrapped round the eyeball
  s.mirror((d) => { const b = sph([d * 0.0225, 0, -0.0275], 0.0132); return (p) => Math.max(b(p), 0.0032 - p[1] - (Math.abs(p[0]) - 0.0225) * -0.25); }, { c: SKIN_D, k: 0.002, soft: 0.0015 });
  s.mirror((d) => { const b = sph([d * 0.0225, 0, -0.0275], 0.0128); return (p) => Math.max(b(p), p[1] + 0.0062); }, { c: SKIN, k: 0.003, soft: 0.0015 });
  s.mirror((d) => ell([d * 0.0055, -0.0285, -0.069], [0.0028, 0.0042, 0.005], 0.5, 0, d * 0.5), { c: hex('#3a1c1a'), k: 0.003, cut: true });
  s.add(chain([[-0.027, -0.054, -0.037], [-0.014, -0.0565, -0.058], [0, -0.057, -0.0645], [0.014, -0.0565, -0.058], [0.027, -0.054, -0.037]], [0.001, 0.0022, 0.0024, 0.0022, 0.001]), { c: hex('#4a1d1c'), k: 0.004, cut: true });
  s.mirror((d) => ell([d * 0.088, 0.012, 0.06], [0.008, 0.022, 0.018], 0, d * 0.5, 0), { c: SKIN, k: 0.008 });
  s.mirror((d) => ell([d * 0.098, 0.012, 0.054], [0.007, 0.014, 0.011], 0, d * 0.5, 0), { c: SKIN_D, k: 0.006, cut: true });
  const face = (p) => { const x = p[0] / 0.047, y = (p[1] + 0.022) / 0.056; const r = Math.hypot(x, y); return ss(1.12, 0.9, r) * ss(0.03, 0.008, p[2]); };
  const ear = (p) => ss(0.080, 0.086, Math.abs(p[0])) * ss(0.026, 0.02, Math.hypot((p[1] - 0.012) * 0.9, p[2] - 0.058));
  s.disp = (p) => (1 - Math.max(face(p), ear(p))) * (0.004 * noise(p[0] * 60, p[1] * 38, p[2] * 60)) + face(p) * 0.0007 * noise(p[0] * 260, p[1] * 260, p[2] * 260);
  s.paint = (p, n, o) => {
    const f = Math.max(face(p), ear(p));
    if (o.m > 0.5 && f < 0.5) { o.c = mixc(o.c, BELLY, ss(-0.02, -0.075, p[1]) * 0.6); o.c = V.mul(o.c, 0.9 + 0.2 * noise(p[0] * 45, p[1] * 25, p[2] * 45)); }
    if (f > 0.4) { o.c = o.m > 0.4 ? SKIN : o.c; o.m = 0; o.c = V.mul(o.c, 0.93 + 0.12 * noise(p[0] * 90, p[1] * 90, p[2] * 90)); o.c = mixc(o.c, hex('#c05a4e'), 0.4 * ss(0.02, 0, Math.hypot(Math.abs(p[0]) - 0.034, p[1] + 0.02))); }
    else o.m = 1;
  };
  const m = s.mesh([-0.13, -0.155, -0.09], [0.13, 0.13, 0.17], 0.0038, 6200, 0.03);
  m.fluff(4600, (p) => { const f = Math.max(face(p), ear(p)); if (f > 0.25) return 0; const ruff = ss(0.03, -0.03, p[1]) * ss(0.035, 0.07, Math.abs(p[0])); return 0.012 + 0.017 * ruff; }, (p) => [p[0] * 6, p[1] > 0.06 ? 0.1 : -0.8, 1.1], rng(4), 0.0021);
  save('head', m);
  const eye = new Mesh(), ec = (a) => { const amber = hex('#c07a22'), dk = hex('#2a1408'); if (a < 0.34) return [0.004, 0.004, 0.005, 0]; if (a < 0.4) return [...mixc([0, 0, 0], amber, 0.4), 0]; if (a < 0.76) return [...mixc(amber, dk, ss(0.45, 0.78, a) * 0.8), 0]; return [...hex('#4a3426'), 0]; };
  eye.merge(Mesh.ball([0.0225, 0, -0.0275], 0.0112, ec, 24, 26)); eye.merge(Mesh.ball([-0.0225, 0, -0.0275], 0.0112, ec, 24, 26)); save('eyes', eye);
  const j = new Sculpt(); j.add(ell([0, -0.064, -0.02], [0.0225, 0.0115, 0.0285]), { c: SKIN, k: 0.01 }); j.add(ell([0, -0.071, -0.006], [0.028, 0.016, 0.026]), { ...fur, k: 0.014 });
  j.paint = (p, n, o) => { if (p[2] < -0.02) { o.c = mixc(SKIN, SKIN_D, 0.25); o.m = 0; } if (n[1] > 0.6 && p[2] < -0.01) o.c = hex('#5a1f1f'); };
  save('jaw', j.mesh([-0.04, -0.1, -0.07], [0.04, -0.04, 0.035], 0.004, 900, 0.01));
}
{
  const s = new Sculpt(), sh = M.shoulder, sx = sh[0], L = M.upper + M.fore;
  s.add(ell([0, -0.215, 0.068], [0.112, 0.1, 0.09]), { ...fur, k: 0.05 }); s.add(ell([0, -0.35, 0.07], [0.115, 0.13, 0.1]), { ...fur, k: 0.06 }); s.add(ell([0, -0.45, 0.085], [0.1, 0.085, 0.092]), { ...fur, k: 0.05 });
  s.add(cap([0, -0.09, 0.06], [0, -0.17, 0.065], 0.055, 0.075), { ...fur, k: 0.04 });
  s.mirror((d) => ell([d * sx, sh[1], sh[2]], [0.055, 0.052, 0.05]), { ...fur, k: 0.05 });
  s.mirror((d) => chain([[d * sx, sh[1], sh[2]], [d * (sx + 0.12), sh[1], sh[2] + 0.004], [d * (sx + 0.25), sh[1], sh[2]], [d * (sx + 0.33), sh[1], sh[2]], [d * (sx + L - 0.01), sh[1], sh[2]]], [0.046, 0.043, 0.033, 0.037, 0.024]), { ...fur, k: 0.03 });
  s.mirror((d) => cap([d * 0.075, -0.45, 0.05], [d * 0.125, -0.44, -0.055], 0.056, 0.042), { ...fur, k: 0.04 }); s.mirror((d) => cap([d * 0.125, -0.44, -0.055], [d * 0.11, -0.535, -0.01], 0.038, 0.026), { ...fur, k: 0.025 });
  s.mirror((d) => ell([d * 0.112, -0.548, -0.045], [0.026, 0.014, 0.055], 0, d * -0.15, 0), { c: HANDC, k: 0.015 });
  for (let t = 0; t < 4; t++) s.mirror((d) => cap([d * (0.095 + t * 0.013), -0.55, -0.085], [d * (0.094 + t * 0.016), -0.554, -0.118 + Math.abs(t - 1.2) * 0.006], 0.0075, 0.006), { c: HANDC, k: 0.005 });
  s.add(cap([0, -0.44, 0.16], [0, -0.415, 0.225], 0.026, 0.018), { ...fur, k: 0.025 });
  s.disp = (p) => 0.005 * noise(p[0] * 38, p[1] * 24, p[2] * 38);
  s.paint = (p, n, o) => { if (o.m > 0.5) { o.m = 1; o.c = mixc(o.c, BELLY, ss(-0.2, -0.75, n[2]) * ss(0.13, 0.08, Math.abs(p[0])) * 0.75); o.c = V.mul(o.c, 0.88 + 0.2 * noise(p[0] * 28, p[1] * 16, p[2] * 28)); o.c = mixc(o.c, V.mul(FUR, 0.62), ss(sx + 0.34, sx + 0.5, Math.abs(p[0])) * 0.6); } };
  const m = s.mesh([-0.66, -0.58, -0.15], [0.66, -0.06, 0.27], 0.0095, 5200, 0.06);
  // bones: 0 chest, 1/2 left upper+fore, 3/4 right, 5/6 legs
  m.skin([], { fix: (p) => { const a = Math.abs(p[0]), l = p[0] < 0, arm = p[1] > -0.28 ? ss(sx - 0.015, sx + 0.06, a) : 0, f = ss(sx + 0.25 - 0.035, sx + 0.25 + 0.035, a); const leg = p[1] < -0.36 && p[2] < 0.04 ? ss(0.045, 0.085, a) * ss(0.04, -0.02, p[2]) : 0; return [[0, 1 - Math.max(arm, leg)], [l ? 1 : 3, arm * (1 - f)], [l ? 2 : 4, arm * f], [l ? 5 : 6, leg]]; } });
  m.fluff(8200, (p, n) => (p[1] < -0.5 && p[2] < 0.02 ? 0 : Math.abs(p[0]) > sx + 0.05 ? 0.019 : 0.026), (p) => (Math.abs(p[0]) > sx ? [Math.sign(p[0]), -0.35, 0.3] : [p[0] * 2, -1, 0.35]), rng(9), 0.0036);
  save('body', m);
}
function hand(curl) {
  // right hand, origin at the wrist, fingers along -z, palm facing down
  const s = new Sculpt(), skin = { c: HANDC, k: 0.008 }, r3 = (p) => p;
  s.add(cap([0, 0, 0.02], [0, 0, -0.012], 0.0215, 0.021), { ...fur, k: 0.015 });
  s.add(ell([0, -0.001, -0.043], [0.027, 0.0145, 0.034]), { ...skin, k: 0.018 }); s.add(ell([-0.017, -0.008, -0.03], [0.013, 0.012, 0.022]), { ...skin, k: 0.01 });
  const finger = (x, z, len, sp, c) => { let p = [x, 0.001, z], a = -0.08, pts = [p], seg = [0.42, 0.32, 0.26]; for (const q of seg) { a += c; p = [p[0] + sp * q * len, p[1] - Math.sin(a) * q * len, p[2] - Math.cos(a) * q * len]; pts.push(p); } s.add(chain(pts, [0.0092, 0.0084, 0.0077, 0.0064]), skin); for (let i = 1; i < 3; i++) s.add(sph(pts[i].map((v, k) => (k === 1 ? v + 0.0012 : v)), 0.0089), { ...skin, k: 0.004 }); const t = pts[3], u = V.norm(V.sub(pts[3], pts[2])); s.add(ell([t[0] + u[0] * 0.003, t[1] + 0.0045 * Math.cos(a), t[2] - 0.003], [0.0045, 0.0026, 0.0065], a), { c: hex('#3b2a26'), k: 0.001, soft: 0.0012 }); };
  const c = curl; finger(-0.0195, -0.068, 0.05, -0.12, c); finger(-0.0065, -0.074, 0.056, -0.03, c * 1.02); finger(0.0065, -0.072, 0.053, 0.05, c * 1.05); finger(0.0185, -0.065, 0.044, 0.15, c * 1.1);
  { const f = curl > 0.6 ? 1 : 0, a = [-0.022, -0.006, -0.022], b = f ? [-0.032, -0.022, -0.045] : [-0.042, -0.012, -0.042], d = f ? [-0.014, -0.035, -0.062] : [-0.053, -0.016, -0.066]; s.add(chain([a, b, d], [0.0115, 0.0092, 0.0072]), { ...skin, k: 0.01 }); }
  s.disp = (p) => 0.0006 * noise(p[0] * 300, p[1] * 300, p[2] * 200); void r3;
  s.paint = (p, n, o) => { if (p[2] < -0.012) { const top = ss(-0.2, 0.6, n[1]); if (top > 0.4 && p[2] > -0.05) { o.c = mixc(o.c, V.mul(FUR, 0.62), top); o.m = top; } else o.m = 0; o.c = V.mul(o.c, 0.92 + 0.18 * noise(p[0] * 150, p[1] * 150, p[2] * 90)); if (n[1] < -0.3) o.c = mixc(o.c, hex('#a8766b'), 0.6); } };
  const m = s.mesh([-0.075, -0.075, -0.15], [0.05, 0.035, 0.05], 0.0034, 2600, 0.012);
  m.fluff(700, (p, n) => (p[2] > -0.045 && n[1] > -0.1 ? 0.018 : p[2] > -0.005 ? 0.018 : 0), () => [0, 0, -1], rng(2), 0.002); return m;
}
{ const o = hand(0.28), g = hand(1.05); save('handR', o); save('fistR', g); save('handL', o.mirrorX()); save('fistL', g.mirrorX()); }

// ---------------------------------------------------------------- oni
{
  const C = hex('#7a3a30'), D = hex('#43201c'), PALE = hex('#a37a68'), NAIL = hex('#1d1512'), s = new Sculpt(), sk = { c: C, soft: 0.02 };
  s.add(ell([0, 1.45, 0.01], [0.165, 0.19, 0.115]), { ...sk, k: 0.06 }); s.add(ell([0, 1.2, 0.012], [0.112, 0.17, 0.08]), { ...sk, k: 0.09 }); s.add(ell([0, 1.0, 0.012], [0.145, 0.1, 0.1]), { ...sk, k: 0.07 });
  s.mirror((d) => ell([d * 0.082, 1.49, -0.085], [0.09, 0.05, 0.016], 0, d * 0.25, d * 0.15), { ...sk, k: 0.03 }); s.mirror((d) => cap([d * 0.03, 1.585, -0.07], [d * 0.18, 1.6, -0.01], 0.013), { ...sk, k: 0.02 });
  s.add(cap([0, 1.55, 0.02], [0, 1.72, -0.03], 0.062, 0.052), { ...sk, k: 0.05 }); s.mirror((d) => cap([d * 0.018, 1.57, -0.075], [d * 0.05, 1.7, -0.03], 0.012), { ...sk, k: 0.015 }); s.mirror((d) => ell([d * 0.12, 1.6, 0.03], [0.09, 0.045, 0.05], 0, 0, d * -0.35), { ...sk, k: 0.05 });
  for (let i = 0; i < 6; i++) s.mirror((d) => chain([[d * 0.02, 1.44 - i * 0.036, -0.108 + i * 0.006], [d * 0.1, 1.42 - i * 0.036, -0.09 + i * 0.005], [d * 0.155, 1.44 - i * 0.034, 0.0]], [0.007, 0.0105, 0.007]), { ...sk, k: 0.014 });
  for (let i = 0; i < 9; i++) s.add(ell([0, 1.58 - i * 0.065, 0.115 - Math.abs(i - 2) * 0.006], [0.014, 0.02, 0.022]), { ...sk, k: 0.018 });
  for (let i = 0; i < 3; i++) s.mirror((d) => ell([d * 0.032, 1.23 - i * 0.062, -0.068], [0.03, 0.028, 0.018]), { ...sk, k: 0.016 });
  s.mirror((d) => ell([d * 0.215, 1.565, 0.02], [0.075, 0.062, 0.062]), { ...sk, k: 0.04 });
  s.mirror((d) => chain([[d * 0.2, 1.56, 0.02], [d * 0.36, 1.565, 0.02], [d * 0.55, 1.56, 0.02], [d * 0.64, 1.56, 0.02], [d * 0.89, 1.56, 0.02]], [0.052, 0.05, 0.036, 0.045, 0.026]), { ...sk, k: 0.03 });
  s.mirror((d) => ell([d * 0.37, 1.56, -0.02], [0.09, 0.035, 0.03]), { ...sk, k: 0.03 }); s.mirror((d) => sph([d * 0.555, 1.56, 0.052], 0.017), { ...sk, k: 0.02 });
  s.mirror((d) => ell([d * 0.945, 1.558, 0.015], [0.055, 0.02, 0.046]), { ...sk, k: 0.03 });
  for (let f = 0; f < 4; f++) { const z = -0.028 + f * 0.027, l = [0.15, 0.18, 0.175, 0.14][f], q = (f - 1.5) * 0.04; s.mirror((d) => chain([[d * 0.975, 1.558, z], [d * (0.985 + l * 0.42), 1.563, z + q * 0.4], [d * (0.985 + l * 0.75), 1.55, z + q * 0.7]], [0.0125, 0.0115, 0.009]), { ...sk, k: 0.01 }); s.mirror((d) => sph([d * (0.985 + l * 0.42), 1.566, z + q * 0.4], 0.013), { ...sk, k: 0.006 }); s.mirror((d) => cap([d * (0.985 + l * 0.72), 1.553, z + q * 0.7], [d * (0.985 + l * 1.12), 1.522, z + q], 0.0085, 0.0015), { c: NAIL, k: 0.004, soft: 0.003 }); }
  s.mirror((d) => chain([[d * 0.93, 1.555, -0.03], [d * 0.975, 1.55, -0.075], [d * 1.01, 1.54, -0.1]], [0.015, 0.0125, 0.01]), { ...sk, k: 0.012 }); s.mirror((d) => cap([d * 1.005, 1.541, -0.098], [d * 1.045, 1.52, -0.118], 0.008, 0.0015), { c: NAIL, k: 0.004, soft: 0.003 });
  s.mirror((d) => chain([[d * 0.105, 1.0, 0.005], [d * 0.118, 0.8, -0.02], [d * 0.12, 0.54, -0.015], [d * 0.12, 0.4, 0.03], [d * 0.12, 0.1, 0.03]], [0.085, 0.076, 0.048, 0.052, 0.03]), { ...sk, k: 0.04 }); s.mirror((d) => ell([d * 0.12, 0.545, -0.05], [0.034, 0.042, 0.024]), { ...sk, k: 0.02 }); s.mirror((d) => ell([d * 0.122, 0.39, 0.055], [0.036, 0.1, 0.03]), { ...sk, k: 0.03 });
  s.mirror((d) => chain([[d * 0.12, 0.05, 0.075], [d * 0.122, 0.06, 0.0], [d * 0.13, 0.03, -0.1]], [0.033, 0.036, 0.032]), { ...sk, k: 0.03 }); for (let t = 0; t < 4; t++) { s.mirror((d) => cap([d * (0.1 + t * 0.021), 0.022, -0.1], [d * (0.098 + t * 0.024), 0.018, -0.155 + Math.abs(t - 0.6) * 0.008], 0.014, 0.012), { ...sk, k: 0.008 }); s.mirror((d) => cap([d * (0.098 + t * 0.024), 0.02, -0.158 + Math.abs(t - 0.6) * 0.008], [d * (0.097 + t * 0.026), 0.006, -0.198 + Math.abs(t - 0.6) * 0.008], 0.009, 0.002), { c: NAIL, k: 0.003, soft: 0.003 }); }
  const vein = (p) => { const n = Math.abs(noise(p[0] * 13, p[1] * 9, p[2] * 13)); return ss(0.07, 0, n); };
  s.disp = (p) => 0.0022 * noise(p[0] * 55, p[1] * 55, p[2] * 55) + 0.0012 * noise(p[0] * 130, p[1] * 130, p[2] * 130) + 0.0024 * vein(p);
  const tone = (p, n, o) => { const nail = o.c[0] < 0.05; if (nail) return; o.c = mixc(o.c, D, clamp(0.5 + 0.7 * noise(p[0] * 7, p[1] * 6, p[2] * 7)) * 0.55); o.c = mixc(o.c, PALE, 0.35 * ss(0.2, 0.7, noise(p[0] * 21, p[1] * 21, p[2] * 21))); o.c = mixc(o.c, hex('#2a0c12'), vein(p) * 0.45); const ends = Math.max(ss(0.75, 1.02, Math.abs(p[0])), ss(0.35, 0.05, p[1])); o.c = mixc(o.c, hex('#1f0f0e'), ends * 0.75); };
  s.paint = tone;
  const bones = ONI_BONES.map(([n, , p], i) => { const ch = ONI_BONES.find((b) => b[1] === n && !(n === 'chest' && b[0].startsWith('arm')) && !(n === 'hips' && b[0].startsWith('leg'))); let e = ch ? ch[2] : p; if (n === 'head') e = [0, 1.86, -0.06]; if (n.startsWith('hand')) e = [Math.sign(p[0]) * 1.12, 1.55, 0.02]; if (n.startsWith('foot')) e = [p[0], 0.03, -0.14]; const c = cap(p, e, 0); return { n, i, seg: (q) => c(q) * (n === 'hips' ? 0.75 : n === 'chest' ? 0.7 : n === 'spine' ? 0.8 : 1) }; });
  const bi = Object.fromEntries(bones.map((b) => [b.n, b.i]));
  const m = s.mesh([-1.24, -0.02, -0.24], [1.24, 1.76, 0.2], 0.0125, 17000, 0.09); m.skin(bones, { pow: 5 });

  // the head is sculpted finer and overlaps the neck
  const h = new Sculpt(), o = [0, 1.79, -0.07], P = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z], hs = { c: C, soft: 0.01 };
  h.add(ell(P(0, 0.05, 0.03), [0.092, 0.105, 0.11]), { ...hs, k: 0.03 }); h.add(ell(P(0, -0.045, -0.03), [0.07, 0.085, 0.075]), { ...hs, k: 0.05 }); h.add(cap(P(0, -0.03, 0.06), P(0, -0.15, 0.06), 0.055, 0.05), { ...hs, k: 0.04 });
  h.mirror((d) => chain([P(d * 0.008, 0.03, -0.092), P(d * 0.035, 0.036, -0.09), P(d * 0.075, 0.066, -0.055)], [0.017, 0.019, 0.012]), { ...hs, k: 0.018 });
  h.mirror((d) => ell(P(d * 0.058, -0.022, -0.06), [0.03, 0.02, 0.028], 0, 0, d * 0.5), { ...hs, k: 0.018 }); h.mirror((d) => sph(P(d * 0.034, 0.004, -0.098), 0.021), { c: hex('#140506'), k: 0.012, cut: true, soft: 0.004 });
  h.add(chain([P(0, 0.018, -0.092), P(0, -0.018, -0.115)], [0.012, 0.02]), { ...hs, k: 0.018 }); h.mirror((d) => ell(P(d * 0.019, -0.024, -0.107), [0.014, 0.012, 0.014]), { ...hs, k: 0.008 }); h.mirror((d) => ell(P(d * 0.012, -0.031, -0.118), [0.006, 0.006, 0.008]), { c: hex('#140506'), k: 0.004, cut: true });
  h.add(ell(P(0, -0.085, -0.085), [0.052, 0.036, 0.055]), { c: hex('#1a0305'), k: 0.012, cut: true, soft: 0.004 }); h.add(chain([P(-0.055, -0.07, -0.07), P(-0.03, -0.05, -0.1), P(0, -0.046, -0.108), P(0.03, -0.05, -0.1), P(0.055, -0.07, -0.07)], [0.009, 0.01, 0.0095, 0.01, 0.009]), { c: D, k: 0.008, soft: 0.006 }); h.add(chain([P(-0.054, -0.085, -0.068), P(-0.03, -0.122, -0.09), P(0, -0.13, -0.096), P(0.03, -0.122, -0.09), P(0.054, -0.085, -0.068)], [0.009, 0.0105, 0.011, 0.0105, 0.009]), { c: D, k: 0.01, soft: 0.006 }); h.add(ell(P(0, -0.148, -0.065), [0.034, 0.024, 0.032]), { ...hs, k: 0.025 });
  h.mirror((d) => ell(P(d * 0.098, 0.0, 0.03), [0.01, 0.036, 0.024], 0.2, d * 0.6, d * -0.35), { ...hs, k: 0.01 }); h.mirror((d) => cap(P(d * 0.105, 0.02, 0.04), P(d * 0.135, 0.075, 0.055), 0.012, 0.002), { ...hs, k: 0.015 });
  for (let i = 0; i < 4; i++) h.add(chain([P(-0.05, 0.07 + i * 0.016, -0.075 + i * 0.012), P(0, 0.062 + i * 0.016, -0.09 + i * 0.01), P(0.05, 0.07 + i * 0.016, -0.075 + i * 0.012)], [0.002, 0.005, 0.002]), { ...hs, k: 0.012 });
  h.mirror((d) => chain([P(d * 0.03, -0.028, -0.1), P(d * 0.055, -0.055, -0.082), P(d * 0.062, -0.095, -0.066)], [0.003, 0.0055, 0.003]), { ...hs, k: 0.01 });
  h.disp = (p) => 0.0012 * noise(p[0] * 120, p[1] * 120, p[2] * 120) + 0.0014 * vein([p[0] * 1.6, p[1] * 1.6, p[2] * 1.6]);
  h.paint = (p, n, c) => { const dark = c.c[0] < 0.02; if (!dark) { tone([p[0], 1.2, p[2]], n, c); c.c = mixc(c.c, hex('#120405'), 0.8 * ss(0.036, 0.018, Math.hypot(Math.abs(p[0]) - 0.034, p[1] - o[1] - 0.004) + Math.max(0, p[2] - o[2] + 0.05))); } };
  const hm = h.mesh([-0.16, 1.6, -0.24], [0.16, 1.97, 0.11], 0.0058, 13000, 0.035);
  const horn = (d) => Mesh.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = i / 8; return P(d * (0.048 + 0.05 * Math.sin(t * 2.1)), 0.115 + t * 0.2, -0.035 - 0.05 * Math.sin(t * 1.6) + t * t * 0.09); }), (t) => 0.021 * (1 - t) ** 0.8 * (1 + 0.06 * Math.sin(t * 60)) + 0.0008, (t) => [...mixc(hex('#3a2a20'), hex('#cdb68c'), ss(0.1, 0.9, t)), 0], 12);
  hm.merge(horn(1)); hm.merge(horn(-1));
  const tooth = (x, y, z, dx, dy, dz, r) => hm.merge(Mesh.tube([0, 0.35, 0.7, 1].map((t) => P(x + dx * t + (dx ? 0 : 0), y + dy * t, z + dz * t - 0.006 * Math.sin(t * 3))), (t) => r * (1 - t * t * 0.95), (t) => [...mixc(hex('#7a5a36'), hex('#d9caa2'), t), 0], 7));
  for (let i = -4; i <= 4; i++) { const a = Math.abs(i), z = -0.1 + a * a * 0.0022, x = i * 0.0115; tooth(x, -0.052 - a * 0.0015, z, 0, a === 3 ? -0.034 : -0.017, 0, a === 3 ? 0.0068 : 0.0055); tooth(x * 0.98, -0.12 + a * 0.004, z + 0.012, 0, a === 2 ? 0.036 : 0.014, -0.002, a === 2 ? 0.0066 : 0.005); }
  // hair: long ribbons falling from the scalp
  const r = rng(77), hair = new Mesh(), wild = [...hex('#0b0a0c'), 0], tipc = [...hex('#1c1719'), 0];
  for (let k = 0; k < 620; k++) {
    const a = (r() * 1.72 - 0.86) * Math.PI + Math.PI / 2, el = 0.15 + r() * 1.3, dir = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]; if (dir[2] < -0.3 && el < 0.95) continue;
    let p = P(dir[0] * 0.094, 0.05 + dir[1] * 0.106, 0.03 + dir[2] * 0.112), v = V.mul([dir[0], dir[1] * 0.5 + 0.1, dir[2] * 0.9 + 0.15], 0.036), len = 9 + Math.floor(r() * 5), w = 0.0045 + r() * 0.005, pts = [p];
    const wob = r() * 9; for (let i = 0; i < len; i++) { v = V.add(v, [0, -0.0115, 0]); v = [v[0] * 0.86 + Math.sin(i * 0.9 + wob) * 0.0028, Math.max(-0.052, v[1]), v[2] * 0.86 + Math.cos(i * 0.7 + wob) * 0.0024]; p = V.add(p, v); const rr = Math.hypot(p[0], p[2] - 0.02), min = p[1] < 1.64 ? 0.15 + ss(1.64, 1.5, p[1]) * 0.03 : 0.075; if (rr < min) { p = [(p[0] / rr) * min, p[1], 0.02 + ((p[2] - 0.02) / rr) * min]; } if (p[1] < 1.72 && p[2] < -0.06) p[2] = -0.06 - r() * 0.02; pts.push(p); }
    const n = pts.length; for (let i = 0; i < n - 1; i++) { const t0 = i / (n - 1), t1 = (i + 1) / (n - 1), A = pts[i], B = pts[i + 1], out0 = V.norm([A[0], 0.25, A[2] + 0.02]), sd = V.norm(V.cross(V.sub(B, A), out0)), w0 = w * (1 - t0 ** 3), w1 = w * (1 - t1 ** 3), c0 = [...mixc(wild, tipc, t0).slice(0, 3), 0], c1 = [...mixc(wild, tipc, t1).slice(0, 3), 0]; const a0 = V.add(A, sd, w0), a1 = V.add(A, sd, -w0), b0 = V.add(B, sd, w1), b1 = V.add(B, sd, -w1), N = [out0, out0, out0]; hair.tri(a0, a1, b0, [c0, c0, c1], N); hair.tri(a1, b1, b0, [c0, c1, c1], N); }
  }
  hm.skin(bones, { fix: (p) => { const t = ss(1.66, 1.72, p[1]); return [[bi.head, t], [bi.neck, 1 - t]]; } });
  hair.skin(bones, { fix: (p) => { const t = ss(1.55, 1.74, p[1]), c = ss(1.62, 1.45, p[1]); return [[bi.head, t], [bi.neck, (1 - t) * (1 - c)], [bi.chest, (1 - t) * c]]; } });
  // torn cloth skirt and a rope belt
  const cloth = new Mesh(), cr = rng(5), cA = hex('#5d5344'), cB = hex('#241d18');
  for (let layer = 0; layer < 2; layer++) for (let k = 0; k < 20; k++) {
    const a0 = ((k + layer * 0.5) / 20) * Math.PI * 2, a1 = a0 + 0.36, len = 0.34 + cr() * 0.3, n = 7, sh = cr() * 6; let prev = null;
    for (let i = 0; i <= n; i++) { const t = i / n, y = 1.07 - t * len, rr = 0.158 + t * 0.075 + layer * 0.01 + 0.01 * Math.sin(t * 7 + sh), tear = i === n ? 0.35 + cr() * 0.3 : 1 - 0.1 * cr(), am = (a0 + a1) / 2, hw = ((a1 - a0) / 2) * tear, e = 0.82; const mk = (a, dy = 0) => [Math.cos(a) * rr, y + dy, Math.sin(a) * rr * e + 0.012], c = [...V.mul(mixc(cA, cB, t * 0.8 + 0.2 * cr()), 0.8 + 0.3 * cr()), 0], q = [mk(am - hw, i === n ? (cr() - 0.5) * 0.09 : 0), mk(am + hw, i === n ? (cr() - 0.5) * 0.09 : 0), c]; if (prev) { const nn = V.norm([Math.cos(am), 0.15, Math.sin(am)]), N = [nn, nn, nn]; cloth.tri(prev[0], prev[1], q[0], [prev[2], prev[2], c], N); cloth.tri(prev[1], q[1], q[0], [prev[2], c, c], N); } prev = q; }
  }
  const rope = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2; rope.push([Math.cos(a) * 0.166, 1.075 + Math.sin(a * 2) * 0.006, Math.sin(a) * 0.137 + 0.012]); } const RC = hex('#8a7448'); for (const q of [0, 1, 2]) cloth.merge(Mesh.tube(rope.map((p, i) => { const a = i * 0.9 + q * 2.094; return [p[0] * (1 + 0.06 * Math.cos(a)), p[1] + 0.011 * Math.sin(a), p[2] * (1 + 0.06 * Math.cos(a))]; }), 0.0105, [...RC, 0], 6, false));
  for (const x of [-0.09, 0, 0.09]) { let y = 1.06, z = -0.145; for (let i = 0; i < 4; i++) { const dx = i % 2 ? -0.012 : 0.012, c = [...hex('#c9c2ae'), 0], N = [0, 0, -1], w = 0.016; const a = [x + dx - w, y, z], b = [x + dx + w, y, z], c1 = [x - dx + w, y - 0.045, z - 0.004], d = [x - dx - w, y - 0.045, z - 0.004]; cloth.tri(a, b, c1, c, N); cloth.tri(a, c1, d, c, N); y -= 0.042; z -= 0.003; } }
  cloth.skin(bones, { fix: (p) => { const t = ss(1.05, 0.6, p[1]) * 0.75, l = ss(0.06, -0.06, p[0]); return [[bi.hips, 1 - t], [bi.legL, t * l], [bi.legR, t * (1 - l)]]; } });
  m.merge(hm); m.merge(cloth); save('oni', m); save('oniHair', hair);
  const eyes = new Mesh(); for (const d of [1, -1]) eyes.merge(Mesh.ball(P(d * 0.034, 0.004, -0.09), 0.0135, (a) => (a < 0.22 ? [0.02, 0, 0, 0] : a < 0.8 ? [...mixc([1, 0.78, 0.2], [1, 0.12, 0.02], ss(0.22, 0.8, a)), 0] : [0.5, 0.02, 0.01, 0]), 16, 18)); eyes.skin(bones, { fix: () => [[bi.head, 1]] }); save('oniEyes', eyes);
}

// ---------------------------------------------------------------- plushies (sitting, facing -z, ~24 cm tall, origin at the seat)
const PL = {
  rabbit: { a: '#c9bba6', b: '#efe6d8', ear: 'long' }, bear: { a: '#8a5a34', b: '#d9b184', ear: 'round' }, cat: { a: '#26242a', b: '#4a4650', ear: 'point' },
  frog: { a: '#5e8f3e', b: '#d7dfa6', ear: 'frog' }, panda: { a: '#ece7dc', b: '#ece7dc', limb: '#232126', ear: 'round', patch: 1 }, fox: { a: '#c8672a', b: '#f0e4d2', limb: '#4a2a1c', ear: 'point', snout: 1 },
  pig: { a: '#d99a9c', b: '#efc4c0', ear: 'flop', nose: 'pig' }, penguin: { a: '#27303e', b: '#eee9dc', ear: 'none', beak: '#d98a24', feet: '#d98a24', face: 1 },
  tanuki: { a: '#8b6c4c', b: '#dccaa8', limb: '#3a2a20', ear: 'round', patch: 1, snout: 1 }, axolotl: { a: '#e3aebb', b: '#f6dfe0', ear: 'gills', gill: '#b8395a' }, dragon: { a: '#3f7a63', b: '#dcc98a', ear: 'horn', horn: '#cdb27a', snout: 1 },
};
for (const [name, q] of Object.entries(PL)) {
  const a = { c: hex(q.a) }, b = { c: hex(q.b) }, l = { c: hex(q.limb || q.a) }, s = new Sculpt(), soft = 0.0025;
  s.add(ell([0, 0.062, 0.01], [0.05, 0.062, 0.042]), { ...a, k: 0.01 }); s.add(ell([0, 0.155, 0.002], [0.056, 0.05, 0.048]), { ...a, k: 0.012 });
  s.mirror((d) => cap([d * 0.04, 0.1, 0.0], [d * 0.072, 0.058, -0.016], 0.016, 0.019), { ...l, k: 0.006, soft }); s.mirror((d) => cap([d * 0.03, 0.022, 0.0], [d * 0.045, 0.02, -0.058], 0.021, 0.022), { ...l, k: 0.008, soft }); s.mirror((d) => ell([d * 0.046, 0.021, -0.076], [0.015, 0.016, 0.006]), { ...b, k: 0.002, soft });
  s.add(ell([0, 0.056, -0.022], [0.034, 0.043, 0.014]), { ...b, k: 0.004, soft });
  if (q.ear !== 'frog') s.add(ell([0, 0.14, -0.042], [q.snout ? 0.018 : 0.024, 0.016, q.snout ? 0.03 : 0.014]), { ...b, k: 0.008, soft });
  if (q.ear === 'long') { s.mirror((d) => chain([[d * 0.022, 0.19, 0.004], [d * 0.032, 0.235, 0.008], [d * (d > 0 ? 0.055 : 0.04), d > 0 ? 0.262 : 0.285, d > 0 ? -0.004 : 0.01]], [0.012, 0.0155, 0.01]), { ...a, k: 0.006, soft }); }
  if (q.ear === 'round') { s.mirror((d) => ell([d * 0.043, 0.195, 0.004], [0.02, 0.02, 0.011]), { ...l, k: 0.004, soft }); s.mirror((d) => ell([d * 0.043, 0.195, -0.008], [0.012, 0.012, 0.005]), { ...(q.limb ? l : b), k: 0.003, soft }); }
  if (q.ear === 'point') { s.mirror((d) => cap([d * 0.034, 0.185, 0.004], [d * 0.046, 0.222, 0.004], 0.018, 0.0045), { ...a, k: 0.006, soft }); s.mirror((d) => cap([d * 0.035, 0.188, -0.01], [d * 0.044, 0.211, -0.003], 0.009, 0.003), { ...b, k: 0.002, soft }); }
  if (q.ear === 'frog') { s.mirror((d) => sph([d * 0.031, 0.198, -0.008], 0.02), { ...a, k: 0.008, soft }); s.add(chain([[-0.036, 0.142, -0.036], [-0.018, 0.133, -0.047], [0, 0.131, -0.05], [0.018, 0.133, -0.047], [0.036, 0.142, -0.036]], [0.0012, 0.0022, 0.0022, 0.0022, 0.0012]), { c: hex('#2a3a18'), k: 0.002, cut: true, soft: 0.0015 }); }
  if (q.patch) s.mirror((d) => ell([d * 0.022, 0.162, -0.039], [0.013, 0.017, 0.012], 0, 0, d * -0.5), { ...l, k: 0.001, soft });
  if (name === 'fox') s.add(chain([[0, 0.03, 0.045], [0.045, 0.04, 0.08], [0.06, 0.085, 0.09]], [0.013, 0.023, 0.007]), { ...a, k: 0.008, soft }); if (name === 'cat') s.add(chain([[0, 0.025, 0.045], [-0.05, 0.02, 0.075], [-0.078, 0.06, 0.07], [-0.07, 0.1, 0.06]], [0.008, 0.008, 0.008, 0.006]), { ...a, k: 0.006, soft }); if (name === 'rabbit') s.add(sph([0, 0.04, 0.055], 0.017), { ...b, k: 0.004, soft });
  if (q.ear === 'flop') s.mirror((d) => chain([[d * 0.034, 0.196, 0.002], [d * 0.05, 0.207, -0.014], [d * 0.055, 0.19, -0.034]], [0.013, 0.013, 0.004]), { ...a, k: 0.005, soft });
  if (q.nose === 'pig') { s.add(ell([0, 0.146, -0.052], [0.017, 0.0135, 0.012]), { ...b, k: 0.003, soft }); s.mirror((d) => ell([d * 0.006, 0.146, -0.065], [0.0032, 0.005, 0.004]), { c: hex('#6b2f36'), k: 0.002, cut: true, soft: 0.001 }); s.add(chain([[0, 0.05, 0.05], [0.012, 0.062, 0.062], [0, 0.072, 0.066], [-0.008, 0.062, 0.07], [0.004, 0.055, 0.076]], [0.006, 0.0055, 0.005, 0.0045, 0.003]), { ...a, k: 0.002, soft }); }
  if (q.beak) { s.mirror((d) => ell([d * 0.02, 0.16, -0.034], [0.022, 0.025, 0.014]), { ...b, k: 0.004, soft }); s.add(ell([0, 0.147, -0.056], [0.013, 0.0075, 0.018]), { c: hex(q.beak), k: 0.001, soft: 0.001 }); s.mirror((d) => ell([d * 0.045, 0.012, -0.072], [0.021, 0.009, 0.024], 0, d * -0.2, 0), { c: hex(q.feet), k: 0.002, soft: 0.001 }); s.add(cap([0, 0.2, 0.0], [0, 0.216, 0.012], 0.007, 0.002), { ...a, k: 0.004, soft }); }
  if (q.ear === 'gills') { for (const [y, r, l2] of [[0.182, 0.55, 0.05], [0.162, 0.1, 0.056], [0.142, -0.35, 0.046]]) s.mirror((d) => chain([[d * 0.046, y, 0.006], [d * (0.046 + l2 * 0.6), y + l2 * r * 0.55, 0.014], [d * (0.046 + l2), y + l2 * r, 0.004]], [0.008, 0.0095, 0.003]), { c: hex(q.gill), k: 0.003, soft }); s.add(chain([[0, 0.03, 0.045], [0.02, 0.028, 0.085], [0.05, 0.04, 0.1]], [0.016, 0.015, 0.004]), { ...a, k: 0.008, soft }); s.add(chain([[-0.02, 0.137, -0.0435], [0, 0.133, -0.0465], [0.02, 0.137, -0.0435]], [0.0012, 0.0018, 0.0012]), { c: hex('#7a3348'), k: 0.002, cut: true, soft: 0.0015 }); }
  if (q.ear === 'horn') { const H = { c: hex(q.horn) }; s.mirror((d) => chain([[d * 0.024, 0.196, 0.004], [d * 0.034, 0.228, 0.016], [d * 0.03, 0.258, 0.034]], [0.0085, 0.0065, 0.0025]), { ...H, k: 0.002, soft: 0.0012 }); s.mirror((d) => cap([d * 0.032, 0.232, 0.018], [d * 0.05, 0.248, 0.012], 0.005, 0.002), { ...H, k: 0.002, soft: 0.0012 }); s.mirror((d) => cap([d * 0.05, 0.176, 0.008], [d * 0.074, 0.188, 0.016], 0.011, 0.003), { ...a, k: 0.005, soft }); s.add(chain([[0, 0.03, 0.045], [-0.045, 0.028, 0.08], [-0.08, 0.06, 0.078], [-0.074, 0.098, 0.066]], [0.016, 0.014, 0.009, 0.003]), { ...a, k: 0.008, soft }); for (let i = 0; i < 7; i++) { const t = i / 6, y = 0.212 - t * 0.165, z = [0.004, 0.034, 0.05, 0.047, 0.046, 0.054, 0.058][i]; s.add(cap([0, y, z - 0.006], [0, y + 0.004, z + 0.012], 0.0085, 0.0018), { c: hex('#b8543a'), k: 0.002, soft: 0.0012 }); } s.mirror((d) => chain([[d * 0.012, 0.144, -0.066], [d * 0.034, 0.138, -0.076], [d * 0.05, 0.15, -0.07]], [0.0022, 0.0018, 0.001]), { ...H, k: 0.001, soft: 0.001 }); }
  if (name === 'tanuki') { s.add(chain([[0, 0.03, 0.045], [0.05, 0.028, 0.078], [0.085, 0.06, 0.08]], [0.015, 0.024, 0.012]), { ...a, k: 0.008, soft }); s.add(ell([0.004, 0.207, -0.012], [0.026, 0.003, 0.017], 0.25, 0.4, 0.12), { c: hex('#5d8a3c'), k: 0.001, soft: 0.001 }); }
  // the belly was cut open and sewn shut: a puckered seam
  s.add(cap([0, 0.032, -0.0395], [0, 0.088, -0.0365], 0.0012), { c: hex('#5a3a30'), k: 0.006, cut: true, soft: 0.0015 });
  s.disp = (p) => 0.0011 * noise(p[0] * 330, p[1] * 330, p[2] * 330) + 0.0016 * noise(p[0] * 50, p[1] * 50, p[2] * 50);
  s.paint = (p, n, o) => { o.c = V.mul(o.c, 0.84 + 0.3 * noise(p[0] * 210, p[1] * 210, p[2] * 210) * 0.5 + 0.08); o.c = mixc(o.c, hex('#4b3a2c'), 0.28 * ss(0.1, 0.7, noise(p[0] * 28 + 3, p[1] * 28, p[2] * 28))); o.m = 0; };
  const m = s.mesh([-0.11, -0.01, -0.1], [0.11, 0.31, 0.12], 0.0036, 5200, 0.02);
  m.fluff(1100, () => 0.005, () => [0.2, -1, 0.1], rng(3), 0.0012);
  // crimson thread: stitches over the seam, the spare length wound round the body, and a loose end
  const red = [...hex('#b3101c'), 0], hit = (p, d) => { let q2 = p; for (let i = 0; i < 40; i++) { const e = s.dist(q2); q2 = V.add(q2, d, e * 0.9); if (Math.abs(e) < 1e-4) break; } return q2; };
  for (let i = 0; i < 8; i++) { const y = 0.034 + i * 0.0074, x = 0.0075, A = hit([-x, y - 0.002, -0.12], [0, 0, 1]), B = hit([x, y + 0.002, -0.12], [0, 0, 1]), mid = V.add(V.lerp(A, B, 0.5), [0, 0, -0.0024]); m.merge(Mesh.tube([V.add(A, [0, 0, 0.0015]), V.add(A, [0.001, 0, -0.0012]), mid, V.add(B, [-0.001, 0, -0.0012]), V.add(B, [0, 0, 0.0015])], 0.0012, red, 5)); }
  const wrap = []; for (let i = 0; i <= 210; i++) { const t = i / 210, an = t * Math.PI * 2 * 5 - Math.PI / 2, y = 0.045 + 0.055 * t + 0.008 * Math.sin(an * 1 + t * 5), d = [-Math.cos(an), -0, -Math.sin(an)], st = [Math.cos(an) * 0.16, y, Math.sin(an) * 0.16], h2 = hit(st, d); wrap.push(V.add(h2, d, -0.0011)); } m.merge(Mesh.tube(wrap, 0.00125, red, 5));
  const e0 = wrap[wrap.length - 1], tail = []; for (let i = 0; i <= 14; i++) { const t = i / 14; tail.push([e0[0] + 0.012 * Math.sin(t * 5), e0[1] - t * 0.075, e0[2] - 0.004 - 0.012 * Math.sin(t * 2.4)]); } m.merge(Mesh.tube(tail, 0.00115, red, 5));
  // eyes: one glassy bead, one sewn button
  const eyeAt = (x, y) => hit([x, y, -0.14], [0, 0, 1]), ex = q.ear === 'frog' ? 0.031 : 0.021, ey = q.ear === 'frog' ? 0.2 : 0.163, E1 = eyeAt(-ex, ey), E2 = eyeAt(ex, ey);
  m.merge(Mesh.ball(E1, 0.0068, () => [0.006, 0.006, 0.008, 0], 14, 10)); m.merge(Mesh.ball(V.add(E1, [-0.002, 0.0025, -0.0058]), 0.0014, () => [0.9, 0.9, 0.9, 0], 6, 5)); m.merge(Mesh.ball(E2, [0.0085, 0.0085, 0.0026], () => [...hex(name === 'cat' ? '#b8892c' : '#1a1518'), 0], 16, 8)); for (const [x, y] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) m.merge(Mesh.ball(V.add(E2, [x * 0.0022, y * 0.0022, -0.0026]), 0.0011, () => red, 6, 4));
  if (!q.nose && !q.beak && !['frog', 'gills'].includes(q.ear)) m.merge(Mesh.ball(hit([0, 0.147, -0.14], [0, 0, 1]), [0.0055, 0.004, 0.003], () => [...hex(name === 'rabbit' ? '#a8606a' : '#17120f'), 0], 10, 8));
  save('plush_' + name, m);
}
void box; mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
const b = pack(out); writeFileSync(new URL('../public/models.bin', import.meta.url), b); console.log((b.length / 1024).toFixed(0), 'KB');
