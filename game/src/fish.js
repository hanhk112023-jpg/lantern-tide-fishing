// Lantern Tide catalogue: original species, spots, gear and shop stock.
// Every fish has a home spot, a favourite time of day, a weight range,
// a coin value and a "fight" profile the reel minigame reads.

export const TIMES = [
  { id: "dawn",  label: "🌅 Dawn",  sky: ["#2b3a6e", "#e88ca0", "#ffd9a0"], sun: 0.16 },
  { id: "day",   label: "☀️ Day",   sky: ["#3d7ac8", "#8fc7ee", "#e8f6ff"], sun: 0.55 },
  { id: "dusk",  label: "🌇 Dusk",  sky: ["#2a2356", "#c65d7b", "#ffb36b"], sun: 0.84 },
  { id: "night", label: "🌙 Night", sky: ["#070d24", "#16264f", "#2c4470"], sun: 1.15 },
];

export const SPOTS = [
  {
    id: "pond", name: "Willow Pond", unlock: 0,
    blurb: "Still water under the willows. Gentle fish, honest coins.",
    water: ["#2e6f8e", "#174a63"], hill: "#2c4a3e", depth: 0.55,
  },
  {
    id: "river", name: "Ember River", unlock: 120,
    blurb: "A warm current runs past the lantern posts. Faster, richer fish.",
    water: ["#3a7ca5", "#1d4e6e"], hill: "#3a3f5e", depth: 0.72,
  },
  {
    id: "deep", name: "Moondeep Lake", unlock: 420,
    blurb: "Black glass water. Something old and golden sleeps below.",
    water: ["#1d3a6e", "#0b1e42"], hill: "#1c2440", depth: 0.92,
  },
];

// fight: stamina (how long it runs), surge (how hard it pulls),
// dart (how erratically it changes direction while reeling)
export const SPECIES = [
  { id: "minnow",  name: "Pale Minnow",    emoji: "🐟", spot: "pond",  time: "day",   rarity: "common",   kg: [0.1, 0.5],  coins: 4,   fight: { stamina: 22, surge: 0.35, dart: 0.3 }, hue: "#cfd8dc" },
  { id: "perch",   name: "Willow Perch",   emoji: "🐠", spot: "pond",  time: "dawn",  rarity: "common",   kg: [0.4, 1.4],  coins: 9,   fight: { stamina: 34, surge: 0.5,  dart: 0.5 }, hue: "#a5c46a" },
  { id: "carp",    name: "Amber Carp",     emoji: "🎏", spot: "pond",  time: "dusk",  rarity: "uncommon", kg: [1.2, 4.5],  coins: 22,  fight: { stamina: 55, surge: 0.7,  dart: 0.4 }, hue: "#e8a13c" },
  { id: "frogfish",name: "Mossback",       emoji: "🐸", spot: "pond",  time: "night", rarity: "uncommon", kg: [0.6, 2.0],  coins: 26,  fight: { stamina: 40, surge: 0.45, dart: 0.9 }, hue: "#6fae5a" },
  { id: "koi",     name: "Paper Koi",      emoji: "🎐", spot: "pond",  time: "dawn",  rarity: "rare",     kg: [1.0, 3.2],  coins: 70,  fight: { stamina: 70, surge: 0.8,  dart: 0.8 }, hue: "#f6e7d8" },
  { id: "trout",   name: "Ember Trout",    emoji: "🐟", spot: "river", time: "day",   rarity: "common",   kg: [0.5, 2.2],  coins: 16,  fight: { stamina: 48, surge: 0.75, dart: 0.7 }, hue: "#e07a4a" },
  { id: "pike",    name: "Lantern Pike",   emoji: "🗡️", spot: "river", time: "dusk",  rarity: "uncommon", kg: [1.5, 6.0],  coins: 42,  fight: { stamina: 80, surge: 1.0,  dart: 0.6 }, hue: "#7fb069" },
  { id: "eel",     name: "Cinder Eel",     emoji: "🪱", spot: "river", time: "night", rarity: "rare",     kg: [0.8, 3.5],  coins: 85,  fight: { stamina: 75, surge: 0.9,  dart: 1.2 }, hue: "#5a4a7a" },
  { id: "salmon",  name: "Dawn Salmon",    emoji: "🍣", spot: "river", time: "dawn",  rarity: "uncommon", kg: [2.0, 7.5],  coins: 55,  fight: { stamina: 95, surge: 1.1,  dart: 0.8 }, hue: "#f2a0a0" },
  { id: "sturgeon",name: "Old Sturgeon",   emoji: "🦈", spot: "deep",  time: "day",   rarity: "rare",     kg: [6.0, 22.0], coins: 160, fight: { stamina: 150, surge: 1.3, dart: 0.5 }, hue: "#8a97a8" },
  { id: "moonfish",name: "Moonfish",       emoji: "🌕", spot: "deep",  time: "night", rarity: "rare",     kg: [1.5, 5.0],  coins: 190, fight: { stamina: 90, surge: 1.0,  dart: 1.1 }, hue: "#e8e4c8" },
  { id: "golden",  name: "The Gilded One", emoji: "👑", spot: "deep",  time: "dusk",  rarity: "legend",   kg: [4.0, 12.0], coins: 600, fight: { stamina: 190, surge: 1.6,  dart: 1.3 }, hue: "#ffd700" },
];

export const RARITY_WEIGHT = { common: 100, uncommon: 42, rare: 13, legend: 2.2 };

export const GEAR = [
  { id: "rod",     name: "Rod",     emoji: "🎣", levels: ["Bamboo Rod", "Cedar Rod", "Lanternwood Rod", "Moonsteel Rod"],
    prices: [0, 60, 180, 450], note: "Longer casts, calmer tension." },
  { id: "line",    name: "Line",    emoji: "🧵", levels: ["Twine", "Braided Silk", "Emberthread", "Starline"],
    prices: [0, 50, 150, 380], note: "The line forgives harder pulls." },
  { id: "bait",    name: "Bait",    emoji: "🪱", levels: ["Bread Crumb", "Glow Worm", "Honey Grub", "Moon Moth"],
    prices: [0, 45, 140, 340], note: "Bites come sooner; rarer fish notice." },
  { id: "lantern", name: "Lantern", emoji: "🏮", levels: ["Paper Lantern", "Oil Lantern", "Firefly Jar", "Dusk Beacon"],
    prices: [0, 40, 120, 300], note: "Night fish gather to the light." },
];

export function speciesAt(spotId) {
  return SPECIES.filter((s) => s.spot === spotId);
}

// Weighted pick: spot pool, favourite-time bonus, bait/lantern rarity lift.
export function pickSpecies(spotId, timeId, baitLevel, lanternLevel, rng) {
  const pool = speciesAt(spotId).map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.time === timeId) w *= 2.6;
    if (s.rarity === "rare" || s.rarity === "legend") w *= 1 + baitLevel * 0.55;
    if (timeId === "night") w *= 1 + lanternLevel * 0.35;
    return { s, w };
  });
  let total = pool.reduce((a, p) => a + p.w, 0);
  let roll = rng() * total;
  for (const p of pool) { roll -= p.w; if (roll <= 0) return p.s; }
  return pool[pool.length - 1].s;
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few whoppers
  return +(lo + (hi - lo) * t).toFixed(1);
}

export function coinValue(species, kg) {
  const sizeBonus = 1 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]);
  return Math.round(species.coins * sizeBonus);
}
