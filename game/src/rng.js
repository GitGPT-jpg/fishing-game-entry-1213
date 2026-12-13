// Deterministic seeded RNG (mulberry32) so ?seed= and ?shot= frames are reproducible,
// plus small numeric helpers shared by the simulation and the renderer.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
    // Weighted pick over [{w, ...}] entries.
    weighted(list) {
      let total = 0;
      for (const e of list) total += e.w;
      let r = this.next() * total;
      for (const e of list) { r -= e.w; if (r <= 0) return e; }
      return list[list.length - 1];
    },
  };
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

// Smooth 0..1 easing used for cast arcs, panel slides and the catch card pop.
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Format a weight in kg with one decimal, and coins with thousands separators.
export const fmtKg = (kg) => `${kg.toFixed(1)} kg`;
export const fmtCoins = (n) => n.toLocaleString('en-US');
