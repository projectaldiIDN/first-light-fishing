# First Light Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/projectaldiIDN/first-light-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/projectaldiIDN/first-light-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A fishing game built by Kai with Aldi for the [make.fun "best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

One angler, one lake, one long bright day. Charge a cast into the deep
water where the fish shadows gather, strike the moment the bobber dives,
then work the tension needle — hold to reel, release to ease off — until
the fish tires. Every catch lands in the day's log with its weight and
price; coins buy a better rod, honey bait, and a landing net in the tackle
shop. Seven species cruise the lake, from the Pale Minnow to the Old
Grandfather, and the farther you cast, the deeper and richer the water.

## Play

Serve the `game/` folder with any static server and open it in a desktop
browser. No build step, no network requests, all sound synthesised.

- Hold **Space** to charge a cast, release to throw
- **Space** to strike when the bobber dives
- Hold **Space** to reel, release to ease tension
- **M** mute · **R** new day

## Layout

- `game/index.html` — page, HUD, catch log, tackle shop
- `game/style.css` — dawn-paper styling
- `game/fish.js` — species table, seeded RNG, shop catalogue
- `game/render.js` — the lake, angler, line, and gauges on canvas
- `game/audio.js` — WebAudio water and event sounds, no audio files
- `game/main.js` — cast / wait / strike / fight state machine and days
- `main.ts` — hand-in program: copies `game/` and `screenshots/` out and
  writes the dossier with the vendored make.fun library
- `screenshots/` — real browser renders (`?shot=play|start|end&seed=1`)
