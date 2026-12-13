# Lantern Cove Angler

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/GitGPT-jpg/fishing-game-entry-1213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/GitGPT-jpg/fishing-game-entry-1213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete fishing game that runs offline in a desktop browser from static files — no
network, no build step, no libraries. Canvas vector art and WebAudio-synthesised sound
throughout; every species, name and tune is original.

You fish a lantern-lit cove from 06:00 to midnight. Cast at dawn, fight at dusk, sell
by lantern light — and somewhere out in the deep channel, Old Barnacle is waiting.

## How to play

- **Cast** — hold `SPACE` or the mouse to charge, release to throw. Short casts land
  in the Shallows, long ones in the Reedbed and the Deep Channel. Each zone, hour,
  weather and bait favours different fish; the dashed arc shows where you will land.
- **Strike** — fish nibble first, and small dips are lies. When the bobber plunges and
  the ring flashes, strike at once. A fast strike is a *Perfect*: +30% value.
- **Fight** — hold to reel, release when the fish runs. Tension in the red snaps the
  line; a slack line lets it shake free. Steer `←`/`→` against its run to ease the
  strain, and haul hardest while it rests or leaps.
- **Earn** — landed fish fill your creel; sell them at the dockside shop (`B`), finish
  the three daily quests for bonus coins, and spend on baits, better rods and a
  bigger creel.
- **The day** — dawn, day, dusk and night each wake different fish, and rain makes
  everything hungry. The fish log (`L`) tracks all fourteen species with hints for
  the ones still missing. At midnight the lanterns are lit and the day settles up.

Keys: `Q`/`1–4` bait · `B` shop · `L` fish log · `H` help · `P` pause · `M` mute ·
`E` end day. Mouse and touch work for casting, striking, reeling and every button.
Progress (coins, tackle, records) persists in `localStorage`.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Then open the page in desktop Chrome. Deterministic screenshot scenes live behind
`?shot=start|play|catch|log&seed=N` (see `shots.json`).

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` into `$MAKEFUN_OUTPUT_DIR`
(default `/output`) and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads the ES modules under `game/src/`
- `game/src/world.js` — simulation: clock, weather, quests, cast/strike/fight loop
- `game/src/draw.js` — scene rendering: sky, cove, water, dock, angler, fish
- `game/src/panels.js` — HUD, title, help, shop, fish log, catch card, settlement
- `game/src/data.js` — fourteen species, baits, rods, creels, quest templates
- `game/src/audio.js` — WebAudio-synthesised effects and ambient water
- `game/src/shots.js` — deterministic `?shot=` scenes for the screenshots
- `vendor/makefun-game.ts` — the kit library, copied unchanged
