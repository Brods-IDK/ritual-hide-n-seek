// Survival Of The Fittest: every number of the game mode, what lies around to be found, and what the documents say.
export const SURV = {
  MAX: 8, PREPS: [60, 90, 120, 150], DAY: 30, NIGHT: 30, STEP: 7,      // seconds; every STEP days: one difficulty and one Oni more
  HUNGER: 10, THIRST: 9.5, STARVE: 2.5,                                // seconds for one point; and for one health point once a bar is empty
  SLOTS: 4, SPEED: 3.5, SPRINT: 1.25, BACK: 60,                                       // health of a player who comes back the next day
  BAR: 100, BAR_MAX: 300, REACH: 2.6,
  AWAY: 15, COOL: 1.5,                                                  // an Oni that was beaten stays gone this long; time between two hits
};
export const SURV_DIFFS = [
  // chase: share of a player's speed. think: how often it looks up where you are, lead: how many seconds it plans ahead of you. lunge: how much of its speed is left while it strikes. dmg, hp: how hard it hits and what it takes
  { id: 'easy', name: 'EASY', chase: 1.3, think: 0.8, lead: 0, lunge: 0.4, dmg: 1, hp: 150 },
  { id: 'normal', name: 'NORMAL', chase: 1.55, think: 0.4, lead: 0.35, lunge: 0.32, dmg: 1.2, hp: 160 },
  { id: 'hard', name: 'HARD', chase: 1.8, think: 0.15, lead: 0.7, lunge: 0.42, dmg: 1.4, hp: 170 },
];
export const SIZES = [{ id: 'big', name: 'BIG' }, { id: 'large', name: 'LARGE' }, { id: 'xl', name: 'EXTRA LARGE' }];
export const SURV_MAPS = [{ id: 'wheat', name: 'WHEAT FIELD', note: 'BARNS AND TALL WHEAT' }, { id: 'city', name: 'ABANDONED CITY', note: 'RUINED BUILDINGS' }];
/** which day it gets how bad: difficulty and number of Onis on this day */
export const levelOf = (day, diff) => { const up = Math.floor((day - 1) / SURV.STEP); return { diff: Math.min(SURV_DIFFS.length - 1, diff + up), onis: Math.min(Object.keys(HUNTERS).length, 1 + up) }; };
export const dayYen = (diff) => 60 + diff * 20;

/** kind: melee | gun | heal | food | water | ammo | boards. max: how many fit in one slot. n: how many you find at once */
export const GEAR = {
  axe: { name: 'Fire Axe', kind: 'melee', dmg: 42, rate: 0.85 }, bat: { name: 'Nail Bat', kind: 'melee', dmg: 30, rate: 0.6 }, fork: { name: 'Pitchfork', kind: 'melee', dmg: 34, rate: 0.7, only: 'wheat' }, crowbar: { name: 'Crowbar', kind: 'melee', dmg: 28, rate: 0.5, only: 'city' },
  pistol: { name: 'Pistol', kind: 'gun', dmg: 36, rate: 0.34, mag: 12, reload: 1.8, range: 60, spread: 0.01 }, revolver: { name: 'Revolver', kind: 'gun', dmg: 26, rate: 0.4, mag: 6, reload: 1.7, range: 60, spread: 0.008 }, shotgun: { name: 'Shotgun', kind: 'gun', dmg: 6, pellets: 7, rate: 0.75, mag: 2, reload: 2, range: 26, spread: 0.055 }, rifle: { name: 'Hunting Rifle', kind: 'gun', dmg: 62, rate: 1.15, mag: 5, reload: 2.4, range: 90, spread: 0.002 },
  bandage: { name: 'Bandage', kind: 'heal', add: 25, max: 3, n: 1 }, salve: { name: 'Herbal Salve', kind: 'heal', add: 15, max: 3, n: 2 }, kit: { name: 'First Aid Kit', kind: 'heal', add: 60, max: 1, n: 1 },
  onigiri: { name: 'Rice Balls', kind: 'food', add: 15, max: 4, n: 2 }, can: { name: 'Canned Mackerel', kind: 'food', add: 30, max: 3, n: 1 }, noodles: { name: 'Cup Noodles', kind: 'food', add: 25, max: 3, n: 1 }, bread: { name: 'Melon Bread', kind: 'food', add: 20, max: 3, n: 1 },
  water: { name: 'Bottled Water', kind: 'water', add: 30, max: 3, n: 1 }, tea: { name: 'Canned Tea', kind: 'water', add: 20, max: 4, n: 2 }, canteen: { name: 'Canteen', kind: 'water', add: 50, max: 1, n: 1 },
  ammo: { name: 'Ammo Box', kind: 'ammo', max: 48, n: 12 }, boards: { name: 'Boards and Nails', kind: 'boards', max: 6, n: 2 },
};
export const KINDS = { melee: 'WEAPON', gun: 'WEAPON', heal: 'HEAL', food: 'FOOD', water: 'WATER', ammo: 'AMMO', boards: 'BARRICADE' };
/** every find is a roll of the dice on each of these lines, so one find can be several things or nothing at all: [kinds, chance] */
export const CHANCES = [[['food', 'water'], 0.55], [['ammo', 'boards'], 0.35], [['heal'], 0.25], [['melee', 'gun'], 0.125]];
/** what lies around today: a list of item ids. finds: how many times the dice are rolled. first: nobody starts the game without a single weapon on the map */
export function stock(finds, map, first, rnd = Math.random) {
  const any = (l) => l[Math.floor(rnd() * l.length)], pick = (k) => any(Object.keys(GEAR).filter((g) => GEAR[g].kind === k && (!GEAR[g].only || GEAR[g].only === map))), out = [];
  for (let i = 0; i < finds; i++) for (const [kinds, p] of CHANCES) if (rnd() < p) out.push(pick(any(kinds)));
  if (first && !out.some((t) => ['melee', 'gun'].includes(GEAR[t].kind))) out.push(pick(any(['melee', 'gun']))); return out;
}

/** The Onis of this mode. dmg: 10 to 25 on Easy. speed, tough: shares of what the difficulty gives */
export const HUNTERS = {
  akaoni: { dmg: 18, speed: 0.97, tough: 1.3, cool: 12 }, ghoul: { dmg: 12, speed: 1.06, tough: 1 }, yurei: { dmg: 10, speed: 0.95, tough: 0.7, ghost: true }, banshee: { dmg: 11, speed: 1, tough: 0.75, cool: 24 },
  wraith: { dmg: 15, speed: 1, tough: 0.9, cool: 14 }, gasha: { dmg: 20, hungry: 25, speed: 0.92, tough: 1.7, giant: true }, silbon: { dmg: 21, speed: 1, tough: 1.15, cool: 11 }, yokai: { dmg: 16, speed: 1.04, tough: 1 },
};
/** Four parts each. Surviving one day with an Oni opens the next part. Everything in here is true in the game. */
export const DOCS = {
  akaoni: [['THE LEGEND', 'A red, horned giant from the gates of hell. It carries an iron club, the kanabo, and on the last night of winter people chase it out with roasted beans.'], ['WHAT IT DOES', 'It smashes the ground with its club. The shock hurts everyone close to it who stands on the floor and cracks barricades nearby.'], ['ITS STRENGTH', 'On Easy a hit takes 18 health and the shock 14. It is tough and takes a lot of bullets.'], ['ITS WEAKNESS', 'After a smash its club is stuck for two seconds. It cannot move, and every hit counts double. Stand higher than it does and the shock misses you.']],
  ghoul: [['THE LEGEND', 'A desert demon of old Arabia that lives in graveyards. It digs up the dead, and eats the living when the graves are empty.'], ['WHAT IT DOES', 'It feeds. Every bite heals it and makes it 15% faster for 2.5 seconds.'], ['ITS STRENGTH', 'On Easy a bite takes 12 health. It smells blood: it goes for the weakest player, and runs 10% faster after anybody with less than 50 health.'], ['ITS WEAKNESS', 'Heal above 50 health and it slows down. Without a bite it cannot heal.']],
  yurei: [['THE LEGEND', 'A Japanese ghost in a white burial robe, long black hair over its face. An unfinished matter keeps it from leaving this world.'], ['WHAT IT DOES', 'Walls and barricades do not stop it. At night it fades from sight again and again.'], ['ITS STRENGTH', 'The weakest touch of all: 10 health on Easy. It floats up to any roof. While it is faded, hits only do half as much.'], ['ITS WEAKNESS', 'It cannot fade by day, and it falls after a few hits. Do not lock yourself in: leave the room when it comes through the wall.']],
  banshee: [['THE LEGEND', 'A woman of Irish legend who wails near a house where somebody is about to die. To hear her is the warning.'], ['WHAT IT DOES', 'It wails. Everyone within 14 metres, 20 at night, sees a blur and is 15% slower for 2.75 seconds.'], ['ITS STRENGTH', 'On Easy a hit takes 11 health. After the wail it runs straight at you, and you cannot keep up your speed.'], ['ITS WEAKNESS', 'It stands still and takes a deep breath before it wails. Hit it then and it stays silent.']],
  wraith: [['THE LEGEND', 'A Scottish ghost that looks like a living person, seen just before or after their death. It is all cold and hunger.'], ['WHAT IT DOES', 'Its touch drains you: 8 food and 8 water with every hit. At night it steps through the dark and comes out close to you.'], ['ITS STRENGTH', 'On Easy a hit takes 15 health. At night no distance is safe from it.'], ['ITS WEAKNESS', 'Daylight. By day it cannot step through the dark, and every hit does half as much again.']],
  gasha: [['THE LEGEND', 'A giant skeleton made of the bones of people who starved. It walks after midnight, and a ringing in your ears is the only warning.'], ['WHAT IT DOES', 'It makes no sound. The closer it is, the redder you see. At night it is 15% faster.'], ['ITS STRENGTH', 'One of the hardest hits: 20 health on Easy, and 25 if your food is under 50. It takes the most bullets.'], ['ITS WEAKNESS', 'It is too big for doors. Inside a building it can only reach you near an opening. Eat before night comes.']],
  silbon: [['THE LEGEND', 'The Whistler of the plains of Venezuela. He carries the bones of his father in a sack. When the whistle sounds close he is far. When it sounds far he is near.'], ['WHAT IT DOES', 'He whistles, and the sound lies about how far away he is. From some distance he rushes at you with huge steps.'], ['ITS STRENGTH', 'On Easy a hit takes 21 health. In a rush he is faster than anything else, but only for a moment.'], ['ITS WEAKNESS', 'In the legend a whip saves you. Any weapon you swing does double damage and knocks him back.']],
  yokai: [['THE LEGEND', 'Foxes, raccoon dogs and worse things of Japan that can take any shape. They love to walk among people unseen.'], ['WHAT IT DOES', 'It looks like one of you until it is close. Then it shows what it really is.'], ['ITS STRENGTH', 'On Easy a hit takes 16 health, and once it has turned it is one of the fastest.'], ['ITS WEAKNESS', 'In disguise it has no name over its head. Hit it before it turns and it is stunned for three seconds.']],
};
