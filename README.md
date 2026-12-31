# open-world-rpg

A 3D open-world fantasy RPG that runs in the browser, built with Three.js. So far it holds the world only: no character, combat or quests yet.

![Orrendal from above](docs/map.jpg)

The map is 32 × 32 km with about 478 km² of land, ten regions, ten cities, 22 villages, 6 landmarks and 14 caves. "Orrendal" and the place names are placeholders.

| | |
|---|---|
| ![Meadow](docs/meadow.jpg) | ![Frostspire valley](docs/valley.jpg) |
| ![River](docs/river.jpg) | ![Storm](docs/storm.jpg) |

## Run it

```
npm start
```

Then open http://localhost:8080. It needs Python 3 for the local server, and an internet connection for Three.js and the fonts. There is nothing to install or build. Opening `index.html` directly from disk does not work.

## Controls

- **Map:** click a city or any spot to go there, drag to move, scroll to zoom, right-drag to turn.
- **In the world:** drag to look, WASD to move, Shift to go faster, Space up or jump, C down, F to walk or fly, M for the map.
- **Scenes tab:** 23 ready-made views, each with its own hour and weather.
- **Sky and detail tab:** weather, night of the moon, whether time passes, and Low, Medium or High detail. Use Low if it runs slowly.

## Files

| File | What it does |
|---|---|
| `world.js` | Regions, noise and the height of the ground at any point |
| `gen.js` | Turns that into terrain, trees and ground cover |
| `worker.js` | Runs `gen.js` in the background |
| `cities.js` | Cities, villages, bridges and landmarks |
| `scenes.js` | The ready-made views |
| `main.js` | Start-up, movement and the interface |
| `engine/air.js` | Weather, sunlight, moonlight, haze and mist, shared by everything |
| `engine/sky.js` | Sky, clouds, stars, moon and lightning bolts |
| `engine/ground.js` | Ground materials, snow, puddles, mountain shadows |
| `engine/plants.js` | Trees, grass, flowers and other plants |
| `engine/build.js`, `shapes.js` | Buildings, ruins and what stands around them |
| `engine/water.js` | Sea, lakes, rivers, waterfalls |
| `engine/caves.js`, `cavemap.js` | Caves |
| `engine/fx.js` | Rain, splashes, drips, leaves, insects, birds, smoke, spray |
| `engine/post.js` | Contact shadows, light shafts, glow and colour |
| `tools/bake.js` | Makes `data/world.json`: erosion, rivers and roads |
| `tools/textures.py`, `trees.cjs` | Make `textures/` and `data/trees.json` from the sources in `CREDITS.md` |

After changing region positions, city sizes or land shape in `world.js` or `tools/bake.js`, run `npm run bake`. Run `npm test` to check the world. One test fails if any land, river, road or settlement moves, so changes to the look cannot shift the map by accident.

Sources and licences of the textures and models are in `CREDITS.md`.

## Known limits

- You can walk through walls, and buildings have no interiors.
- City sizes on the map are exaggerated up to about three times so they can be seen.
- Speed has not been measured on a real graphics card. Detail drops by itself if frames are slow.
- Water reflects the sky and nearby shapes on screen, not things outside the view.
