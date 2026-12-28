# Gatespin

A browser game set in the Three Kingdoms. You sweep a stable, and a bronze toad with a slot machine for a mouth picks you to put the empire back together. Spin to call heroes onto the field, merge doubles to grow them, fuse two of them into a new mythic hero, and pick your road through a campaign of three acts. Between campaigns your team marches on by itself and fills a chest. Too many coins? All in spins through them in one go, Optimise merges everybody and fields the best team, and Auto keeps doing that and plays the fight as well. Works on phones and computers, in a browser or as an app, with no internet.

The 24 heroes and 15 mythic heroes come from the history and old tales of the Three Kingdoms (R, SR, SSR, UR and Mythic). Two things last between journeys: silver trains the army, scrolls summon new heroes. Both are earned only by playing. All designs, art, companions and story are original.

## Play it locally

```bash
cd gatespin && python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is where

| File | Job |
| --- | --- |
| `js/data.js` | All content and numbers: enemies, skills, relics, campaigns, map stops, stats, quests, awards, omens, marks, twists, powers, trials |
| `js/generals.js` | The 24 heroes and 15 fusions: rarity, role, kingdoms, oaths, what each star does, ultimates, which rule arrives in which journey |
| `js/world.js` | The world: companions, story scenes, talks, places, encounters, lore |
| `js/core.js` | Rules: the map, reels, merging, fusing, kingdoms, oaths, camp, merchant, ghost soldiers, rewards. No page code |
| `js/battle.js` | The real time fight, on a field of four lanes. No page code. `js/draw.js` draws it |
| `js/art.js`, `js/draw.js` | Loads the painted characters, places, map, title and menu icons in `art`, and draws the effects and small icons in code. Until a picture has loaded, a plain dark figure stands in for it |
| `js/poses.js`, `tools/poses.py` | Where each figure stands in its three pose sheet (`art/act-*.webp`: ready, strike, fall), and the tool that cuts new sheets |
| `js/audio.js` | Sound and music, made in code |
| `js/save.js` | Progress, summoning with its chances and latest summons, the team, rank, daily quests, save codes, device sync |
| `js/march.js` | The idle march: the chest, quick marches, training, march battles. No page code |
| `js/road.js` | The road map, camp, merchant, fusing, march pages, and the walking team on the front page |
| `js/tales.js` | Story scenes, world map, friends and encounters on screen |
| `js/heroes.js` | Summon hall, collection, hero pages with strength bars, fusion book, training, first hero |
| `js/menus.js`, `js/main.js` | Screens, input and the main loop |
| `tools/build.js`, `desktop/` | Makes the demo, offline and Windows, Mac and Linux versions |
| `tools/stops.js` | Visits every kind of stop in the real game and checks that each one leads back to the road |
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

The second one plays thousands of battles with a casual and a careful bot and prints win rates, so you can see what a change in `data.js` does to the difficulty. How hard a fight is comes from one number, Danger: +1 for each step, +5 for each act, and more for later campaigns, harder modes, elites and Trials (`CLIMB` in `js/core.js`). Each point of Danger adds 21% enemy health and 17% enemy damage (`HPS` and `DMS` in `js/battle.js`). Scenarios that start with `auto` play with All in and Auto on at every stop. Add a pattern to run only some scenarios, for example `node tools/bots.js 40 '^new'`.

## Build what you sell

```bash
node tools/build.js
```

That puts the demo, the browser version and the offline copy in `dist/`. For the Windows, Mac and Linux apps:

```bash
cd desktop && npm install && npm run build
```

What to do with the files is in [store/LAUNCH.md](store/LAUNCH.md).
