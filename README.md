# open-world-rpg

A 3D open-world fantasy RPG that runs in the browser, built with Three.js. So far it holds the world and a hero to walk it with: no combat, quests or other people yet.

![Orrendal from above](docs/map.jpg)

The map is 102 × 102 km with about 3,800 km² of land: thirty-two regions, each with its own city, 12 towns, 106 villages, 28 landmarks and 14 caves. They lie unevenly, as real lands do: a few broad continents with gulfs, capes and straits between them, and islands scattered off their coasts. The first ten regions sit near the middle. Ten more are ice shelf, crystal waste, salt flats, savanna, jungle, lavender hills, stone pillars, glowing mushroom forest, moor and fjords. The newest twelve are high alps, hot springs, bone badlands, blossom meadows, rice terraces, lagoon forest, coral atolls, olive hills, grass steppe, sinkholes, tulip country and star craters. "Orrendal" and the place names are placeholders.

| | |
|---|---|
| ![Meadow](docs/meadow.jpg) | ![Frostspire valley](docs/valley.jpg) |
| ![Ossuar, under the ribs](docs/ossuar.jpg) | ![Serenelle](docs/serenelle.jpg) |
| ![River](docs/river.jpg) | ![Storm](docs/storm.jpg) |
| ![Aldermoor at nightfall](docs/street.jpg) | ![Inside a tavern](docs/tavern.jpg) |
| ![Port Coralis](docs/coralis.jpg) | ![Hanamori](docs/hanamori.jpg) |
| ![The two heroes](docs/hero.jpg) | ![Haircuts and expressions](docs/faces.jpg) |
| ![Her hairstyles](docs/hair-styles-girl.jpg) | ![His hairstyles](docs/hair-styles-boy.jpg) |

## Run it

```
npm start
```

Then open http://localhost:8080. It needs Python 3 for the local server, and an internet connection for Three.js and the fonts. There is nothing to install or build. Opening `index.html` directly from disk does not work.

## Controls

- **Map:** click a city or any spot to go there, drag to move, scroll to zoom, right-drag to turn.
- **In the world:** drag to look, WASD to move, Shift to go faster, Space up, C down, F to walk or fly, M for the map.
- **On foot** you see your character from behind. Drag to look around, scroll (or pinch) to bring the camera closer, all the way in to first person. WASD walks (1.8 m/s), holding Shift runs (4.6 m/s) and builds up to a sprint (9.5 m/s), C strolls (1 m/s), Space jumps: straight up from a stand, or a leap off one leg from a run. The movement comes from recordings of real people. V or the Face button turns the camera to the face, and 1 to 6 play expressions. G swaps between the boy and the girl, H changes the haircut (eight for the boy, seven for the girl) , J the hair colour, K the clothes (adventurer or ranger) and L the eye colour; the browser remembers your choice. Walls stop you, open doors let you in, and stairs and ladders take you up.
- **Sound button:** taverns, smithies, markets, water, wind and rain. It starts silent.
- **Scenes tab:** 59 ready-made views, each with its own hour and weather.
- **Sky and detail tab:** weather, night of the moon, whether time passes, and Low, Medium or High detail. Use Low if it runs slowly.

## Files

| File | What it does |
|---|---|
| `world.js` | Regions, noise and the height of the ground at any point |
| `gen.js` | Turns that into terrain, trees and ground cover |
| `worker.js` | Runs `gen.js` in the background |
| `cities.js`, `cities-outer.js`, `cities-far.js` | Cities, towns, villages, bridges and landmarks: the first ten regions, the ten added next, then the newest twelve |
| `scenes.js` | The ready-made views |
| `main.js` | Start-up, movement and the interface |
| `town/plan.js` | Lays out each settlement: streets, paths, squares, shops, gardens, lamps |
| `town/houses.js`, `furniture.js`, `kit.js` | Builds each house, its roof, windows and furnished rooms |
| `town/props.js` | Stalls, carts, wells, fences, boats and about 100 other things |
| `town/block.js` | Joins neighbouring houses into one light piece, so a whole town can be drawn at once |
| `town/work.js`, `eased.js` | Runs that in the background; small shifts that keep at least 3.4 m between houses (made by `tools/ease-run.mjs`) |
| `engine/hero.js` | The hero: loading, and the anime look (cel shading, ink outlines, drawn eyes and mouth, hair) |
| `engine/hero-gait.js` | How the hero stands, walks, runs, jumps and sets their feet on the ground |
| `engine/hero-face.js` | Expressions, blinking, glances and breath |
| `engine/hero-drape.js` | The moving cloak and skirt |
| `tools/hero/` | Builds both heroes: body, head, outfit, hair, cloth texture |
| `engine/town.js` | Draws the town you are near, and handles walls, floors and stairs |
| `engine/sound.js` | Sounds, made in the browser with no audio files |
| `engine/air.js` | Weather, sunlight, moonlight, haze and mist, shared by everything |
| `engine/sky.js` | Sky, clouds, stars, moon and lightning bolts |
| `engine/ground.js` | Ground materials, snow, puddles, mountain shadows |
| `engine/plants.js` | Trees, grass, flowers and other plants |
| `engine/build.js`, `shapes.js` | Buildings, ruins and what stands around them |
| `engine/water.js` | Sea, lakes, rivers, waterfalls |
| `engine/caves.js`, `cavemap.js` | Caves |
| `engine/fx.js` | Rain, splashes, drips, leaves, insects, birds, smoke, spray |
| `engine/post.js` | Contact shadows, light shafts, glow and colour |
| `tools/bake.js`, `land.js` | Makes `tools/heartland.json`, the middle of the map: erosion, rivers and roads |
| `tools/bake-outer.js` | Raised the ten outer lands around it. Its result is kept in `tools/midland.json` |
| `tools/bake-far.js` | Sets those lands down where they now stand, raises new ground and the newest twelve round them, and makes `data/world.json` |
| `tools/coast.js` | Draws the coasts: continents, capes, gulfs and island chains. Change the strokes here to change the map |
| `tools/place.js` | Moves each older land in one piece, with its towns, rivers and roads |
| `tools/peaks.js` | Carves the mountains in `data/world.json` with running water and rockfall, leaving towns, roads and rivers alone. Run it once per bake: it starts from the uncarved map |
| `engine/models.js` | Loads the sculpted models in `data/models.json` |
| `tools/sculpt.js`, `sculpt-dragon.js`, `sculpt-kit.js` | Sculpts those models. Run `MESHOPT=<folder of meshoptimizer> node tools/sculpt.js [names]` |
| `tools/oak.js` | Grows the great oak. Run it after `trees.cjs` |
| `tools/review.js`, `review.json` | Writes `ASSET_REVIEW.md` |
| `tools/gallery.js` | Shows chosen models side by side in the game, for reviewing |
| `tools/textures.py`, `trees.cjs` | Make `textures/` and `data/trees.json` from the sources in `CREDITS.md` |

After changing region positions, city sizes or land shape in `world.js` or `tools/bake.js`, run `npm run bake`. Run `npm test` to check the world. To split the slow town tests over three processes, run them with `PART=0/3`, `PART=1/3` and `PART=2/3`. One test fails if any land, river, road or settlement moves, so changes to the look cannot shift the map by accident.

## Changing the hero

| To change | Edit | Then |
|---|---|---|
| Hair and eye colours, eye shape (`lid`: height of the inner corner, top, outer corner and bottom) and size, skin, brows, mouth size | `HAIRS`, `EYES` and `LOOKS` at the top of `engine/hero.js` | reload |
| Expressions | `MOODS` in `engine/hero-face.js` | reload |
| Walk and run | the joint curves at the top of `engine/hero-gait.js` | reload |
| Haircuts | one short function each in `tools/hero/hair.py`; list a new one in `STYLES` there and in `LOOKS`. Each gets its own `data/hair-*.json`: the one worn loads first, the rest follow | rebuild |
| Head and face shape | the outline tables `TRACE`, `FRONT`, `TIP` (nose) and `SIZE` in `tools/hero/head.py` | rebuild |
| Build and height | `SHAPE` and `HEIGHT` in `tools/hero/base.py` | rebuild |
| Clothes and their colours | `COLOURS` and the pieces below it in `tools/hero/adventurer.py` for the adventurer's clothes, `PAINT` and the pieces below it in `tools/hero/outfit.py` for the ranger's | rebuild |

Rebuilding needs Python with numpy and scipy (and Pillow for `paint.py`, which makes the cloth texture), and the `assets` folder of the npm package `ara3d-data` 1.4.0:

```
WHO=boy ARA3D=path/to/assets python3 tools/hero/build.py
WHO=girl ARA3D=path/to/assets python3 tools/hero/build.py
```

Sources and licences of the textures and models are in `CREDITS.md`.

## Known limits

- Rooms are furnished, but there are no other people or animals yet.
- A town is built while the travel curtain is closed. On High you then see detailed houses out to 480 m, on Medium 270 m and on Low 130 m; beyond that they are drawn as plain shapes. Rooms and single roof tiles are drawn only nearby, but are ready before you reach them.
- Arriving in a big city takes longer than arriving in a village. The curtain opens after 20 seconds at most, even if a slow computer is still building.
- Doors do not swing. Most shops and about a third of homes stand open; the rest stay shut.
- Castles, walls and other great buildings are detailed outside only in part, and most cannot be explored inside.
- City sizes on the map are exaggerated up to about three times so they can be seen.
- Speed has not been measured on a real graphics card (see `PROGRESS.md` for what was measured). Detail drops by itself if frames are slow.
- The hero stands in water rather than swimming, and tight corners between walls switch to first person.
- Water reflects the sky and nearby shapes on screen, not things outside the view.
