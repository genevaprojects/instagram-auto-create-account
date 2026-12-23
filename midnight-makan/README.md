# Midnight Makan

A browser game: spin a 3x3 food stall machine, match lines to cook dishes, feed and fuse them, and hold a night market street against hungry ghosts. Works on phones and computers, with nothing to install or build.

## Play it locally

```bash
cd midnight-makan && python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is where

| File | Job |
| --- | --- |
| `js/data.js` | All content and numbers: dishes, ghosts, charms, streets, upgrades, awards |
| `js/core.js` | Rules: reels, feeding, fusing, rewards. No page code |
| `js/battle.js` | The real time fight. No page code |
| `js/art.js`, `js/draw.js` | Every picture is drawn in code, no image files |
| `js/audio.js` | Sound and music, made in code |
| `js/save.js` | Progress, save codes, device sync |
| `js/menus.js`, `js/main.js` | Screens, input and the main loop |

## Checks

```bash
node --test test/*.test.js
```

```bash
node tools/bots.js 40
```

The second one plays thousands of waves with a casual and a careful bot and prints win rates, so you can see what a change in `data.js` does to the difficulty.
