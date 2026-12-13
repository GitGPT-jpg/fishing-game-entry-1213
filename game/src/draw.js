// Lantern Cove Angler — all scene rendering: sky, cove, water, dock, angler, fish.
// Pure canvas vector art; palettes blend smoothly as the clock moves dawn -> night.

import { W, H, SURFACE_Y, DOCK_X, LAND_X } from './world.js';
import { clamp, lerp, TAU } from './rng.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Colour keyframes through the day; lerp between neighbours for a living sky.
const KEYS = [
  { h: 6, skyTop: '#5a6fa8', skyBot: '#f2b183', waterTop: '#3d6e8c', waterBot: '#17384e', hillFar: '#5d7396', hillNear: '#3d5a52', sun: '#ffd9a0', glow: 0.55 },
  { h: 9, skyTop: '#4a90d9', skyBot: '#cfeaf7', waterTop: '#2e7fa8', waterBot: '#14425e', hillFar: '#7ba7c4', hillNear: '#4a7a63', sun: '#fff3c4', glow: 0.25 },
  { h: 16, skyTop: '#3f83c4', skyBot: '#bfe3f2', waterTop: '#2a76a0', waterBot: '#123c56', hillFar: '#6f9cba', hillNear: '#43705c', sun: '#ffedb8', glow: 0.3 },
  { h: 18.6, skyTop: '#4a4a86', skyBot: '#f28c5a', waterTop: '#3a5f86', waterBot: '#16283e', hillFar: '#565a86', hillNear: '#33473f', sun: '#ffb37a', glow: 0.85 },
  { h: 20.2, skyTop: '#141c3d', skyBot: '#3d4470', waterTop: '#1d3552', waterBot: '#0a1626', hillFar: '#232c4e', hillNear: '#18281f', sun: '#e8ecf7', glow: 1 },
  { h: 24, skyTop: '#0d1330', skyBot: '#2c3358', waterTop: '#182c46', waterBot: '#081120', hillFar: '#1c2442', hillNear: '#12201a', sun: '#e8ecf7', glow: 1 },
];
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixColor(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
export function palette(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && hour > KEYS[i + 1].h) i++;
  const a = KEYS[i]; const b = KEYS[i + 1];
  const t = clamp((hour - a.h) / (b.h - a.h), 0, 1);
  const out = {};
  for (const k of ['skyTop', 'skyBot', 'waterTop', 'waterBot', 'hillFar', 'hillNear', 'sun']) out[k] = mixColor(a[k], b[k], t);
  out.glow = lerp(a.glow, b.glow, t);
  out.night = clamp((hour - 19.4) / 1.4, 0, 1);
  return out;
}

// Deterministic pseudo-random from an integer, for stars / trees / rocks that must not
// shimmer between frames.
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawFish(ctx, x, y, size, dir, sp, t, alpha = 1) {
  const L = 54 * size;           // body length
  const B = 19 * size;           // body half-height
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  // Tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -B * 1.15 + wag * L * 0.4, -L * 0.78, -B * 1.25 + wag * L * 0.55);
  ctx.quadraticCurveTo(-L * 0.62, 0, -L * 0.78, B * 1.25 + wag * L * 0.55);
  ctx.quadraticCurveTo(-L * 0.72, B * 1.15 + wag * L * 0.4, -L * 0.42, 0);
  ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -B, 0, B);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, 0);
  ctx.quadraticCurveTo(-L * 0.1, -B * 1.25, L * 0.34, -B * 0.72);
  ctx.quadraticCurveTo(L * 0.56, -B * 0.2, L * 0.56, 0);
  ctx.quadraticCurveTo(L * 0.56, B * 0.35, L * 0.3, B * 0.8);
  ctx.quadraticCurveTo(-L * 0.12, B * 1.2, -L * 0.5, 0);
  ctx.fill();
  // Pattern, clipped to the body
  ctx.save();
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) {
      const sx = -L * 0.3 + i * L * 0.2;
      ctx.beginPath();
      ctx.moveTo(sx, -B * 1.3); ctx.lineTo(sx + L * 0.09, -B * 1.3);
      ctx.lineTo(sx - L * 0.04, B * 1.3); ctx.lineTo(sx - L * 0.13, B * 1.3);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha = alpha * 0.7;
    for (let i = 0; i < 9; i++) {
      const sx = -L * 0.38 + hash(i * 7 + L) * L * 0.8;
      const sy = -B * 0.7 + hash(i * 13 + L) * B * 1.1;
      ctx.beginPath(); ctx.arc(sx, sy, size * (2.2 + hash(i) * 2.4), 0, TAU); ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.fin;
    ctx.globalAlpha = alpha * 0.5;
    ctx.lineWidth = Math.max(1, size * 1.4);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc(-L * 0.36 + col * L * 0.15 + (row % 2) * L * 0.07, -B * 0.55 + row * B * 0.55, size * 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha = alpha * 0.85;
    for (let i = 0; i < 4; i++) {
      const sx = -L * 0.32 + hash(i * 3 + L) * L * 0.72;
      const sy = -B * 0.6 + hash(i * 11 + L) * B * 0.9;
      ctx.beginPath();
      ctx.ellipse(sx, sy, size * (4.5 + hash(i * 5) * 4.5), size * (3 + hash(i * 9) * 2.6), hash(i) * 1.2, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = sp.fin;
    ctx.shadowColor = sp.fin;
    ctx.shadowBlur = 12 * size;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.36 + i * L * 0.15, Math.sin(i * 1.4) * B * 0.4, size * 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.globalAlpha = alpha;
  // Dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -B * 0.95);
  ctx.quadraticCurveTo(L * 0.02, -B * 1.75, L * 0.24, -B * 0.8);
  ctx.quadraticCurveTo(L * 0.02, -B * 0.72, -L * 0.18, -B * 0.95);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.16, B * 0.45, size * 8, size * 3.6, 0.7 + wag, 0, TAU);
  ctx.fill();
  // Gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = Math.max(1, size * 1.6);
  ctx.beginPath(); ctx.arc(L * 0.3, 0, B * 0.78, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#10151c';
  ctx.beginPath(); ctx.arc(L * 0.4, -B * 0.28, Math.max(1.6, size * 2.8), 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(L * 0.4 + size * 1.1, -B * 0.28 - size * 1.1, Math.max(0.7, size * 1.1), 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.arc(L * 0.52, B * 0.12, size * 3.4, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  // Stars fade in at night.
  if (pal.night > 0.02) {
    for (let i = 0; i < 130; i++) {
      const x = hash(i) * W;
      const y = hash(i + 500) * (SURFACE_Y - 130);
      const tw = 0.55 + 0.45 * Math.sin(world.time * 1.7 + i * 2.3);
      ctx.fillStyle = `rgba(255,255,255,${(pal.night * tw * 0.9).toFixed(3)})`;
      const r = hash(i + 900) * 1.5 + 0.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }

  // Sun arcs across the day; the moon takes the night shift.
  const dayT = clamp((world.hour - 6) / 13.5, 0, 1);
  if (world.hour < 20) {
    const sx = lerp(150, 1130, dayT);
    const sy = SURFACE_Y - 60 - Math.sin(dayT * Math.PI) * 300;
    const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 130);
    glow.addColorStop(0, pal.sun);
    glow.addColorStop(0.25, 'rgba(255,214,140,0.5)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 30, 0, TAU); ctx.fill();
  } else {
    const mx = 1030; const my = 108;
    const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 110);
    glow.addColorStop(0, 'rgba(220,230,255,0.55)');
    glow.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#e9edf7';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(mx + 13, my - 7, 22, 0, TAU); ctx.fill();
  }

  // Clouds drift; rain clouds are heavy and grey.
  const cloudy = world.weather === 'cloud' || world.weather === 'rain';
  const nClouds = cloudy ? 9 : 5;
  for (let i = 0; i < nClouds; i++) {
    const speed = world.weather === 'wind' ? 26 : 7;
    const cx = ((hash(i + 40) * 1500 + world.time * speed * (0.6 + hash(i) * 0.7)) % 1500) - 120;
    const cy = 44 + hash(i + 80) * 130;
    const s = 0.7 + hash(i + 120) * 0.9;
    ctx.fillStyle = world.weather === 'rain'
      ? `rgba(70,82,102,${0.82 - pal.night * 0.3})`
      : `rgba(255,255,255,${(cloudy ? 0.72 : 0.5) - pal.night * 0.4})`;
    // One path for the whole cloud so overlapping puffs fill as a single silhouette.
    ctx.beginPath();
    for (const [ox, oy, r] of [[0, 0, 34], [38, 7, 25], [-40, 9, 23], [10, -15, 26], [-16, -8, 22]]) {
      ctx.moveTo(cx + (ox + r) * s, cy + oy * s);
      ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, TAU);
    }
    ctx.fill();
  }

  // Birds by day, heading home at dusk.
  if (pal.night < 0.6 && world.weather !== 'rain') {
    ctx.strokeStyle = `rgba(30,40,55,${0.65 - pal.night})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((world.time * (16 + i * 3) + i * 290) % 1500) - 100;
      const by = 92 + i * 26 + Math.sin(world.time * 0.9 + i * 2) * 9;
      const flap = Math.sin(world.time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, world, pal) {
  // Far ridge
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, SURFACE_Y - 118 - Math.sin(x * 0.004 + 1.3) * 52 - hash(Math.floor(x / 40)) * 22);
  }
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  // Near shore with pines
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, SURFACE_Y - 44 - Math.sin(x * 0.006 + 4) * 26 - hash(Math.floor(x / 40) + 60) * 12);
  }
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const x = 330 + hash(i + 200) * 940;
    const baseY = SURFACE_Y - 40 - Math.sin(x * 0.006 + 4) * 26;
    const hgt = 30 + hash(i + 260) * 42;
    ctx.fillStyle = pal.hillNear;
    ctx.beginPath();
    ctx.moveTo(x, baseY - hgt);
    ctx.lineTo(x - hgt * 0.3, baseY);
    ctx.lineTo(x + hgt * 0.3, baseY);
    ctx.closePath(); ctx.fill();
  }
  // Far-shore lanterns: the cove's namesake, lit as the light fades.
  for (let i = 0; i < 7; i++) {
    const x = 420 + i * 128 + hash(i + 320) * 40;
    const y = SURFACE_Y - 26 - Math.sin(x * 0.006 + 4) * 20;
    ctx.strokeStyle = 'rgba(20,26,34,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y); ctx.stroke();
    const flicker = 0.85 + 0.15 * Math.sin(world.time * 9 + i * 3.1);
    const glow = ctx.createRadialGradient(x, y - 4, 1, x, y - 4, 44 * pal.glow + 6);
    glow.addColorStop(0, `rgba(255,196,96,${0.85 * pal.glow * flicker})`);
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 52, y - 56, 104, 104);
    ctx.fillStyle = '#ffd9a0';
    roundRect(ctx, x - 5, y - 11, 10, 14, 3); ctx.fill();
    ctx.fillStyle = '#2c3442';
    ctx.fillRect(x - 7, y - 14, 14, 4);
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun / moon glitter path
  const dayT = clamp((world.hour - 6) / 13.5, 0, 1);
  const gx = world.hour < 20 ? lerp(150, 1130, dayT) : 1030;
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 8 + hash(i + 400) * 150;
    const spread = 26 + (y - SURFACE_Y) * 0.55;
    const x = gx + (hash(i + 460) - 0.5) * 2 * spread + Math.sin(world.time * 1.8 + i * 2.7) * 7;
    const wdt = 12 + hash(i + 520) * 30 * (1 - (y - SURFACE_Y) / 220);
    ctx.fillStyle = `rgba(255,226,160,${0.16 + pal.glow * 0.2})`;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  // Surface wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const x = ((hash(i + 600) * 1400 + world.time * (world.weather === 'wind' ? 46 : 13)) % 1400) - 60;
    const y = SURFACE_Y + 4 + hash(i + 660) * 26;
    const wdt = 16 + hash(i + 720) * 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + wdt / 2, y - 3.4, x + wdt, y);
    ctx.stroke();
  }
  // Light rays slanting into the deep (daytime)
  if (pal.night < 0.85) {
    ctx.fillStyle = `rgba(190,235,250,${0.055 * (1 - pal.night)})`;
    for (let i = 0; i < 5; i++) {
      const x = 460 + i * 180 + Math.sin(world.time * 0.3 + i) * 16;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 54, SURFACE_Y);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 30, H);
      ctx.closePath(); ctx.fill();
    }
  }
  // Lakebed: rocks and weed beds
  ctx.fillStyle = 'rgba(10,24,34,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H - 16 - hash(Math.floor(x / 60) + 800) * 22);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 350 + hash(i + 860) * 910;
    const baseY = H - 14 - hash(i + 920) * 16;
    const hgt = 42 + hash(i + 980) * 74;
    ctx.strokeStyle = `rgba(52,140,96,${0.5 - pal.night * 0.22})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + Math.sin(world.time * 1.1 + i * 1.9) * 9, baseY - hgt * 0.6, x + Math.sin(world.time * 1.3 + i * 2.4) * 14, baseY - hgt);
    ctx.stroke();
  }
  // Ripples
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.t / 1.1)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE_Y + 3, r.r, r.r * 0.24, 0, 0, TAU);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, world, pal) {
  const deckY = SURFACE_Y + 16;
  // Posts + planks
  ctx.fillStyle = '#5d4630';
  for (const px of [36, 150, 268, 322]) ctx.fillRect(px, deckY, 13, H - deckY - 30);
  ctx.fillStyle = '#7a5c3e';
  ctx.fillRect(0, deckY, 348, 13);
  ctx.fillStyle = '#8a6a48';
  for (let x = 4; x < 348; x += 44) ctx.fillRect(x, deckY + 1.5, 40, 4);
  ctx.strokeStyle = 'rgba(40,26,14,0.5)';
  ctx.lineWidth = 1.4;
  for (let x = 44; x < 348; x += 44) { ctx.beginPath(); ctx.moveTo(x, deckY); ctx.lineTo(x, deckY + 13); ctx.stroke(); }
  // Lantern post at the dock end + creel basket + tackle box
  const lx = 330;
  ctx.strokeStyle = '#3c2d1e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx, deckY); ctx.lineTo(lx, deckY - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, deckY - 96); ctx.quadraticCurveTo(lx + 22, deckY - 104, lx + 30, deckY - 88); ctx.stroke();
  const flicker = 0.86 + 0.14 * Math.sin(world.time * 8.4);
  const glow = ctx.createRadialGradient(lx + 30, deckY - 74, 2, lx + 30, deckY - 74, 96 * pal.glow + 10);
  glow.addColorStop(0, `rgba(255,200,100,${0.8 * pal.glow * flicker})`);
  glow.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 80, deckY - 180, 220, 220);
  ctx.fillStyle = '#ffd9a0';
  roundRect(ctx, lx + 21, deckY - 86, 18, 24, 4); ctx.fill();
  ctx.fillStyle = '#2c3442';
  ctx.fillRect(lx + 18, deckY - 91, 24, 6);
  ctx.fillRect(lx + 18, deckY - 64, 24, 5);
  // Basket with the day's catch tails poking out
  ctx.fillStyle = '#9a743f';
  ctx.beginPath();
  ctx.moveTo(118, deckY); ctx.lineTo(126, deckY - 34); ctx.lineTo(176, deckY - 34); ctx.lineTo(184, deckY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,20,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(122 + i * 3, deckY - 9 - i * 9); ctx.lineTo(180 - i * 3, deckY - 9 - i * 9); ctx.stroke(); }
  world.creel.slice(-3).forEach((c, i) => {
    ctx.fillStyle = '#7fb6c9';
    ctx.save();
    ctx.translate(138 + i * 14, deckY - 36);
    ctx.rotate(-0.5 + i * 0.45);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-7, -15); ctx.lineTo(7, -15);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  // Tackle box
  ctx.fillStyle = '#b84a3c';
  roundRect(ctx, 62, deckY - 24, 44, 24, 4); ctx.fill();
  ctx.fillStyle = '#93382c';
  ctx.fillRect(62, deckY - 24, 44, 7);
  ctx.strokeStyle = '#5e241b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(84, deckY - 24, 10, Math.PI, 0); ctx.stroke();

  drawAngler(ctx, world, deckY);
}

// Rod tip position is shared by the line drawing; computed from the fishing state.
export function rodTip(world) {
  const deckY = SURFACE_Y + 16;
  const handX = DOCK_X + 26;
  const handY = deckY - 96;
  let angle = -0.62; // resting, tip up-forward
  if (world.fishing === 'charging') angle = -0.62 - world.power * 0.55;
  else if (world.fishing === 'casting') angle = -1.15 + Math.min(1, world.castT) * 1.15;
  else if (world.fishing === 'fight') {
    const f = world.hooked;
    angle = -0.35 - clamp(f.tension / world.rod.tolerance, 0, 1) * 0.5 + world.steer * 0.16;
  } else if (world.fishing === 'waiting' || world.fishing === 'bite') angle = -0.5 + Math.sin(world.time * 1.6) * 0.02;
  const len = 168;
  return { handX, handY, angle, tipX: handX + Math.cos(angle) * len, tipY: handY + Math.sin(angle) * len, len };
}

function drawAngler(ctx, world, deckY) {
  const x = DOCK_X;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  const hipY = deckY - 62 + bob;
  // Legs + boots
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 12, deckY - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 16, deckY - 8); ctx.stroke();
  ctx.fillStyle = '#2c3442';
  ctx.fillRect(x - 24, deckY - 9, 24, 9);
  ctx.fillRect(x + 6, deckY - 9, 26, 9);
  // Coat
  const lean = world.fishing === 'fight' ? -0.1 : world.fishing === 'charging' ? 0.08 : 0.02;
  ctx.save();
  ctx.translate(x, hipY);
  ctx.rotate(lean);
  const coat = ctx.createLinearGradient(0, -58, 0, 8);
  coat.addColorStop(0, '#d97b3f');
  coat.addColorStop(1, '#b85a24');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, 10);
  ctx.quadraticCurveTo(-20, -34, -10, -54);
  ctx.quadraticCurveTo(0, -62, 12, -54);
  ctx.quadraticCurveTo(20, -30, 17, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4a1e';
  ctx.fillRect(-17, -4, 34, 7); // belt
  // Head + hat
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(3, -72, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a3728';
  ctx.beginPath(); ctx.arc(3, -66, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill(); // beard
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(10, -74, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#10151c';
  ctx.beginPath(); ctx.arc(13, -75, 1.9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5d7a4a';
  ctx.beginPath(); ctx.ellipse(3, -85, 24, 6, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -86, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#41582f';
  ctx.fillRect(-11, -89, 28, 5);
  ctx.restore();

  // Arms to the rod grip, then the rod itself (bent under tension in a fight).
  const rod = rodTip(world);
  ctx.strokeStyle = '#c96a32';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 8, hipY - 44);
  ctx.quadraticCurveTo(x + 26, hipY - 40, rod.handX, rod.handY + 4);
  ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(rod.handX, rod.handY + 4, 6.5, 0, TAU); ctx.fill();
  const bend = world.fishing === 'fight'
    ? clamp(world.hooked.tension / world.rod.tolerance, 0, 1) * 46
    : world.fishing === 'charging' ? world.power * 22 : 6;
  ctx.strokeStyle = '#6e4f2e';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(rod.handX - Math.cos(rod.angle) * 26, rod.handY - Math.sin(rod.angle) * 26);
  const midX = rod.handX + Math.cos(rod.angle) * rod.len * 0.55;
  const midY = rod.handY + Math.sin(rod.angle) * rod.len * 0.55 + bend * 0.35;
  ctx.quadraticCurveTo(midX, midY, rod.tipX, rod.tipY + bend * 0.55);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,230,240,0.8)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i++) {
    const t = i / 3.4;
    const gx = lerp(rod.handX, rod.tipX, t);
    const gy = lerp(rod.handY, rod.tipY + bend * 0.55, t) + Math.sin(t * Math.PI) * bend * 0.2;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3, 0, TAU); ctx.stroke();
  }
  world._tip = { x: rod.tipX, y: rod.tipY + bend * 0.55 };
}

function drawLineAndBobber(ctx, world) {
  const tip = world._tip || rodTip(world);
  const b = world.bobber;
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 1.5;
  if (world.fishing === 'idle' || world.fishing === 'charging') {
    // Bait dangles from the tip, swaying.
    const sway = Math.sin(world.time * 2.1) * 7;
    const bx = tip.x + sway;
    const by = tip.y + 58;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 32, bx, by); ctx.stroke();
    ctx.fillStyle = world.bait.color;
    ctx.beginPath(); ctx.ellipse(bx, by + 7, 5, 8, sway * 0.02, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e84a3c';
    ctx.beginPath(); ctx.arc(bx, by - 4, 5.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(bx, by - 4, 5.5, 0, Math.PI); ctx.fill();
    if (world.fishing === 'charging') {
      // Predicted landing marker + arc
      const targetX = clamp(400 + (world.rod.reach - 400) * (0.25 + 0.75 * world.power), 400, world.rod.reach);
      ctx.strokeStyle = 'rgba(255,215,110,0.55)';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + targetX) / 2, tip.y - 190, targetX, SURFACE_Y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,215,110,0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 3, 26 + Math.sin(world.time * 6) * 4, 7, 0, 0, TAU); ctx.stroke();
    }
    return;
  }
  if (world.fishing === 'fight' && world.hooked) {
    const f = world.hooked;
    const vib = clamp(f.tension / world.rod.tolerance, 0, 1) * 2.4;
    const jx = Math.sin(world.time * 47) * vib;
    ctx.strokeStyle = f.tension > world.rod.tolerance * 0.82 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(f.x + f.species.scale * 26 * f.dir + jx, f.y - 4);
    ctx.stroke();
    return;
  }
  // Casting / waiting / bite: line to the bobber, bait hanging below it.
  const sag = world.fishing === 'casting' ? 10 : 46;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y - 8);
  ctx.stroke();
  if (world.fishing !== 'casting') {
    ctx.strokeStyle = 'rgba(240,248,255,0.4)';
    ctx.beginPath(); ctx.moveTo(b.x, b.y + 4); ctx.lineTo(b.x + Math.sin(world.time * 1.7) * 4, b.y + 52); ctx.stroke();
    ctx.fillStyle = world.bait.color;
    ctx.beginPath(); ctx.ellipse(b.x + Math.sin(world.time * 1.7) * 4, b.y + 58, 4.6, 7.5, 0.2, 0, TAU); ctx.fill();
    if (world.bait.id === 'glow') {
      const glow = ctx.createRadialGradient(b.x, b.y + 58, 1, b.x, b.y + 58, 34);
      glow.addColorStop(0, 'rgba(184,242,110,0.5)');
      glow.addColorStop(1, 'rgba(184,242,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(b.x - 36, b.y + 22, 72, 72);
    }
  }
  // Bobber: red top, white belly, antenna
  const by = b.y - b.dip * 0.4;
  ctx.fillStyle = '#e84a3c';
  ctx.beginPath(); ctx.arc(b.x, by, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath(); ctx.arc(b.x, by, 8.5, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#2c3442';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(b.x, by - 8); ctx.lineTo(b.x, by - 19); ctx.stroke();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath(); ctx.arc(b.x, by - 21, 3.4, 0, TAU); ctx.fill();
  if (world.fishing === 'bite') {
    // The strike cue: a pulsing ring and an exclamation over the bobber.
    const pulse = 1 + Math.sin(world.time * 18) * 0.14;
    ctx.strokeStyle = 'rgba(255,215,110,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(b.x, SURFACE_Y + 3, 34 * pulse, 10 * pulse, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffd76e';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', b.x, by - 40 - Math.abs(Math.sin(world.time * 10)) * 7);
  }
}

function drawWeatherFx(ctx, world, pal) {
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (hash(i + 1100) * 1400 + world.time * 130) % 1400 - 60;
      const y = (hash(i + 1200) * 760 + world.time * 640) % 760;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  if (world.weather === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = ((world.time * 330 + i * 260) % 1600) - 160;
      const y = 120 + hash(i + 1300) * 260;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 52, y - 9, x + 112, y + Math.sin(world.time * 3 + i) * 5);
      ctx.stroke();
    }
  }
  // Fireflies over the water at night
  if (pal.night > 0.25) {
    for (let i = 0; i < 22; i++) {
      const x = 360 + hash(i + 1400) * 880 + Math.sin(world.time * 0.6 + i * 2.6) * 26;
      const y = SURFACE_Y - 26 - hash(i + 1500) * 90 + Math.cos(world.time * 0.8 + i * 1.9) * 13;
      const blink = Math.max(0, Math.sin(world.time * 1.9 + i * 2.2));
      ctx.fillStyle = `rgba(255,240,160,${(pal.night * blink * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, 2.3, 0, TAU); ctx.fill();
    }
  }
}

export function drawScene(ctx, world) {
  const pal = palette(world.hour);
  drawSky(ctx, world, pal);
  drawHills(ctx, world, pal);
  drawWater(ctx, world, pal);
  // Ambient school (under the surface, dimmer with depth)
  for (const fish of world.school) {
    const depth = clamp((fish.y - SURFACE_Y) / 240, 0, 1);
    drawFish(ctx, fish.x, fish.y, fish.size, fish.dir, fish.species, world.time + fish.phase, 0.88 - depth * 0.34 - pal.night * 0.18);
  }
  // The hooked fish, big and centre-stage
  if (world.fishing === 'fight' && world.hooked) {
    const f = world.hooked;
    const size = f.species.scale * (0.85 + clamp(f.weight / f.species.wMax, 0, 1) * 0.55);
    ctx.save();
    if (f.leapT >= 0) {
      ctx.translate(f.x, f.y);
      ctx.rotate(f.dir * (f.leapT - 0.5) * 1.15);
      ctx.translate(-f.x, -f.y);
    }
    drawFish(ctx, f.x, f.y, size, f.dir, f.species, world.time * 1.6, 1);
    ctx.restore();
    if (f.mood === 'pull' && f.leapT < 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RUNNING!', f.x, Math.max(SURFACE_Y - 16, f.y - 52));
    }
  }
  drawDockAndAngler(ctx, world, pal);
  drawLineAndBobber(ctx, world);
  // Particles
  for (const p of world.particles) {
    const a = 1 - p.t / p.life;
    if (p.kind === 'drop') ctx.fillStyle = `rgba(215,240,252,${0.9 * a})`;
    else ctx.fillStyle = p.color || '#ffd76e';
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawWeatherFx(ctx, world, pal);
  // Vignette to seat the scene
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 1.02);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,10,18,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

export { LAND_X };
