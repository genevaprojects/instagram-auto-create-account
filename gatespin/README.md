# Gatespin

A browser game. You are the lowest ranked hunter, and you find a broken rune machine only you can use. Spin it to summon heroes, merge and fuse them, level up from rank E to S, and raise the monsters you beat as shades. Works on phones and computers, with nothing to install or build.

All names, characters and art are original. The theme belongs to the "weakest hunter levels up" genre; it uses nothing from any existing series.

## Play it locally

```bash
cd gatespin && python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is where

| File | Job |
| --- | --- |
| `js/data.js` | All content and numbers: heroes, monsters, skills, relics, gates, stats, quests, awards |
| `js/core.js` | Rules: reels, merging, fusing, your hunter, shades, rewards. No page code |
| `js/battle.js` | The real time fight. No page code |
| `js/art.js`, `js/draw.js` | Every picture is drawn in code, no image files |
| `js/audio.js` | Sound and music, made in code |
| `js/save.js` | Progress, rank, daily quests, save codes, device sync |
| `js/menus.js`, `js/main.js` | Screens, input and the main loop |

## Checks

```bash
node --test test/*.test.js
```

```bash
node tools/bots.js 40
```

The second one plays thousands of waves with a casual and a careful bot and prints win rates, so you can see what a change in `data.js` does to the difficulty. Add a pattern to run only some scenarios, for example `node tools/bots.js 40 '^new'`.
