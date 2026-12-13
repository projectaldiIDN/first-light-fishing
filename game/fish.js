// Species table and the seeded random source the lake runs on.
// A cast's luck is rolled here: which fish notices the bobber, how hard it
// fights, and what the shop will pay for it.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

// depth: 0 skims the surface, 1 hugs the lake bed. Casts that land far out
// reach deeper water, so distance is how you meet the expensive fish.
export const SPECIES = [
  { name: "Pale Minnow",    depth: 0.1, weight: [0.1, 0.4],  price: 3,   fight: 0.25, body: "#cfd8ce", fin: "#9fb4a4", rarity: "common" },
  { name: "Reed Perch",     depth: 0.3, weight: [0.4, 1.2],  price: 8,   fight: 0.4,  body: "#a8c686", fin: "#6d9450", rarity: "common" },
  { name: "Amber Carp",     depth: 0.5, weight: [1.0, 3.0],  price: 16,  fight: 0.55, body: "#e0a458", fin: "#b97a33", rarity: "common" },
  { name: "Mist Trout",     depth: 0.6, weight: [0.8, 2.4],  price: 24,  fight: 0.7,  body: "#8fb8c9", fin: "#5d8a9e", rarity: "uncommon" },
  { name: "Lantern Pike",   depth: 0.75, weight: [2.0, 5.0], price: 42,  fight: 0.85, body: "#7a9e7e", fin: "#4c6b52", rarity: "uncommon" },
  { name: "Dawn Koi",       depth: 0.85, weight: [1.5, 4.0], price: 80,  fight: 0.9,  body: "#f2e3c9", fin: "#e07a3f", rarity: "rare" },
  { name: "Old Grandfather", depth: 1.0, weight: [6.0, 11.0], price: 180, fight: 1.25, body: "#5d7a8a", fin: "#3c5563", rarity: "legendary" },
];

export function rollFish(rng, castDepth, baitLevel) {
  // Weight each species by how close the cast landed to its home depth;
  // better bait widens the net and sweetens the rare end of the table.
  const spread = 0.34 + baitLevel * 0.07;
  let total = 0;
  const weights = SPECIES.map((s, i) => {
    const closeness = Math.max(0, 1 - Math.abs(s.depth - castDepth) / spread);
    const rarityBoost = 1 + baitLevel * 0.35 * (i / (SPECIES.length - 1));
    const w = closeness * closeness * rarityBoost + 0.004;
    total += w;
    return w;
  });
  let roll = rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = SPECIES[i]; break; }
  }
  const [lo, hi] = species.weight;
  const kg = lo + (hi - lo) * Math.pow(rng(), 1.6);
  const price = Math.max(1, Math.round(species.price * (0.55 + kg / hi)));
  return { species, kg, price };
}

export const SHOP = [
  { id: "rod",  name: "Willow rod",   blurb: "Casts farther, line holds longer", prices: [40, 110, 260] },
  { id: "bait", name: "Honey bait",   blurb: "Rarer fish come to look",          prices: [35, 95, 220] },
  { id: "net",  name: "Landing net",  blurb: "A tired fish is landed sooner",    prices: [30, 80, 190] },
];
