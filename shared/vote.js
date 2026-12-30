// The vote in the Be The Oni lobby: first the game, then the map, then everyone in the lobby plays.
import { ONI } from './config.js';
import { GAMES } from './onimaps.js';
export class Vote {
  constructor(rand = Math.random) { this.rand = rand; this.reset(); }
  reset() { this.stage = 'mode'; this.game = null; this.map = null; this.votes = {}; this.left = ONI.MODE_VOTE; this.open = false; }
  get options() { return this.stage === 'mode' ? Object.keys(GAMES) : this.stage === 'map' ? GAMES[this.game].maps : []; }
  cast(id, o) { if (!this.open || !this.options.includes(o)) return false; this.votes[id] = o; return true; }
  count(o) { return Object.values(this.votes).filter((v) => v === o).length; }
  #winner() { const l = this.options.map((o) => [o, this.count(o)]), top = Math.max(...l.map((q) => q[1])), t = l.filter((q) => q[1] === top); return t[Math.floor(this.rand() * t.length)][0]; }
  /** ids: everyone standing in the lobby. Returns { game, map } when a round should begin. */
  tick(dt, ids) {
    for (const id of Object.keys(this.votes)) if (!ids.includes(id)) delete this.votes[id];
    if (ids.length < ONI.MIN) { if (this.open || this.stage !== 'mode') this.reset(); this.need = ONI.MIN - ids.length; return null; }
    this.open = true; this.need = 0; const cast = Object.keys(this.votes).length;
    if (this.stage === 'mode' && !cast) return null;             // the clock starts with the first vote
    this.left -= dt; if (this.stage !== 'start' && cast === ids.length) this.left = Math.min(this.left, 3);
    if (this.left > 0) return null;
    if (this.stage === 'mode') { this.game = this.#winner(); this.stage = 'map'; this.left = ONI.MAP_VOTE; this.votes = {}; return null; }
    if (this.stage === 'map') { this.map = this.#winner(); this.stage = 'start'; this.left = ONI.START; this.votes = {}; return null; }
    const r = { game: this.game, map: this.map }; this.reset(); return r;
  }
  view() { return { stage: this.stage, game: this.game, map: this.map, left: Math.ceil(this.left), open: this.open, need: this.need || 0, votes: { ...this.votes } }; }
}
