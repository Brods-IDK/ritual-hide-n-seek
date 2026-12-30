export const DIFFICULTIES = [
  // interval: average seconds between searches of a hiding place; look: how long the Oni leans in before it opens one
  { id: 'easy', name: 'EASY', walk: 1.0, chase: 1.7, interval: 24, look: 3.0, sight: 5, note: 'Slow. Rarely checks.' },
  { id: 'normal', name: 'NORMAL', walk: 1.35, chase: 2.3, interval: 16, look: 2.4, sight: 7, note: 'Checks now and then.' },
  { id: 'hard', name: 'HARD', walk: 1.8, chase: 3.0, interval: 10, look: 1.8, sight: 9, note: 'Quick. Checks often.' },
  { id: 'cursed', name: 'CURSED', walk: 2.3, chase: 3.7, interval: 6, look: 1.3, sight: 12, note: 'It does not stop.' },
];
export const TIMES = [120, 150, 180, 210, 240];
export const MAX_PLAYERS = 6;
export const LOBBY_CAP = 12;
export const QUEUE_COUNTDOWN = 15;
export const PREP_TIME = 60;
export const CUT1_TIME = 13;
export const CUT2_TIME = 10;
export const RETURN_LIMIT = 120;   // stragglers cannot hold the group hostage forever
export const RITUAL_LIMIT = 180;   // same for steps 1 to 3
export const HIDE_REACH = 2.2;     // how close a hand must be for a hiding spot to light up
export const TICK = 1 / 20;
export const fmtTime = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
