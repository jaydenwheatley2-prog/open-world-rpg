# Asset review

Every model in the game, one row each. This file is written by `node tools/review.js` from the game's own lists, so a model cannot be left out. The scores live in `tools/review.json`.

Scores are in this order: **Shape / Detail / Materials / Fantasy feel / Realism / Consistency**, each from 1 (poor) to 5 (excellent). They are judgements by eye from pictures taken in the game, not measurements. Anything under 4 in any column is to be improved.

| State | Rows |
|---|---|
| Good or done (4 or more everywhere) | 116 |
| To improve | 214 |
| Not looked at closely yet | 127 |
| **Total** | **457** |

## Triangle budgets for new models

| Kind | Close up | Middle distance | Far |
|---|---|---|---|
| Landmark creature (dragon) | 18,000 | 5,000 | 1,000 |
| Great tree | 8,000 | 500 | one picture (2) |
| Small plant | 600 a clump | 200 | none |
| Standing stone | 1,500 | 350 | 200 |
| Boulder | 1,400 | 250 | 130 |
| Small prop | 1,500 | 400 | not drawn |
| House | 25,000 | 3,000 | 300 |

Textures: new models use the textures already loaded, so they add no download except `data/models.bin` (about 0.8 MB).

## Cities

Scored as a whole: houses, walls, castle and great buildings together.

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| Aldermoor (The Greenmarch) | 4 / 3 / 4 / 4 / 3 / 4 | Good streets and castle; plain walls, black dashes on roofs, straight machine-cut timbers | 4 / 4 / 5 / 4 / 4 / 5 | Hand-hewn bent timbers, sagging mossy roofs, carved boards with horned finials, jetty brackets; dashes softened | Done |
| Hvitgard (Frostspire Range) | 4 / 4 / 4 / 4 / 3 / 4 | Strong overall; log walls show dashed lines where snow lies |  |  | To improve |
| Hanamori (Amberfall Highlands) | 4 / 4 / 4 / 4 / 4 / 4 | Convincing roofs and gardens |  |  | Good |
| Cindergate (The Emberlands) | 3 / 2 / 3 / 3 / 3 / 3 | Towers plain and repeated |  |  | To improve |
| Sylvanreach (Elderwood) | 3 / 3 / 3 / 4 / 3 / 3 | Bare ground and smooth trunks under the tree houses |  |  | To improve |
| Aetherholm (Aether Basin) | 3 / 3 / 4 / 4 / 3 / 4 | Island undersides were smooth brown lumps, falls were square pipes | 4 / 4 / 4 / 5 / 4 / 4 | Craggy rock islands, arcing falls that fray into spray; crystals rooted in the rock | Done |
| Khar Dun (Redrock Canyons) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Qasr Zahir (Sunscar Desert) | 4 / 4 / 4 / 4 / 4 / 4 | Domes, courtyards and markets read well |  |  | Good |
| Stiltmere (The Mirefen) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Port Coralis (Coral Isles) | 4 / 4 / 4 / 4 / 4 / 4 | Domes, courtyards and markets read well |  |  | Good |
| Isvarden (The Pale Shelf) | 3 / 2 / 3 / 3 / 3 / 3 | Towers plain and repeated |  |  | To improve |
| Vitrevane (The Prism Wastes) | 3 / 2 / 3 / 3 / 3 / 3 | Towers plain and repeated |  |  | To improve |
| Albara (The White Flats) | 3 / 3 / 3 / 3 / 3 / 3 | Roof edges show wood and brick patterns that do not belong on plaster |  |  | To improve |
| Umbari (Lionsreach Savanna) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Ixquatl (Zanmara Jungle) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Belmonte (The Lavandel Hills) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Longyun (The Jade Pillars) | 4 / 3 / 4 / 4 / 3 / 4 | Sound, but needs a closer pass for weathering and small detail |  |  | To improve |
| Sporehollow (The Gloamwood) | 3 / 3 / 3 / 4 / 3 / 3 | Mushroom caps have visible flat faces |  |  | To improve |
| Gravenholt (Ravenmoor) | 4 / 4 / 4 / 4 / 4 / 4 | Moody and consistent |  |  | Good |
| Skarnvik (The Stormfjords) | 4 / 4 / 4 / 4 / 4 / 4 | Moody and consistent |  |  | Good |

## Villages

Villages use the houses of their region.

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| Oxbarrow (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Millford (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Mossgrove (Elderwood) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Thornley (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Fernhollow (Elderwood) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Akamine (Amberfall Highlands) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Mizuho (Amberfall Highlands) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Snowhythe (Frostspire Range) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Lakewatch (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Dustwell (Redrock Canyons) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Pearlrest (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Dawnmere (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Red Ladder (Redrock Canyons) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Al Nadir (Sunscar Desert) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Hayfold (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Brindle (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Ashgate (The Emberlands) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Highrim (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Stillwater (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Cobbleton (The Greenmarch) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Shellbank (Coral Isles) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Starfall (Aether Basin) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Casa Blanca (The White Flats) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Salmera (The White Flats) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Whitepan (The White Flats) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Shardrest (The Prism Wastes) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Violet Hollow (The Prism Wastes) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Glasswell (The Prism Wastes) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Toadwick (The Gloamwood) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Dimglow (The Gloamwood) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Montefiore (The Lavandel Hills) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Violaria (The Lavandel Hills) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Hoarwick (The Pale Shelf) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Isfell (The Pale Shelf) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Hafnir (The Stormfjords) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Lofthus (The Stormfjords) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Blackmere (Ravenmoor) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Wraithford (Ravenmoor) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Cairnhope (Ravenmoor) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Morel End (The Gloamwood) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Baishan (The Jade Pillars) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Qingxi (The Jade Pillars) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Yunmen (The Jade Pillars) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| San Lino (The Lavandel Hills) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Chalpa (Zanmara Jungle) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Tzamal (Zanmara Jungle) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Ocelot Falls (Zanmara Jungle) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Tamba (Lionsreach Savanna) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Kisanga (Lionsreach Savanna) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Lionwatch (Lionsreach Savanna) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |
| Eidsund (The Stormfjords) | – | Same houses as the region's city; not yet walked through one by one |  |  | To look at |

## Landmarks, ruins and castles

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| The Singing Stones (The Greenmarch) | 2 / 2 / 2 / 3 / 2 / 2 | Brick pattern on stones, lintels floating and out of line | 5 / 5 / 5 / 4 / 5 / 5 | Carved standing stones and lintels that rest on each other, one leaning, altar in the middle | Done |
| Fallen Colossus (Sunscar Desert) | 2 / 2 / 2 / 3 / 2 / 2 | Ball head, box nose, cylinder fingers, flat sword |  |  | To improve |
| Wyrm's Rest (The Emberlands) | 2 / 2 / 2 / 3 / 2 / 2 | Box ribs, ball skull, cone horns |  |  | To improve |
| The Elder Tree (Elderwood) | 2 / 2 / 3 / 3 / 2 / 2 | Plain cylinder trunk on a cone |  |  | To improve |
| Skyreach Gate (Frostspire Range) | 2 / 2 / 2 / 3 / 2 / 2 | Boxes and gems |  |  | To improve |
| The Leaning Arches (Redrock Canyons) | 3 / 2 / 3 / 3 / 2 / 3 | Large flat-faced lumps |  |  | To improve |
| The Frozen Fleet (The Pale Shelf) | 2 / 2 / 2 / 3 / 2 / 2 | Flat hulls, plastic ice |  |  | To improve |
| The Fallen Star (The Prism Wastes) | 2 / 2 / 1 / 3 / 2 / 2 | Flat plastic spikes |  |  | To improve |
| The Salt Obelisks (The White Flats) | 2 / 2 / 2 / 3 / 2 / 2 | Boxes with a brick pattern |  |  | To improve |
| The Grandmother Baobab (Lionsreach Savanna) | 3 / 2 / 3 / 3 / 3 / 3 | Cylinder trunk, tube branches |  |  | To improve |
| The Watching Heads (Zanmara Jungle) | 2 / 2 / 2 / 3 / 2 / 2 | Ball and box heads with cylinder hats |  |  | To improve |
| The Broken Aqueduct (The Lavandel Hills) | 3 / 2 / 3 / 3 / 3 / 3 | Box piers, otherwise believable |  |  | To improve |
| The Dragon Gate (The Jade Pillars) | 2 / 2 / 3 / 3 / 2 / 2 | Dragon was a chain of balls with a box head; gate plain | 5 / 5 / 5 / 5 / 5 / 5 | Sculpted dragon with scales, claws, whiskers, horns and glowing eyes; gate with brackets, rafters and gold bands | Done |
| The Great Mooncap (The Gloamwood) | 2 / 2 / 2 / 4 / 2 / 2 | Flat-faced cap; stalk has a brick pattern |  |  | To improve |
| Mourncastle (Ravenmoor) | 3 / 2 / 2 / 3 / 3 / 2 | Box walls, flat windows, moss over everything |  |  | To improve |
| The Stone Jarls (The Stormfjords) | 2 / 2 / 2 / 3 / 2 / 2 | Boxes |  |  | To improve |

## Bridges

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| bridge-0 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-1 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-2 (plank walkway) | 4 / 4 / 4 / 4 / 4 / 4 | Planks, posts and rope look right |  |  | Good |
| bridge-3 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-4 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-5 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-6 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-7 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-8 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-9 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-10 (plank walkway) | 4 / 4 / 4 / 4 / 4 / 4 | Planks, posts and rope look right |  |  | Good |
| bridge-11 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-12 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-13 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-14 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-15 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-16 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-17 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-18 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-19 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-20 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-21 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-22 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-23 (plank walkway) | 4 / 4 / 4 / 4 / 4 / 4 | Planks, posts and rope look right |  |  | Good |
| bridge-24 (plank walkway) | 4 / 4 / 4 / 4 / 4 / 4 | Planks, posts and rope look right |  |  | Good |
| bridge-25 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-26 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-27 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-28 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-29 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-30 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-31 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-32 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-33 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-34 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-35 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-36 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-37 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-38 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-39 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-40 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-41 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |
| bridge-42 (stone) | 3 / 2 / 3 / 3 / 3 / 3 | Plain slab on box piers; needs arches, parapets and wear |  |  | To improve |

## House parts

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| timber_frame | 4 / 3 / 4 / 4 / 3 / 4 | Were dead straight and all alike | 5 / 5 / 5 / 5 / 5 / 5 | Varied widths and tones, bent braces | Done |
| plaster_walls | 4 / 3 / 4 / 4 / 3 / 4 | Even walls; could use cracks and damp |  |  | To improve |
| stone_walls | 4 / 3 / 4 / 4 / 3 / 4 | Even walls; could use cracks and damp |  |  | To improve |
| log_walls | 4 / 3 / 4 / 4 / 3 / 4 | Even walls; could use cracks and damp |  |  | To improve |
| barge_boards | 3 / 3 / 4 / 3 / 3 / 4 | Bare boards | 5 / 4 / 5 / 5 / 5 / 5 | Scalloped edge and horned finial | Done |
| jetty_brackets | 3 / 3 / 4 / 4 / 3 / 4 | Straight sticks | 5 / 4 / 5 / 4 / 5 / 5 | Bowed consoles, bosses, iron straps | Done |
| tile_roof | 4 / 3 / 4 / 4 / 3 / 4 | Flat and even | 5 / 4 / 5 / 5 / 5 / 5 | Deeper sag, gentle waves, moss cushions, softer gaps | Done |
| thatch_roof | 4 / 3 / 4 / 4 / 3 / 4 | Good; not remade |  |  | To improve |
| slate_roof | 4 / 3 / 4 / 4 / 3 / 4 | Good; not remade |  |  | To improve |
| leaf_roof | 4 / 3 / 4 / 4 / 3 / 4 | Good; not remade |  |  | To improve |
| shingle_roof | 4 / 3 / 4 / 4 / 3 / 4 | Good; not remade |  |  | To improve |
| turf_roof | 4 / 3 / 4 / 4 / 3 / 4 | Good; not remade |  |  | To improve |
| windows | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| doors | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| shutters | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| flower_boxes | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| dormers | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| chimneys | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |
| ivy | 4 / 4 / 4 / 4 / 4 / 4 | Good depth, lead lines and shutters |  |  | Good |

## Furniture and indoor things

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| bed | – | Seen only from room to room; needs its own close look |  |  | To look at |
| bunk | – | Seen only from room to room; needs its own close look |  |  | To look at |
| mat | – | Seen only from room to room; needs its own close look |  |  | To look at |
| chest | – | Seen only from room to room; needs its own close look |  |  | To look at |
| trunk | – | Seen only from room to room; needs its own close look |  |  | To look at |
| shelf | – | Seen only from room to room; needs its own close look |  |  | To look at |
| tallbooks | – | Seen only from room to room; needs its own close look |  |  | To look at |
| cabinet | – | Seen only from room to room; needs its own close look |  |  | To look at |
| dresser | – | Seen only from room to room; needs its own close look |  |  | To look at |
| hearth | – | Seen only from room to room; needs its own close look |  |  | To look at |
| irori | – | Seen only from room to room; needs its own close look |  |  | To look at |
| stove | – | Seen only from room to room; needs its own close look |  |  | To look at |
| washstand | – | Seen only from room to room; needs its own close look |  |  | To look at |
| desk | – | Seen only from room to room; needs its own close look |  |  | To look at |
| loom | – | Seen only from room to room; needs its own close look |  |  | To look at |
| barrels | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops (shared model) | Done |
| kegs | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops (shared model) | Done |
| bar | – | Seen only from room to room; needs its own close look |  |  | To look at |
| forge | – | Seen only from room to room; needs its own close look |  |  | To look at |
| workbench | – | Seen only from room to room; needs its own close look |  |  | To look at |
| weapons | – | Seen only from room to room; needs its own close look |  |  | To look at |
| armour | – | Seen only from room to room; needs its own close look |  |  | To look at |
| goods | – | Seen only from room to room; needs its own close look |  |  | To look at |
| counter | – | Seen only from room to room; needs its own close look |  |  | To look at |
| hanging | – | Seen only from room to room; needs its own close look |  |  | To look at |
| sacks | – | Seen only from room to room; needs its own close look |  |  | To look at |
| crates | – | Seen only from room to room; needs its own close look |  |  | To look at |
| oven | – | Seen only from room to room; needs its own close look |  |  | To look at |
| dough | – | Seen only from room to room; needs its own close look |  |  | To look at |
| potions | – | Seen only from room to room; needs its own close look |  |  | To look at |
| crystal | – | Seen only from room to room; needs its own close look |  |  | To look at |
| altar | – | Seen only from room to room; needs its own close look |  |  | To look at |
| picture | – | Seen only from room to room; needs its own close look |  |  | To look at |
| hangcloth | – | Seen only from room to room; needs its own close look |  |  | To look at |
| trophy | – | Seen only from room to room; needs its own close look |  |  | To look at |
| herbs | – | Seen only from room to room; needs its own close look |  |  | To look at |
| sconce | – | Seen only from room to room; needs its own close look |  |  | To look at |
| tools | – | Seen only from room to room; needs its own close look |  |  | To look at |
| net | – | Seen only from room to room; needs its own close look |  |  | To look at |
| dining | – | Seen only from room to room; needs its own close look |  |  | To look at |
| round | – | Seen only from room to room; needs its own close look |  |  | To look at |
| low | – | Seen only from room to room; needs its own close look |  |  | To look at |
| cushions | – | Seen only from room to room; needs its own close look |  |  | To look at |
| trestle | – | Seen only from room to room; needs its own close look |  |  | To look at |
| anvil | – | Seen only from room to room; needs its own close look |  |  | To look at |
| quench | – | Seen only from room to room; needs its own close look |  |  | To look at |
| lectern | – | Seen only from room to room; needs its own close look |  |  | To look at |
| orrery | – | Seen only from room to room; needs its own close look |  |  | To look at |
| cauldron | – | Seen only from room to room; needs its own close look |  |  | To look at |
| pews | – | Seen only from room to room; needs its own close look |  |  | To look at |
| stallgoods | – | Seen only from room to room; needs its own close look |  |  | To look at |
| spinning | – | Seen only from room to room; needs its own close look |  |  | To look at |
| bareRug | – | Seen only from room to room; needs its own close look |  |  | To look at |
| barrel | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops (shared model) | Done |
| crate | – | Seen only from room to room; needs its own close look |  |  | To look at |
| basket | – | Seen only from room to room; needs its own close look |  |  | To look at |
| sack | – | Seen only from room to room; needs its own close look |  |  | To look at |
| heap | – | Seen only from room to room; needs its own close look |  |  | To look at |
| pot | – | Seen only from room to room; needs its own close look |  |  | To look at |
| lamp | – | Seen only from room to room; needs its own close look |  |  | To look at |
| fire | – | Seen only from room to room; needs its own close look |  |  | To look at |
| bottle | – | Seen only from room to room; needs its own close look |  |  | To look at |
| mug | – | Seen only from room to room; needs its own close look |  |  | To look at |
| candle | – | Seen only from room to room; needs its own close look |  |  | To look at |
| chair | – | Seen only from room to room; needs its own close look |  |  | To look at |
| stool | – | Seen only from room to room; needs its own close look |  |  | To look at |
| benchF | – | Seen only from room to room; needs its own close look |  |  | To look at |
| table | – | Seen only from room to room; needs its own close look |  |  | To look at |
| laid | – | Seen only from room to room; needs its own close look |  |  | To look at |
| curtain | – | Seen only from room to room; needs its own close look |  |  | To look at |
| rug | – | Seen only from room to room; needs its own close look |  |  | To look at |
| sword | – | Seen only from room to room; needs its own close look |  |  | To look at |
| shield | – | Seen only from room to room; needs its own close look |  |  | To look at |
| axe | – | Seen only from room to room; needs its own close look |  |  | To look at |
| chandelier | – | Seen only from room to room; needs its own close look |  |  | To look at |
| books | – | Seen only from room to room; needs its own close look |  |  | To look at |
| hung | – | Seen only from room to room; needs its own close look |  |  | To look at |
| legs | – | Seen only from room to room; needs its own close look |  |  | To look at |
| plate | – | Seen only from room to room; needs its own close look |  |  | To look at |

## Street and village props

Triangle counts are for the full-detail version.

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| lampIron (314 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| lampPost (262 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| lampRope (212 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| toro (292 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| brazier (734 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flames are plain cones |  |  | To improve |
| lampClay (254 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| shroom (384 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flat plastic look |  |  | To improve |
| wallLamp (222 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| washline (612 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bunting (592 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| stallFood (6,264 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| stallCloth (944 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| stallWares (2,022 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| stallFish (5,708 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| souk (7,124 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| barrels (3,630 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops | Done |
| barrelOne (1,210 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops | Done |
| butt (1,258 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Twelve flat sides, hoops standing off | 5 / 5 / 5 / 4 / 5 / 5 | Sixteen uneven bowed staves, sunken lid, riveted hoops | Done |
| crates (1,870 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| sacks (760 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Visible flat faces |  |  | To improve |
| baskets (1,484 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| pots (324 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Visible flat faces |  |  | To improve |
| cart (1,658 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| wagon (1,796 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| hand (1,710 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| notice (860 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| sign (346 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| well (1,748 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| fountain (1,588 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| basin (696 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| trough (96 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| hitch (94 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| pond (2,472 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| bench (48 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| benchStone (36 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| tableOut (644 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| smithy (3,046 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| coal (576 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| grind (298 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| woodpile (1,868 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| chop (604 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| laundry (524 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| dyers (632 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| garden (1,904 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| beans (632 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| flowers (2,236 tris) | 2 / 2 / 2 / 2 / 2 / 2 | Blobby or crude |  |  | To improve |
| planter (1,344 tris) | 2 / 2 / 2 / 2 / 2 / 2 | Blobby or crude |  |  | To improve |
| wheat (1,690 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| hay (200 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bales (144 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| scarecrow (298 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| hives (840 tris) | 2 / 2 / 2 / 2 / 2 / 2 | Blobby or crude |  |  | To improve |
| fence (144 tris) | 3 / 2 / 3 / 3 / 2 / 3 | Plain slabs; no thickness, joints or wear |  |  | To improve |
| wattle (750 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| dry (720 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| picket (152 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bamboo (636 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| tuft (64 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| weeds (428 tris) | 2 / 2 / 2 / 2 / 2 / 2 | Blobby or crude |  |  | To improve |
| pebbles (270 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Dark mossy stones look wrong on pale ground |  |  | To improve |
| bush (600 tris) | 2 / 2 / 2 / 2 / 2 / 2 | Blobby or crude |  |  | To improve |
| stable (1,280 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| shed (3,202 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| shrine (1,204 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| hokora (1,098 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| watch (3,076 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| mill (2,136 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| sails (756 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| waterwheel (816 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| kiln (1,284 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| tent (804 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| camp (926 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flames are plain cones |  |  | To improve |
| boat (430 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| netrack (848 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| fishrack (1,290 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| creels (1,800 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Visible flat faces |  |  | To improve |
| bollard (144 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| coil (288 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| anchor (512 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| crane (586 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| jetty (276 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| king (710 tris) | 2 / 2 / 2 / 3 / 2 / 2 | Crude figure |  |  | To improve |
| founder (698 tris) | 2 / 2 / 2 / 3 / 2 / 2 | Crude figure |  |  | To improve |
| rune (458 tris) | 2 / 2 / 2 / 3 / 2 / 2 | Shapeless lump |  |  | To improve |
| clock (5,440 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| belfry (2,982 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Roof is too simple |  |  | To improve |
| armillary (1,644 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| crystal (420 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flat plastic look |  |  | To improve |
| totem (1,596 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| obelisk (904 tris) | 3 / 2 / 3 / 3 / 3 / 3 | Plain |  |  | To improve |
| sundial (276 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bonfire (1,714 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flames are plain cones |  |  | To improve |
| longship (2,936 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| moonwell (1,618 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |
| orecart (1,650 tris) | 4 / 3 / 4 / 4 / 4 / 4 | Good shape, could carry more wear |  |  | To improve |
| crucible (336 tris) | 3 / 3 / 3 / 3 / 3 / 3 | Visible flat faces |  |  | To improve |
| loomOut (458 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| sail (256 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bannerPole (328 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| bannerWall (252 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| torch (176 tris) | 3 / 2 / 2 / 3 / 2 / 2 | Flames are plain cones |  |  | To improve |
| ladder (54 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| flag (96 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| sled (426 tris) | 4 / 3 / 4 / 4 / 3 / 4 | Looked at in the overview sheet only: sound, needs finer wear and joints |  |  | To improve |
| arch (1,884 tris) | 4 / 4 / 4 / 4 / 4 / 4 | Holds up close |  |  | Good |

## Trees and large plants

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| oakA | 3 / 2 / 3 / 3 / 3 / 3 | Thin straight trunk without roots, sparse crown | 5 / 5 / 5 / 4 / 5 / 5 | Fluted twisting trunk, spreading roots, crooked limbs, full crown | Done |
| oakB | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| ashA | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| ashB | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| aspenA | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| aspenB | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| birch | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| giant | 4 / 3 / 4 / 4 / 3 / 4 | Good size; roots are weak |  |  | To improve |
| pineA | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| pineB | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| dead | 4 / 3 / 4 / 4 / 4 / 4 | Fine |  |  | To improve |
| bush | 2 / 2 / 2 / 3 / 2 / 2 | Sparse |  |  | To improve |
| palm | 3 / 2 / 3 / 3 / 3 / 3 | Flat leaves |  |  | To improve |
| cactus | 3 / 2 / 3 / 3 / 2 / 3 | Plain |  |  | To improve |
| acacia | 3 / 2 / 3 / 3 / 3 / 3 | Thin trunk, no roots, sparse crown, boughs that float when seen from afar |  |  | To improve |
| crystal | 3 / 2 / 1 / 4 / 2 / 2 | Flat plastic faces |  |  | To improve |
| shroomA | 3 / 2 / 2 / 4 / 2 / 2 | Smooth caps, no gills or spots |  |  | To improve |
| shroomB | 3 / 2 / 2 / 4 / 2 / 2 | Smooth caps, no gills or spots |  |  | To improve |
| shroomC | 3 / 2 / 2 / 4 / 2 / 2 | Smooth caps, no gills or spots |  |  | To improve |
| rockA | 3 / 3 / 3 / 3 / 3 / 3 | Squashed flat-sided pebble shape | 4 / 4 / 4 / 4 / 4 / 4 | Carved boulders with cut faces and cracks | Done |
| rockB | 3 / 3 / 3 / 3 / 3 / 3 | Squashed flat-sided pebble shape | 4 / 4 / 4 / 4 / 4 / 4 | Carved boulders with cut faces and cracks | Done |
| rockC | 3 / 3 / 3 / 3 / 3 / 3 | Squashed flat-sided pebble shape | 4 / 4 / 4 / 4 / 4 / 4 | Carved boulders with cut faces and cracks | Done |

## Grass, flowers and small things on the ground

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| grass | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| daisy | 3 / 2 / 3 / 3 / 3 / 3 | Thin and flat |  |  | To improve |
| butter | 3 / 2 / 3 / 3 / 3 / 3 | Thin and flat |  |  | To improve |
| bell | 3 / 2 / 3 / 3 / 3 / 3 | Flat star on a stick | 5 / 5 / 4 / 5 / 5 / 5 | Moonbells: nodding bells on arching stems, broad leaves, faint glow at night | Done |
| lavender | 3 / 2 / 3 / 3 / 3 / 3 | Thin and flat |  |  | To improve |
| heather | 3 / 2 / 3 / 3 / 3 / 3 | Thin and flat |  |  | To improve |
| reed | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| fern | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| mush | 4 / 3 / 3 / 4 / 4 / 4 | Fine |  |  | To improve |
| stick | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| log | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| stump | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| lily | 4 / 3 / 3 / 4 / 4 / 4 | Fine |  |  | To improve |
| pebble | 4 / 3 / 3 / 3 / 3 / 3 | Too dark on salt and snow |  |  | To improve |

## Sculpted models

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| dragonBody | 5 / 5 / 5 / 5 / 5 / 5 | New |  |  | Good |
| dragonHead | 5 / 5 / 5 / 5 / 5 / 5 | New |  |  | Good |
| menhir1 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| menhir2 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| menhir3 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| menhir4 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| lintel1 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| lintel2 | 5 / 5 / 5 / 4 / 5 / 5 | New |  |  | Good |
| isle | 5 / 4 / 4 / 4 / 5 / 5 | New |  |  | Good |
| boulderA | 4 / 4 / 4 / 4 / 4 / 4 | New; a little soft |  |  | Good |
| boulderB | 4 / 4 / 4 / 4 / 4 / 4 | New; a little soft |  |  | Good |
| boulderC | 4 / 4 / 4 / 4 / 4 / 4 | New; a little soft |  |  | Good |

## Simple shapes used to build landmarks and great buildings

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| box | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| gable | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| cyl | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| cone | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| hip | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| blob | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| gem | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| pagoda | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| ball | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| hex | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| hexcone | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| trunk | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| trunkcap | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| dome | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| leaf | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| hull | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| sail | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |
| rock | 3 / 2 / 3 / 3 / 3 / 3 | A plain solid. Fine far away; landmarks that use it close up need sculpted parts instead |  |  | To improve |

## Hero, hair, clothes and gear

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| boy_face | 5 / 4 / 4 / 4 / 4 / 4 | Shaped to your pictures; left alone on purpose |  |  | Good |
| girl_face | 5 / 4 / 4 / 4 / 4 / 4 | Shaped to your pictures; left alone on purpose |  |  | Good |
| boy_body | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| girl_body | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hands | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_cropped | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_tousled | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_spiky | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_curtain | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_swept | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_topknot | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_tied | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_curly | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_long | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_bob | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_ponytail | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_twintails | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_braid | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_bun | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| hair_wavy | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| adventurer_outfit | 4 / 3 / 2 / 4 / 3 / 3 | Flat colour, no weave, grain or wear | 4 / 4 / 4 / 4 / 4 / 4 | Woven creased cloth, grained and scuffed leather, beaten metal, raised gold thread, dust at the hem | Done |
| ranger_outfit | 4 / 3 / 2 / 4 / 3 / 3 | Flat colour, no weave, grain or wear | 4 / 4 / 4 / 4 / 4 / 4 | Woven creased cloth, grained and scuffed leather, beaten metal, raised gold thread, dust at the hem | Done |
| cloak | 4 / 3 / 2 / 4 / 3 / 3 | Flat colour, no weave, grain or wear | 4 / 4 / 4 / 4 / 4 / 4 | Woven creased cloth, grained and scuffed leather, beaten metal, raised gold thread, dust at the hem | Done |
| sword | 4 / 3 / 3 / 4 / 3 / 4 | Plain blade and grip; needs engraving and a better guard |  |  | To improve |

## Terrain and water

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| grass_ground | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| earth | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| rock_face | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| sand | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| snow_ground | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| mud | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| gravel | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| cobbles | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| farmland | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| forest_floor | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| salt_flat | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| ice | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| mountains | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| sea | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| lakes | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| lava | 3 / 3 / 3 / 3 / 3 / 3 | Small orange slivers float above the ground near Cindergate |  |  | To improve |
| rivers | 4 / 4 / 4 / 4 / 4 / 4 | Moving pattern was smeared flat on slopes | 4 / 4 / 4 / 4 / 5 / 5 | Pattern now travels at the speed of the water | Done |
| cliff_waterfalls | 2 / 2 / 2 / 2 / 2 / 2 | Flat plates with gaps on cliffs | 4 / 4 / 4 / 4 / 5 / 5 | One unbroken fall that follows the rock, churning landings, spray | Done |
| sky_island_waterfalls | 2 / 2 / 2 / 3 / 2 / 2 | Square pipes | 4 / 4 / 4 / 4 / 4 / 4 | Arcing streams that fray into mist | Done |
| caves | 3 / 3 / 3 / 3 / 3 / 3 | Black entrances and simple walls; needs a closer look |  |  | To improve |

## Sky, weather and magic

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| sky | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| sun | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| moon | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| stars | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| rain | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| snowfall | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| lightning | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| fog | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| fireflies | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| chimney_smoke | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| lantern_light | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| god_rays | 4 / 4 / 4 / 4 / 4 / 4 | Good |  |  | Good |
| clouds | 4 / 3 / 4 / 4 / 3 / 4 | Blocky or streaky patches inside some clouds |  |  | To improve |
| fire | 3 / 2 / 2 / 3 / 2 / 2 | Plain cones |  |  | To improve |

## Not in the game yet

These were on the list to review, but the game has none of them so far.

| Model | Before | What is wrong or right | After | What was done | State |
|---|---|---|---|---|---|
| NPCs | | Does not exist in the game | | | Nothing to review |
| Enemies | | Does not exist in the game | | | Nothing to review |
| Bosses | | Does not exist in the game | | | Nothing to review |
| Animals | | Does not exist in the game | | | Nothing to review |
| Armour and weapons to pick up (only the hero's own sword and clothes exist) | | Does not exist in the game | | | Nothing to review |
| Chests to open (chests are furniture only) | | Does not exist in the game | | | Nothing to review |
| Spell effects | | Does not exist in the game | | | Nothing to review |
