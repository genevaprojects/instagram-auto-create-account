# Gatespin

A browser game. You are the lowest ranked hunter, and you find a broken rune machine only you can use. Spin it to summon heroes, merge and fuse them, level up from rank E to S, and raise the monsters you beat as shades. Seven partners, story events and three doors between waves, a city map, six chapters and two endings. Works on phones and computers, in a browser or as an app, with no internet.

All names, characters and art are original. The theme belongs to the "weakest hunter levels up" genre; it uses nothing from any existing series.

## Play it locally

```bash
cd gatespin && python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is where

| File | Job |
| --- | --- |
| `js/data.js` | All content and numbers: heroes, monsters, skills, relics, gates, stats, quests, awards, omens, marks, twists, powers, spells, depths |
| `js/world.js` | Vesper City: partners, story scenes, talks, places, doors, events, lore |
| `js/core.js` | Rules: reels, merging, fusing, your hunter, shades, rewards. No page code |
| `js/battle.js` | The real time fight. No page code |
| `js/art.js`, `js/draw.js` | Loads the painted characters, places, gate, title and menu icons in `art`, and draws the effects and small icons in code. If a picture is missing, a drawn version shows instead |
| `js/audio.js` | Sound and music, made in code |
| `js/save.js` | Progress, rank, daily quests, save codes, device sync |
| `js/tales.js` | Story scenes, city map, crew, doors and events on screen |
| `js/menus.js`, `js/main.js` | Screens, input and the main loop |
| `tools/build.js`, `desktop/` | Makes the demo, offline and Windows, Mac and Linux versions |
| `tools/store.js`, `tools/trailer.js` | Draw the store pictures and the trailer from the game |
| `store/` | Store page text, launch list, covers, screenshots, trailer |
| `licences/` | Font licences, which must ship with the game |

## Checks

```bash
node --test test/*.test.js
```

```bash
node tools/bots.js 40
```

The second one plays thousands of waves with a casual and a careful bot and prints win rates, so you can see what a change in `data.js` does to the difficulty. Add a pattern to run only some scenarios, for example `node tools/bots.js 40 '^new'`.

## Build what you sell

```bash
node tools/build.js
```

That puts the demo, the browser version and the offline copy in `dist/`. For the Windows, Mac and Linux apps:

```bash
cd desktop && npm install && npm run build
```

What to do with the files is in [store/LAUNCH.md](store/LAUNCH.md).
