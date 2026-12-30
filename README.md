# open-world-rpg

A 3D open-world fantasy RPG that runs in the browser, built with Three.js. So far it holds the world only: no character, combat or quests yet.

![The map from above](docs/map-from-above.jpg)

The map is 32 × 32 km with about 478 km² of land, ten regions, ten cities, 22 villages and 6 landmarks. "Orrendal" and the place names are placeholders.

## Run it

```
npm start
```

Then open http://localhost:8080. It needs Python 3 for the local server, and an internet connection for Three.js and the fonts. There is nothing to install or build. Opening `index.html` directly from disk does not work.

## Controls

- **Map:** click a city or any spot to go there, drag to move, scroll to zoom, right-drag to turn.
- **In the world:** drag to look, WASD to move, Shift to go faster, Space up or jump, C down, F to walk or fly, M for the map.

## Files

| File | What it does |
|---|---|
| `world.js` | Regions, noise and the height of the ground at any point |
| `gen.js` | Turns that into terrain, trees and grass |
| `worker.js` | Runs `gen.js` in the background |
| `cities.js` | Cities, villages, bridges and landmarks |
| `main.js` | Drawing, sky, water, movement and the interface |
| `tools/bake.js` | Makes `data/world.json`: erosion, rivers and roads |

After changing region positions, city sizes or land shape in `world.js` or `tools/bake.js`, run `npm run bake`. Run `npm test` to check the world.

## Known limits

- You can walk through walls, and buildings have no interiors.
- City sizes on the map are exaggerated up to about three times so they can be seen.
