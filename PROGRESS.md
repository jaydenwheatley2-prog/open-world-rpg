# Progress: speed and model upgrade

Before this work the game was saved as the git tag `before-optimise`.

## Where things stand

| Phase | State |
|---|---|
| 1. Understand and measure | Done |
| 2. Remove lag | First round done and measured; see limits below |
| 3. Review every model | `ASSET_REVIEW.md` lists every model. Villages and indoor furniture are listed but still need a close look one by one |
| 4. Upgrade models | One sample of each kind is done. **Waiting for approval of the style before the rest** |
| 5. Final check | Not started |

## The far ring (1 January 2027)

The map grew from 64 to 102 km across: 12 new lands, 12 cities, 12 towns, 12 landmarks and their villages. Checked by test: every older settlement, road, river, village and bridge is unchanged, and older ground differs only within 125 m of a new road. Measured before and after in the same places, at the same time, without a graphics card:

| | before | now |
|---|---|---|
| Loading, from this computer | 5.8 s | 7.1 s |
| World file, compressed | 5.3 MB | 12.3 MB |
| Aldermoor: triangles / memory | 2.59 M / 670 MB | 2.94 M / 743 MB |
| Deep forest: triangles / memory | 2.25 M / 625 MB | 2.50 M / 699 MB |
| Script time, still (middle), town / forest | 6.8 / 3.6 ms | 6.3 / 3.8 ms |

Not tested: a real graphics card, a real phone, a slow connection.

## The coasts (1 January 2027)

The lands lay in neat rings, all about one size. They now form a few uneven continents with gulfs, capes, straits and scattered islands. The old continent did not move. Each of the ten lands round it moved in one piece, with its city, villages, rivers and roads; the newest twelve were raised again on new coasts. Checked by test: the older lands keep their ground above 13 m except within 125 m of a new road or river, and every older town and landmark stands where it did within its land. Coasts are drawn in `tools/coast.js`.

## Engine

Three.js 0.170 in the browser, no build step. Terrain, plants and towns are made in background workers.

## Must still work

Map and flying view; travel to any place; walking and third person; strolling, walking, running, sprinting, jumping and leaping (from motion capture), collisions, stairs and rooms; boy and girl, all hair styles, hair and eye colours, both outfits, faces and moods; time of day, weather, seasons of light; sounds; 59 scenes; low, medium and high detail; phone controls; saved choices. There are no quests, NPCs, enemies, combat or save games in the game yet.

## Measurements

Made on a computer **without a graphics card**, so true frames per second could not be measured. Medium detail. "Script" is the time the processor spends preparing a frame; 16.7 ms is the limit for 60 a second. The last column of each pair is the newest version, with the sample models in it.

| Place | Draw calls before | now | Triangles before | now | Script, still (middle / slow frames) before | now | Memory before | now |
|---|---|---|---|---|---|---|---|---|
| Aldermoor, busiest town | 947 | 512 | 3.21 M | 2.79 M | 7.9 / 10.1 ms | 7.0 / 8.7 ms | 676 MB | 695 MB |
| Deep forest | 962 | 376 | 2.74 M | 2.26 M | 6.6 / 9.3 ms | 4.7 / 8.1 ms | 406 MB | 426 MB |
| Storm at night in town (in place of a fight) | 951 | 516 | 3.23 M | 2.81 M | 8.7 / 12.0 ms | 6.8 / 8.7 ms | 678 MB | 695 MB |
| Mountains | 576 | 254 | 0.72 M | 0.74 M | 4.0 / 6.3 ms | 3.2 / 7.2 ms | 568 MB | 405 MB |
| Jungle | 695 | 221 | 0.85 M | 0.86 M | 4.8 / 9.2 ms | 3.4 / 7.0 ms | 404 MB | 428 MB |

- Flying through town, old and new run side by side: middle 8.8 to 5.1 ms, slow frames 45.7 to 36.2 ms, worst 98 to 73 ms. Some hitches remain.
- Drawing the town with a software renderer: 6.9 to 3.9 seconds a frame, 43 % less work. A real graphics card will differ.
- Loading: 4 to 7 seconds before and now.
- Memory rose by about 20 MB in most places.

### What caused the lag, largest first

1. The ground shader, over half of all drawing in town.
2. Far trees: one drawing per kind per tile. Now one per tile.
3. City trees at full detail far away.
4. Houses drawn while hidden behind others.
5. Hitches when finished pieces of world arrived together, and when a shader was used for the first time.

## How to test on your own computer

Open the game in Chrome, press F12, then Ctrl+Shift+P, type "Show frames per second" and press Enter. Visit Aldermoor and stand in the main street, then a forest, then set the weather to storm at night in Aldermoor. Note the number on Medium, and once on a phone.

## Next

1. Approval of the samples.
2. Landmarks (weakest), then trees, props, great buildings, bridges, furniture, villages.
3. Full measurements again and a last look for floating, clipping and popping.

Known and not fixed: blocky patches inside some clouds; orange slivers near Cindergate; other oaks, ashes and aspens still have thin crowns; the hitches above.
