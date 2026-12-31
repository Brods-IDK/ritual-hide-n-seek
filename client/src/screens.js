// Clickable CRT screens. Each screen redraws only when something on it changes.
import * as THREE from 'three';
import { CATALOG, CATEGORY_NAMES, FUR_COLORS, monster } from '../../shared/catalog.js';
import { MAP_LIST } from '../../shared/maps.js';
import { ALL_MAPS, GAMES } from '../../shared/onimaps.js';
import { DIFFICULTIES, TIMES, fmtTime, MAX_PLAYERS } from '../../shared/config.js';
import { MODES } from '../../shared/modes.js';
import { DOCS, SIZES, SURV, SURV_DIFFS, SURV_MAPS } from '../../shared/survival.js';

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
  constructor(w, h, draw) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.w = w; this.h = h; this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mat = crtMaterial(this.tex, { lines: h / 3 }); this.draw = draw; this.hot = []; this.hover = null; this.dirty = true; this.sig = ''; this.areas = []; this.off = {}; this.clip = null; this.at = null; }
  F(s) { this.g.font = `${s}px "DotGothic16", monospace`; }
  text(t, x, y, s = 48, c = INK.white, al = 'left', max) { const g = this.g; this.F(s); if (max) while (g.measureText(t).width > max && s > 20) this.F((s -= 2)); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,20,.75)'; g.fillText(t, x + s * 0.06, y + s * 0.06); g.fillStyle = c; g.fillText(t, x, y); }
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }
  frame(x, y, w, h, c, l = 5) { this.g.strokeStyle = c; this.g.lineWidth = l; this.g.strokeRect(x + l / 2, y + l / 2, w - l, h - l); }
  btn(id, x, y, w, h, label, fn, o = {}) {
    const hov = this.hover === id && !o.off; this.rect(x, y, w, h, o.on ? INK.yellow : hov ? '#2f51e0' : o.bg || INK.deep); this.frame(x, y, w, h, o.on ? INK.white : hov ? INK.white : o.off ? INK.grey : INK.line, hov ? 7 : 4);
    if (label) this.text(label, x + w / 2, y + h / 2 + 2, o.size || 46, o.on ? '#101a4a' : o.off ? INK.grey : o.c || INK.white, 'center', w - 20);
    const c = this.clip; if (!c) { this.hot.push({ id, x, y, w, h, fn, off: o.off }); return; } const a = Math.max(c.y, y - c.off), b = Math.min(c.y + c.h, y - c.off + h); if (b - a > 14) this.hot.push({ id, x, y: a, w, h: b - a, fn, off: o.off });
  }
  /** Part of the screen that scrolls when what is drawn in it is taller than the part. total: height of the content. draw(): uses screen coordinates as if there were no scrolling.
   *  key: when it changes, scrolling starts from the top again */
  scroll(id, x, y, w, h, total, draw, key = '') {
    const max = Math.max(0, Math.ceil(total - h)), o = (this.off[id] ||= { v: 0, key }); if (o.key !== key) { o.key = key; o.v = 0; } o.v = Math.min(max, Math.max(0, o.v)); if (max) this.areas.push({ id, x, y, w: w + 30, h, max });
    const g = this.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(0, -o.v); this.clip = { y, h, off: o.v }; draw(); this.clip = null; g.restore(); if (!max) return;
    const L = Math.max(46, (h * h) / total), q = y + ((h - L) * o.v) / max; this.rect(x + w + 8, y, 18, h, INK.deep); this.rect(x + w + 8, q, 18, L, this.drag ? INK.yellow : INK.line);
    if (o.v > 2) this.#arrow(x + w / 2, y + 4, -1); if (o.v < max - 2) this.#arrow(x + w / 2, y + h - 4, 1);
  }
  #arrow(x, y, s) { const g = this.g; g.fillStyle = 'rgba(4,8,40,.8)'; g.fillRect(x - 34, s > 0 ? y - 26 : y, 68, 26); g.fillStyle = INK.yellow; g.beginPath(); g.moveTo(x - 17, y - s * 20); g.lineTo(x + 17, y - s * 20); g.lineTo(x, y - s * 5); g.fill(); }
  /** the scrolling part under the pointer, or the only one there is */
  area() { const p = this.at, a = p && this.areas.find((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h); return a || (p && this.areas.find((q) => p.x >= q.x && p.x <= q.x + q.w)) || (this.areas.length === 1 ? this.areas[0] : null); }
  /** is the pointer on something that scrolls? */
  inside() { const p = this.at; return !!p && this.areas.some((q) => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h); }
  /** move a scrolling part by so many pixels. True if it moved */
  roll(d, a = this.area()) { if (!a) return false; const o = this.off[a.id], v = Math.min(a.max, Math.max(0, o.v + d)); if (v === o.v) return false; o.v = v; this.dirty = true; return true; }
  /** text broken into lines no wider than w. Returns how many lines it drew */
  para(t, x, y, w, size = 40, c = INK.white, gap = size * 1.24, dry) { this.F(size); const out = []; let l = ''; for (const q of t.split(' ')) { const n = l ? l + ' ' + q : q; if (this.g.measureText(n).width > w && l) { out.push(l); l = q; } else l = n; } out.push(l); if (!dry) out.forEach((s, i) => this.text(s, x, y + i * gap, size, c)); return out.length; }
  /** redraw if the state signature or hover changed */
  refresh(sig) { if (sig !== this.sig) { this.sig = sig; this.dirty = true; } if (!this.dirty) return; this.dirty = false; this.hot = []; this.areas = []; this.rect(0, 0, this.w, this.h, INK.bg); this.draw(this); this.tex.needsUpdate = true; }
  point(uv) { const x = uv.x * this.w, y = (1 - uv.y) * this.h; this.at = { x, y }; const h = uv ? this.hot.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) : null, id = h?.id ?? null; const ch = id !== this.hover; if (ch) { this.hover = id; this.dirty = true; } return ch && h && !h.off; }
  leave() { this.at = null; if (this.hover !== null) { this.hover = null; this.dirty = true; } }
  click() { const b = this.hot.find((q) => q.id === this.hover); if (!b) return null; if (b.off) return false; b.fn(); this.dirty = true; return true; }
}

const KEYS = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ0123', '456789'];
function keyboard(s, x, y, w, push, del, ok, okLabel) { const cw = w / 10, ch = 82; KEYS.forEach((row, j) => [...row].forEach((k, i) => s.btn('k' + k, x + i * cw + 3, y + j * ch + 3, cw - 6, ch - 6, k, () => push(k), { size: 50 }))); s.btn('del', x + 6 * cw + 3, y + 3 * ch + 3, cw * 1.8 - 6, ch - 6, 'DEL', del, { size: 42 }); s.btn('ok', x + 7.8 * cw + 3, y + 3 * ch + 3, cw * 2.2 - 6, ch - 6, okLabel, ok, { size: 42, c: INK.green }); }
const slider = (s, id, label, x, y, w, v, set) => { s.text(label, x, y, 42); const n = 10, cw = (w - 330) / n; for (let i = 0; i < n; i++) s.btn(id + i, x + 330 + i * cw + 2, y - 30, cw - 4, 60, '', () => set((i + 1) / n), { on: v > (i + 0.5) / n }); };

/** the list of game modes, one big button each. Returns nothing; scrolls when it does not fit */
function modeList(s, app, cur, x, y, w, h) {
  const H = 178, G = 14; s.scroll('modes', x, y, w, h, MODES.length * (H + G) - G, () => MODES.forEach((m, i) => { const Y = y + i * (H + G), on = m.id === cur, ink = on ? '#101a4a' : null; s.btn('m' + m.id, x, Y, w, H, '', () => (on ? app.toast({ regular: 'Regular is on. Go to the Maps room to play.', oni: 'Go to the next room to vote.', survival: 'Go to the queue room to play.' }[cur]) : app.setMode(m.id)), { on }); s.text(m.name, x + 26, Y + 46, 64, ink || m.color, 'left', w - 52); s.text(m.lines[0], x + 26, Y + 100, 42, ink || INK.white, 'left', w - 52); s.text(m.lines[1], x + 26, Y + 146, 36, ink || INK.dim); s.text(on ? 'YOU ARE HERE' : 'CLICK TO GO', x + w - 26, Y + 146, 36, on ? '#8a1010' : INK.yellow, 'right'); }));
}
/** Main room TV: room code, colour, name, mic, settings */
export function mainScreen(app, mode = 'regular') {
  const M = MODES.find((m) => m.id === mode), oni = mode !== 'regular';
  let tab = oni ? 'modes' : 'room', code = '', name = null;
  const s = new Screen(1024, 768, (s) => {
    s.rect(0, 0, 1024, 92, INK.deep); s.text("RITUAL HIDE N' SEEK", 34, 50, 52, INK.yellow); s.text(oni ? M.name : 'CH 3', 990, 50, oni ? 40 : 46, oni ? M.color : INK.green, 'right', 400); const tabs = [...(oni ? [['modes', 'GAME MODES']] : []), ['room', 'ROOM CODE'], ['color', 'COLOR'], ['name', 'NAME'], ['mic', 'MIC'], ['set', 'SETTINGS']], th = 630 / tabs.length;
    tabs.forEach(([k, l], i) => s.btn('t' + k, 24, 116 + i * th, 282, th - 12, l, () => { tab = k; name = null; }, { on: tab === k, size: 48 }));
    const X = 336, W = 664, p = app.profile, st = app.settings;
    if (tab === 'modes') { const n = app.players.size, few = mode === 'oni' && n < 2; modeList(s, app, mode, X, 116, W - 34, 562); s.text(few ? 'NEEDS 2 OR MORE PLAYERS HERE' : `${n} PLAYER${n === 1 ? '' : 'S'} HERE`, X, 722, 40, few ? INK.red : INK.green, 'left', 440); s.text(`ROOM ${app.net.code}`, X + W, 722, 40, INK.cyan, 'right', 230); }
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
    s.rect(0, 0, 1024, 92, INK.deep); s.text('COSMETICS', 34, 50, 56, INK.yellow); s.text(`YEN ${app.profile.yen}`, 990, 50, 50, INK.green, 'right'); const cats = Object.keys(CATALOG); s.scroll('cats', 24, 112, 302, 508, cats.length * 87 - 8, () => cats.forEach((k, i) => s.btn('c' + k, 24, 112 + i * 87, 302, 79, { oni: 'ONI', wear: 'MACAQUE', glass: 'SALT WATER', tv: 'BOX TV', knife: 'KNIFE', plush: 'PLUSHIE', remote: 'TV REMOTE' }[k], () => { cat = k; app.shopPick = { cat, id: app.profile.cos[k] }; }, { on: cat === k, size: 44 })));
    const X = 380, pick = app.shopPick.id, list = CATALOG[cat], note = cat === 'oni' ? 40 : 0; if (note) s.text('REGULAR MODE ONLY. ONLY YOU SEE IT.', 672, 130, 30, INK.dim, 'center', 580); s.scroll('items', X, 112 + note, 586, 508 - note, list.length * 63 - 6, () => list.forEach((it, i) => { const y = 112 + note + i * 63, own = app.owns(cat, it.id); s.btn('i' + it.id, X, y, 586, 57, '', () => { app.shopPick = { cat, id: it.id }; }, { on: pick === it.id }); const c = pick === it.id ? '#101a4a' : INK.white; s.text(it.name.toUpperCase(), X + 18, y + 30, 40, c, 'left', 420); s.text(app.profile.cos[cat] === it.id ? 'WORN' : own ? 'OWNED' : String(it.price), X + 570, y + 30, 38, pick === it.id ? '#101a4a' : own ? INK.green : INK.yellow, 'right'); }), cat);
    const it = CATALOG[cat].find((q) => q.id === pick), own = app.owns(cat, pick), on = app.profile.cos[cat] === pick, can = app.profile.yen >= it.price; s.btn('do', 24, 640, 976, 104, on ? 'EQUIPPED' : own ? `EQUIP ${it.name.toUpperCase()}` : can ? `BUY ${it.name.toUpperCase()} FOR ${it.price} YEN` : `NEED ${it.price - app.profile.yen} MORE YEN`, () => app.buyOrEquip(cat, pick), { off: on || (!own && !can), size: 54, c: INK.green });
  }); s.state = () => [cat, app.shopPick.id, app.profile.yen, JSON.stringify(app.profile.cos)].join('|'); return s;
}
export function modeScreen(app) {
  const s = new Screen(1024, 768, (s) => { s.rect(0, 0, 1024, 92, INK.deep); s.text('GAME MODES', 34, 50, 56, INK.yellow); modeList(s, app, 'regular', 40, 116, 914, 562); s.text('MAPS ARE IN ROOM 3', 512, 724, 44, INK.dim, 'center'); }); s.state = () => 'x'; return s;
}
const HELP = { survival: { map: 'PICK A MAP TO OPEN THE QUEUE', go: 'NOW INSERT THE READY TAPE' } };
/** One of the five TVs at a queue square of Survival Of The Fittest. kind: max | diff | prep | size | map */
export function survQueueScreen(app, qi, kind) {
  const q = () => app.queues[qi], set = (m) => app.setQueue(qi, m), T = { max: ['1 PLAYERS', '人数'], diff: ['2 ONIS', '鬼'], prep: ['3 PREPARE', '準備'], size: ['4 MAP SIZE', '広さ'], map: ['5 MAP', '地図'] }[kind];
  const s = new Screen(640, 480, (s) => {
    const Q = q(), host = Q.host === app.net.id, locked = Q.ready, no = !host || locked; s.rect(0, 0, 640, 72, INK.deep); s.text(T[0], 20, 40, 52, INK.yellow); s.text(T[1], 620, 40, 48, INK.dim, 'right');
    const opt = (list, y0, h, gap, size) => list.forEach((o, i) => s.btn(o.k, 24, y0 + i * (h + gap), 592, h, o.l, o.f, { on: o.on, off: no && !o.on, size })); if (locked) { s.rect(0, 402, 640, 78, INK.green); s.text(`STARTING IN ${Math.ceil(Q.left)}`, 320, 443, 54, '#06230f', 'center'); } else s.text(!Q.host ? 'STEP INTO THE SQUARE' : host ? (kind !== 'map' ? (Q.map ? 'YOU ARE THE HOST' : 'PICK A MAP ON TV 5 TOO') : Q.map ? HELP.survival.go : HELP.survival.map) : `HOST: ${app.nameOf(Q.host)}`, 320, 443, 40, host ? INK.green : INK.cyan, 'center', 610);
    if (kind === 'max') { for (let i = 1; i <= SURV.MAX; i++) s.btn('n' + i, 24 + ((i - 1) % 4) * 150, 86 + Math.floor((i - 1) / 4) * 122, 142, 112, String(i), () => set({ max: i }), { on: Q.max === i, off: no && Q.max !== i, size: 84 }); s.text(`IN QUEUE  ${Q.members.length} / ${Q.max}`, 320, 368, 48, INK.white, 'center'); }
    if (kind === 'diff') { opt(SURV_DIFFS.map((d, i) => ({ k: d.id, l: d.name, on: Q.diff === i, f: () => set({ diff: i }) })), 84, 78, 10, 58); s.text(`HARDER EVERY ${SURV.STEP} DAYS`, 320, 374, 42, INK.white, 'center'); }
    if (kind === 'prep') { SURV.PREPS.forEach((t, i) => s.btn('t' + t, 24 + (i % 2) * 300, 86 + Math.floor(i / 2) * 122, 292, 112, fmtTime(t), () => set({ prep: t }), { on: Q.prep === t, off: no && Q.prep !== t, size: 76 })); s.text('SAFE TIME BEFORE EACH DAY', 320, 368, 44, INK.white, 'center', 600); }
    if (kind === 'size') opt(SIZES.map((z) => ({ k: z.id, l: z.name, on: Q.size === z.id, f: () => set({ size: z.id }) })), 86, 92, 12, 58);
    if (kind === 'map') SURV_MAPS.forEach((m, i) => { const y = 86 + i * 154, on = Q.map === m.id, off = no && !on; s.btn(m.id, 24, y, 592, 142, '', () => set({ map: m.id }), { on, off }); s.text(m.name, 320, y + 52, 60, on ? '#101a4a' : off ? INK.grey : INK.white, 'center', 570); s.text(m.note, 320, y + 108, 38, on ? '#101a4a' : off ? INK.grey : INK.dim, 'center', 570); });
  }); s.state = () => { const Q = q(); return [Q.host, Q.map, Q.diff, Q.max, Q.prep, Q.size, Q.ready, Q.ready && Math.ceil(Q.left), Q.members.length, app.net.id].join('|'); }; return s;
}
/** The documents room: what is known about each Oni. A quarter opens with every day survived with it */
export function documentsScreen(app) {
  let open = null; const known = (id) => Math.min(4, app.profile.docs?.[id] || 0);
  const s = new Screen(1024, 768, (s) => {
    const ids = Object.keys(DOCS), nm = (id) => monster(id).name.toUpperCase(); s.rect(0, 0, 1024, 92, INK.deep);
    if (!open) {
      s.text('DOCUMENTS', 34, 50, 56, INK.yellow); s.text('SURVIVE A DAY WITH AN ONI: +25%', 990, 50, 36, INK.dim, 'right', 600); const H = 104;
      s.scroll('list', 32, 112, 916, 636, ids.length * H - 12, () => ids.forEach((id, i) => { const y = 112 + i * H, k = known(id), hov = s.hover === 'd' + id; s.btn('d' + id, 32, y, 916, 92, '', () => { open = id; }); s.text(nm(id), 60, y + 48, 58, k ? INK.white : hov ? INK.white : INK.dim, 'left', 480); for (let j = 0; j < 4; j++) s.rect(580 + j * 52, y + 28, 44, 36, j < k ? INK.green : '#04103f'); s.text(`${k * 25}%`, 924, y + 48, 48, k === 4 ? INK.green : INK.yellow, 'right'); })); return;
    }
    const k = known(open), W = 916; s.btn('back', 20, 12, 190, 68, 'BACK', () => { open = null; }, { size: 44 }); s.text(nm(open), 236, 50, 56, INK.yellow, 'left', 500); s.text(`${k * 25}% KNOWN`, 990, 50, 42, k === 4 ? INK.green : INK.dim, 'right');
    const parts = DOCS[open], sz = 42, line = 54, hs = parts.map((p, i) => (i < k ? 62 + s.para(p[1], 0, 0, W - 40, sz, INK.white, line, true) * line + 34 : 150)), sum = hs.reduce((a, b) => a + b, 0) + (hs.length - 1) * 14; let y = 116;
    s.scroll('doc', 32, 112, W, 636, sum + 8, () => parts.forEach((p, i) => { s.rect(32, y, W, hs[i], i < k ? INK.deep : '#081040'); s.frame(32, y, W, hs[i], i < k ? INK.line : INK.grey, 4); s.text(i < k ? p[0] : `PART ${i + 1}`, 54, y + 38, 44, i < k ? INK.cyan : INK.grey); if (i < k) s.para(p[1], 54, y + 92, W - 40, sz, INK.white, line); else s.text(i === k ? 'LOCKED. SURVIVE ONE MORE DAY WITH IT.' : 'LOCKED', 54, y + 100, 40, INK.red); y += hs[i] + 14; }), open);
  }); s.state = () => [open, JSON.stringify(app.profile.docs || {})].join('|'); s.openDoc = (id) => { open = id; s.dirty = true; }; return s;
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
/** One of the eight TVs in the Oni room: a monster you can turn into in Be The Oni */
export function monsterScreen(app, M) {
  const s = new Screen(1024, 768, (s) => {
    const own = app.hasMonster(M.id), on = app.profile.cos.monster === M.id, free = !M.needs || app.hasMonster(M.needs), yen = app.profile.yen, can = free && yen >= M.price, pick = (app.monsterPick || app.profile.cos.monster) === M.id;
    s.rect(0, 0, 1024, 100, INK.deep); s.text(M.name.toUpperCase(), 34, 54, 68, INK.yellow, 'left', 640); s.text(own ? (on ? 'IN USE' : 'OWNED') : `${M.price} YEN`, 990, 54, 52, own ? INK.green : INK.cyan, 'right');
    s.btn('look', 24, 122, 420, 480, '', () => { app.monsterPick = M.id; }); if (s.photo) s.g.drawImage(s.photo, 40, 0, 432, 512, 32, 130, 404, 464); if (!own) { s.g.fillStyle = 'rgba(4,8,40,.35)'; s.g.fillRect(32, 130, 404, 464); } s.frame(24, 122, 420, 480, s.hover === 'look' ? INK.white : pick ? INK.yellow : INK.line, 7);
    s.text(M.power || M.perKill ? 'ABILITY' : 'NO ABILITY', 476, 158, 46, INK.dim); M.text.forEach((t, i) => s.text(t, 476, 222 + i * 58, 42, INK.white, 'left', 524)); s.text(M.silent ? 'FOOTSTEPS: NONE' : 'HAS ITS OWN FOOTSTEPS', 476, 432, 38, INK.dim, 'left', 524); if (M.needs) s.text(`NEEDS ${monster(M.needs).name.toUpperCase()}`, 476, 490, 40, free ? INK.green : INK.red, 'left', 524); s.text(`YOU HAVE ${yen} YEN`, 476, 556, 42, INK.yellow, 'left', 524);
    s.btn('do', 24, 628, 976, 116, on ? 'EQUIPPED' : own ? 'EQUIP' : !free ? `BUY ${monster(M.needs).name.toUpperCase()} FIRST` : can ? `BUY FOR ${M.price} YEN` : `NEED ${M.price - yen} MORE YEN`, () => { app.monsterPick = M.id; app.buyMonster(M.id); }, { off: on || (!own && !can), on, size: 66, c: INK.green });
  }); s.state = () => [app.profile.yen, app.profile.cos.monster, app.monsterPick, app.profile.owned.length].join('|'); return s;
}
