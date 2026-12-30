// What floats in front of the player: ritual steps, timer, messages, fades and the peephole of a hiding place.
import * as THREE from 'three';
const STEPS = [['Take the plush from your waist'], ['Go to the bathroom'], ['Put the plush in the bath water'], ['Stab the plush, set it on the counter'], ['Put your box TV down in a room'], ['Hide in the same room as your TV'], ['Stay hidden until the time is up'], ['Return to the bathroom. Salt water!']];
export class Hud {
  constructor(camera) {
    this.cam = camera; this.g = new THREE.Group(); camera.add(this.g);
    const pane = (w, h, sw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, (sw * h) / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 50; return { c, x: c.getContext('2d'), t, m, sig: '' }; };
    this.main = pane(1024, 640, 0.78); this.msg = pane(1024, 150, 0.86); this.g.add(this.main.m); camera.add(this.msg.m); this.msg.m.position.set(0, -0.12, -1.0); this.msg.m.visible = false; this.main.m.visible = false; this.toastT = 0; this.H = 640;
    this.fadeM = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 1, depthTest: false, depthWrite: false, fog: false })); this.fadeM.renderOrder = 100; camera.add(this.fadeM); this.fade = 1; this.fadeTo = 0; this.fadeRate = 2;
    this.shrouds = {}; this.shroud = null; this.sway = new THREE.Vector2(); this.lastQ = new THREE.Quaternion();
  }
  toast(t, s = 3.5, c = '#fff') { const { x, m, t: tx } = this.msg; x.clearRect(0, 0, 1024, 150); let z = 56; x.font = `${z}px "DotGothic16", monospace`; while (x.measureText(t).width > 980 && z > 26) x.font = `${(z -= 2)}px "DotGothic16", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + 50; x.fillStyle = 'rgba(5,6,16,.82)'; x.fillRect(512 - w / 2, 30, w, 90); x.fillStyle = c; x.fillText(t, 512, 77); tx.needsUpdate = true; m.visible = true; this.toastT = s; }
  /** s: { step 1..8, big, timer, note, warn, arrow, list } or null to hide */
  steps(s) {
    const P = this.main; P.m.visible = !!s; if (!s) return; const sig = JSON.stringify(s); if (sig === P.sig) return; P.sig = sig; const { x } = P, F = (z) => { x.font = `${z}px "DotGothic16", monospace`; }; x.clearRect(0, 0, 1024, 640); x.textBaseline = 'middle';
    const list = s.list || STEPS.map((q) => q[0]), H = this.H = s.big ? 280 + 45 * list.length : 268; x.fillStyle = 'rgba(6,8,22,.8)'; x.fillRect(0, 0, 1024, H); x.fillStyle = s.warn ? '#c01c24' : '#0b1f8f'; x.fillRect(0, 0, 1024, 108); x.fillStyle = '#fff'; x.textAlign = 'left'; F(54); x.fillText(s.title, 26, 56); if (s.timer) { x.textAlign = 'right'; F(88); x.fillStyle = s.warn ? '#fff' : '#ffe14d'; x.fillText(s.timer, 1000, 58); }
    x.textAlign = 'left'; F(44); x.fillStyle = '#ffe14d'; const words = s.note.split(' '); let l = '', y = 148; for (const w of words) { if (x.measureText(l + w).width > 970) { x.fillText(l, 26, y); l = ''; y += 50; } l += w + ' '; } x.fillText(l, 26, y);
    if (s.arrow !== undefined && s.arrow !== null) { x.save(); x.translate(955, 215); x.rotate(-s.arrow); x.fillStyle = '#6df0ff'; x.beginPath(); x.moveTo(0, -38); x.lineTo(27, 28); x.lineTo(0, 12); x.lineTo(-27, 28); x.fill(); x.restore(); }
    if (s.big) list.forEach((t, i) => { const n = i + 1, yy = 272 + i * 45, d = n < s.step, on = n === s.step; if (on) { x.fillStyle = 'rgba(255,225,77,.18)'; x.fillRect(12, yy - 22, 1000, 44); } F(37); x.fillStyle = d ? '#5fae7c' : on ? '#fff' : '#7f8bc4'; x.fillText(d ? '✓' : String(n), 30, yy); x.fillText(t, 84, yy); if (d) { x.fillRect(84, yy, x.measureText(t).width, 3); } }); P.t.needsUpdate = true;
  }
  tint(c = 0) { this.fadeM.material.color.set(c); }
  fadeOut(rate = 2.5) { this.fadeTo = 1; this.fadeRate = rate; } fadeIn(rate = 1.6) { this.fadeTo = 0; this.fadeRate = rate; }
  /** peephole around the player's head; null to remove */
  hide(view, pos, yaw, parent) {
    if (this.shroud) { this.shroud.removeFromParent(); this.shroud = null; } if (!view) return;
    this.shroud = this.shrouds[view] ||= (() => {
      const R = 0.34, Z = -0.2, s = new THREE.Shape([[-R, -R], [R, -R], [R, R], [-R, R]].map((p) => new THREE.Vector2(...p))), hole = (pts) => s.holes.push(new THREE.Path(pts.map((p) => new THREE.Vector2(...p)))), box = (x0, y0, x1, y1) => hole([[x0, y0], [x0, y1], [x1, y1], [x1, y0]]);
      if (view === 'slit') box(-0.3, -0.055, 0.3, 0.05); if (view === 'slats') for (let i = -4; i <= 4; i++) box(-0.25, i * 0.036 - 0.011, 0.25, i * 0.036 + 0.011); if (view === 'crack') box(-0.05, -0.32, 0.055, 0.32); if (view === 'round') hole(Array.from({ length: 32 }, (_, i) => { const a = (-i / 32) * Math.PI * 2, r = 0.115 + 0.006 * Math.sin(i * 2.7); return [Math.cos(a) * r, Math.sin(a) * r]; })); if (view === 'cloth') hole([[-0.24, -0.33], [-0.17, -0.1], [-0.08, 0.03], [0.03, 0.075], [0.11, 0.0], [0.19, -0.12], [0.25, -0.33]]);
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x070505, side: THREE.DoubleSide, fog: false }), edge = new THREE.MeshBasicMaterial({ color: 0x1a120d, side: THREE.DoubleSide, fog: false }); const f = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); f.position.z = Z; const f2 = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), edge); f2.position.z = Z - 0.015; g.add(f, f2); const wall = (rx, ry, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), mat); m.rotation.set(rx, ry, 0); m.position.set(x, y, z); g.add(m); }; const zc = Z + R; wall(0, 0, 0, 0, Z + 2 * R); wall(0, Math.PI / 2, -R, 0, zc); wall(0, Math.PI / 2, R, 0, zc); wall(Math.PI / 2, 0, 0, R, zc); wall(Math.PI / 2, 0, 0, -R, zc); return g;
    })(); this.shroud.position.copy(pos); this.shroud.rotation.y = yaw; parent.add(this.shroud);
  }
  update(dt, vr) {
    this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt * this.fadeRate); this.fadeM.material.opacity = this.fade; this.fadeM.visible = this.fade > 0.003; if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.msg.m.visible = false; this.msg.m.material.opacity = Math.min(1, this.toastT * 2);
    if (vr) { const k = 0.66; this.main.m.scale.setScalar(k); this.main.m.position.set(-0.5, -((640 - this.H) / 2) * (0.78 / 1024) * k, -0.94); this.main.m.rotation.set(0, 0.48, 0); this.msg.m.position.set(0, -0.2, -1); } else { const a = this.cam.aspect, h = Math.tan((this.cam.fov * Math.PI) / 360), k = Math.min(1.12, a * 0.66); this.main.m.scale.setScalar(k); this.main.m.rotation.set(0, 0, 0); this.main.m.position.set(-h * a + 0.39 * k + 0.02, h - 0.244 * k - 0.02, -1); this.msg.m.position.set(0, -h + 0.2, -1); this.msg.m.scale.setScalar(Math.min(1, a * 1.2)); }
  }
}
