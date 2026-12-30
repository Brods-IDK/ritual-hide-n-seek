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
      case 'creak': n(0.9, { f: 480, f1: 760, q: 22, g: 1.2, a: 0.2 }); break;
      case 'scream': n(1.5, { f: 1100, f1: 2300, q: 1.2, g: 0.9 }); for (const f of [311, 466, 622, 740, 932]) t(f, f * 1.35, 1.5, { type: 'sawtooth', g: 0.17 }); t(70, 30, 1.2, { g: 0.9 }); break;
      case 'heart': t(62, 40, 0.13, { g: 0.55 }); t(55, 36, 0.13, { g: 0.4, at: 0.2 }); break;
      case 'win': [392, 523, 659, 784].forEach((f, i) => t(f, f, 1.3, { type: 'triangle', g: 0.12, at: i * 0.13 })); break;
      case 'lose': [220, 207, 196, 130].forEach((f, i) => t(f, f * 0.98, 1.2, { type: 'triangle', g: 0.16, at: i * 0.35 })); break;
      case 'tvon': t(15000, 90, 0.35, { g: 0.05 }); n(0.2, { f: 3000, g: 0.2 }); break;
      case 'tvoff': t(900, 40, 0.22, { type: 'square', g: 0.06 }); break;
      case 'radio': n(0.09, { f: 2600, g: 0.14 }); break;
    }
  }
  /** Named looping bed. set(name, volume 0..1, pos) creates it when needed. */
  loop(name, g, pos) {
    const C = this.ctx; if (!C) return; let L = this.loops[name]; if (!L) { if (!g) return; const src = [], v = C.createGain(); v.gain.value = 0; const nz = (type, f, q, a, brown) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), k = C.createGain(); s.buffer = brown ? this.brown : this.white; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = a; s.connect(b); b.connect(k); k.connect(v); s.start(0, Math.random()); src.push(s); return k; }, os = (type, f, a) => { const o = C.createOscillator(), k = C.createGain(); o.type = type; o.frequency.value = f; k.gain.value = a; o.connect(k); k.connect(v); o.start(); src.push(o); return [o, k]; };
      if (name === 'static') { nz('highpass', 1800, 0.5, 0.16); nz('bandpass', 700, 0.7, 0.08); os('sine', 100, 0.03); } else if (name === 'hum') { os('sine', 60, 0.05); os('triangle', 120, 0.02); nz('lowpass', 260, 0.5, 0.3, 1); } else if (name === 'cicada') { const k = nz('bandpass', 4700, 9, 0.12), l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 11; lg.gain.value = 0.09; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); } else if (name === 'dread') { nz('lowpass', 150, 0.8, 0.8, 1); const [, k] = os('sawtooth', 41, 0.035); os('sine', 43.5, 0.16); os('sine', 61.6, 0.07); const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.02; l.connect(lg); lg.connect(k.gain); l.start(); src.push(l); } else if (name === 'chase') { os('sawtooth', 55, 0.07); os('sawtooth', 58.3, 0.07); os('square', 110, 0.02); nz('bandpass', 320, 3, 0.25); } else if (name === 'breath') { nz('bandpass', 520, 1.4, 0.5); }
      L = this.loops[name] = { v, src, p: pos ? this.panner(pos, 0.7, 1.3) : null }; if (L.p) { v.connect(L.p); L.p.connect(this.out); } else v.connect(this.out);
    }
    if (L.p && pos) this.move(L.p, pos); if (L.g !== g) { L.g = g; L.v.gain.setTargetAtTime(g, C.currentTime, 0.12); }
  }
  quiet(...names) { for (const n of names) if (this.loops[n]) this.loop(n, 0); }
}
