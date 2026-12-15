# Pixel Scenes

Animated pixel art winter landscapes, drawn entirely in code at 640×360. They run through a full day and night cycle with live weather. Everything is plain JavaScript with no build step: open `index.html` and it runs.

![Frozen Falls at midday](docs/falls-midday.png)

| | |
|---|---|
| ![Frozen Falls at sunset in light snow](docs/falls-sunset-snow.png) | ![Frozen Falls in morning mist, AAP Splendor 128](docs/falls-mist-splendor128.png) |
| ![Frozen Lake in the afternoon](docs/lake-afternoon.png) | ![Frozen Lake at dusk with open water, Endesga 64](docs/lake-dusk-endesga64.png) |

## Favorites

**[Duel noon falls](https://el-bad.github.io/pixel-scenes/#gorge-cycle5-1346-auto-flowing-duel256-11-still)**: Ice Gorge Falls, seed 11, Duel 256 palette, starting at 1:46 PM on a 5-minute day with automatic weather.

![Ice Gorge Falls at 1:46 PM in Duel 256](docs/favorite-gorge-duel256.png)

**[Storm lake, sharp reflections](https://el-bad.github.io/pixel-scenes/#mirrorlake-real-0901-storm-open-duel256-11-still-hd)**: Mirror Lake with open water, seed 11, Duel 256 palette, in a snowstorm with Sharp reflections on. It follows real Colorado time, so it shows the current time of day (pictured at 9:01 AM).

![Mirror Lake in a snowstorm with sharp reflections, Duel 256](docs/favorite-mirrorlake-storm-duel256.png)

These two began as views of [Frozen Falls](https://el-bad.github.io/pixel-scenes/#falls-cycle5-1346-auto-frozen-duel256-11-still) and [Frozen Lake](https://el-bad.github.io/pixel-scenes/#lake-real-0901-storm-open-duel256-11-still-hd), which are still there; the favorites now open the same views redrawn in the painted style.

**[Moonveil aurora](https://el-bad.github.io/pixel-scenes/#moonveil-hold-0215-dust-aurora-duel256-11-still-hd)**: Moonveil Falls at 2:15 AM, northern lights over the lake in diamond dust, with sharp reflections.

![Moonveil Falls under the northern lights](docs/moonveil-aurora.png)

**[Shrine at sunrise](https://el-bad.github.io/pixel-scenes/#shrine-hold-0648-mist-sea-duel256-11-still)**: Shrine Pass at 6:48 AM, a sea of cloud rising in valley mist.

Favorites are also in the page's control panel. Add one to `FAVS` in `index.html`.

## What it does

- **Day and night.** Drag the time of day through 24 hours, or let the day loop, with a full day lasting 1, 5, 20 or 60 minutes. The sun and moon move on arcs, stars come out as it gets dark, and the light changes colour from blue hour through dawn, midday, golden hour, sunset and dusk.
- **Real time.** This mode follows the clock in Denver, Colorado, and that day's real sunrise and sunset (a NOAA approximation). Change `PLACE` in `src/engine.js` for another location.
- **Weather.** Pick Clear, Light snow, Snowstorm or Valley mist, or choose Automatic for random weather that lasts for stretches of the day. Changes ease in instead of switching instantly.
- **Palettes.** Every colour except the sky gradient is snapped to one [Lospec](https://lospec.com/palette-list) palette, chosen in Lab colour space. There are 18 palettes, from 4 to 256 colours, listed by size.
- **Scene links.** The page address holds the whole setup, so a link opens exactly the same view. For example, `#falls-cycle5-1300-auto-frozen-resurrect64-11-still` reads as scene, mode and cycle length, time, weather, scene option, palette, seed and camera. Links without the scene in front open Frozen Falls.
- **Sharp reflections.** Off by default. When on, water mirrors the live frame at full screen resolution and in full colour, with ripples finer than an art pixel. The water keeps its pixel-art outline. Scene links mark it with `-hd` at the end.
- **True palette only.** Off by default. Turn it on to keep everything, including the sky, aurora, mist, glows and water, in the selected palette. The scene is drawn at art resolution without sharp reflections. The 4- and 8-colour palettes map light and shadow to a ramp from darkest to lightest. Larger palettes keep solid colours intact and dither intermediate shades, with shorter horizontal marks in reflections. Scene links mark it with `-tp` at the end.
- **4K export.** Save the current frame as a 3840×2160 PNG, exactly 6× the art.

Press **H**, or use the button in the corner, to show or hide the controls.

## Scenes

| Scene | Option |
|---|---|
| **Frozen Falls**: a gorge with a waterfall over ice columns, a plunge pool, spray and a creek that mirrors the scene | Frozen solid / Thawing |
| **Frozen Lake**: an alpine lake under a mountain range, with an open lead of water that reflects the peaks | Frozen over / Open water |
| **Lakeside Cabin**: a log cabin among spruces above a mountain lake; its windows light up after dark and its chimney smokes | Frozen lake / Open lake |
| **Snowy Village**: houses, a chapel and street lamps along a hill, every window and lamp lit at night | With the chapel / Houses only |
| **Lighthouse Coast**: a lighthouse and keeper's house on a rocky headland; the beam turns after dark | Open sea / Sea ice |
| **Farmstead**: a red barn, a silo and a farmhouse behind a fence | Deer in the field / Empty field |
| **Forest Camp**: a glowing tent and a flickering campfire in a spruce clearing | Campfire burning / Fire out |
| **Wild Valley**: untouched ranges and forested hills over a valley | Open lake / Frozen lake / Sea of fog |
| **Moonveil Falls** (Quiet places): a waterfall into a still alpine lake, a lit cabin, northern lights after dark and its own Diamond dust weather. See [how it was made](docs/moonveil.md) | Northern lights / Starlight |
| **Shrine Pass** (Quiet places): a stone shrine on a high pass, prayer flags in the wind, and a sea of cloud filling the valley below. Its own weather, Spindrift, sets the flags snapping | Sea of clouds / Low fog |
| **Ice Gorge Falls** (Quiet places): Frozen Falls redrawn in the painted style, a waterfall in a gorge of basalt columns, a creek that mirrors it, birches and spruces | Flowing / Frozen solid |
| **Mirror Lake** (Quiet places): Frozen Lake redrawn in the painted style, a ring of peaks over a forest shore and a lead of open water that mirrors them | Open water / Frozen over |

![All eight scenes](docs/scenes.png)

| | |
|---|---|
| ![Shrine Pass at noon](docs/shrine-noon.png) | ![Shrine Pass at sunrise in valley mist](docs/shrine-sunrise-mist.png) |

Each seed gives a different layout of the same kind of place.

## Making a new scene

```sh
node tools/new-scene.mjs pond "Quiet Pond"
```

This writes `src/scenes/pond.js` from a small working example (mountains, spruces, a pond with a reflection) and adds it to `index.html`. Open the page and pick the new scene, then reshape it. The scene id becomes the first part of its links, so use lowercase letters and digits only.

A scene is one call to `PixelScenes.register`:

```js
PixelScenes.register({
  id: 'pond', name: 'Quiet Pond',
  option: { label: 'Pond', values: { frozen: 'Frozen', open: 'Open water' }, def: 'frozen' }, // optional
  newSeed: 'Draw a new one',
  build(st, S) {        // st: { seed, opt }   S: the toolkit below
    const far = S.layer(0.04, 0.45);   // parallax factor, haze 0..1
    S.range(far, { n: 4, hmin: 60, hmax: 110, base: 190, bottom: 215, rough: 22, det: 7, st: 0.15, s: 5, mb: 5 });
    // ...
    return {
      layers: [{ L: far, f: 0.04, fog: 1 } /* , ... back to front */],
      horizon: 180,                    // the sun and moon set behind this height
      overlays: [],                    // animated pixels, recoloured every frame
      reflection: null,                // { layer, y0 }: water below y0 mirrors the scene above it
      mist: null,                      // { layer, y0, h, center }: a drifting mist band
      spray: null,                     // { layer, x, y, spread, count }: rising spray
      keyColors: null,                 // S => ({ ... }): extra colours per light key, for overlays
    };
  }
});
```

### How the light works

A scene does not pick colours. Each pixel stores a **material** and either a fixed light level (0 to 1) or a **surface direction**:

```js
S.put(layer, x, y, S.SNOW, S.lit(nx, ny, nz));  // lit by the sun, wherever it is: x right, y down, z toward you
S.put(layer, x, y, S.ROCK, 0.3);                // a fixed level, e.g. a deep shadow
```

The engine relights the geometry for 26 times of day, then blends between them. The materials are `SNOW ROCK GRAN NEED BARK GRASS ICE WATER BIRCH BMARK TWIG CLOUD WOOD PLANK BRED WALL CANVAS GLASS FLAME`. The layer's haze fades far layers toward the sky colour.

### Buildings and props (`src/kit.js`)

| | |
|---|---|
| `S.backdrop({ base })` | A far and a mid mountain range, hazy, with a few trees. Returns two layers. |
| `S.line(l, base, amp)` `S.flatten(t, cx, hw)` | A wavy ground line, and a flat spot in it for a building. |
| `S.trees(l, t, { keep, gap, h })` | Spruces along a ground line, avoiding keep-out zones. |
| `S.water(l, y0, y1, frozen)` | Open or frozen water; returns the open pixels for a reflection overlay. |
| `S.house` `S.chapel` `S.lamp` `S.lighthouse` `S.barn` `S.silo` `S.tent` `S.campfire` `S.deer` `S.fence` | Buildings and props. Each returns its `lights`, `smoke`, `flames` and `beam`; combine them with `S.merge(...)`. |

Return those from `build` as `lights`, `smoke` and `beam`. Windows (`S.GLASS`) and tents (`S.CANVAS`) glow after dark, and flames (`S.FLAME`) glow all the time. Lights cast warm light on the snow, fires flicker, and chimneys smoke into the wind. Flames animate as an overlay with `color: S.flame`. See `src/scenes/cabin.js` for a short example.

### The toolkit `S`

| | |
|---|---|
| `S.layer(f, haze)` | A new layer. `f` is parallax: 0 is fixed, 1 moves with the camera. It has `w` (width, wider than the screen so it can pan) and `cx` (its centre). |
| `S.put(l, x, y, mat, level)` | Sets one pixel. Use `S.lit(nx, ny, nz)` as the level for directional light. |
| `S.has(l, x, y)` | Whether a pixel is filled. |
| `S.range(l, opts)` | A mountain range with snow on the gentle faces. Returns the ridge heights. |
| `S.ground(l, top, ex, scale)` | Snow ground below a height per column (`top` is a `Float32Array` of `l.w`). |
| `S.spruce(l, x, baseY, h, { snow })` | A spruce. Big ones get drooping tiers and clumped snow. |
| `S.birch(l, x, baseY, h, { r })` | A birch with lenticels and twigs. |
| `S.boulder(l, x, y, rw, rh, ex, mat, snowCap)` | A boulder with a snow cap. |
| `S.grass(l, x, y)` | A tuft of dry grass. |
| `S.R()` | The seeded random number generator. Use it for everything random, so a seed always gives the same scene. |
| `S.fbm(x, y, octaves)` `S.vn` `S.rdg` `S.hash2` | Noise. |
| `S.reflect(K, x, y, t)` | The colour of rippling water at `x, y`, for an overlay below `reflection.y0`. |
| `S.colorOf(mat, level, haze)` `S.snap(rgb)` `S.tone` `S.mixc` `S.haze()` | Colours, for `keyColors`. |

### Scenes that draw their own art

A scene can also own its colours and moving parts instead of the lit materials: `S.indexedLayer(f)`, `art: { colors, sky, paint }`, `reflection.draw`, a `category` and `weather` of its own. Moonveil Falls uses all of them; see [docs/moonveil.md](docs/moonveil.md#what-the-engine-gained). To review a scene's artwork across lights and weathers, render studies with `python tools/preview.py <scene> ...` (Python, Playwright, Pillow).

`src/inkkit.js` gives such scenes a shared start as `S.ink`: a common set of inks with day, sunset and night ramps (`S.ink.colors(extra)` adds a scene's own), helpers that draw on whole art pixels (`span`, `box`, `range` for mountain ranges, `fir`, `spruce`, `birch`, `boulder`, `cairn`), and `mirror` with `mask` for open water that reflects the live frame, sharp when Sharp reflections is on and in art pixels when it is off. Shrine Pass, Ice Gorge Falls and Mirror Lake are built on it.

### True palette for embedders

Pass `strict: true` to `PixelScenes.setup` before building light keys to use the same shading as the page. Draw at scale 1 into a canvas made with `getContext('2d', { willReadFrequently: true })`, call `PixelScenes.snapFrame(ctx)` and then scale it up with smoothing off. The final pass is required: small palettes use intermediate greys while painting. `PixelScenes.palette()` still returns the selected output colours.

`snapFrame(ctx)` works on an ordinary frame too, without changing how the scene is lit. Use `snapFrame(ctx, destinationCtx)` to write directly to a separate canvas at the same size. See `index.html` for the in-place version.

### Overlays: water and other moving pixels

An overlay lists pixels as `[x, y, kind, x, y, kind, ...]` on one layer. Its `color(kind, x, y, t, K)` function returns a palette index every frame, where `t` is the time in seconds and `K` is the current light key. Add `hd: true` to a reflection overlay so the Sharp reflections switch can draw it at screen resolution. The waterfall in `src/scenes/falls.js` scrolls noise down the channel. Every scene with open water uses `S.reflect`.

Snow falls on the last three layers. Fog thickens toward the back by each layer's `fog` weight.

## Palettes

![Moonveil Falls in Blk Aqu4 with True palette only: exactly 4 colours](docs/true-palette-moonveil-blkaqu4.png)

Blk Aqu4, Hollow, Kirokaze Gameboy, Moonlight GB and Rustic GB (4 colours each, picked for how Moonveil Falls looks in them), SLSO8, Lospec500, Apollo, Resurrect 64, Endesga 64, AAP-64, Famicube, Journey, Rewild 64, Jehkoba64, AAP Splendor 128, SLYNYRD 128 and Duel 256, all from [lospec.com/palette-list](https://lospec.com/palette-list). The palettes belong to their authors; see each palette's Lospec page for credit.

To add one, save `https://lospec.com/palette-list/<slug>.hex` into `tools/palettes-raw/`, add it to the list in `tools/build-palettes.mjs`, and run:

```sh
node tools/build-palettes.mjs
```

## Files

```
index.html               the viewer: controls, scene links, 4K export
src/palettes.js          generated palette list
src/engine.js            colour, light, layers, brushes, day cycle, weather, sky, rendering
src/scenes/falls.js      Frozen Falls
src/scenes/lake.js       Frozen Lake
src/kit.js               buildings, props and shared scenery
src/scenes/cabin.js, village.js, lighthouse.js, farm.js, camp.js, wild.js
tools/new-scene.mjs      scaffolds a scene
tools/build-palettes.mjs rebuilds src/palettes.js
src/scenes/moonveil.js   Moonveil Falls (Quiet places), drawn with indexed art; see docs/moonveil.md
src/inkkit.js            shared inks and helpers for painted scenes (S.ink)
src/scenes/shrine.js, gorge.js, mirrorlake.js   painted scenes built on it
tools/preview.py         renders still studies and animated previews of a scene, headless
```

Scale is always a whole number, so pixels stay square. On a 4K screen each art pixel is 6×6.

## Licence

The code is under the MIT licence; see [LICENSE](LICENSE). The palettes are credited to their authors on Lospec.
