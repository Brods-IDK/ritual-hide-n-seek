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
  ],
  glass: [
    { id: 'tumbler', name: 'Plain Tumbler', price: 0 },
    { id: 'ochoko', name: 'Sake Cup', price: 120 },
    { id: 'kiriko', name: 'Edo Kiriko', price: 300 },
    { id: 'ramune', name: 'Ramune Bottle', price: 350 },
    { id: 'chawan', name: 'Kintsugi Bowl', price: 600 },
  ],
  tv: [
    { id: 'walnut', name: 'Walnut Set', price: 0 },
    { id: 'cream', name: 'Cream Portable', price: 150 },
    { id: 'red', name: 'Red Pop', price: 250 },
    { id: 'clear', name: 'Clear Shell', price: 450 },
    { id: 'gold', name: 'Gold Lacquer', price: 800 },
  ],
  knife: [
    { id: 'santoku', name: 'Kitchen Knife', price: 0 },
    { id: 'rusted', name: 'Rusted Blade', price: 150 },
    { id: 'tanto', name: 'Tanto', price: 400 },
    { id: 'bone', name: 'Bone Dagger', price: 500 },
    { id: 'obsidian', name: 'Obsidian Shard', price: 750 },
  ],
  plush: [
    { id: 'rabbit', name: 'Rabbit', price: 0 },
    { id: 'bear', name: 'Bear', price: 120 },
    { id: 'cat', name: 'Black Cat', price: 200 },
    { id: 'frog', name: 'Frog', price: 250 },
    { id: 'panda', name: 'Panda', price: 350 },
    { id: 'fox', name: 'Fox', price: 500 },
  ],
  // what you look like when you are the Oni (and what hunts your queue when you host a regular game)
  oni: [
    { id: 'akaoni', name: 'Red Oni', price: 0 },
    { id: 'ghoul', name: 'Ghoul', price: 300 },
    { id: 'yurei', name: 'Yurei', price: 450 },
    { id: 'banshee', name: 'Banshee', price: 600 },
    { id: 'wraith', name: 'Wraith', price: 800 },
    { id: 'gasha', name: 'Gashadokuro', price: 1000 },
  ],
};
export const CATEGORY_NAMES = { wear: 'MACAQUE', glass: 'SALT WATER GLASS', tv: 'BOX TV', knife: 'RITUAL KNIFE', plush: 'STUFFED ANIMAL', oni: 'YOUR ONI' };
export const DEFAULT_COSMETICS = { wear: 'none', glass: 'tumbler', tv: 'walnut', knife: 'santoku', plush: 'rabbit', oni: 'akaoni' };
export const START_YEN = 300;

export function cleanCosmetics(c) {
  const out = { ...DEFAULT_COSMETICS };
  for (const k in CATALOG) if (c && CATALOG[k].some((i) => i.id === c[k])) out[k] = c[k];
  return out;
}
export const FUR_COLORS = ['#c9a87c', '#8a6a4a', '#5a4636', '#d9d2c3', '#3a3a40', '#c4683a', '#b8403c', '#c77a92', '#7a5aa8', '#3f6ea8', '#3d9490', '#5f8f45', '#c9a638'];
export const cleanName = (n) => String(n ?? '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12) || 'MACAQUE';
export const cleanColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : FUR_COLORS[0]);
export const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
