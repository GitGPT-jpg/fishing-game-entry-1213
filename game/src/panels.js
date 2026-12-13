// Lantern Cove Angler — HUD and every panel: title, help, shop, fish log, catch card,
// day settlement. Buttons register hitboxes on world._buttons for main.js mouse input;
// every action is also on a keyboard shortcut shown in the hint bar.

import { W, H, SURFACE_Y } from './world.js';
import { BAITS, RODS, CREELS, SPECIES, RARITY_NAMES, RARITY_COLORS, WEATHERS, PHASE_NAMES, speciesById } from './data.js';
import { roundRect, drawFish } from './draw.js';
import { clamp, fmtKg, fmtCoins, TAU, easeOut } from './rng.js';

const INK = '#f4ecd9';
const DIM = '#b9c4c9';
const PANEL = 'rgba(16,28,40,0.92)';
const EDGE = 'rgba(255,217,160,0.4)';
const GOLD = '#ffd76e';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(4,10,18,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = '800 30px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 30, y + 46);
    ctx.strokeStyle = 'rgba(255,217,160,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 30, y + 60); ctx.lineTo(x + w - 30, y + 60); ctx.stroke();
  }
}

function button(ctx, world, x, y, w, h, label, action, opts = {}) {
  const hover = world._mouse && world._mouse.x >= x && world._mouse.x <= x + w && world._mouse.y >= y && world._mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,110,0.5)' : hover ? '#e8a33c' : opts.primary ? '#c97e2c' : 'rgba(52,78,98,0.95)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.disabled ? 'rgba(255,255,255,0.12)' : 'rgba(255,226,170,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#8b979e' : '#fff7e6';
  ctx.font = `700 ${opts.fontSize || 17}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + (opts.fontSize || 17) * 0.36);
  if (!opts.disabled) world._buttons.push({ x, y, w, h, action });
}

export function drawStars(ctx, x, y, rarity, size = 9) {
  for (let i = 0; i < 5; i++) {
    const cx = x + i * (size * 2 + 3);
    ctx.fillStyle = i < rarity ? RARITY_COLORS[rarity] : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size : size * 0.45;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
}

function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.5, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#8a6208';
  ctx.font = `900 ${r + 3}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.42);
}

// ---------- HUD ----------
export function drawHud(ctx, world) {
  // Top bar
  ctx.fillStyle = 'rgba(10,20,32,0.78)';
  roundRect(ctx, 14, 12, W - 28, 54, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.3)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, 14, 12, W - 28, 54, 14); ctx.stroke();

  coinIcon(ctx, 44, 39, 11);
  ctx.fillStyle = GOLD;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(fmtCoins(world.coins), 64, 47);

  ctx.fillStyle = INK;
  ctx.font = '700 19px system-ui, sans-serif';
  const phaseIcon = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[world.phase];
  ctx.fillText(`Day ${world.day}   ${world.clockText()}   ${phaseIcon} · ${WEATHERS[world.weather].name}`, 196, 46);

  // Day progress arc-bar
  const dayT = clamp((world.hour - 6) / 18, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 196, 54, 300, 5, 2.5); ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, 196, 54, 300 * dayT, 5, 2.5); ctx.fill();

  // Bait chips (clickable, Q cycles, 1-4 select)
  let bx = 540;
  BAITS.forEach((bait, i) => {
    const selected = i === world.baitIndex;
    const stock = world.baitStock[bait.id];
    ctx.fillStyle = selected ? 'rgba(201,126,44,0.95)' : 'rgba(52,78,98,0.8)';
    roundRect(ctx, bx, 20, 118, 38, 9); ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = selected ? 2 : 1.2;
    roundRect(ctx, bx, 20, 118, 38, 9); ctx.stroke();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.ellipse(bx + 17, 39, 5, 8, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.font = '700 13.5px system-ui, sans-serif';
    ctx.fillText(bait.name.replace('Garden ', '').replace('River ', '').replace('Copper Spoon ', ''), bx + 29, 36);
    ctx.fillStyle = stock === 0 ? '#ff9d8a' : DIM;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(stock === Infinity ? 'endless' : `× ${stock}`, bx + 29, 52);
    world._buttons.push({ x: bx, y: 20, w: 118, h: 38, action: `bait:${i}` });
    bx += 126;
  });

  // Creel + rod
  ctx.fillStyle = INK;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Creel ${world.creel.length}/${world.creelCap} · ${fmtCoins(world.creelValue)}c`, W - 32, 38);
  ctx.fillStyle = DIM;
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText(world.rod.name + (world.streak >= 2 ? `   ·   streak ×${world.streak}` : ''), W - 32, 57);
  ctx.textAlign = 'left';

  drawQuestTracker(ctx, world);
  drawContextMeter(ctx, world);
  drawHintBar(ctx, world);
}

function drawQuestTracker(ctx, world) {
  const x = W - 316;
  const y = 78;
  const h = 34 + world.quests.length * 30;
  ctx.fillStyle = 'rgba(10,20,32,0.72)';
  roundRect(ctx, x, y, 302, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.25)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x, y, 302, h, 12); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('TODAY’S QUESTS', x + 16, y + 24);
  world.quests.forEach((q, i) => {
    const qy = y + 48 + i * 30;
    ctx.fillStyle = q.done ? '#a8f2b0' : INK;
    ctx.font = '600 14.5px system-ui, sans-serif';
    const prog = q.kind === 'weight' ? `${Math.min(q.progress, q.target).toFixed(1)}/${q.target}` : `${Math.min(Math.floor(q.progress), q.target)}/${q.target}`;
    ctx.fillText(`${q.done ? '✓' : '·'} ${q.text}`, x + 16, qy);
    ctx.textAlign = 'right';
    ctx.fillStyle = q.done ? '#a8f2b0' : DIM;
    ctx.fillText(q.done ? `+${q.reward}c` : `${prog} · ${q.reward}c`, x + 286, qy);
    ctx.textAlign = 'left';
  });
}

function drawContextMeter(ctx, world) {
  if (world.fishing === 'charging') {
    const x = 440; const y = H - 118; const w = 400;
    ctx.fillStyle = 'rgba(10,20,32,0.8)';
    roundRect(ctx, x - 16, y - 34, w + 32, 66, 12); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const targetX = clamp(400 + (world.rod.reach - 400) * (0.25 + 0.75 * world.power), 400, world.rod.reach);
    const zone = targetX <= 640 ? 'Shallows' : targetX <= 920 ? 'Reedbed' : 'Deep Channel';
    ctx.fillText(`CAST POWER — landing in the ${zone}`, W / 2, y - 12);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5ab0e8'); grad.addColorStop(0.55, '#7fd08a'); grad.addColorStop(0.82, '#ffb63c'); grad.addColorStop(1, '#e84a3c');
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y, w, 18, 9); ctx.fill();
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, Math.max(18, w * world.power), 18, 9); ctx.fill();
    ctx.textAlign = 'left';
  }
  if (world.fishing === 'bite') {
    ctx.fillStyle = GOLD;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const pulse = 1 + Math.sin(world.time * 16) * 0.05;
    ctx.save();
    ctx.translate(W / 2, 128);
    ctx.scale(pulse, pulse);
    ctx.fillText('STRIKE!  SPACE / CLICK', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
  }
  if (world.fishing === 'fight' && world.hooked) {
    const f = world.hooked;
    const x = 390; const y = H - 128; const w = 500;
    ctx.fillStyle = 'rgba(10,20,32,0.82)';
    roundRect(ctx, x - 18, y - 40, w + 36, 108, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,160,0.3)';
    ctx.lineWidth = 1.3;
    roundRect(ctx, x - 18, y - 40, w + 36, 108, 14); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`${f.species.name} · ${fmtKg(f.weight)}`, x, y - 16);
    ctx.textAlign = 'right';
    ctx.fillStyle = f.mood === 'pull' ? '#ff9d8a' : f.mood === 'leap' ? GOLD : '#a8f2b0';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(f.mood === 'pull' ? 'IT RUNS — EASE OFF!' : f.mood === 'leap' ? 'IT LEAPS!' : 'IT TIRES — REEL!', x + w, y - 16);
    ctx.textAlign = 'left';
    // Tension bar with danger zone
    const tFrac = clamp(f.tension / world.rod.tolerance, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y, w, 20, 10); ctx.fill();
    ctx.fillStyle = 'rgba(232,74,60,0.35)';
    roundRect(ctx, x + w * 0.82, y, w * 0.18, 20, 10); ctx.fill();
    const tGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    tGrad.addColorStop(0, '#5ab0e8'); tGrad.addColorStop(0.5, '#7fd08a'); tGrad.addColorStop(0.8, '#ffb63c'); tGrad.addColorStop(1, '#e84a3c');
    ctx.fillStyle = tGrad;
    if (tFrac > 0.01) { roundRect(ctx, x, y, Math.max(20, w * tFrac), 20, 10); ctx.fill(); }
    ctx.fillStyle = '#0d1620';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('LINE TENSION', x + 12, y + 15);
    // Distance + stamina, labels above their bars
    const dFrac = clamp(1 - f.dist / 760, 0, 1);
    ctx.fillStyle = DIM;
    ctx.font = '700 11.5px system-ui, sans-serif';
    ctx.fillText('HAUL TO THE DOCK', x + 2, y + 34);
    ctx.fillText('FISH STAMINA', x + w * 0.66 + 2, y + 34);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y + 40, w * 0.62, 13, 6.5); ctx.fill();
    ctx.fillStyle = '#5ab0e8';
    roundRect(ctx, x, y + 40, Math.max(13, w * 0.62 * dFrac), 13, 6.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x + w * 0.66, y + 40, w * 0.34, 13, 6.5); ctx.fill();
    ctx.fillStyle = '#c07fe8';
    roundRect(ctx, x + w * 0.66, y + 40, Math.max(13, w * 0.34 * f.stamina), 13, 6.5); ctx.fill();
    if (f.slack > 0.7) {
      ctx.fillStyle = '#ff9d8a';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SLACK LINE — REEL OR LOSE IT!', W / 2, y + 64);
      ctx.textAlign = 'left';
    }
  }
}

function hintText(world) {
  switch (world.screen) {
    case 'title': return 'ENTER start  ·  H help  ·  L fish log  ·  B shop  ·  M mute';
    case 'shop': return 'Click to buy / sell  ·  B or ESC back to the dock';
    case 'log': return 'L or ESC back  ·  hints show where each fish bites';
    case 'help': return 'H or ESC back';
    case 'catch': return 'SPACE / ENTER / click — keep fishing';
    case 'settle': return 'ENTER — start the next day';
    default: break;
  }
  if (world.paused) return 'P / ESC resume  ·  R restart day';
  switch (world.fishing) {
    case 'idle': return 'Hold SPACE / mouse to charge a cast  ·  Q bait  ·  B shop  ·  L log  ·  H help  ·  P pause  ·  E end day';
    case 'charging': return 'Release to cast — further casts reach rarer water';
    case 'casting': return '…';
    case 'waiting': return 'Watch the bobber — strike only when it plunges (SPACE / click)';
    case 'bite': return 'STRIKE NOW!';
    case 'fight': return 'Hold SPACE / mouse to reel  ·  release when it runs  ·  ← → steer the rod against its run';
    default: return '';
  }
}

function drawHintBar(ctx, world) {
  const text = hintText(world);
  if (!text) return;
  ctx.font = '600 15.5px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(10,20,32,0.78)';
  roundRect(ctx, (W - w) / 2, H - 44, w, 32, 16); ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 23);
  ctx.textAlign = 'left';
}

export function drawToastsAndFloaters(ctx, world) {
  world.toasts.forEach((t, i) => {
    const a = clamp(Math.min(t.t * 5, (t.life - t.t) * 1.6), 0, 1);
    ctx.font = '700 17px system-ui, sans-serif';
    const w = ctx.measureText(t.text).width + 40;
    const x = (W - w) / 2;
    const y = 84 + i * 42;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,20,32,0.85)';
    roundRect(ctx, x, y, w, 34, 17); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,160,0.35)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, 34, 17); ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.textAlign = 'center';
    ctx.fillText(t.text, W / 2, y + 22);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  });
  for (const f of world.floaters) {
    const a = clamp(1 - f.t / f.life, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = `800 ${f.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,12,20,0.7)';
    ctx.fillText(f.text, f.x + 2, f.y + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

// ---------- screens ----------
export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4,10,18,0.28)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,12,20,0.75)';
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText('Lantern Cove', W / 2 + 3, 148 + 3);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Lantern Cove', W / 2, 148);
  ctx.font = 'italic 700 34px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('— A N G L E R —', W / 2, 196);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Cast at dawn, fight at dusk, sell by lantern light. Fourteen fish haunt this cove —', W / 2, 234);
  ctx.fillText('two of them are legends. Quests, tackle and weather decide what bites.', W / 2, 260);
  ctx.textAlign = 'left';
  const bx = W / 2 - 150;
  button(ctx, world, bx, 292, 300, 54, 'Start Fishing  (Enter)', 'start', { primary: true, fontSize: 20 });
  button(ctx, world, bx, 358, 300, 46, 'How to Play  (H)', 'help');
  button(ctx, world, bx, 414, 144, 46, 'Fish Log  (L)', 'log');
  button(ctx, world, bx + 156, 414, 144, 46, 'Shop  (B)', 'shop');
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM;
  ctx.font = '600 15px system-ui, sans-serif';
  const life = world.lifetime;
  ctx.fillText(
    life.caught > 0
      ? `Lifetime: ${life.caught} fish landed · ${fmtCoins(life.earned)} coins earned · best catch ${fmtCoins(life.bestValue)}c · day ${world.day}`
      : 'A complete day runs 06:00 to midnight. Sell your creel, finish quests, upgrade your rod.',
    W / 2, 500,
  );
  ctx.textAlign = 'left';
  drawHintBar(ctx, world);
}

export function drawHelp(ctx, world) {
  panel(ctx, 240, 64, 800, 592, 'How to Play');
  const lines = [
    ['CAST', 'Hold SPACE or the mouse to charge, release to cast. Short casts land in the'],
    ['', 'Shallows, long ones in the Reedbed and the Deep Channel — each zone, hour,'],
    ['', 'weather and bait favours different fish. The marker shows where you will land.'],
    ['STRIKE', 'Fish nibble first — small dips are lies. When the bobber plunges and the'],
    ['', 'ring flashes, strike at once. A fast strike is a Perfect: +30% value.'],
    ['FIGHT', 'Hold to reel, release when the fish runs. Tension in the red snaps the'],
    ['', 'line; a slack line lets it shake free. Steer ← → against its run to ease'],
    ['', 'the strain, and haul hardest while it rests or leaps.'],
    ['EARN', 'Fish go in your creel — sell them at the shop (B). Finish the three daily'],
    ['', 'quests for bonus coins. Buy baits, better rods and a bigger creel.'],
    ['DAY', 'The clock runs 06:00 to midnight; dawn, dusk and night each wake different'],
    ['', 'fish, and rain makes everything hungry. E ends the day early.'],
    ['KEYS', 'Q / 1–4 bait · B shop · L fish log · H help · P pause · M mute · E end day'],
  ];
  let y = 168;
  for (const [label, text] of lines) {
    if (label) {
      ctx.fillStyle = GOLD;
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText(label, 286, y);
    }
    ctx.fillStyle = INK;
    ctx.font = '600 16.5px system-ui, sans-serif';
    ctx.fillText(text, 368, y);
    y += 30;
  }
  button(ctx, world, W / 2 - 110, 592, 220, 46, 'Back to the Dock', 'back', { primary: true });
  drawHintBar(ctx, world);
}

export function drawShop(ctx, world) {
  panel(ctx, 150, 52, 980, 616, 'Dockside Shop');
  coinIcon(ctx, 980, 88, 11);
  ctx.fillStyle = GOLD;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(fmtCoins(world.coins), 1064, 96);
  ctx.textAlign = 'left';

  // Sell row
  ctx.fillStyle = INK;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`Your creel: ${world.creel.length}/${world.creelCap} fish`, 190, 152);
  ctx.fillStyle = DIM;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(world.creel.length ? world.creel.map((c) => speciesById(c.speciesId).name).slice(0, 4).join(', ') + (world.creel.length > 4 ? ` +${world.creel.length - 4} more` : '') : 'Empty — go catch something worth selling.', 190, 176);
  button(ctx, world, 880, 128, 210, 48, `Sell All · ${fmtCoins(world.creelValue)}c`, 'sell', { primary: true, disabled: world.creel.length === 0 });

  const colX = [190, 670];
  // Baits (left)
  ctx.fillStyle = GOLD;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('BAIT', colX[0], 226);
  BAITS.forEach((bait, i) => {
    const y = 242 + i * 92;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, colX[0], y, 420, 82, 12); ctx.fill();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.ellipse(colX[0] + 30, y + 38, 8, 13, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 17px system-ui, sans-serif';
    const stock = world.baitStock[bait.id];
    ctx.fillText(`${bait.name}  ${stock === Infinity ? '(endless)' : `· owned ${stock}`}`, colX[0] + 54, y + 30);
    ctx.fillStyle = DIM;
    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillText(bait.blurb, colX[0] + 54, y + 52);
    if (bait.price > 0) {
      button(ctx, world, colX[0] + 292, y + 18, 114, 44, `+${bait.pack} · ${bait.price}c`, `buyBait:${i}`, { disabled: world.coins < bait.price, fontSize: 15 });
    }
  });
  // Rods + creels (right)
  ctx.fillStyle = GOLD;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('RODS', colX[1], 226);
  RODS.forEach((rod, i) => {
    const y = 242 + i * 62;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, colX[1], y, 420, 54, 12); ctx.fill();
    ctx.fillStyle = i === world.rodTier ? '#a8f2b0' : INK;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(rod.name + (i === world.rodTier ? '  · equipped' : i < world.rodTier ? '  · owned' : ''), colX[1] + 18, y + 24);
    ctx.fillStyle = DIM;
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText(rod.blurb, colX[1] + 18, y + 43);
    if (i === world.rodTier + 1) {
      button(ctx, world, colX[1] + 296, y + 8, 110, 38, `${fmtCoins(rod.price)}c`, `buyRod:${i}`, { disabled: world.coins < rod.price, fontSize: 15 });
    }
  });
  ctx.fillStyle = GOLD;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('CREELS', colX[1], 512);
  CREELS.forEach((creel, i) => {
    const y = 526 + i * 44;
    ctx.fillStyle = i === world.creelTier ? '#a8f2b0' : INK;
    ctx.font = '700 15.5px system-ui, sans-serif';
    ctx.fillText(`${creel.name} — holds ${creel.capacity}${i === world.creelTier ? '  · in use' : ''}`, colX[1] + 18, y + 20);
    if (i === world.creelTier + 1) {
      button(ctx, world, colX[1] + 296, y, 110, 36, `${fmtCoins(creel.price)}c`, `buyCreel:${i}`, { disabled: world.coins < creel.price, fontSize: 15 });
    }
  });
  button(ctx, world, 190, 616, 200, 40, 'Back  (B)', 'back');
  drawHintBar(ctx, world);
}

export function drawLog(ctx, world) {
  panel(ctx, 90, 36, 1100, 628, 'Fish Log of Lantern Cove');
  const discovered = SPECIES.filter((s) => world.records[s.id]).length;
  ctx.fillStyle = DIM;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${discovered} / ${SPECIES.length} species landed`, 1150, 82);
  ctx.textAlign = 'left';
  const cols = 4;
  const cardW = 258; const cardH = 114;
  SPECIES.forEach((sp, i) => {
    const x = 122 + (i % cols) * (cardW + 14);
    const y = 108 + Math.floor(i / cols) * (cardH + 10);
    const rec = world.records[sp.id];
    ctx.fillStyle = rec ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)';
    roundRect(ctx, x, y, cardW, cardH, 12); ctx.fill();
    ctx.strokeStyle = rec ? RARITY_COLORS[sp.rarity] : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = rec ? 1.8 : 1.1;
    roundRect(ctx, x, y, cardW, cardH, 12); ctx.stroke();
    // Water band + fish (or silhouette)
    ctx.save();
    roundRect(ctx, x + 8, y + 7, cardW - 16, 42, 9);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, y, 0, y + 50);
    grad.addColorStop(0, '#2a5a7c'); grad.addColorStop(1, '#122c42');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 8, y + 7, cardW - 16, 42);
    if (rec) drawFish(ctx, x + cardW / 2, y + 28, Math.min(1.05, sp.scale * 0.85), 1, sp, world.time, 1);
    else drawFish(ctx, x + cardW / 2, y + 28, Math.min(1.05, sp.scale * 0.85), 1, { ...sp, body: '#1a2836', belly: '#1a2836', fin: '#141f2a', pattern: 'plain' }, world.time, 0.9);
    ctx.restore();
    ctx.fillStyle = rec ? INK : DIM;
    ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillText(rec ? sp.name : '???', x + 14, y + 68);
    drawStars(ctx, x + 158, y + 62, sp.rarity, 7);
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    if (rec) {
      ctx.fillText(`landed ${rec.count} · best ${fmtKg(rec.best)} · ${sp.price}c/kg`, x + 14, y + 88);
      ctx.fillText(`${sp.zone} · ${sp.time} · ${sp.weather} · ${sp.bait}`, x + 14, y + 105);
    } else {
      ctx.fillText('Not yet landed. Hints:', x + 14, y + 88);
      ctx.fillText(`${sp.zone} · ${sp.time} · ${sp.weather} · ${sp.bait}`, x + 14, y + 105);
    }
  });
  button(ctx, world, W / 2 - 100, 612, 200, 40, 'Back  (L)', 'back');
  drawHintBar(ctx, world);
}

export function drawCatch(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const pop = easeOut(clamp((world.catchT || 0) * 3.2, 0, 1));
  const w = 560; const h = 400;
  const x = (W - w) / 2;
  const y = 118 + (1 - pop) * 46;
  ctx.fillStyle = 'rgba(4,10,18,0.42)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = pop;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[sp.rarity];
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(c.isNew ? 'NEW SPECIES FOR THE LOG!' : 'LANDED!', W / 2, y + 40);
  // Water band with the fish, leaping gently
  ctx.save();
  roundRect(ctx, x + 26, y + 56, w - 52, 150, 14);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, y + 56, 0, y + 206);
  grad.addColorStop(0, '#35779e'); grad.addColorStop(1, '#14334c');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 26, y + 56, w - 52, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const wx = x + 50 + i * 62 + Math.sin(world.time * 2 + i) * 5;
    ctx.beginPath(); ctx.moveTo(wx, y + 74 + (i % 3) * 12); ctx.quadraticCurveTo(wx + 16, y + 70 + (i % 3) * 12, wx + 32, y + 74 + (i % 3) * 12); ctx.stroke();
  }
  const leap = Math.sin(world.time * 2.6) * 9;
  ctx.save();
  ctx.translate(W / 2, y + 132 + leap);
  ctx.rotate(Math.cos(world.time * 2.6) * 0.1);
  ctx.translate(-W / 2, -(y + 132 + leap));
  drawFish(ctx, W / 2, y + 132 + leap, Math.min(2.1, sp.scale * 1.45), 1, sp, world.time * 1.4, 1);
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '900 36px Georgia, serif';
  ctx.fillText(sp.name, W / 2, y + 252);
  drawStars(ctx, W / 2 - 58, y + 274, sp.rarity, 10);
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(RARITY_NAMES[sp.rarity].toUpperCase(), W / 2 + 92, y + 280);
  ctx.fillStyle = INK;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`${fmtKg(c.weight)}   ·   worth ${fmtCoins(c.value)} coins`, W / 2, y + 314);
  const badges = [];
  if (c.perfect) badges.push('PERFECT STRIKE +30%');
  if (c.isBest && !c.isNew) badges.push('PERSONAL BEST');
  if (world.streak >= 2) badges.push(`STREAK ×${world.streak}`);
  ctx.fillStyle = GOLD;
  ctx.font = '800 15.5px system-ui, sans-serif';
  ctx.fillText(badges.join('    ') || sp.blurb, W / 2, y + 342);
  ctx.fillStyle = DIM;
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText(`Creel ${world.creel.length}/${world.creelCap} · ${fmtCoins(world.creelValue)}c aboard · ${world.clockText()}`, W / 2, y + 368);
  ctx.restore();
  ctx.textAlign = 'left';
  button(ctx, world, W / 2 - 130, y + h + 18, 260, 48, 'Keep Fishing  (Space)', 'continue', { primary: true, fontSize: 18 });
  drawHintBar(ctx, world);
}

export function drawSettle(ctx, world) {
  panel(ctx, 330, 70, 620, 580, `Day ${world.day} — Lanterns Lit`);
  const s = world.dayStats;
  const rows = [
    ['Fish landed', `${s.caught}`],
    ['Total weight', fmtKg(s.weight)],
    ['Catch value', `${fmtCoins(s.value)} coins`],
    ['Perfect strikes', `${s.perfects}`],
    ['Quest coins earned', `${fmtCoins(s.questCoins)} coins`],
    ['Creel to sell', `${world.creel.length} fish · ${fmtCoins(world.creelValue)} coins`],
    ['Coins in purse', `${fmtCoins(world.coins)} coins`],
  ];
  let y = 190;
  for (const [label, value] of rows) {
    ctx.fillStyle = DIM;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(label, 390, y);
    ctx.fillStyle = INK;
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 890, y);
    ctx.textAlign = 'left';
    y += 38;
  }
  if (s.best) {
    const sp = speciesById(s.best.speciesId);
    ctx.fillStyle = GOLD;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('Best catch of the day', 390, y + 16);
    ctx.save();
    roundRect(ctx, 390, y + 28, 500, 92, 12);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, y + 28, 0, y + 120);
    grad.addColorStop(0, '#2a5a7c'); grad.addColorStop(1, '#122c42');
    ctx.fillStyle = grad;
    ctx.fillRect(390, y + 28, 500, 92);
    drawFish(ctx, 520, y + 74, Math.min(1.5, sp.scale * 1.1), 1, sp, world.time, 1);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText(sp.name, 650, y + 66);
    drawStars(ctx, 650, y + 86, sp.rarity, 8);
    ctx.fillStyle = DIM;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`${fmtKg(s.best.weight)} · ${fmtCoins(s.best.value)} coins`, 650, y + 110);
  }
  const doneQuests = world.quests.filter((q) => q.done).length;
  ctx.fillStyle = DIM;
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Quests finished: ${doneQuests}/3 — the creel sells itself overnight.`, W / 2, 578);
  ctx.textAlign = 'left';
  button(ctx, world, W / 2 - 150, 592, 300, 48, `Start Day ${world.day + 1}  (Enter)`, 'nextDay', { primary: true, fontSize: 18 });
  drawHintBar(ctx, world);
}

export function drawPause(ctx, world) {
  ctx.fillStyle = 'rgba(4,10,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '900 54px Georgia, serif';
  ctx.fillText('Paused', W / 2, 300);
  ctx.fillStyle = INK;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('The cove waits. P or ESC to resume, R to restart the day.', W / 2, 340);
  ctx.textAlign = 'left';
  button(ctx, world, W / 2 - 120, 372, 240, 48, 'Resume', 'resume', { primary: true });
  drawHintBar(ctx, world);
}

export { SURFACE_Y };
