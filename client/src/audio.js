// All sound is synthesised, so there are no audio files to load.
import * as THREE from 'three';
const _p = new THREE.Vector3(), _f = new THREE.Vector3(), _u = new THREE.Vector3();
export class Sound {
  constructor() { this.ctx = null; this.vol = 0.8; this.loops = {}; }
  /** must be called from a click */
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const C = this.ctx = new (self.AudioContext || self.webkitAudioContext)({ latencyHint: 'interactive' }); this.comp = C.createDynamicsCompressor(); this.comp.connect(C.destination); this.out = C.createGain(); this.out.gain.value = this.vol; this.out.connect(this.comp);
    const n = C.sampleRate * 2, mk = (f) => { const b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); f(d); return b; }; this.white = mk((d) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }); this.brown = mk((d) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * 0.02) / 1.02; d[i] = v * 3.5; } });
    // short dark room reverb
    const l = C.sampleRate * 1.6, ir = C.createBuffer(2, l, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < l; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / l, 3.2); } this.rev = C.createConvolver(); this.rev.buffer = ir; const rg = C.createGain(); rg.gain.value = 0.22; this.rev.connect(rg); rg.connect(this.out);
    this.pending?.forEach((f) => f()); this.pending = null;
  }
  volume(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  listener(cam) { const C = this.ctx; if (!C) return; const L = C.listener; cam.getWorldPosition(_p); _f.set(0, 0, -1).transformDirection(cam.matrixWorld); _u.set(0, 1, 0).transformDirection(cam.matrixWorld); if (L.positionX) { const t = C.currentTime + 0.02, s = (a, v) => a.linearRampToValueAtTime(v, t); s(L.positionX, _p.x); s(L.positionY, _p.y); s(L.positionZ, _p.z); s(L.forwardX, _f.x); s(L.forwardY, _f.y); s(L.forwardZ, _f.z); s(L.upX, _u.x); s(L.upY, _u.y); s(L.upZ, _u.z); } else { L.setPosition(_p.x, _p.y, _p.z); L.setOrientation(_f.x, _f.y, _f.z, _u.x, _u.y, _u.z); } }
  panner(pos, ref = 1, roll = 1.4) { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; this.move(p, pos); return p; }
  move(p, v) { if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else p.setPosition(v.x, v.y, v.z); }
  #dest(pos, ref) { if (!pos) return this.out; const p = this.panner(pos, ref); p.connect(this.out); p.connect(this.rev); return p; }
  tone(f0, f1, dur, { type = 'sine', g = 0.2, at = 0, pos, ref, a = 0.005 } = {}) { const C = this.ctx; if (!C) return; const t = C.currentTime + at, o = C.createOscillator(), v = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v); v.connect(this.#dest(pos, ref)); o.start(t); o.stop(t + dur + 0.05); }
  noise(dur, { f = 1000, f1 = f, q = 1, type = 'bandpass', g = 0.3, at = 0, pos, ref, brown, a = 0.003 } = {}) { const C = this.ctx; if (!C) return; const t = C.currentTime + at, s = C.createBufferSource(), b = C.createBiquadFilter(), v = C.createGain(); s.buffer = brown ? this.brown : this.white; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(v); v.connect(this.#dest(pos, ref)); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  play(k, pos) {
    const n = (d, o) => this.noise(d, { pos, ...o }), t = (a, b, d, o) => this.tone(a, b, d, { pos, ...o });
    switch (k) {
      case 'click': t(1250, 1250, 0.05, { type: 'square', g: 0.05 }); n(0.02, { f: 3200, g: 0.12 }); break;
      case 'hover': t(900, 900, 0.02, { type: 'square', g: 0.018 }); break;
      case 'deny': t(210, 190, 0.16, { type: 'square', g: 0.07 }); t(210, 190, 0.16, { type: 'square', g: 0.07, at: 0.2 }); break;
      case 'buy': [660, 880, 1320].forEach((f, i) => t(f, f, 0.16, { type: 'square', g: 0.05, at: i * 0.08 })); break;
      case 'grab': n(0.06, { f: 700, g: 0.25 }); break;
      case 'tap': n(0.07, { f: 260 + Math.random() * 120, q: 0.8, g: 0.22 }); break;
      case 'drop': n(0.1, { f: 300, g: 0.4 }); t(140, 70, 0.1, { g: 0.2 }); break;
      case 'vhs': n(0.12, { f: 1400, g: 0.25 }); t(110, 80, 0.12, { type: 'square', g: 0.09, at: 0.16 }); n(0.5, { f: 500, f1: 900, q: 3, g: 0.12, at: 0.25 }); n(0.05, { f: 2000, g: 0.3, at: 0.72 }); break;
      case 'tick': t(1050, 1050, 0.05, { type: 'square', g: 0.04 }); break;
      case 'splash': n(0.7, { f: 900, f1: 320, q: 0.7, g: 0.5 }); for (let i = 0; i < 7; i++) t(500 + Math.random() * 900, 900 + Math.random() * 900, 0.06, { g: 0.07, at: 0.1 + Math.random() * 0.6 }); break;
      case 'drip': t(700 + Math.random() * 500, 1500, 0.07, { g: 0.09 }); break;
      case 'stab': n(0.13, { f: 2400, f1: 500, g: 0.5 }); n(0.25, { f: 260, q: 0.8, g: 0.7, at: 0.04 }); t(95, 45, 0.25, { g: 0.5, at: 0.03 }); break;
      case 'swish': n(0.22, { f: 700, f1: 2600, q: 1.5, g: 0.16, a: 0.08 }); break;
      case 'gulp': t(190, 90, 0.14, { g: 0.3 }); t(120, 230, 0.09, { g: 0.2, at: 0.15 }); break;
      case 'spit': n(0.55, { f: 3000, f1: 1300, q: 0.6, g: 0.45, a: 0.03 }); break;
      case 'bell': [196, 392.6, 541, 803, 1290].forEach((f, i) => t(f, f * 0.998, 5.5 - i * 0.8, { g: 0.16 / (i + 1), a: 0.004 })); break;
      case 'rise': n(3, { f: 180, f1: 420, q: 0.7, g: 0.6, a: 1 }); t(38, 58, 3.2, { type: 'sawtooth', g: 0.16, a: 1.6 }); break;
      case 'growl': for (let i = 0; i < 3; i++) t(58 + i * 7, 39 + i * 4, 1.5, { type: 'sawtooth', g: 0.13, a: 0.25 }); n(1.4, { f: 210, q: 2, g: 0.3, a: 0.3 }); break;
      case 'step': t(74, 36, 0.2, { g: 0.7, ref: 1.8 }); n(0.16, { f: 170, q: 0.7, g: 0.7, ref: 1.8 }); if (Math.random() < 0.35) n(0.35, { f: 520 + Math.random() * 380, f1: 640, q: 16, g: 0.5, at: 0.06 }); break;
      case 'thud': t(96, 42, 0.16, { g: 0.6 }); n(0.12, { f: 240, q: 0.7, g: 0.6 }); n(0.1, { f: 1500, f1: 500, g: 0.16, at: 0.02 }); break;
      case 'crack': for (let i = 0; i < 4; i++) n(0.03, { f: 2600 - i * 380, q: 1.2, g: 0.9, at: i * 0.028 + Math.random() * 0.01, ref: 2 }); t(190, 60, 0.09, { type: 'square', g: 0.2, ref: 2 }); break;
      case 'gush': n(0.9, { f: 1300, f1: 380, q: 0.7, g: 0.5, a: 0.02, ref: 1.6 }); for (let i = 0; i < 9; i++) t(260 + Math.random() * 380, 520 + Math.random() * 420, 0.05, { g: 0.1, at: 0.08 + Math.random() * 0.8, ref: 1.6 }); break;
      case 'eat': for (let i = 0; i < 5; i++) { const q = i * 0.21 + Math.random() * 0.04; n(0.05, { f: 2100 - i * 150, q: 1, g: 0.8, at: q, ref: 2 }); n(0.13, { f: 520, f1: 260, q: 1.4, g: 0.8, at: q + 0.05, ref: 2 }); } t(150, 60, 0.3, { g: 0.6, at: 1.1, ref: 2 }); break;
      case 'sonar': t(1420, 1390, 1.9, { g: 0.16, a: 0.004 }); t(2130, 2085, 1.1, { g: 0.035, a: 0.004 }); t(1420, 1390, 1.5, { g: 0.055, at: 0.42 }); t(1420, 1390, 1.2, { g: 0.022, at: 0.84 }); t(82, 60, 0.35, { g: 0.22 }); break;
      case 'screech': for (const [f, d] of [[1180, 0], [1247, 0.02], [1760, 0.04], [2489, 0.05]]) { t(f * 0.7, f * 1.5, 0.35, { type: 'sawtooth', g: 0.12, a: 0.05, at: d, ref: 4 }); t(f * 1.5, f * 1.1, 1.4, { type: 'sawtooth', g: 0.12, a: 0.02, at: 0.33 + d, ref: 4 }); } n(1.8, { f: 2900, f1: 4200, q: 2.5, g: 0.9, a: 0.08, ref: 4 }); n(1.7, { f: 900, f1: 1700, q: 5, g: 0.9, a: 0.1, ref: 4 }); break;
      case 'soulin': n(1.2, { f: 1900, f1: 260, q: 3, g: 0.4, a: 0.5 }); for (const f of [523, 659]) t(f, f * 0.5, 1.2, { g: 0.07, a: 0.4 }); break;
      case 'soul': for (const [f, d] of [[659, 0], [784, 0.12], [988, 0.24]]) t(f, f * 0.94, 1.7, { g: 0.08, a: 0.3, at: d, ref: 3 }); n(1.7, { f: 700, f1: 2400, q: 4, g: 0.35, a: 0.4, ref: 3 }); break;
      case 'last': for (const f of [49, 98, 103.8, 147]) t(f, f * 0.97, 4.5, { type: 'sawtooth', g: 0.07, a: 0.01 }); t(64, 28, 1.6, { g: 0.9 }); n(2.4, { f: 180, q: 0.6, g: 0.6 }); break;
      case 'creak': n(0.9, { f: 480, f1: 760, q: 22, g: 1.2, a: 0.2 }); break;
      case 'scream': n(1.5, { f: 1100, f1: 2300, q: 1.2, g: 0.9 }); for (const f of [311, 466, 622, 740, 932]) t(f, f * 1.35, 1.5, { type: 'sawtooth', g: 0.17 }); t(70, 30, 1.2, { g: 0.9 }); break;
      case 'heart': t(62, 40, 0.13, { g: 0.55 }); t(55, 36, 0.13, { g: 0.4, at: 0.2 }); break;
      case 'win': [392, 523, 659, 784].forEach((f, i) => t(f, f, 1.3, { type: 'triangle', g: 0.12, at: i * 0.13 })); break;
      case 'lose': [220, 207, 196, 130].forEach((f, i) => t(f, f * 0.98, 1.2, { type: 'triangle', g: 0.16, at: i * 0.35 })); break;
      case 'tvon': t(15000, 90, 0.35, { g: 0.05 }); n(0.2, { f: 3000, g: 0.2 }); break;
      case 'tvoff': t(900, 40, 0.22, { type: 'square', g: 0.06 }); break;
      case 'beam': n(3.2, { f: 240, f1: 2600, q: 1.6, g: 0.55, a: 0.12, ref: 2 }); t(70, 260, 3.2, { type: 'sawtooth', g: 0.2, a: 0.1, ref: 2 }); t(73, 274, 3.2, { type: 'sawtooth', g: 0.2, a: 0.1, ref: 2 }); n(0.3, { f: 3400, f1: 900, g: 0.6, ref: 2 }); break;
      case 'gasp': n(0.5, { f: 900, f1: 2100, q: 2.2, g: 0.4, a: 0.2 }); break;
      case 'suck': n(1.9, { f: 2600, f1: 180, q: 1.4, g: 0.8, a: 0.9, ref: 2 }); t(420, 46, 1.9, { type: 'triangle', g: 0.35, a: 0.5, ref: 2 }); for (const f of [620, 745]) t(f, f * 0.42, 1.7, { type: 'sawtooth', g: 0.07, a: 0.2, ref: 2 }); break;
      case 'gulped': t(120, 30, 0.7, { g: 0.9, ref: 2 }); n(0.3, { f: 200, q: 0.7, g: 0.8, ref: 2 }); break;
      case 'seize': n(0.12, { f: 380, q: 0.8, g: 0.8, ref: 2 }); t(110, 60, 0.16, { g: 0.5, ref: 2 }); break;
      case 'rip': for (let i = 0; i < 6; i++) n(0.07, { f: 1500 + i * 260, q: 2, g: 0.5, at: i * 0.035, ref: 2 }); n(0.4, { f: 700, f1: 2400, q: 0.8, g: 0.8, ref: 2 }); t(160, 50, 0.3, { g: 0.7, at: 0.16, ref: 2 }); t(420, 980, 0.12, { type: 'square', g: 0.12, at: 0.3, ref: 2 }); break;
      case 'moan': for (const [f, d] of [[196, 0], [233, 0.1], [294, 0.2]]) t(f, f * 0.72, 2.2, { type: 'triangle', g: 0.12, a: 0.5, at: d, ref: 1.6 }); n(2, { f: 620, f1: 320, q: 6, g: 0.6, a: 0.5, ref: 1.6 }); break;
      case 'ilost': this.lost(pos); break;
      case 'bag': n(0.5, { f: 900, f1: 300, q: 0.7, g: 0.7, a: 0.05, ref: 2 }); n(0.3, { f: 2200, f1: 1200, q: 0.8, g: 0.3, a: 0.1, at: 0.2, ref: 2 }); t(120, 50, 0.2, { g: 0.6, at: 0.42, ref: 2 }); this.whistle(pos); break;
      case 'muffled': { const s = 0.94 + Math.random() * 0.14; for (const [f, g] of [[330, 0.5], [660, 0.22], [990, 0.07]]) { t(f * s, f * s * 1.45, 0.3, { type: 'triangle', g, a: 0.09, ref: 4 }); t(f * s * 1.45, f * s * 0.95, 1.0, { type: 'triangle', g, a: 0.03, at: 0.27, ref: 4 }); } n(1.2, { f: 420, f1: 330, q: 1.6, g: 0.8, a: 0.12, ref: 4 }); for (let i = 0; i < 3; i++) n(0.1, { f: 190, q: 0.8, g: 0.8, at: 0.2 + i * 0.3 + Math.random() * 0.1, ref: 3 }); break; }   // through thick cloth: no highs left, and somebody kicking
      case 'crunch': for (let i = 0; i < 7; i++) { const q = i * 0.09 + Math.random() * 0.04; n(0.05, { f: 1500 + Math.random() * 900, q: 1.1, g: 0.85, at: q, ref: 2.5 }); t(210 - i * 12, 80, 0.07, { type: 'square', g: 0.14, at: q, ref: 2.5 }); } n(0.8, { f: 700, f1: 240, q: 0.8, g: 0.7, at: 0.35, ref: 2.5 }); break;
      case 'turn': for (let i = 0; i < 9; i++) n(0.04, { f: 2400 - i * 160, q: 1.2, g: 0.8, at: i * 0.08 + Math.random() * 0.03, ref: 3 }); for (const f of [2637, 3136, 3951]) t(f, f * 1.01, 1.8, { g: 0.05, at: 0.1, ref: 3 }); for (let i = 0; i < 3; i++) t(52 + i * 9, 88 + i * 12, 1.5, { type: 'sawtooth', g: 0.2, a: 0.5, at: 0.2, ref: 3 }); n(1.6, { f: 260, f1: 1900, q: 1.3, g: 0.8, a: 0.9, ref: 3 }); break;
      case 'revolver': n(0.05, { f: 2600, q: 0.5, g: 1.6, ref: 6 }); n(0.4, { f: 900, f1: 160, q: 0.6, g: 1.3, ref: 6 }); t(170, 38, 0.22, { g: 1, ref: 6 }); n(1.3, { f: 420, f1: 120, q: 0.6, g: 0.28, at: 0.08, ref: 9 }); break;
      case 'pistol': n(0.035, { f: 3200, q: 0.5, g: 1.5, ref: 6 }); n(0.26, { f: 1300, f1: 260, q: 0.6, g: 1.15, ref: 6 }); t(230, 60, 0.13, { g: 0.8, ref: 6 }); n(0.9, { f: 520, f1: 160, q: 0.6, g: 0.22, at: 0.06, ref: 9 }); n(0.02, { f: 4200, q: 3, g: 0.3, at: 0.07, ref: 3 }); break;
      case 'shotgun': n(0.07, { f: 1700, q: 0.4, g: 1.8, ref: 7 }); n(0.6, { f: 620, f1: 90, q: 0.5, g: 1.7, ref: 7 }); t(120, 28, 0.35, { g: 1.3, ref: 7 }); n(1.8, { f: 320, f1: 90, q: 0.6, g: 0.35, at: 0.1, ref: 10 }); break;
      case 'rifle': n(0.04, { f: 3600, q: 0.5, g: 1.9, ref: 8 }); n(0.45, { f: 1200, f1: 140, q: 0.6, g: 1.5, ref: 8 }); t(210, 34, 0.26, { g: 1.2, ref: 8 }); n(2.4, { f: 500, f1: 100, q: 0.6, g: 0.34, at: 0.09, ref: 12 }); break;
      case 'scrape': for (let i = 0; i < 3; i++) n(0.09, { f: 1500 + Math.random() * 900, f1: 700, q: 2.2, g: 0.7, at: i * 0.035, ref: 4 }); n(0.12, { f: 300, q: 1, g: 0.6, ref: 4 }); break;
      case 'empty': n(0.02, { f: 3400, q: 2, g: 0.5 }); t(900, 700, 0.03, { type: 'square', g: 0.05 }); break;
      case 'reload': for (const [a, f] of [[0, 2300], [0.35, 1700], [0.62, 1900], [0.9, 1700], [1.35, 2700]]) { n(0.03, { f, q: 3, g: 0.55, at: a }); t(f * 0.32, f * 0.24, 0.04, { type: 'square', g: 0.05, at: a + 0.01 }); } break;
      case 'nail': for (let i = 0; i < 3; i++) { n(0.03, { f: 2700, q: 2, g: 1, at: i * 0.17, ref: 3 }); t(430 + i * 40, 250, 0.09, { type: 'triangle', g: 0.5, at: i * 0.17, ref: 3 }); n(0.08, { f: 420, q: 1, g: 0.6, at: i * 0.17, ref: 3 }); } break;
      case 'splinter': n(0.05, { f: 1500, q: 1.2, g: 1.2, ref: 3 }); n(0.18, { f: 700, f1: 300, q: 1.4, g: 1.1, at: 0.02, ref: 3 }); t(170, 70, 0.16, { type: 'triangle', g: 0.8, ref: 3 }); for (let i = 0; i < 3; i++) n(0.02, { f: 2400 - i * 300, q: 2, g: 0.6, at: 0.06 + i * 0.05, ref: 3 }); break;
      case 'smash': n(0.5, { f: 900, f1: 200, q: 0.7, g: 1.4, ref: 4 }); for (let i = 0; i < 8; i++) { n(0.04, { f: 900 + Math.random() * 1900, q: 1.5, g: 1, at: i * 0.05 + Math.random() * 0.04, ref: 4 }); t(180 + Math.random() * 220, 90, 0.09, { type: 'triangle', g: 0.4, at: 0.05 + i * 0.07, ref: 4 }); } break;
      case 'drink': for (let i = 0; i < 3; i++) { t(200, 95, 0.12, { g: 0.3, at: i * 0.24 }); t(130, 240, 0.08, { g: 0.2, at: i * 0.24 + 0.12 }); } break;
      case 'bite': for (let i = 0; i < 4; i++) { n(0.05, { f: 1900 - i * 200, q: 1, g: 0.32, at: i * 0.18 }); n(0.1, { f: 480, f1: 260, q: 1.4, g: 0.25, at: i * 0.18 + 0.04 }); } break;
      case 'mend': n(0.35, { f: 2600, f1: 3400, q: 1.4, g: 0.3, a: 0.05 }); n(0.3, { f: 1500, f1: 1100, q: 1.2, g: 0.25, at: 0.4, a: 0.05 }); t(520, 780, 0.35, { g: 0.08, at: 0.55 }); break;
      case 'hit': n(0.05, { f: 1200, q: 0.8, g: 1, ref: 3 }); t(120, 46, 0.18, { g: 0.9, ref: 3 }); n(0.18, { f: 340, q: 0.7, g: 0.9, ref: 3 }); break;
      case 'quake': t(70, 24, 0.9, { g: 1.5, ref: 5 }); n(0.9, { f: 190, f1: 60, q: 0.6, g: 1.6, ref: 5 }); for (let i = 0; i < 10; i++) n(0.05, { f: 500 + Math.random() * 1400, q: 1.2, g: 0.6, at: 0.1 + Math.random() * 0.6, ref: 4 }); break;
      case 'breathe': n(1.35, { f: 500, f1: 1900, q: 1.6, g: 1.1, a: 1, ref: 4 }); break;
      case 'puff': n(0.5, { f: 700, f1: 240, q: 0.7, g: 0.9, a: 0.03, ref: 3 }); for (const f of [523, 659]) t(f, f * 0.55, 0.5, { g: 0.07, ref: 3 }); break;
      case 'radio': n(0.09, { f: 2600, g: 0.14 }); break;
    }
  }
  /** El Silbon whistles the scale, and the closer he is the further away it sounds */
  whistle(pos) { [523, 587, 659, 698, 784, 880, 988].forEach((f, i) => { this.tone(f * 1.5, f * 1.5 * (i === 6 ? 0.94 : 1.01), i === 6 ? 0.9 : 0.24, { g: 0.11, a: 0.03, at: 0.5 + i * 0.2, pos, ref: 3 }); this.noise(0.2, { f: f * 1.5, q: 14, g: 0.12, a: 0.03, at: 0.5 + i * 0.2, pos, ref: 3 }); }); }
  /** every monster can be told apart by its walk. The Gashadokuro makes no sound at all. */
  step(look, pos, own) {
    const g = own ? 0.85 : 1.7, ref = 3.6, rnd = Math.random, n = (d, o) => this.noise(d, { pos, ref, ...o, g: o.g * g }), t = (a, b, d, o) => this.tone(a, b, d, { pos, ref, ...o, g: o.g * g });
    switch (look) {
      case 'gasha': return;
      case 'ghoul': n(0.11, { f: 420, f1: 180, q: 0.8, g: 0.8 }); n(0.16, { f: 1900 + rnd() * 500, f1: 700, q: 1.2, g: 0.34, at: 0.02 }); for (let i = 0; i < 2; i++) t(300 + rnd() * 300, 620, 0.04, { g: 0.12, at: 0.05 + rnd() * 0.08 }); n(0.26, { f: 640, f1: 420, q: 1.6, g: 0.3, at: 0.16, a: 0.08 }); return; // wet slap, and the nails dragging after it
      case 'yurei': n(0.5, { f: 520, f1: 300, q: 0.9, g: 0.42, a: 0.18 }); if (rnd() < 0.5) t(1150 + rnd() * 500, 1900, 0.05, { g: 0.12, at: 0.28 }); if (rnd() < 0.3) n(0.4, { f: 460 + rnd() * 200, f1: 600, q: 20, g: 0.5, at: 0.1 }); return;   // a wet hem trailing over the boards, drops falling from it
      case 'banshee': n(0.025, { f: 3100, q: 1.4, g: 0.6 }); n(0.03, { f: 2300, q: 1.4, g: 0.5, at: 0.055 }); t(240, 120, 0.06, { type: 'triangle', g: 0.4 }); n(0.5, { f: 1500, f1: 900, q: 4, g: 0.2, a: 0.22, at: 0.05 }); return;   // bony toes and a hiss of breath
      case 'wraith': n(0.55, { f: 130, f1: 260, q: 0.8, g: 0.8, a: 0.22 }); for (let i = 0; i < 4; i++) { const f = 2300 + rnd() * 2600; t(f, f * 0.98, 0.16, { type: 'triangle', g: 0.055, at: 0.08 + rnd() * 0.28 }); } return;   // cold air and loose chain
      case 'silbon': t(150, 70, 0.12, { type: 'triangle', g: 0.55 }); n(0.09, { f: 520, q: 0.9, g: 0.55 }); for (let i = 0; i < 4; i++) { const f = 900 + rnd() * 900; t(f, f * 0.9, 0.035, { type: 'square', g: 0.09, at: 0.05 + i * 0.045 + rnd() * 0.02 }); n(0.025, { f: f * 2, q: 3, g: 0.3, at: 0.05 + i * 0.045 }); } return;   // a heavy limp, and the bones knocking in the sack
      case 'yokai': n(0.1, { f: 300, f1: 160, q: 0.8, g: 0.75 }); t(88, 48, 0.16, { g: 0.55 }); for (const f of [2637, 3951]) t(f * (0.99 + rnd() * 0.02), f, 0.5, { g: 0.05, at: 0.04 + rnd() * 0.05 }); n(0.3, { f: 2600, f1: 1400, q: 1.2, g: 0.13, a: 0.12, at: 0.06 }); return;   // a soft paw, a little bell and the swish of the tails
      default: t(74, 36, 0.2, { g: 0.7 }); n(0.16, { f: 170, q: 0.7, g: 0.7 }); n(0.06, { f: 900, f1: 400, q: 0.8, g: 0.28 }); if (rnd() < 0.35) n(0.35, { f: 520 + rnd() * 380, f1: 640, q: 16, g: 0.5, at: 0.06 });
    }
  }
  /** the song for the last hider. It is a file, so it is fetched while the round loads */
  music(on, url = 'last.mp3') {
    const C = this.ctx; if (!C) return; if (on === 'load' || on) { if (!this.song) { const a = new Audio(globalThis.ASSETS?.[url] ? 'data:audio/mpeg;base64,' + globalThis.ASSETS[url] : url); a.preload = 'auto'; a.loop = true; const v = C.createGain(); v.gain.value = 0; C.createMediaElementSource(a).connect(v); v.connect(this.out); this.song = { a, v }; a.load(); } }
    const s = this.song; if (!s || on === 'load') return; const t = C.currentTime; s.v.gain.cancelScheduledValues(t); s.v.gain.setTargetAtTime(on ? 0.62 : 0, t, on ? 0.25 : 0.5); clearTimeout(s.stop); if (on) { if (s.a.paused) { s.a.currentTime = 0; s.a.play().catch(() => {}); } } else s.stop = setTimeout(() => s.a.pause(), 2500); s.on = !!on;
  }
  /** a hoarse, cracked voice: "I lost." Buzz and breath through three moving resonances */
  lost(pos) {
    const C = this.ctx; if (!C) return; const T = C.currentTime + 0.02, out = C.createGain(); out.gain.value = 1.5; out.connect(this.#dest(pos, 1.4)); const line = (p, k) => { p.setValueAtTime(k[0][1], T); for (const [t, v] of k.slice(1)) p.linearRampToValueAtTime(v, T + t); };
    const o = C.createOscillator(), o2 = C.createOscillator(), br = C.createBufferSource(), v = C.createGain(), bg = C.createGain(); o.type = o2.type = 'sawtooth'; line(o.frequency, [[0, 128], [0.25, 142], [0.42, 118], [0.62, 104], [0.95, 78]]); line(o2.frequency, [[0, 64.6], [0.25, 71.4], [0.42, 59.4], [0.62, 51], [0.95, 39.6]]); br.buffer = this.white; br.loop = true; line(v.gain, [[0, 0.0001], [0.04, 0.5], [0.24, 0.42], [0.31, 0.16], [0.36, 0.3], [0.44, 0.55], [0.66, 0.45], [0.74, 0.0001], [1.1, 0.0001]]); line(bg.gain, [[0, 0.0001], [0.05, 0.1], [0.66, 0.14], [0.74, 0.0001]]); const src = C.createGain(); o.connect(v); o2.connect(v); br.connect(bg); v.connect(src); bg.connect(src);
    const F = [[[0, 740], [0.12, 700], [0.26, 330], [0.33, 340], [0.42, 640], [0.7, 560]], [[0, 1150], [0.12, 1300], [0.26, 2150], [0.33, 1050], [0.42, 900], [0.7, 980]], [[0, 2500], [0.26, 2800], [0.42, 2500], [0.7, 2550]]]; F.forEach((k, i) => { const b = C.createBiquadFilter(), g = C.createGain(); b.type = 'bandpass'; b.Q.value = [7, 10, 11][i]; line(b.frequency, k); g.gain.value = [1, 0.75, 0.35][i]; src.connect(b); b.connect(g); g.connect(out); });
    for (const [at, d, f, q, g] of [[0.7, 0.2, 5600, 1.6, 0.34], [0.93, 0.045, 3800, 0.9, 0.5]]) { const s = C.createBufferSource(), b = C.createBiquadFilter(), k = C.createGain(); s.buffer = this.white; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.setValueAtTime(0.0001, T + at); k.gain.linearRampToValueAtTime(g, T + at + Math.min(0.04, d / 3)); k.gain.exponentialRampToValueAtTime(0.0001, T + at + d); s.connect(b); b.connect(k); k.connect(out); s.start(T + at, Math.random()); s.stop(T + at + d + 0.02); }
    for (const s of [o, o2, br]) { s.start(T); s.stop(T + 1.1); }
  }
  /** Named looping bed. set(name, volume 0..1, pos) creates it when needed. */
  loop(name, g, pos) {
    const C = this.ctx; if (!C) return; let L = this.loops[name]; if (!L) { if (!g) return; const src = [], v = C.createGain(); v.gain.value = 0; const nz = (type, f, q, a, brown) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), k = C.createGain(); s.buffer = brown ? this.brown : this.white; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = a; s.connect(b); b.connect(k); k.connect(v); s.start(0, Math.random()); src.push(s); return k; }, os = (type, f, a) => { const o = C.createOscillator(), k = C.createGain(); o.type = type; o.frequency.value = f; k.gain.value = a; o.connect(k); k.connect(v); o.start(); src.push(o); return [o, k]; };
      if (name === 'static' || name === 'faint') { nz('highpass', 1800, 0.5, 0.16); nz('bandpass', 700, 0.7, 0.08); os('sine', 100, 0.03); } else if (name === 'hum') { os('sine', 60, 0.05); os('triangle', 120, 0.02); nz('lowpass', 260, 0.5, 0.3, 1); } else if (name === 'cicada') { const k = nz('bandpass', 4700, 9, 0.12), l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 11; lg.gain.value = 0.09; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); } else if (name === 'wind') { const k = nz('bandpass', 420, 0.9, 0.5), l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 0.13; lg.gain.value = 0.28; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); nz('highpass', 3200, 0.4, 0.025); } else if (name === 'crickets') { for (const [f, r] of [[4300, 23], [4750, 19]]) { const [, k] = os('sine', f, 0.02), l = C.createOscillator(), lg = C.createGain(); l.type = 'square'; l.frequency.value = r; lg.gain.value = 0.02; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); } } else if (name === 'dread') { nz('lowpass', 150, 0.8, 0.8, 1); const [, k] = os('sawtooth', 41, 0.035); os('sine', 43.5, 0.16); os('sine', 61.6, 0.07); const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.02; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); } else if (name === 'chase') { os('sawtooth', 55, 0.07); os('sawtooth', 58.3, 0.07); os('square', 110, 0.02); nz('bandpass', 320, 3, 0.25); } else if (name === 'breath') { nz('bandpass', 520, 1.4, 0.5); }
      L = this.loops[name] = { v, src, p: pos ? this.panner(pos, 0.7, 1.3) : null }; if (L.p) { v.connect(L.p); L.p.connect(this.out); } else v.connect(this.out);
    }
    if (L.p && pos) this.move(L.p, pos); if (L.g !== g) { L.g = g; L.v.gain.setTargetAtTime(g, C.currentTime, 0.12); }
  }
  quiet(...names) { for (const n of names) if (this.loops[n]) this.loop(n, 0); }
}
