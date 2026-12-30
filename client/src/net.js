// Connection to the game server. With no server it runs the very same room code in the page, for solo play.
import { Room } from '../../shared/room.js';
import { TICK } from '../../shared/config.js';
export class Net {
  constructor(onmsg) { this.onmsg = onmsg; this.online = false; this.ws = null; this.solo = null; this.id = null; this.code = ''; this.tries = 0; this.mode = 'regular'; }
  connect(profile, code) {
    this.profile = profile; this.want = code || '';
    if (globalThis.SOLO_BUILD || location.protocol === 'file:' || new URLSearchParams(location.search).has('solo')) { this.#solo(); return; }
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); this.ws = ws; let opened = false;
    const fail = setTimeout(() => ws.close(), 60000); // free hosts can take most of a minute to wake up
    ws.onopen = () => { opened = true; clearTimeout(fail); this.online = true; this.tries = 0; this.#stopSolo(); ws.send(JSON.stringify({ t: 'enter', code: this.want, mode: this.mode, ...this.profile() })); };
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'room') { this.id = m.you; this.code = m.code; this.want = m.code; this.mode = m.mode || 'regular'; } this.onmsg(m); };
    ws.onclose = () => { clearTimeout(fail); if (this.ws !== ws) return; this.online = false; if (!this.solo) this.#solo(); this.onmsg({ t: 'offline', was: opened }); this.retry = setTimeout(() => this.connect(this.profile, this.want), Math.min(30000, 3000 * 2 ** this.tries++)); };
  }
  #solo() { if (this.solo) return; this.id = 'me'; this.code = 'SOLO'; const r = new Room('SOLO', (_, m) => this.solo === r && this.onmsg(structuredClone(m)), this.mode); this.solo = r; r.add('me', this.profile()); let last = performance.now(); this.timer = setInterval(() => { const n = performance.now(); let dt = Math.min(1, (n - last) / 1000); last = n; for (; dt > 0; dt -= TICK) r.tick(Math.min(TICK, dt)); }, TICK * 1000); }
  #stopSolo() { if (this.solo) { clearInterval(this.timer); this.solo = null; } }
  send(m) { if (this.online && this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); else this.solo?.message('me', m); }
  join(code, mode = this.mode) { if (!this.online) return false; this.send({ t: 'enter', code, mode, ...this.profile() }); return true; }
  /** move to a public room of the other game mode */
  setMode(mode) { if (this.online) return this.join('', mode); this.mode = mode; this.#stopSolo(); this.#solo(); return true; }
}
