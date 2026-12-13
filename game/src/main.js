// Lantern Cove Angler — boot, input, the frame loop and persistence.
// The simulation lives in world.js, the scene in draw.js, HUD/panels in panels.js.

import { World, W, H } from './world.js';
import { drawScene } from './draw.js';
import { drawHud, drawTitle, drawHelp, drawShop, drawLog, drawCatch, drawSettle, drawPause, drawToastsAndFloaters } from './panels.js';
import { stageShot } from './shots.js';
import { SoundBank } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const world = new World(seed);
const sound = new SoundBank();
world._buttons = [];
world._mouse = { x: -100, y: -100 };
world._returnTo = 'title';

const SAVE_KEY = 'lantern-cove-angler-v1';
if (shot) {
  stageShot(shot, world);
} else {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved) world.restore(saved);
  } catch { /* a fresh cove is fine */ }
}

function save() {
  if (shot) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(world.serialize())); } catch { /* private mode */ }
}

// Fit the 1280x720 logical stage into the window, crisp on retina.
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function render() {
  world._buttons = [];
  drawScene(ctx, world);
  if (world.screen === 'play' || world.screen === 'catch') drawHud(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'help') drawHelp(ctx, world);
  else if (world.screen === 'shop') drawShop(ctx, world);
  else if (world.screen === 'log') drawLog(ctx, world);
  else if (world.screen === 'catch') drawCatch(ctx, world);
  else if (world.screen === 'settle') drawSettle(ctx, world);
  if (world.paused && world.screen === 'play') drawPause(ctx, world);
  drawToastsAndFloaters(ctx, world);
}

function drainEvents() {
  for (const ev of world.events) {
    const fn = sound[ev.name];
    if (typeof fn === 'function') fn.call(sound, ev.arg);
  }
  world.events.length = 0;
}

let last = performance.now();
let saveTimer = 0;
let statusTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    world.step(dt);
    if (world.screen === 'catch') world.catchT = (world.catchT || 0) + dt;
    drainEvents();
    saveTimer += dt;
    if (saveTimer > 3) { saveTimer = 0; save(); }
    statusTimer += dt;
    if (statusTimer > 1.2 && statusEl) {
      statusTimer = 0;
      statusEl.textContent = `Day ${world.day}, ${world.clockText()}, ${world.coins} coins, creel ${world.creel.length} of ${world.creelCap}.`;
    }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- actions ----------
function openPanel(screen) {
  if (world.screen === 'title' || world.screen === 'play') world._returnTo = world.screen;
  world.screen = screen;
  sound.uiClick();
}
function doAction(action) {
  sound.ensure();
  if (action === 'start') { world.screen = 'play'; world._returnTo = 'play'; sound.uiClick(); }
  else if (action === 'help') openPanel('help');
  else if (action === 'log') openPanel('log');
  else if (action === 'shop') openPanel('shop');
  else if (action === 'back') { world.screen = world._returnTo; sound.uiClick(); }
  else if (action === 'sell') { const total = world.sellCreel(); if (total) world.toast(`Sold the creel for ${total} coins`, '#ffe9a3'); save(); }
  else if (action.startsWith('buyBait:')) { world.buyBait(Number(action.slice(8))); save(); }
  else if (action.startsWith('buyRod:')) { world.buyRod(Number(action.slice(7))); save(); }
  else if (action.startsWith('buyCreel:')) { world.buyCreel(Number(action.slice(9))); save(); }
  else if (action.startsWith('bait:')) { world.baitIndex = Number(action.slice(5)); sound.uiClick(); }
  else if (action === 'continue') { world.screen = 'play'; sound.uiClick(); save(); }
  else if (action === 'nextDay') { world.nextDay(); save(); }
  else if (action === 'resume') { world.paused = false; sound.uiClick(); }
  drainEvents();
}

// The one-button fishing input: press = charge / strike / reel, release = cast / ease.
function pressFishing() {
  sound.ensure();
  if (world.screen === 'catch') { doAction('continue'); return; }
  if (world.screen !== 'play' || world.paused) return;
  if (world.fishing === 'idle') world.startCharge();
  else if (world.fishing === 'waiting' || world.fishing === 'bite') world.strike();
  else if (world.fishing === 'fight') world.reeling = true;
  drainEvents();
}
function releaseFishing() {
  if (world.screen !== 'play') return;
  if (world.fishing === 'charging') world.releaseCast();
  world.reeling = false;
  drainEvents();
}

function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}
canvas.addEventListener('mousemove', (ev) => { world._mouse = toLogical(ev); });
canvas.addEventListener('mousedown', (ev) => {
  const p = toLogical(ev);
  world._mouse = p;
  const hit = [...world._buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { doAction(hit.action); return; }
  pressFishing();
});
window.addEventListener('mouseup', releaseFishing);
canvas.addEventListener('touchstart', (ev) => {
  ev.preventDefault();
  const t = ev.changedTouches[0];
  const p = toLogical(t);
  world._mouse = p;
  const hit = [...world._buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { doAction(hit.action); return; }
  pressFishing();
}, { passive: false });
canvas.addEventListener('touchend', (ev) => { ev.preventDefault(); releaseFishing(); }, { passive: false });

const steerKeys = new Set();
function updateSteer() {
  world.steer = (steerKeys.has('right') ? 1 : 0) - (steerKeys.has('left') ? 1 : 0);
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === ' ' || key.startsWith('arrow')) ev.preventDefault();
  if (ev.repeat) return;
  sound.ensure();
  if (key === 'arrowleft' || key === 'a') { steerKeys.add('left'); updateSteer(); return; }
  if (key === 'arrowright' || key === 'd') { steerKeys.add('right'); updateSteer(); return; }
  if (key === ' ') { pressFishing(); return; }
  if (key === 'enter') {
    if (world.screen === 'title') doAction('start');
    else if (world.screen === 'catch') doAction('continue');
    else if (world.screen === 'settle') doAction('nextDay');
    return;
  }
  if (key === 'm') {
    sound.setMuted(!sound.muted);
    world.toast(sound.muted ? 'Sound off' : 'Sound on', '#cfeef7');
    return;
  }
  if (key === 'escape' || key === 'p') {
    if (world.screen === 'shop' || world.screen === 'log' || world.screen === 'help') doAction('back');
    else if (world.screen === 'play') world.paused = !world.paused;
    return;
  }
  if (key === 'h') { if (world.screen === 'help') doAction('back'); else if (world.screen === 'title' || world.screen === 'play') openPanel('help'); return; }
  if (key === 'l') { if (world.screen === 'log') doAction('back'); else if (world.screen === 'title' || world.screen === 'play') openPanel('log'); return; }
  if (key === 'b') { if (world.screen === 'shop') doAction('back'); else if (world.screen === 'title' || world.screen === 'play') openPanel('shop'); return; }
  if (world.screen !== 'play' || world.paused) {
    if (key === 'r' && world.paused) { world.paused = false; world.newDay(world.day); world.resetCast(); world.toast('Day restarted — the cove forgives'); }
    return;
  }
  if (key === 'q') world.cycleBait(1);
  else if (['1', '2', '3', '4'].includes(key)) { world.baitIndex = Number(key) - 1; sound.uiClick(); }
  else if (key === 'e') { if (world.fishing === 'idle' || world.fishing === 'waiting') world.endDay(); }
  drainEvents();
});
window.addEventListener('keyup', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') { steerKeys.delete('left'); updateSteer(); }
  if (key === 'arrowright' || key === 'd') { steerKeys.delete('right'); updateSteer(); }
  if (key === ' ') releaseFishing();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
