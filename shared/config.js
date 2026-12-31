export const DIFFICULTIES = [
  // interval: average seconds between searches of a hiding place; look: how long the Oni leans in before it opens one
  { id: 'easy', name: 'EASY', walk: 1.0, chase: 1.7, interval: 24, look: 3.0, sight: 5, note: 'Slow. Rarely checks.' },
  { id: 'normal', name: 'NORMAL', walk: 1.35, chase: 2.3, interval: 16, look: 2.4, sight: 7, note: 'Checks now and then.' },
  { id: 'hard', name: 'HARD', walk: 1.8, chase: 3.0, interval: 10, look: 1.8, sight: 9, note: 'Quick. Checks often.' },
  { id: 'cursed', name: 'CURSED', walk: 2.3, chase: 3.7, interval: 6, look: 1.3, sight: 12, note: 'It does not stop.' },
];
export const TIMES = [120, 150, 180, 210, 240];
export const MAX_PLAYERS = 6;
export const LOBBY_CAP = 15;
export const QUEUE_COUNTDOWN = 15;
export const PREP_TIME = 60;
export const CUT1_TIME = 13;
export const CUT2_TIME = 10;
export const RETURN_LIMIT = 120;   // stragglers cannot hold the group hostage forever
export const RITUAL_LIMIT = 180;   // same for steps 1 to 3
export const HIDE_REACH = 2.2;     // how close a hand must be for a hiding spot to light up
// Be The Oni
export const ONI = {
  MIN: 2, MODE_VOTE: 30, MAP_VOTE: 20, START: 5,      // voting, in seconds
  HUNT: 150, GO_HUNT: 210, HEADSTART: 7.5,            // Ritual n' Seek 2:30, Ritual n' Go Seek 3:30
  BEAM_AT: 6, BEAM_LEN: 4,                            // when the plush spits its beam, and for how long
  GATHER: 15,                                          // Go Seek waits this long at most for slow devices to load the map
  CUT1: 17, GO_CUT: 10.2, SEARCH: 1.6, HOLD: 9, SCALE: 1.75,
  SWING: { hider: { boost: 2.1, top: 1.3 }, oni: { boost: 1.23, top: 1.3325 } }, WALK: { ritual: 2.7, goseek: 3.5 }, FASTER: 1.025,   // hiders' base speed in each game; the Oni is 2.5% faster. Its swings: 2.1 * 1.025 / 1.75, so that one push launches it 2.5% faster too
  PING: 45, PING_LAST: 15, PING_SHOW: 4,               // Go Seek: seconds between pings, and how long one shows everybody
  LAST: 90,                                            // Go Seek: the clock when one hider is left
  YEN: { win: 125, last: 175, oni: 150, lose: 15 },    // Go Seek rewards
};
/** seconds between two searches of a hiding place: 25 with two players, one less for each extra player, 12 with a full lobby */
export const checkCooldown = (players) => Math.max(12, 25 - Math.max(0, players - 2));
export const TICK = 1 / 20;
export const fmtTime = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
