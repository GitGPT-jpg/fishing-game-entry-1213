// Deterministic screenshot scenes behind ?shot=start|play|catch|log&seed=N.
// Each stages the real world into a representative moment — title at dusk, a leaping
// koi mid-fight, the catch card, the fish log — so the same seed always frames the same.

import { SURFACE_Y, LAND_X } from './world.js';
import { speciesById } from './data.js';

function base(world) {
  world.coins = 486;
  world.rodTier = 1;
  world.creelTier = 0;
  world.baitStock = { worm: Infinity, shrimp: 5, lure: 4, glow: 3 };
  world.baitIndex = 3;
  world.streak = 3;
  world.time = 14.27;
  world.paused = false;
  world.toasts = [];
  world.floaters = [];
}

function stockCreel(world) {
  world.creel = [
    { speciesId: 'ember-perch', weight: 1.1, value: 31, perfect: true, isNew: false, isBest: false },
    { speciesId: 'copper-carp', weight: 3.2, value: 96, perfect: false, isNew: false, isBest: true },
    { speciesId: 'prism-trout', weight: 2.4, value: 154, perfect: false, isNew: false, isBest: false },
    { speciesId: 'reed-pike', weight: 3.8, value: 144, perfect: true, isNew: false, isBest: false },
  ];
}

function stockRecords(world, count) {
  const order = ['glass-minnow', 'ember-perch', 'copper-carp', 'reed-pike', 'velvet-catfish', 'prism-trout', 'storm-bass', 'moonlit-eel', 'wind-rider', 'lantern-koi', 'gilded-sturgeon'];
  world.records = {};
  order.slice(0, count).forEach((id, i) => {
    const sp = speciesById(id);
    world.records[id] = { count: 2 + ((i * 3) % 9), best: Math.round((sp.wMin + (sp.wMax - sp.wMin) * 0.72) * 10) / 10 };
  });
  world.lifetime = { caught: 47, earned: 3912, bestValue: 612, days: 4 };
}

export function stageShot(name, world) {
  base(world);
  world.day = 5;
  if (name === 'play') {
    // Mid-fight at dusk: a Lantern Koi leaps against a tight line.
    world.screen = 'play';
    world.hour = 18.55;
    world.weather = 'clear';
    stockCreel(world);
    stockRecords(world, 9);
    world.quests[0].progress = Math.min(world.quests[0].target - 1, 4);
    world.quests[1].progress = Math.round(world.quests[1].target * 0.62);
    world.quests[2].done = true;
    const sp = speciesById('lantern-koi');
    world.fishing = 'fight';
    world.hooked = {
      species: sp, weight: 5.9, perfect: true,
      x: 806, y: SURFACE_Y - 66, dir: 1,
      dist: 806 - LAND_X, tension: 74, slack: 0, stamina: 0.46,
      mood: 'leap', moodTimer: 0.4, leapT: 0.46, leapFrom: 742, leapTo: 876,
      strength: 1.5,
    };
    world.bobber = { x: 806, y: SURFACE_Y, vx: 0, vy: 0, dip: 0 };
    world.splash(742, SURFACE_Y, 26);
    world.ripple(742, 52);
    world.ripple(806, 34);
    world.sparkle(806, SURFACE_Y - 90, 16);
    world.floater(806, SURFACE_Y - 168, 'PERFECT STRIKE!', '#ffd76e', 26);
    // Advance particles a touch so the splash hangs in the air.
    for (const p of world.particles) { p.t += 0.16; p.x += p.vx * 0.16; p.y += p.vy * 0.16; p.vy += 620 * 0.16; }
    return;
  }
  if (name === 'catch') {
    world.screen = 'catch';
    world.hour = 19.35;
    world.weather = 'clear';
    stockCreel(world);
    stockRecords(world, 10);
    world.lastCatch = { speciesId: 'lantern-koi', weight: 5.9, value: 944, perfect: true, isNew: true, isBest: true };
    world.creel.push(world.lastCatch);
    world.catchT = 1;
    world.fishing = 'idle';
    world.sparkle(640, 240, 22);
    return;
  }
  if (name === 'log') {
    world.screen = 'log';
    world.hour = 20.6;
    world.weather = 'clear';
    stockCreel(world);
    stockRecords(world, 11);
    world.fishing = 'idle';
    return;
  }
  // start: the title over a dusk cove, lanterns lit, line dangling.
  world.screen = 'title';
  world.hour = 18.35;
  world.weather = 'clear';
  stockCreel(world);
  stockRecords(world, 9);
  world.fishing = 'idle';
}
