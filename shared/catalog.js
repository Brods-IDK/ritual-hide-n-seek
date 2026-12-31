// Everything a player can buy or equip. Prices are in yen earned by playing.
export const CATALOG = {
  wear: [
    { id: 'none', name: 'Nothing', price: 0 },
    { id: 'hachimaki', name: 'Hachimaki', price: 0 },
    { id: 'scarf', name: 'Red Scarf', price: 150 },
    { id: 'glasses', name: 'Round Glasses', price: 200 },
    { id: 'schoolcap', name: 'School Cap', price: 250 },
    { id: 'kasa', name: 'Straw Kasa', price: 350 },
    { id: 'kitsune', name: 'Kitsune Mask', price: 500 },
    { id: 'kabuto', name: 'Kabuto Helm', price: 900 },
    { id: 'beanie', name: 'Knit Beanie', price: 180 },
    { id: 'headphones', name: 'Headphones', price: 280 },
    { id: 'flowers', name: 'Flower Crown', price: 320 },
    { id: 'tengu', name: 'Tengu Mask', price: 700 },
    { id: 'crown', name: 'Gold Crown', price: 1200 },
  ],
  glass: [
    { id: 'tumbler', name: 'Plain Tumbler', price: 0 },
    { id: 'ochoko', name: 'Sake Cup', price: 120 },
    { id: 'kiriko', name: 'Edo Kiriko', price: 300 },
    { id: 'ramune', name: 'Ramune Bottle', price: 350 },
    { id: 'chawan', name: 'Kintsugi Bowl', price: 600 },
    { id: 'yunomi', name: 'Tea Cup', price: 160 },
    { id: 'masu', name: 'Cedar Box', price: 240 },
    { id: 'jokki', name: 'Beer Mug', price: 320 },
    { id: 'goblet', name: 'Silver Goblet', price: 550 },
    { id: 'skull', name: 'Skull Cup', price: 850 },
  ],
  tv: [
    { id: 'walnut', name: 'Walnut Set', price: 0 },
    { id: 'cream', name: 'Cream Portable', price: 150 },
    { id: 'red', name: 'Red Pop', price: 250 },
    { id: 'clear', name: 'Clear Shell', price: 450 },
    { id: 'gold', name: 'Gold Lacquer', price: 800 },
    { id: 'sakura', name: 'Sakura Pink', price: 220 },
    { id: 'bamboo', name: 'Bamboo Weave', price: 350 },
    { id: 'hazard', name: 'Hazard Stripe', price: 480 },
    { id: 'jade', name: 'Jade', price: 700 },
    { id: 'chrome', name: 'Chrome', price: 950 },
  ],
  knife: [
    { id: 'santoku', name: 'Kitchen Knife', price: 0 },
    { id: 'rusted', name: 'Rusted Blade', price: 150 },
    { id: 'tanto', name: 'Tanto', price: 400 },
    { id: 'bone', name: 'Bone Dagger', price: 500 },
    { id: 'obsidian', name: 'Obsidian Shard', price: 750 },
    { id: 'shears', name: 'Sewing Shears', price: 220 },
    { id: 'cleaver', name: 'Cleaver', price: 300 },
    { id: 'kunai', name: 'Kunai', price: 360 },
    { id: 'kama', name: 'Kama Sickle', price: 480 },
    { id: 'crystal', name: 'Blood Crystal', price: 1000 },
  ],
  plush: [
    { id: 'rabbit', name: 'Rabbit', price: 0 },
    { id: 'bear', name: 'Bear', price: 120 },
    { id: 'cat', name: 'Black Cat', price: 200 },
    { id: 'frog', name: 'Frog', price: 250 },
    { id: 'panda', name: 'Panda', price: 350 },
    { id: 'fox', name: 'Fox', price: 500 },
    { id: 'pig', name: 'Pig', price: 150 },
    { id: 'penguin', name: 'Penguin', price: 280 },
    { id: 'tanuki', name: 'Tanuki', price: 400 },
    { id: 'axolotl', name: 'Axolotl', price: 600 },
    { id: 'dragon', name: 'Dragon', price: 850 },
  ],
  remote: [
    { id: 'classic', name: 'Black Remote', price: 0 },
    { id: 'silver', name: 'Silver Slim', price: 120 },
    { id: 'clicker', name: 'Red Clicker', price: 200 },
    { id: 'walnut', name: 'Walnut', price: 280 },
    { id: 'clear', name: 'Clear Shell', price: 420 },
    { id: 'bone', name: 'Bone', price: 600 },
    { id: 'gold', name: 'Gold Dragon', price: 900 },
  ],
  // regular mode only: what the Oni looks like on YOUR screen
  oni: [
    { id: 'akaoni', name: 'Red Oni', price: 0 },
    { id: 'ghoul', name: 'Ghoul', price: 300 },
    { id: 'yurei', name: 'Yurei', price: 450 },
    { id: 'banshee', name: 'Banshee', price: 600 },
    { id: 'wraith', name: 'Wraith', price: 800 },
    { id: 'gasha', name: 'Gashadokuro', price: 1000 },
    { id: 'silbon', name: 'El Silbon', price: 1150 },
    { id: 'yokai', name: 'Yokai', price: 1300 },
  ],
};
for (const l of Object.values(CATALOG)) l.sort((a, b) => a.price - b.price); // shops go from cheap to expensive
/** Be The Oni only: what you turn into. Each one must be bought before the next (needs). The ids are also the models. */
export const MONSTERS = [
  { id: 'akaoni', name: 'Oni', price: 0, needs: null, power: null, text: ['NO SPECIAL ABILITIES.', 'JUST AN ONI.'] },
  { id: 'ghoul', name: 'Ghoul', price: 750, needs: 'akaoni', power: 'EAT', cool: 35, fast: 1.15, time: 2.5, text: ['EAT A PLAYER YOU PICKED UP:', '+15% SPEED FOR 2.5 SECONDS.', 'COOLDOWN 35 SECONDS.'] },
  { id: 'yurei', name: 'Yurei', price: 800, needs: 'ghoul', power: null, perKill: 0.01, text: ['EVERY KILL MAKES YOU', '1% FASTER UNTIL THE', 'ROUND ENDS.'] },
  { id: 'banshee', name: 'Banshee', price: 850, needs: 'yurei', power: 'SCREECH', cool: 45, range: 10, slow: 0.85, time: 2.75, show: 3, text: ['SCREECH: PLAYERS NEARBY GO', 'BLURRY AND 15% SLOWER.', 'PLAYERS FAR AWAY ARE PINGED.'] },
  { id: 'wraith', name: 'Wraith', price: 875, needs: 'banshee', power: 'SOUL', cool: 0, time: 1.75, speed: 2.4, text: ['TAKE THE SOUL OF A PLAYER', 'YOU KILLED. IT LEADS YOU', 'TO THE NEAREST ONE.'] },
  { id: 'gasha', name: 'Gashadokuro', price: 1000, needs: 'wraith', power: null, perKill: 0.015, silent: true, range: 11, text: ['NO FOOTSTEPS. PLAYERS SEE', 'RED WHEN YOU ARE NEAR.', '1.5% FASTER PER KILL.'] },
  { id: 'silbon', name: 'El Silbon', price: 1050, needs: 'gasha', power: 'SACK', cool: 0, time: 10, range: 9, text: ['STUFF A PLAYER IN YOUR SACK.', 'THEY DIE IN 10 SECONDS, AND', 'SCREAM IF SOMEONE IS NEAR.'] },
  { id: 'yokai', name: 'Yokai', price: 1250, needs: 'silbon', power: 'TRANSFORM', cool: 0, mask: true, text: ['NOBODY KNOWS IT IS YOU.', 'TRANSFORM WHEN YOU LIKE.', 'THERE IS NO WAY BACK.'] },
];
export const monster = (id) => MONSTERS.find((m) => m.id === id) || MONSTERS[0];
export const CATEGORY_NAMES = { wear: 'MACAQUE', glass: 'SALT WATER GLASS', tv: 'BOX TV', knife: 'RITUAL KNIFE', plush: 'STUFFED ANIMAL', remote: 'TV REMOTE', oni: 'REGULAR ONI' };
export const DEFAULT_COSMETICS = { wear: 'none', glass: 'tumbler', tv: 'walnut', knife: 'santoku', plush: 'rabbit', remote: 'classic', oni: 'akaoni', monster: 'akaoni' };
export const START_YEN = 300;

export function cleanCosmetics(c) {
  const out = { ...DEFAULT_COSMETICS };
  for (const k in CATALOG) if (c && CATALOG[k].some((i) => i.id === c[k])) out[k] = c[k];
  if (c) out.monster = monster(c.monster).id;
  return out;
}
export const FUR_COLORS = ['#c9a87c', '#8a6a4a', '#5a4636', '#d9d2c3', '#3a3a40', '#c4683a', '#b8403c', '#c77a92', '#7a5aa8', '#3f6ea8', '#3d9490', '#5f8f45', '#c9a638'];
export const cleanName = (n) => String(n ?? '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12) || 'MACAQUE';
export const cleanColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : FUR_COLORS[0]);
export const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
