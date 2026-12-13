// Lantern Cove Angler — static game data: the fish of the cove, tackle, weather and quests.
// Every name, colour and number here is original to this game.

// Depth zones are decided by how far the cast lands: shallows near the dock, the deep
// channel far out. Species prefer a zone, a time of day, a weather and a bait; matching
// more of those preferences makes a species bite far more often.
export const ZONES = [
  { id: 'shallows', name: 'Shallows', maxX: 640 },
  { id: 'reedbed', name: 'Reedbed', maxX: 920 },
  { id: 'deep', name: 'Deep Channel', maxX: Infinity },
];
export const zoneOf = (x) => ZONES.find((z) => x <= z.maxX);

// rarity 1 (common) .. 5 (legendary). wMin/wMax in kg, price is coins per kg.
// strength scales how hard it pulls in the fight; speed how fast it runs.
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 1, wMin: 0.1, wMax: 0.5, price: 14, zone: 'shallows', time: 'day', weather: 'any', bait: 'worm', strength: 0.35, speed: 0.7, scale: 0.55, body: '#bfe3ea', belly: '#eefbfd', fin: '#7fc4d4', pattern: 'plain', blurb: 'Nearly transparent; the cove is full of them at noon.' },
  { id: 'ember-perch', name: 'Ember Perch', rarity: 1, wMin: 0.3, wMax: 1.4, price: 22, zone: 'shallows', time: 'dusk', weather: 'any', bait: 'worm', strength: 0.55, speed: 0.9, scale: 0.8, body: '#e8843c', belly: '#f7c98b', fin: '#b85a24', pattern: 'stripes', blurb: 'Its flank glows like a coal when the sun drops.' },
  { id: 'copper-carp', name: 'Copper Carp', rarity: 2, wMin: 0.8, wMax: 4.2, price: 30, zone: 'reedbed', time: 'day', weather: 'cloud', bait: 'worm', strength: 0.9, speed: 0.8, scale: 1.1, body: '#b87333', belly: '#e0aa6e', fin: '#8a5426', pattern: 'scales', blurb: 'A patient grazer that fights like a slow tide.' },
  { id: 'reed-pike', name: 'Reed Pike', rarity: 2, wMin: 0.9, wMax: 5.0, price: 38, zone: 'reedbed', time: 'dawn', weather: 'any', bait: 'lure', strength: 1.1, speed: 1.3, scale: 1.25, body: '#5d7a4a', belly: '#c9d6a8', fin: '#41582f', pattern: 'spots', blurb: 'An ambush hunter that strikes lures at first light.' },
  { id: 'velvet-catfish', name: 'Velvet Catfish', rarity: 2, wMin: 1.2, wMax: 6.5, price: 34, zone: 'deep', time: 'night', weather: 'any', bait: 'shrimp', strength: 1.2, speed: 0.7, scale: 1.3, body: '#4a4360', belly: '#8d84a8', fin: '#332e45', pattern: 'plain', blurb: 'Whiskers first, it feels its way along the dark bottom.' },
  { id: 'prism-trout', name: 'Prism Trout', rarity: 3, wMin: 0.7, wMax: 3.4, price: 64, zone: 'reedbed', time: 'dawn', weather: 'clear', bait: 'lure', strength: 1.0, speed: 1.5, scale: 1.0, body: '#7fb6c9', belly: '#f2d7e0', fin: '#e08bb0', pattern: 'spots', blurb: 'Scatters dawn light into rainbows when it leaps.' },
  { id: 'storm-bass', name: 'Storm Bass', rarity: 3, wMin: 1.0, wMax: 5.6, price: 58, zone: 'deep', time: 'day', weather: 'rain', bait: 'shrimp', strength: 1.35, speed: 1.2, scale: 1.2, body: '#3e5c76', belly: '#a8c3d4', fin: '#2a4257', pattern: 'stripes', blurb: 'Feeds hardest while rain drums the surface.' },
  { id: 'moonlit-eel', name: 'Moonlit Eel', rarity: 3, wMin: 0.6, wMax: 2.8, price: 72, zone: 'deep', time: 'night', weather: 'clear', bait: 'glow', strength: 1.15, speed: 1.4, scale: 1.15, body: '#9db8d2', belly: '#e8f1fa', fin: '#6d8cae', pattern: 'plain', blurb: 'A ribbon of moonlight that only swims after dark.' },
  { id: 'lantern-koi', name: 'Lantern Koi', rarity: 4, wMin: 1.5, wMax: 7.5, price: 120, zone: 'shallows', time: 'dusk', weather: 'clear', bait: 'glow', strength: 1.3, speed: 1.0, scale: 1.35, body: '#f2f0e6', belly: '#ffffff', fin: '#e8643c', pattern: 'patches', blurb: 'The cove lanterns were lit, some say, to guide it home.' },
  { id: 'gilded-sturgeon', name: 'Gilded Sturgeon', rarity: 4, wMin: 4.0, wMax: 14.0, price: 105, zone: 'deep', time: 'day', weather: 'cloud', bait: 'shrimp', strength: 1.8, speed: 0.9, scale: 1.7, body: '#c9a227', belly: '#eed88a', fin: '#96771a', pattern: 'scales', blurb: 'Armoured in gold plates older than the dock itself.' },
  { id: 'abyss-lanternfish', name: 'Abyss Lanternfish', rarity: 4, wMin: 0.8, wMax: 3.0, price: 150, zone: 'deep', time: 'night', weather: 'any', bait: 'glow', strength: 1.25, speed: 1.6, scale: 0.95, body: '#26324e', belly: '#54688c', fin: '#ffe9a3', pattern: 'glow', blurb: 'Carries its own lamp into water no sun reaches.' },
  { id: 'wind-rider', name: 'Wind Rider', rarity: 3, wMin: 0.5, wMax: 2.2, price: 66, zone: 'shallows', time: 'day', weather: 'wind', bait: 'lure', strength: 0.95, speed: 1.8, scale: 0.9, body: '#63b8a6', belly: '#d9f2e9', fin: '#3d8a78', pattern: 'stripes', blurb: 'Surfs the gusts, snapping at anything that skitters.' },
  { id: 'old-barnacle', name: 'Old Barnacle', rarity: 5, wMin: 8.0, wMax: 22.0, price: 260, zone: 'deep', time: 'dusk', weather: 'rain', bait: 'shrimp', strength: 2.3, speed: 1.0, scale: 2.0, body: '#5c6650', belly: '#a9b39a', fin: '#414a38', pattern: 'scales', blurb: 'The cove legend. Three rods have snapped on it this year.' },
  { id: 'starfall-koi', name: 'Starfall Koi', rarity: 5, wMin: 2.0, wMax: 6.0, price: 320, zone: 'reedbed', time: 'night', weather: 'clear', bait: 'glow', strength: 1.7, speed: 1.5, scale: 1.4, body: '#2e2a5e', belly: '#b9b3ec', fin: '#ffd76e', pattern: 'glow', blurb: 'Said to fall from the sky on the clearest nights.' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#b8c4cc', '#7fd08a', '#5ab0e8', '#c07fe8', '#ffb63c'];

// Baits are consumable, one per cast. Worms are free and endless.
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, pack: 0, bite: 1.0, rare: 1.0, color: '#c96f5a', blurb: 'Free and endless. Everything nibbles, nothing dreams.' },
  { id: 'shrimp', name: 'River Shrimp', price: 45, pack: 6, bite: 1.25, rare: 1.3, color: '#f2a18c', blurb: 'Bottom feeders cannot resist. +bite, +rare.' },
  { id: 'lure', name: 'Copper Spoon Lure', price: 70, pack: 5, bite: 1.15, rare: 1.45, color: '#e0a83c', blurb: 'Flashes like a fleeing minnow. Hunters strike it.' },
  { id: 'glow', name: 'Glow Grub', price: 95, pack: 5, bite: 1.1, rare: 1.9, color: '#b8f26e', blurb: 'Shines in dark water. Night rarities come to look.' },
];

// Rods: reach = furthest cast x, tolerance = tension headroom, reel = haul speed.
export const RODS = [
  { id: 'willow', name: 'Willow Switch', price: 0, reach: 980, tolerance: 100, reel: 46, blurb: 'A bent willow branch and optimism.' },
  { id: 'bamboo', name: 'Bamboo Rod', price: 260, reach: 1060, tolerance: 118, reel: 56, blurb: 'Light, springy, reaches the reedbed easily.' },
  { id: 'carbon', name: 'Carbon Rod', price: 720, reach: 1140, tolerance: 140, reel: 68, blurb: 'Stiff blank, smooth drag, deep channel in range.' },
  { id: 'lantern', name: 'Lanternmaster Rod', price: 1800, reach: 1210, tolerance: 170, reel: 84, blurb: 'Forged for Old Barnacle. Glows faintly at dusk.' },
];

export const CREELS = [
  { id: 'basket', name: 'Wicker Basket', price: 0, capacity: 6, blurb: 'Holds 6 fish before you must sell.' },
  { id: 'chest', name: 'Iced Chest', price: 340, capacity: 12, blurb: 'Holds 12 fish, keeps them gleaming.' },
  { id: 'barrel', name: 'Dock Barrel', price: 900, capacity: 24, blurb: 'Holds 24 fish. The whole day in one barrel.' },
];

export const WEATHERS = {
  clear: { name: 'Clear', bite: 1.0 },
  cloud: { name: 'Overcast', bite: 1.15 },
  rain: { name: 'Rain', bite: 1.35 },
  wind: { name: 'Windy', bite: 0.9 },
};

// Time-of-day phases from the clock hour (the day runs 06:00 to 24:00).
export function phaseOf(hour) {
  if (hour < 8) return 'dawn';
  if (hour < 17.5) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}
export const PHASE_NAMES = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };

// Daily quest templates; world.js instantiates three per day from the seeded RNG.
export const QUEST_TEMPLATES = [
  { kind: 'count', text: (n) => `Land ${n} fish today`, reward: (n) => 40 + n * 18 },
  { kind: 'weight', text: (n) => `Land ${n} kg in total`, reward: (n) => 30 + n * 14 },
  { kind: 'rare', text: (n) => `Land ${n} rare-or-better fish`, reward: (n) => 90 + n * 70 },
  { kind: 'species', text: (n, sp) => `Land ${n} × ${sp.name}`, reward: (n, sp) => 50 + n * sp.rarity * 30 },
  { kind: 'perfect', text: (n) => `Hook ${n} fish with a Perfect strike`, reward: (n) => 60 + n * 45 },
  { kind: 'value', text: (n) => `Catch ${n}c of fish`, reward: (n) => Math.round(n * 0.35) },
];
