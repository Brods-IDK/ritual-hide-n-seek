// Clickable CRT screens. Each screen redraws only when something on it changes.
import * as THREE from 'three';
import { CATALOG, CATEGORY_NAMES, FUR_COLORS, monster } from '../../shared/catalog.js';
import { MAP_LIST } from '../../shared/maps.js';
import { ALL_MAPS, GAMES } from '../../shared/onimaps.js';
import { DIFFICULTIES, TIMES, fmtTime, MAX_PLAYERS } from '../../shared/config.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
const FRAG = `uniform sampler2D map; uniform float uTime,uOn,uLines,uStatic; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=vUv; float open=clamp(uOn*1.6,0.0,1.0); vec2 q=abs(u-0.5)*2.0;
 vec3 c; if(uStatic>0.5){ vec2 g=floor(u*vec2(220.0,165.0)); float n=h(g+floor(uTime*24.0)*vec2(3.1,7.7)); float band=0.75+0.25*sin(u.y*9.0-uTime*3.0); c=vec3(n*n*0.95)*vec3(0.82,0.92,1.1)*band; }
 else { float j=(h(vec2(floor(u.y*240.0),floor(uTime*20.0)))-0.5)*0.0012; c=vec3(texture2D(map,u+vec2(j+0.0011,0.0)).r,texture2D(map,u+vec2(j,0.0)).g,texture2D(map,u+vec2(j-0.0011,0.0)).b); }
 c*=0.90+0.10*sin(vUv.y*uLines*6.2831); c*=0.97+0.03*sin(uTime*50.0); c*=1.0-0.38*pow(max(q.x,q.y),5.0); vec2 e=smoothstep(1.0,0.965,q); c*=e.x*e.y;
 c*=step(q.y,max(open,0.01))*step(0.02,uOn); c+=vec3(0.012,0.016,0.015); gl_FragColor=vec4(c*1.15,1.0); 
 #include <colorspace_fragment>
}`;
export const crtClock = { value: 0 };
export const crtMaterial = (map, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, uniforms: { map: { value: map || null }, uTime: crtClock, uOn: { value: o.on ?? 1 }, uLines: { value: o.lines || 240 }, uStatic: { value: o.static ? 1 : 0 } } });

export const INK = { bg: '#0b1f8f', deep: '#071463', line: '#5d7cff', white: '#f4f6ff', dim: '#93a6f0', yellow: '#ffe14d', cyan: '#6df0ff', red: '#ff5a4d', green: '#74ff9a', grey: '#5a689f' };
export class Screen {
  constructor(w, h, draw) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.w = w; this.h = h; this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mat = crtMaterial(this.tex, { lines: h / 3 }); this.draw = draw; this.hot = []; this.hover = null; this.dirty = true; this.sig = ''; }
  F(s) { this.g.font = `${s}px "DotGothic16", monospace`; }
  text(t, x, y, s = 48, c = INK.white, al = 'left', max) { const g = this.g; this.F(s); if (max) while (g.measureText(t).width > max && s > 20) this.F((s -= 2)); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,20,.75)'; g.fillText(t, x + s * 0.06, y + s * 0.06); g.fillStyle = c; g.fillText(t, x, y); }
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }
  frame(x, y, w, h, c, l = 5) { this.g.strokeStyle = c; this.g.lineWidth = l; this.g.strokeRect(x + l / 2, y + l / 2, w - l, h - l); }
  btn(id, x, y, w, h, label, fn, o = {}) {
    const hov = this.hover === id && !o.off; this.rect(x, y, w, h, o.on ? INK.yellow : hov ? '#2f51e0' : o.bg || INK.deep); this.frame(x, y, w, h, o.on ? INK.white : hov ? INK.white : o.off ? INK.grey : INK.line, hov ? 7 : 4);
    if (label) this.text(label, x + w / 2, y + h / 2 + 2, o.size || 46, o.on ? '#101a4a' : o.off ? INK.grey : o.c || INK.white, 'center', w - 20); this.hot.push({ id, x, y, w, h, fn, off: o.off });
  }
  /** redraw if the state signature or hover changed */
  refresh(sig) { if (sig !== this.sig) { this.sig = sig; this.dirty = true; } if (!this.dirty) return; this.dirty = false; this.hot = []; this.rect(0, 0, this.w, this.h, INK.bg); this.draw(this); this.tex.needsUpdate = true; }
  point(uv) { const x = uv.x * this.w, y = (1 - uv.y) * this.h, h = uv ? this.hot.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) : null, id = h?.id ?? null; const ch = id !== this.hover; if (ch) { this.hover = id; this.dirty = true; } return ch && h && !h.off; }
  leave() { if (this.hover !== null) { this.hover = null; this.dirty = true; } }
  click() { const b = this.hot.find((q) => q.id === this.hover); if (!b) return null; if (b.off) return false; b.fn(); this.dirty = true; return true; }
}

const KEYS = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ0123', '456789'];
function keyboard(s, x, y, w, push, del, ok, okLabel) { const cw = w / 10, ch = 82; KEYS.forEach((row, j) => [...row].forEach((k, i) => s.btn('k' + k, x + i * cw + 3, y + j * ch + 3, cw - 6, ch - 6, k, () => push(k), { size: 50 }))); s.btn('del', x + 6 * cw + 3, y + 3 * ch + 3, cw * 1.8 - 6, ch - 6, 'DEL', del, { size: 42 }); s.btn('ok', x + 7.8 * cw + 3, y + 3 * ch + 3, cw * 2.2 - 6, ch - 6, okLabel, ok, { size: 42, c: INK.green }); }
const slider = (s, id, label, x, y, w, v, set) => { s.text(label, x, y, 42); const n = 10, cw = (w - 330) / n; for (let i = 0; i < n; i++) s.btn(id + i, x + 330 + i * cw + 2, y - 30, cw - 4, 60, '', () => set((i + 1) / n), { on: v > (i + 0.5) / n }); };

/** Main room TV: room code, colour, name, mic, settings */
export function mainScreen(app, oni = false) {
  let tab = oni ? 'modes' : 'room', code = '', name = null;
  const s = new Screen(1024, 768, (s) => {
    s.rect(0, 0, 1024, 92, INK.deep); s.text("RITUAL HIDE N' SEEK", 34, 50, 52, INK.yellow); s.text(oni ? 'BE THE ONI' : 'CH 3', 990, 50, oni ? 40 : 46, oni ? INK.red : INK.green, 'right'); const tabs = [...(oni ? [['modes', 'GAME MODES']] : []), ['room', 'ROOM CODE'], ['color', 'COLOR'], ['name', 'NAME'], ['mic', 'MIC'], ['set', 'SETTINGS']], th = 630 / tabs.length;
    tabs.forEach(([k, l], i) => s.btn('t' + k, 24, 116 + i * th, 282, th - 12, l, () => { tab = k; name = null; }, { on: tab === k, size: 48 }));
    const X = 336, W = 664, p = app.profile, st = app.settings;
    if (tab === 'modes') { s.text('YOU ARE PLAYING', X, 142, 40, INK.dim); s.btn('goni', X, 176, W, 190, '', () => app.toast('Go to the next room to vote.'), { on: true }); s.text('BE THE ONI', X + 30, 236, 72, '#101a4a'); s.text('VOTE IN THE NEXT ROOM', X + 30, 312, 46, '#101a4a'); s.btn('greg', X, 392, W, 190, '', () => app.setMode('regular')); s.text('REGULAR', X + 30, 452, 72); s.text('CLICK TO GO BACK TO IT', X + 30, 528, 46, INK.dim); s.text(app.players.size < 2 ? 'NEEDS 2 OR MORE PLAYERS HERE' : `${app.players.size} PLAYERS HERE. UP TO 15 CAN PLAY`, X, 640, 42, app.players.size < 2 ? INK.red : INK.green, 'left', W); s.text(`ROOM ${app.net.code}`, X, 704, 42, INK.cyan); }
    else if (tab === 'room') {
      s.text(app.net.online ? 'YOU ARE IN ROOM' : 'NO SERVER: SOLO PLAY', X, 142, 40, INK.dim); s.text(app.net.code || '....', X, 206, 78, INK.cyan); s.text(`${app.players.size} PLAYER${app.players.size === 1 ? '' : 'S'}`, X + W, 206, 46, INK.white, 'right');
      s.text('TYPE A CODE:', X, 288, 42, INK.dim); s.rect(X + 290, 256, W - 290, 64, INK.deep); s.text(code + '_', X + 306, 290, 52, INK.yellow);
      keyboard(s, X, 336, W, (k) => { if (code.length < 8) code += k; }, () => { code = code.slice(0, -1); }, () => { if (code) { app.joinRoom(code); code = ''; } }, 'JOIN'); s.btn('pub', X, 676, W, 74, 'LEAVE, FIND A PUBLIC ROOM', () => app.joinRoom(''), { size: 42, off: !app.net.online });
    } else if (tab === 'color') {
      s.text('FUR COLOR', X, 142, 46); FUR_COLORS.forEach((c, i) => { const x = X + (i % 5) * 132, y = 182 + Math.floor(i / 5) * 128; s.btn('c' + i, x, y, 122, 118, '', () => app.setProfile({ color: c }), { bg: c, on: false }); s.rect(x + 10, y + 10, 102, 98, c); if (p.color === c) { s.frame(x, y, 122, 118, INK.yellow, 10); } });
      const n = [1, 3, 5].map((i) => Math.round((parseInt(p.color.slice(i, i + 2), 16) / 255) * 9)); ['RED', 'GREEN', 'BLUE'].forEach((l, i) => { const y = 598 + i * 62; s.text(l, X, y, 42, [INK.red, INK.green, INK.cyan][i]); for (let k = 0; k < 10; k++) s.btn('m' + i + k, X + 160 + k * 50, y - 28, 47, 56, String(k), () => { const q = [...n]; q[i] = k; app.setProfile({ color: '#' + q.map((v) => Math.round((v / 9) * 255).toString(16).padStart(2, '0')).join('') }); }, { on: n[i] === k, size: 38 }); });
    } else if (tab === 'name') { const cur = name ?? p.name; s.text('YOUR NAME', X, 142, 46, INK.dim); s.rect(X, 180, W, 100, INK.deep); s.text(cur + '_', X + 24, 232, 72, INK.yellow); keyboard(s, X, 336, W, (k) => { name = (name ?? '') + k; if (name.length > 12) name = name.slice(0, 12); }, () => { name = cur.slice(0, -1); }, () => { app.setProfile({ name: cur }); name = null; }, 'SAVE'); if (name !== null) s.text('NOT SAVED YET', X, 700, 42, INK.red); else s.text('SAVED', X, 700, 42, INK.green); }
    else if (tab === 'mic') {
      const v = app.voice, msg = { on: 'MIC IS WORKING', off: 'MIC IS OFF', asking: 'ALLOW THE MIC IN YOUR BROWSER', blocked: 'BROWSER BLOCKED THE MIC', none: 'NO MIC FOUND' }[v.status]; s.text(msg, X, 142, 44, v.status === 'on' ? INK.green : INK.red, 'left', W);
      s.text('INPUT', X, 214, 42, INK.dim); for (let i = 0; i < 16; i++) s.rect(X + 160 + i * 31, 190, 26, 46, i < Math.min(16, app.micBars) ? (i > 12 ? INK.red : INK.green) : INK.deep);
      [['open', 'OPEN MIC'], ['ptt', 'PUSH TO TALK'], ['off', 'MUTE MYSELF']].forEach(([k, l], i) => s.btn('v' + k, X, 268 + i * 104, W, 92, l, () => app.setSettings({ mic: k }), { on: st.mic === k })); slider(s, 'vv', 'VOICE VOLUME', X, 632, W, st.voiceVol, (q) => app.setSettings({ voiceVol: q })); if (v.status !== 'on') s.btn('mic', X, 676, W, 74, 'TURN MIC ON', () => v.start(), { c: INK.green }); else s.text('PUSH TO TALK: LEFT X BUTTON, OR T', X, 712, 36, INK.dim);
    } else { s.text('TURNING', X, 142, 46, INK.dim); [['snap', 'SNAP 30'], ['smooth', 'SMOOTH']].forEach(([k, l], i) => s.btn('u' + k, X + i * 336, 176, 326, 92, l, () => app.setSettings({ turn: k }), { on: st.turn === k })); slider(s, 'sv', 'GAME VOLUME', X, 340, W, st.vol, (q) => app.setSettings({ vol: q })); s.text('INSTRUCTIONS ON SCREEN', X, 432, 46, INK.dim); [[true, 'SHOW'], [false, 'SMALL']].forEach(([k, l], i) => s.btn('h' + i, X + i * 336, 466, 326, 92, l, () => app.setSettings({ hud: k }), { on: st.hud === k })); s.text(`YEN  ${p.yen}`, X, 632, 52, INK.yellow); s.text('EARN MORE BY SURVIVING ROUNDS', X, 696, 38, INK.dim); }
  });
  s.state = () => [tab, code, name, app.profile.name, app.profile.color, app.profile.yen, app.net.code, app.net.online, app.players.size, app.voice.status, tab === 'mic' ? app.micBars : 0, JSON.stringify(app.settings)].join('|'); return s;
}
/** Cosmetics shop */
export function shopScreen(app) {
  let cat = 'wear'; app.shopPick = { cat, id: app.profile.cos.wear };
  const s = new Screen(1024, 768, (s) => {
    s.rect(0, 0, 1024, 92, INK.deep); s.text('COSMETICS', 34, 50, 56, INK.yellow); s.text(`YEN ${app.profile.yen}`, 990, 50, 50, INK.green, 'right'); Object.keys(CATALOG).forEach((k, i) => s.btn('c' + k, 24, 112 + i * 87, 330, 79, { oni: 'ONI', wear: 'MACAQUE', glass: 'SALT WATER', tv: 'BOX TV', knife: 'KNIFE', plush: 'PLUSHIE' }[k], () => { cat = k; app.shopPick = { cat, id: app.profile.cos[k] }; }, { on: cat === k, size: 44 })); if (cat === 'oni') s.text('REGULAR MODE ONLY. ONLY YOU SEE IT.', 690, 596, 34, INK.dim, 'center', 620);
    const X = 380, pick = app.shopPick.id; CATALOG[cat].forEach((it, i) => { const y = 112 + i * 63, own = app.owns(cat, it.id); s.btn('i' + it.id, X, y, 620, 57, '', () => { app.shopPick = { cat, id: it.id }; }, { on: pick === it.id }); const c = pick === it.id ? '#101a4a' : INK.white; s.text(it.name.toUpperCase(), X + 18, y + 30, 40, c); s.text(app.profile.cos[cat] === it.id ? 'WORN' : own ? 'OWNED' : String(it.price), X + 604, y + 30, 38, pick === it.id ? '#101a4a' : own ? INK.green : INK.yellow, 'right'); });
    const it = CATALOG[cat].find((q) => q.id === pick), own = app.owns(cat, pick), on = app.profile.cos[cat] === pick, can = app.profile.yen >= it.price; s.btn('do', 24, 640, 976, 104, on ? 'EQUIPPED' : own ? `EQUIP ${it.name.toUpperCase()}` : can ? `BUY ${it.name.toUpperCase()} FOR ${it.price} YEN` : `NEED ${it.price - app.profile.yen} MORE YEN`, () => app.buyOrEquip(cat, pick), { off: on || (!own && !can), size: 54, c: INK.green });
  }); s.state = () => [cat, app.shopPick.id, app.profile.yen, JSON.stringify(app.profile.cos)].join('|'); return s;
}
export function modeScreen(app) {
  const s = new Screen(1024, 768, (s) => { s.rect(0, 0, 1024, 92, INK.deep); s.text('GAME MODES', 34, 50, 56, INK.yellow); s.btn('reg', 40, 130, 944, 250, '', () => app.toast('Regular is on. Go to the Maps room to play.'), { on: true }); s.text('REGULAR', 80, 200, 84, '#101a4a'); s.text('DO THE RITUAL, THEN HIDE.', 80, 282, 56, '#101a4a'); s.text('SELECTED', 944, 338, 44, '#8a1010', 'right'); s.btn('oni', 40, 410, 944, 250, '', () => app.setMode('oni')); s.text('BE THE ONI', 80, 480, 84, INK.red); s.text('ONE PLAYER HUNTS THE REST.', 80, 554, 56); s.text('2 TO 15 PLAYERS. CLICK TO GO', 944, 618, 44, INK.yellow, 'right'); s.text('MAPS ARE IN ROOM 3', 512, 712, 44, INK.dim, 'center'); }); s.state = () => 'x'; return s;
}
/** One of the four TVs at a queue square. kind: map | diff | max | time */
export function queueScreen(app, qi, kind) {
  const q = () => app.queues[qi], set = (m) => app.setQueue(qi, m), T = { map: ['1 MAP', '地図'], diff: ['2 ONI', '鬼'], max: ['3 PLAYERS', '人数'], time: ['4 TIME', '時間'] }[kind];
  const s = new Screen(640, 480, (s) => {
    const Q = q(), host = Q.host === app.net.id, locked = Q.ready; s.rect(0, 0, 640, 72, INK.deep); s.text(T[0], 20, 40, 52, INK.yellow); s.text(T[1], 620, 40, 48, INK.dim, 'right');
    const opt = (list, y0, h, gap, size) => list.forEach((o, i) => s.btn(o.k, 24, y0 + i * (h + gap), 592, h, o.l, o.f, { on: o.on, off: (!host || locked) && !o.on, size })); if (locked) { s.rect(0, 402, 640, 78, INK.green); s.text(`STARTING IN ${Math.ceil(Q.left)}`, 320, 443, 54, '#06230f', 'center'); } else s.text(!Q.host ? 'STEP INTO THE SQUARE' : host ? (kind === 'map' && !Q.map ? 'PICK A MAP TO OPEN THE QUEUE' : kind === 'map' ? 'NOW INSERT THE READY TAPE' : 'YOU ARE THE HOST') : `HOST: ${app.nameOf(Q.host)}`, 320, 443, 40, host ? INK.green : INK.cyan, 'center', 610);
    if (kind === 'map') opt(MAP_LIST.map((m) => ({ k: m.id, l: m.name, on: Q.map === m.id, f: () => set({ map: m.id }) })), 86, 92, 12, 54);
    if (kind === 'diff') opt(DIFFICULTIES.map((d, i) => ({ k: d.id, l: d.name, on: Q.diff === i, f: () => set({ diff: i }) })), 82, 72, 7, 54);
    if (kind === 'max') { for (let i = 1; i <= MAX_PLAYERS; i++) s.btn('n' + i, 24 + ((i - 1) % 3) * 200, 86 + Math.floor((i - 1) / 3) * 122, 190, 112, String(i), () => set({ max: i }), { on: Q.max === i, off: (!host || locked) && Q.max !== i, size: 84 }); s.text(`IN QUEUE  ${Q.members.length} / ${Q.max}`, 320, 368, 48, INK.white, 'center'); }
    if (kind === 'time') { TIMES.forEach((t, i) => s.btn('t' + t, i < 3 ? 24 + i * 200 : 124 + (i - 3) * 200, i < 3 ? 86 : 208, 190, 112, fmtTime(t), () => set({ time: t }), { on: Q.time === t, off: (!host || locked) && Q.time !== t, size: 68 })); s.text('HIDING TIME', 320, 368, 48, INK.white, 'center'); }
  }); s.state = () => { const Q = q(); return [Q.host, Q.map, Q.diff, Q.max, Q.time, Q.ready, Q.ready && Math.ceil(Q.left), Q.members.length, app.net.id].join('|'); }; return s;
}
/** small floor plan of a map */
function plan(s, def, X, Y, W, H) {
  const g = s.g, R = def.rooms.filter((r) => !r.f), x0 = Math.min(...R.map((r) => r.r[0])), z0 = Math.min(...R.map((r) => r.r[1])), x1 = Math.max(...R.map((r) => r.r[2])), z1 = Math.max(...R.map((r) => r.r[3])), k = Math.min(W / (x1 - x0), H / (z1 - z0)), ox = X + (W - (x1 - x0) * k) / 2, oy = Y + (H - (z1 - z0) * k) / 2, px = (x) => ox + (x - x0) * k, py = (z) => oy + (z - z0) * k;
  g.lineWidth = 5; for (const r of R) { g.fillStyle = def.outdoor ? '#16301f' : INK.deep; g.fillRect(px(r.r[0]), py(r.r[1]), (r.r[2] - r.r[0]) * k, (r.r[3] - r.r[1]) * k); g.strokeStyle = def.outdoor ? '#5fae7c' : INK.cyan; g.strokeRect(px(r.r[0]), py(r.r[1]), (r.r[2] - r.r[0]) * k, (r.r[3] - r.r[1]) * k); }
  g.fillStyle = INK.bg; for (const o of def.openings || []) if (!o.window && !(o.f || 0)) { const l = o.w * k; o.axis === 'x' ? g.fillRect(px(o.x) - l / 2, py(o.z) - 5, l, 10) : g.fillRect(px(o.x) - 5, py(o.z) - l / 2, 10, l); }
  g.strokeStyle = '#d08a6a'; g.lineWidth = 4; for (const q of def.ruins || []) g.strokeRect(px(q.x - q.w / 2), py(q.z - q.d / 2), q.w * k, q.d * k); if (def.outdoor) { g.fillStyle = '#93a6f0'; for (const p of def.props) if (/grave|slab|jizo/.test(p[0])) g.fillRect(px(p[1]) - 2, py(p[2]) - 3, 4, 6); }
  g.fillStyle = INK.dim; for (const v of def.stairs || []) if (!v.f) for (let i = 0; i < 7; i++) g.fillRect(px(v.x0 + ((v.x1 - v.x0) * i) / 7), py(v.z0), 3, (v.z1 - v.z0) * k);
  const c = def.basin || def.bath; g.fillStyle = def.basin?.gold ? INK.yellow : INK.white; g.beginPath(); g.arc(px(c.x), py(c.z), Math.max(7, k * (def.basin ? 1.4 : 0.6)), 0, 7); g.fill();
}
/** A TV in the voting hall. stage: mode | map */
export function voteScreen(app, stage, game, opt) {
  const def = stage === 'map' ? ALL_MAPS[opt] : null, G = GAMES[stage === 'map' ? game : opt], s = new Screen(1024, 768, (s) => {
    const v = app.vote, mine = v.votes[app.net.id] === opt, n = Object.values(v.votes).filter((o) => o === opt).length, going = v.stage === 'start';
    s.rect(0, 0, 1024, 100, INK.deep); s.text(def ? def.name : G.name, 34, 54, 64, INK.yellow, 'left', 760); s.text(going ? '' : def || Object.keys(v.votes).length ? `${v.left}` : '', 990, 54, 70, v.left < 6 ? INK.red : INK.green, 'right');
    if (def) { plan(s, def, 40, 130, 944, 330); s.text(def.blurb.toUpperCase(), 512, 498, 44, INK.dim, 'center', 960); } else G.rules.forEach((r, i) => s.text(r, 512, 190 + i * 104, 60, INK.white, 'center', 960));
    if (going) { s.rect(60, 536, 904, 116, INK.green); s.text(`STARTING IN ${v.left}`, 512, 596, 76, '#06230f', 'center'); } else s.btn('vote', 60, 536, 904, 116, mine ? 'YOUR VOTE' : v.open ? 'VOTE' : `NEEDS ${v.need || 1} MORE PLAYER${(v.need || 1) > 1 ? 'S' : ''}`, () => { app.net.send({ t: 'vote', o: opt }); app.sound.play('vhs'); }, { on: mine, off: !v.open, size: 76, c: INK.green });
    s.text(going ? 'CHOSEN' : `${n} PLAYER${n === 1 ? '' : 'S'} VOTED`, 512, 712, 56, n ? INK.yellow : INK.dim, 'center');
  }); s.state = () => JSON.stringify(app.vote) + app.net.id; return s;
}
/** One of the six TVs in the Oni room: a monster you can turn into in Be The Oni */
export function monsterScreen(app, M) {
  const s = new Screen(1024, 768, (s) => {
    const own = app.hasMonster(M.id), on = app.profile.cos.monster === M.id, free = !M.needs || app.hasMonster(M.needs), yen = app.profile.yen, can = free && yen >= M.price, pick = (app.monsterPick || app.profile.cos.monster) === M.id;
    s.rect(0, 0, 1024, 100, INK.deep); s.text(M.name.toUpperCase(), 34, 54, 68, INK.yellow, 'left', 640); s.text(own ? (on ? 'IN USE' : 'OWNED') : `${M.price} YEN`, 990, 54, 52, own ? INK.green : INK.cyan, 'right');
    s.btn('look', 24, 122, 420, 480, '', () => { app.monsterPick = M.id; }); if (s.photo) s.g.drawImage(s.photo, 40, 0, 432, 512, 32, 130, 404, 464); if (!own) { s.g.fillStyle = 'rgba(4,8,40,.35)'; s.g.fillRect(32, 130, 404, 464); } s.frame(24, 122, 420, 480, s.hover === 'look' ? INK.white : pick ? INK.yellow : INK.line, 7);
    s.text(M.power || M.perKill ? 'ABILITY' : 'NO ABILITY', 476, 158, 46, INK.dim); M.text.forEach((t, i) => s.text(t, 476, 222 + i * 58, 42, INK.white, 'left', 524)); s.text(M.silent ? 'FOOTSTEPS: NONE' : 'HAS ITS OWN FOOTSTEPS', 476, 432, 38, INK.dim, 'left', 524); if (M.needs) s.text(`NEEDS ${monster(M.needs).name.toUpperCase()}`, 476, 490, 40, free ? INK.green : INK.red, 'left', 524); s.text(`YOU HAVE ${yen} YEN`, 476, 556, 42, INK.yellow, 'left', 524);
    s.btn('do', 24, 628, 976, 116, on ? 'EQUIPPED' : own ? 'EQUIP' : !free ? `BUY THE ${monster(M.needs).name.toUpperCase()} FIRST` : can ? `BUY FOR ${M.price} YEN` : `NEED ${M.price - yen} MORE YEN`, () => { app.monsterPick = M.id; app.buyMonster(M.id); }, { off: on || (!own && !can), on, size: 66, c: INK.green });
  }); s.state = () => [app.profile.yen, app.profile.cos.monster, app.monsterPick, app.profile.owned.length].join('|'); return s;
}
