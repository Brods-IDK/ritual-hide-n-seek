// Peer-to-peer voice. Normally you hear people from where they stand; from a hiding place, voices travel over the GPS handset to everyone.
export class Voice {
  constructor(sound, net) { this.s = sound; this.net = net; this.peers = new Map(); this.mode = 'open'; this.level = 0; this.status = 'off'; this.talking = false; this.vol = 1; this.ptt = false; }
  async start() {
    if (this.stream || this.asking) return; this.asking = true; this.status = 'asking';
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); this.status = 'on'; const C = this.s.ctx, src = C.createMediaStreamSource(this.stream); this.an = C.createAnalyser(); this.an.fftSize = 512; src.connect(this.an); this.buf = new Float32Array(512); for (const p of this.peers.values()) this.#addTracks(p); }
    catch (e) { this.status = e?.name === 'NotAllowedError' ? 'blocked' : 'none'; } this.asking = false;
  }
  #addTracks(p) { if (!this.stream || p.sent) return; p.sent = true; for (const t of this.stream.getTracks()) p.pc.addTrack(t, this.stream); }
  sync(ids) { for (const id of ids) if (id !== this.net.id && !this.peers.has(id)) this.#open(id); for (const id of [...this.peers.keys()]) if (!ids.includes(id)) this.close(id); }
  #open(id) {
    if (typeof RTCPeerConnection === 'undefined') return null; let pc; try { pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); } catch { return null; }
    const p = { pc, polite: this.net.id < id, making: false, sent: false, level: 0, q: Promise.resolve() }; this.peers.set(id, p); const send = (d) => this.net.send({ t: 'rtc', to: id, d });
    pc.onnegotiationneeded = async () => { try { p.making = true; await pc.setLocalDescription(); send({ s: pc.localDescription }); } catch { /* retried on next change */ } finally { p.making = false; } };
    pc.onicecandidate = (e) => e.candidate && send({ c: e.candidate }); pc.ontrack = (e) => this.#play(p, e.streams[0]); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') pc.restartIce(); }; if (this.stream) this.#addTracks(p); return p;
  }
  signal(id, d) { const p = this.peers.get(id) || this.#open(id); if (!p) return; p.q = p.q.then(async () => { const pc = p.pc; if (d.s) { const clash = d.s.type === 'offer' && (p.making || pc.signalingState !== 'stable'); p.skip = !p.polite && clash; if (p.skip) return; await pc.setRemoteDescription(d.s); if (d.s.type === 'offer') { await pc.setLocalDescription(); this.net.send({ t: 'rtc', to: id, d: { s: pc.localDescription } }); } } else if (d.c) { try { await pc.addIceCandidate(d.c); } catch (e) { if (!p.skip) throw e; } } }).catch(() => {}); }
  #play(p, stream) {
    const C = this.s.ctx; if (!C || p.src) return; p.el = new Audio(); p.el.srcObject = stream; p.el.muted = true; p.el.play().catch(() => {}); // Chrome only decodes remote audio that is attached to an element
    p.src = C.createMediaStreamSource(stream); p.an = C.createAnalyser(); p.an.fftSize = 512; p.buf = new Float32Array(512); p.src.connect(p.an); p.near = C.createGain(); p.pan = this.s.panner({ x: 0, y: 0, z: 0 }, 1.2, 1.2); p.near.gain.value = 0; p.src.connect(p.near); p.cloth = C.createBiquadFilter(); p.cloth.type = 'lowpass'; p.cloth.frequency.value = 20000; p.near.connect(p.cloth); p.cloth.connect(p.pan); p.pan.connect(this.s.out); p.deep = null;
    const hp = C.createBiquadFilter(), lp = C.createBiquadFilter(), ws = C.createWaveShaper(); hp.type = 'highpass'; hp.frequency.value = 480; lp.type = 'lowpass'; lp.frequency.value = 2900; const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh(((i - 128) / 128) * 3.2); ws.curve = cv; p.far = C.createGain(); p.far.gain.value = 0; p.src.connect(hp); hp.connect(lp); lp.connect(ws); ws.connect(p.far); p.far.connect(this.s.out);
  }
  /** route(id) -> { pos, mode: 'near' | 'gps' | 'off', deep: the voice of the Oni, dull: heard through a sack } */
  update(route) {
    const rms = (an, buf) => { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length); };
    if (this.an) { this.level = Math.max(rms(this.an, this.buf), this.level * 0.85); const on = this.mode === 'open' || (this.mode === 'ptt' && this.ptt); for (const t of this.stream.getAudioTracks()) t.enabled = on; const talk = on && this.level > 0.018; if (talk !== this.talking) { this.talking = talk; } }
    for (const [id, p] of this.peers) { if (!p.src) continue; p.level = Math.max(rms(p.an, p.buf), p.level * 0.85); const r = route(id), t = this.s.ctx.currentTime, deep = r.mode === 'near' && r.deep; if (deep && !p.deep) { p.deep = deepVoice(this.s.ctx); p.src.connect(p.deep.in); p.deep.out.connect(p.pan); } p.deep?.out.gain.setTargetAtTime(deep ? this.vol * 2 : 0, t, 0.05); p.near.gain.setTargetAtTime(r.mode === 'near' && !deep ? this.vol * 1.4 : 0, t, 0.05); p.far.gain.setTargetAtTime(r.mode === 'gps' ? this.vol * 0.5 : 0, t, 0.05); p.cloth.frequency.setTargetAtTime(r.dull ? 420 : 20000, t, 0.05); if (r.pos) this.s.move(p.pan, r.pos); }
  }
  levelOf(id) { return this.peers.get(id)?.level || 0; }
  close(id) { const p = this.peers.get(id); if (!p) return; p.pc.close(); p.src?.disconnect(); p.deep?.stop(); this.peers.delete(id); }
}
/** Lowers a voice to about two thirds of its pitch, and gives it a chest. Two taps run along a delay line more slowly than time and take turns, so the joins are not heard. */
export function deepVoice(C, ratio = 0.68) {
  const IN = C.createGain(), OUT = C.createGain(), D = 0.09, T = D / (1 - ratio), n = Math.round(T * C.sampleRate), ramp = C.createBuffer(1, n, C.sampleRate), win = C.createBuffer(1, n, C.sampleRate), a = ramp.getChannelData(0), w = win.getChannelData(0), src = []; OUT.gain.value = 0;
  for (let i = 0; i < n; i++) { a[i] = (i / n) * D + 0.004; w[i] = Math.sin((Math.PI * i) / n) ** 2; }
  const low = C.createBiquadFilter(), top = C.createBiquadFilter(), dirt = C.createWaveShaper(), cv = new Float32Array(257); low.type = 'lowshelf'; low.frequency.value = 220; low.gain.value = 9; top.type = 'highshelf'; top.frequency.value = 3200; top.gain.value = -7; for (let i = 0; i < 257; i++) cv[i] = Math.tanh(((i - 128) / 128) * 1.8) / Math.tanh(1.8); dirt.curve = cv;
  const at = C.currentTime + 0.02; for (const k of [0, 0.5]) { const d = C.createDelay(0.2), g = C.createGain(); d.delayTime.value = 0; g.gain.value = 0; for (const [b, to] of [[ramp, d.delayTime], [win, g.gain]]) { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(at, k * T); src.push(s); } IN.connect(d); d.connect(g); g.connect(low); }
  low.connect(dirt); dirt.connect(top); top.connect(OUT); return { in: IN, out: OUT, stop() { for (const s of src) { try { s.stop(); } catch { /* already over */ } } OUT.disconnect(); } };
}
