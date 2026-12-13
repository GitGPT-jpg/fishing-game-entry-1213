// Lantern Cove Angler — the simulation. One World owns the clock, weather, the angler's
// tackle and creel, the fish in the cove, and the cast -> wait -> strike -> fight loop.
// Rendering and sound only read this state; main.js feeds it input and drains its events.

import { makeRng, clamp, lerp } from './rng.js';
import { SPECIES, BAITS, RODS, CREELS, WEATHERS, QUEST_TEMPLATES, phaseOf, zoneOf, speciesById } from './data.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 452;      // waterline
export const DOCK_X = 238;         // where the angler stands
export const LAND_X = 330;         // bring a hooked fish this close to land it
const DAY_START = 6;
const DAY_END = 24;
const HOURS_PER_SECOND = 1 / 80;   // a full day is about 24 minutes of fishing

export class World {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.time = 0;                 // animation clock, seconds
    this.screen = 'title';         // title | play | shop | log | help | catch | settle
    this.paused = false;
    this.events = [];              // sound / ui cues drained by main.js
    this.toasts = [];
    this.floaters = [];
    this.particles = [];
    this.ripples = [];

    // Persistent angler state (saved between visits by main.js).
    this.coins = 140;
    this.rodTier = 0;
    this.creelTier = 0;
    this.baitStock = { worm: Infinity, shrimp: 4, lure: 3, glow: 2 };
    this.baitIndex = 0;
    this.records = {};             // speciesId -> {count, best}
    this.lifetime = { caught: 0, earned: 0, bestValue: 0, days: 0 };

    this.newDay(1);
    this.resetCast();
    this.spawnSchool();
  }

  // ---------- day / weather / quests ----------
  newDay(day) {
    this.day = day;
    this.hour = DAY_START;
    this.weather = this.rng.pick(['clear', 'clear', 'cloud', 'rain', 'wind']);
    this.weatherTimer = this.rng.range(1.6, 3.2); // game-hours until it may change
    this.creel = [];
    this.dayStats = { caught: 0, weight: 0, value: 0, perfects: 0, best: null, questCoins: 0 };
    this.quests = this.rollQuests();
    this.streak = 0;
  }

  rollQuests() {
    const templates = [...QUEST_TEMPLATES];
    const quests = [];
    for (let i = 0; i < 3; i++) {
      const t = templates.splice(this.rng.int(0, templates.length - 1), 1)[0];
      let target; let species = null;
      if (t.kind === 'count') target = this.rng.int(5, 9);
      else if (t.kind === 'weight') target = this.rng.int(8, 16);
      else if (t.kind === 'rare') target = this.rng.int(1, 2);
      else if (t.kind === 'perfect') target = this.rng.int(2, 3);
      else if (t.kind === 'value') target = this.rng.int(4, 8) * 100;
      else { species = this.rng.pick(SPECIES.filter((s) => s.rarity <= 3)); target = this.rng.int(2, 3); }
      quests.push({
        kind: t.kind, target, speciesId: species ? species.id : null,
        text: t.text(target, species), reward: t.reward(target, species),
        progress: 0, done: false,
      });
    }
    return quests;
  }

  get phase() { return phaseOf(this.hour); }
  get rod() { return RODS[this.rodTier]; }
  get creelCap() { return CREELS[this.creelTier].capacity; }
  get bait() { return BAITS[this.baitIndex]; }
  get creelValue() { return this.creel.reduce((sum, c) => sum + c.value, 0); }
  clockText() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  toast(text, color = '#ffe9a3') {
    this.toasts.push({ text, color, t: 0, life: 3.4 });
    if (this.toasts.length > 4) this.toasts.shift();
  }
  floater(x, y, text, color = '#ffffff', size = 20) {
    this.floaters.push({ x, y, text, color, size, t: 0, life: 1.6 });
  }
  emit(name, arg) { this.events.push({ name, arg }); }

  // ---------- ambient school ----------
  spawnSchool() {
    this.school = [];
    for (let i = 0; i < 11; i++) this.school.push(this.makeAmbientFish(true));
  }
  makeAmbientFish(anywhere = false) {
    const sp = this.weightedSpecies(zoneOf(this.rng.range(380, 1180)).id, true);
    const dir = this.rng.chance(0.5) ? 1 : -1;
    return {
      species: sp,
      x: anywhere ? this.rng.range(360, 1240) : (dir > 0 ? 350 : 1250),
      y: this.rng.range(SURFACE_Y + 46, H - 56),
      dir, speed: this.rng.range(14, 34) * sp.speed,
      phase: this.rng.range(0, Math.PI * 2),
      size: sp.scale * this.rng.range(0.8, 1.15),
      interest: 0,
    };
  }

  // Species odds for a bite (or an ambient fish): rarity is the base weight, matching
  // zone / time / weather / bait preferences multiplies it up.
  weightedSpecies(zoneId, ambient = false) {
    const bait = this.bait;
    const entries = SPECIES.map((sp) => {
      let w = [0, 100, 46, 20, 7, 2.2][sp.rarity];
      if (!ambient) w *= Math.pow(bait.rare, sp.rarity - 1);
      if (sp.zone === zoneId) w *= 3.2; else w *= 0.35;
      if (sp.time === this.phase) w *= 2.6; else if (sp.time !== 'any') w *= 0.4;
      if (sp.weather === this.weather) w *= 2.4; else if (sp.weather !== 'any') w *= 0.55;
      if (!ambient && sp.bait === bait.id) w *= 2.8;
      return { sp, w };
    });
    return this.rng.weighted(entries).sp;
  }

  rollWeight(sp) {
    const t = Math.pow(this.rng.next(), 1.55);
    let kg = sp.wMin + (sp.wMax - sp.wMin) * t;
    if (this.rng.chance(0.04)) kg *= this.rng.range(1.15, 1.35); // trophy
    return Math.round(kg * 10) / 10;
  }

  // ---------- casting ----------
  resetCast() {
    this.fishing = 'idle';       // idle | charging | casting | waiting | bite | fight
    this.aimX = 760;
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: DOCK_X + 66, y: SURFACE_Y - 118, vx: 0, vy: 0, dip: 0 };
    this.castFrom = null;
    this.castT = 0;
    this.waitTimer = 0;
    this.nibbleTimer = 0;
    this.biteTimer = 0;
    this.biteWindow = 0;
    this.hooked = null;
    this.reeling = false;
    this.steer = 0;
  }

  startCharge() {
    if (this.screen !== 'play' || this.fishing !== 'idle') return;
    if (this.creel.length >= this.creelCap) {
      this.toast(`Creel full (${this.creelCap}) — press B to sell at the shop`, '#ffb0a3');
      this.emit('denied');
      return;
    }
    if (this.baitStock[this.bait.id] <= 0) {
      this.toast(`Out of ${this.bait.name} — press Q for another bait`, '#ffb0a3');
      this.emit('denied');
      return;
    }
    this.fishing = 'charging';
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (this.fishing !== 'charging') return;
    const rod = this.rod;
    const targetX = clamp(400 + (rod.reach - 400) * (0.25 + 0.75 * this.power), 400, rod.reach);
    this.aimX = targetX;
    if (this.baitStock[this.bait.id] !== Infinity) this.baitStock[this.bait.id] -= 1;
    this.fishing = 'casting';
    this.castT = 0;
    this.castFrom = { x: DOCK_X + 92, y: SURFACE_Y - 176 };
    this.castTo = { x: targetX, y: SURFACE_Y + 2 };
    this.emit('cast');
  }

  landBobber() {
    this.fishing = 'waiting';
    this.bobber.x = this.castTo.x;
    this.bobber.y = SURFACE_Y + 2;
    const biteRate = WEATHERS[this.weather].bite * this.bait.bite;
    this.waitTimer = this.rng.range(2.2, 6.5) / biteRate;
    this.nibbleTimer = this.rng.range(0.8, 1.8);
    this.splash(this.bobber.x, SURFACE_Y, 10);
    this.ripple(this.bobber.x, 26);
    this.emit('plop');
    this.floater(this.bobber.x, SURFACE_Y - 34, zoneOf(this.bobber.x).name, '#cfeef7', 17);
  }

  triggerBite() {
    this.fishing = 'bite';
    const sp = this.weightedSpecies(zoneOf(this.bobber.x).id);
    this.pendingFish = { species: sp, weight: this.rollWeight(sp) };
    this.biteWindow = clamp(1.05 - sp.rarity * 0.09, 0.55, 1.0);
    this.biteTimer = this.biteWindow;
    this.bobber.dip = 16;
    this.splash(this.bobber.x, SURFACE_Y, 14);
    this.ripple(this.bobber.x, 40);
    this.emit('bite');
  }

  strike() {
    if (this.fishing === 'waiting') {
      // Struck at a nibble: the fish spooks, the wait restarts shorter.
      this.toast('Too soon — that was only a nibble', '#ffd9a3');
      this.splash(this.bobber.x, SURFACE_Y, 8);
      this.waitTimer = Math.max(this.waitTimer, this.rng.range(1.6, 3.2));
      this.emit('nibble');
      return;
    }
    if (this.fishing !== 'bite') return;
    const reaction = this.biteWindow - this.biteTimer;
    const perfect = reaction < 0.28;
    const sp = this.pendingFish.species;
    const weight = this.pendingFish.weight;
    this.fishing = 'fight';
    this.hooked = {
      species: sp, weight, perfect,
      x: this.bobber.x, y: SURFACE_Y + 60, dir: 1,
      dist: Math.max(120, this.bobber.x - LAND_X),
      tension: 18, slack: 0, stamina: 1,
      mood: 'pull', moodTimer: this.rng.range(0.9, 1.6),
      leapT: -1, leapFrom: 0, leapTo: 0,
      strength: sp.strength * (0.75 + weight / (sp.wMax * 1.6)),
    };
    this.emit('hook');
    this.splash(this.bobber.x, SURFACE_Y, 20);
    if (perfect) {
      this.floater(this.bobber.x, SURFACE_Y - 70, 'PERFECT STRIKE!', '#ffd76e', 26);
      this.dayStats.perfects += 1;
      this.advanceQuests('perfect', 1);
    }
  }

  // ---------- the fight ----------
  stepFight(dt) {
    const f = this.hooked;
    const rod = this.rod;
    f.moodTimer -= dt;
    if (f.moodTimer <= 0) {
      const tired = f.stamina < 0.35;
      f.mood = this.rng.weighted([
        { w: tired ? 2 : 5, mood: 'pull' },
        { w: tired ? 6 : 3, mood: 'rest' },
        { w: f.species.speed > 1.1 ? 1.6 : 0.5, mood: 'leap' },
      ]).mood;
      f.moodTimer = f.mood === 'leap' ? 0.85 : this.rng.range(0.8, 1.9);
      if (f.mood === 'leap') {
        f.leapT = 0;
        f.leapFrom = f.x;
        f.dir = this.rng.chance(0.6) ? 1 : -1;
        f.leapTo = clamp(f.x + f.dir * this.rng.range(50, 130), LAND_X + 30, 1220);
        this.emit('splash', true);
      }
      if (this.rng.chance(0.5)) f.dir = -f.dir;
    }

    const countering = this.steer !== 0 && this.steer === -f.dir;
    if (f.leapT >= 0) {
      f.leapT += dt / 0.85;
      const t = Math.min(1, f.leapT);
      f.x = lerp(f.leapFrom, f.leapTo, t);
      f.y = SURFACE_Y + 26 - Math.sin(t * Math.PI) * 118;
      if (t >= 1) { f.leapT = -1; f.y = SURFACE_Y + 60; this.splash(f.x, SURFACE_Y, 18); this.emit('splash', false); }
      f.tension += (this.reeling ? 26 : -30) * dt;
    } else if (f.mood === 'pull') {
      const run = 34 * f.species.speed * f.strength * (0.5 + f.stamina * 0.7);
      f.dist += run * dt * (this.reeling ? 0.25 : 1);
      f.x = LAND_X + f.dist;
      f.y = lerp(f.y, SURFACE_Y + 74 + Math.sin(this.time * 3.1) * 16, dt * 3);
      if (this.reeling) f.tension += 37 * f.strength * (countering ? 0.6 : 1) * dt;
      else f.tension -= 40 * dt;
    } else { // rest: the moment to haul
      f.y = lerp(f.y, SURFACE_Y + 52 + Math.sin(this.time * 2.2) * 10, dt * 3);
      if (this.reeling) {
        f.dist -= rod.reel * (countering ? 1.35 : 1) * dt;
        f.tension += 13 * f.strength * dt;
        if (this.rng.chance(dt * 9)) this.emit('reelTick');
      } else {
        f.tension -= 46 * dt;
        f.dist += 7 * dt;
      }
    }
    if (this.reeling && f.mood === 'pull') f.dist -= rod.reel * 0.32 * dt;
    f.dist = clamp(f.dist, 0, 900);
    f.x = LAND_X + f.dist;
    f.tension = clamp(f.tension, 0, rod.tolerance + 4);
    f.stamina = clamp(f.stamina - dt * (this.reeling ? 0.045 : 0.012) * (f.mood === 'pull' ? 1.5 : 1), 0.08, 1);

    if (f.tension < 7) {
      f.slack += dt;
      if (f.slack > 2.0) return this.loseFish('escape');
    } else f.slack = Math.max(0, f.slack - dt * 2);

    if (f.tension >= rod.tolerance) return this.loseFish('snap');
    if (f.dist <= 4) return this.landFish();
    if (this.rng.chance(dt * 2.2)) this.ripple(f.x, this.rng.range(16, 34));
  }

  loseFish(how) {
    const name = this.hooked.species.name;
    this.streak = 0;
    if (how === 'snap') {
      this.toast(`The line snapped — the ${name} is gone`, '#ffb0a3');
      this.emit('snap');
    } else {
      this.toast(`Slack line — the ${name} shook the hook`, '#ffb0a3');
      this.emit('escape');
    }
    this.splash(this.hooked.x, SURFACE_Y, 22);
    this.resetCast();
  }

  landFish() {
    const f = this.hooked;
    const sp = f.species;
    const streakBonus = 1 + Math.min(this.streak, 8) * 0.04;
    const value = Math.max(2, Math.round(f.weight * sp.price * (f.perfect ? 1.3 : 1) * streakBonus));
    const rec = this.records[sp.id] || { count: 0, best: 0 };
    const isNew = rec.count === 0;
    const isBest = f.weight > rec.best;
    rec.count += 1;
    rec.best = Math.max(rec.best, f.weight);
    this.records[sp.id] = rec;
    this.streak += 1;
    const catchRec = { speciesId: sp.id, weight: f.weight, value, perfect: f.perfect, isNew, isBest };
    this.creel.push(catchRec);
    this.lastCatch = catchRec;
    this.dayStats.caught += 1;
    this.dayStats.weight += f.weight;
    this.dayStats.value += value;
    if (!this.dayStats.best || value > this.dayStats.best.value) this.dayStats.best = catchRec;
    this.lifetime.caught += 1;
    this.lifetime.bestValue = Math.max(this.lifetime.bestValue, value);
    this.advanceQuests('count', 1);
    this.advanceQuests('weight', f.weight);
    this.advanceQuests('value', value);
    if (sp.rarity >= 3) this.advanceQuests('rare', 1);
    this.advanceQuests('species', 1, sp.id);
    this.splash(LAND_X - 10, SURFACE_Y, 26);
    this.emit('catchJingle', sp.rarity);
    this.resetCast();
    this.screen = 'catch';
    this.catchT = 0;
  }

  advanceQuests(kind, amount, speciesId = null) {
    for (const q of this.quests) {
      if (q.done || q.kind !== kind) continue;
      if (kind === 'species' && q.speciesId !== speciesId) continue;
      q.progress += amount;
      if (q.progress >= q.target) {
        q.done = true;
        this.coins += q.reward;
        this.dayStats.questCoins += q.reward;
        this.toast(`Quest complete: ${q.text}  +${q.reward} coins`, '#a8f2b0');
        this.emit('questDone');
      }
    }
  }

  // ---------- shop ----------
  sellCreel() {
    if (!this.creel.length) return 0;
    const total = this.creelValue;
    this.coins += total;
    this.lifetime.earned += total;
    this.creel = [];
    this.emit('coin');
    return total;
  }
  buyBait(index) {
    const bait = BAITS[index];
    if (bait.price === 0 || this.coins < bait.price) { this.emit('denied'); return false; }
    this.coins -= bait.price;
    this.baitStock[bait.id] += bait.pack;
    this.emit('coin');
    return true;
  }
  buyRod(tier) {
    if (tier !== this.rodTier + 1 || this.coins < RODS[tier].price) { this.emit('denied'); return false; }
    this.coins -= RODS[tier].price;
    this.rodTier = tier;
    this.emit('coin');
    this.toast(`New rod: ${RODS[tier].name}`, '#a8f2b0');
    return true;
  }
  buyCreel(tier) {
    if (tier !== this.creelTier + 1 || this.coins < CREELS[tier].price) { this.emit('denied'); return false; }
    this.coins -= CREELS[tier].price;
    this.creelTier = tier;
    this.emit('coin');
    this.toast(`New creel: ${CREELS[tier].name}`, '#a8f2b0');
    return true;
  }
  cycleBait(dir = 1) {
    this.baitIndex = (this.baitIndex + dir + BAITS.length) % BAITS.length;
    this.emit('uiClick');
  }

  endDay() {
    this.lifetime.days += 1;
    this.screen = 'settle';
    this.resetCast();
  }
  nextDay() {
    const sold = this.sellCreel();
    this.newDay(this.day + 1);
    this.screen = 'play';
    this.resetCast();
    this.spawnSchool();
    if (sold) this.toast(`Sold the creel for ${sold} coins`, '#ffe9a3');
    this.toast(`Day ${this.day} — ${WEATHERS[this.weather].name} morning on the cove`);
  }

  // ---------- particles ----------
  splash(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: 'drop', x: x + this.rng.range(-8, 8), y,
        vx: this.rng.range(-70, 70), vy: this.rng.range(-190, -60),
        t: 0, life: this.rng.range(0.35, 0.7), size: this.rng.range(1.6, 3.6),
      });
    }
  }
  sparkle(x, y, n, color = '#ffd76e') {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: 'spark', x: x + this.rng.range(-30, 30), y: y + this.rng.range(-24, 10),
        vx: this.rng.range(-24, 24), vy: this.rng.range(-46, -12),
        t: 0, life: this.rng.range(0.5, 1.1), size: this.rng.range(1.6, 3.2), color,
      });
    }
  }
  ripple(x, radius) {
    this.ripples.push({ x, r: 6, maxR: radius, t: 0 });
    if (this.ripples.length > 40) this.ripples.shift();
  }

  // ---------- main step ----------
  step(dt) {
    this.time += dt;
    for (const t of this.toasts) t.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < t.life);
    for (const f of this.floaters) { f.t += dt; f.y -= 26 * dt; }
    this.floaters = this.floaters.filter((f) => f.t < f.life);
    for (const p of this.particles) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'drop') p.vy += 620 * dt;
    }
    this.particles = this.particles.filter((p) => p.t < p.life && p.y < SURFACE_Y + 30);
    for (const r of this.ripples) { r.t += dt; r.r = 6 + (r.maxR - 6) * Math.min(1, r.t * 1.4); }
    this.ripples = this.ripples.filter((r) => r.t < 1.1);

    // The school always swims, even behind the title, so the cove feels alive.
    for (const fish of this.school) {
      fish.phase += dt * (2 + fish.speed * 0.06);
      let vx = fish.dir * fish.speed;
      if (this.fishing === 'waiting' || this.fishing === 'bite') {
        const dx = this.bobber.x - fish.x;
        if (Math.abs(dx) < 300) { vx = Math.sign(dx) * fish.speed * 1.7; fish.dir = Math.sign(dx) || fish.dir; }
      }
      fish.x += vx * dt;
      fish.y += Math.sin(fish.phase) * 9 * dt;
      fish.y = clamp(fish.y, SURFACE_Y + 34, H - 44);
      if (fish.x < 330 || fish.x > 1270) Object.assign(fish, this.makeAmbientFish());
    }

    if (this.screen !== 'play' || this.paused) return;

    // Clock and weather.
    this.hour += dt * HOURS_PER_SECOND;
    this.weatherTimer -= dt * HOURS_PER_SECOND;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = this.rng.range(1.6, 3.4);
      const next = this.rng.pick(['clear', 'clear', 'cloud', 'rain', 'wind']);
      if (next !== this.weather) {
        this.weather = next;
        this.toast(`Weather turns: ${WEATHERS[next].name}`, '#cfeef7');
        if (next === 'rain' && this.rng.chance(0.5)) this.emit('thunder');
      }
    }
    if (this.hour >= DAY_END) { this.endDay(); return; }

    if (this.weather === 'rain' && this.rng.chance(dt * 26)) {
      this.ripple(this.rng.range(360, 1260), this.rng.range(8, 18));
    }

    switch (this.fishing) {
      case 'charging': {
        this.power += this.powerDir * dt * 0.85;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      }
      case 'casting': {
        this.castT += dt / 0.85;
        const t = Math.min(1, this.castT);
        this.bobber.x = lerp(this.castFrom.x, this.castTo.x, t);
        this.bobber.y = lerp(this.castFrom.y, this.castTo.y, t) - Math.sin(t * Math.PI) * 150;
        if (t >= 1) this.landBobber();
        break;
      }
      case 'waiting': {
        this.bobber.y = SURFACE_Y + 2 + Math.sin(this.time * 2.4) * 2.4;
        this.bobber.dip = Math.max(0, this.bobber.dip - dt * 30);
        if (this.weather === 'wind') this.bobber.x = clamp(this.bobber.x + Math.sin(this.time * 0.7) * 7 * dt, 380, 1220);
        this.nibbleTimer -= dt;
        if (this.nibbleTimer <= 0) {
          this.nibbleTimer = this.rng.range(0.9, 2.4);
          this.bobber.dip = 7;
          this.ripple(this.bobber.x, 20);
          this.emit('nibble');
        }
        this.waitTimer -= dt;
        if (this.waitTimer <= 0) this.triggerBite();
        break;
      }
      case 'bite': {
        this.biteTimer -= dt;
        this.bobber.y = SURFACE_Y + 14 + Math.sin(this.time * 26) * 3;
        if (this.rng.chance(dt * 14)) this.ripple(this.bobber.x, 30);
        if (this.biteTimer <= 0) {
          this.toast('It spat the hook — strike faster next time', '#ffd9a3');
          this.streak = 0;
          this.fishing = 'waiting';
          this.bobber.dip = 0;
          this.waitTimer = this.rng.range(2.0, 4.5);
          this.emit('escape');
        }
        break;
      }
      case 'fight': this.stepFight(dt); break;
      default: break;
    }
  }

  // ---------- persistence ----------
  serialize() {
    return {
      coins: this.coins, rodTier: this.rodTier, creelTier: this.creelTier,
      baitStock: { shrimp: this.baitStock.shrimp, lure: this.baitStock.lure, glow: this.baitStock.glow },
      records: this.records, lifetime: this.lifetime, day: this.day,
    };
  }
  restore(data) {
    if (!data) return;
    this.coins = data.coins ?? this.coins;
    this.rodTier = data.rodTier ?? 0;
    this.creelTier = data.creelTier ?? 0;
    if (data.baitStock) Object.assign(this.baitStock, data.baitStock);
    this.records = data.records || {};
    this.lifetime = data.lifetime || this.lifetime;
    if (data.day) this.newDay(data.day);
  }
}

export { speciesById };
