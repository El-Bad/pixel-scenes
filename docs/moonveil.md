# How Moonveil Falls was made

Moonveil Falls is a calmer companion to Frozen Falls: a waterfall spilling into a still alpine lake, a lit cabin on the far shore, northern lights after dark and diamond dust in the cold air. It lives in its own category, **Quiet places**.

![Moonveil Falls under the northern lights](moonveil-aurora.png)

| | |
|---|---|
| ![Midday](moonveil-midday.png) | ![Dusk in valley mist, Starlight](moonveil-dusk-mist.png) |

An animated preview: [moonveil-falls.webp](moonveil-falls.webp) (diamond dust at 2:15 AM).

The scene was designed and drawn by an AI coding agent (GitHub Copilot), working from a review of this repository's scenes and engine, directed and reviewed by a person. This page records the process and the rules it followed, so the next scene can reuse them.

## The process

1. **Read the existing scenes first.** Frozen Falls packs a lot of fine texture into its cliffs and leaves little room for the water. The new scene opens the gorge onto a broad lake, so the reflection becomes the subject.
2. **Research pixel art practice** before drawing (sources below), and turn it into a checklist.
3. **Render studies, not just one frame.** Every change was checked across several lights and weathers at once with `tools/preview.py`: moonlit night with diamond dust, midday snowfall, sunset in mist, a snowstorm, dawn, and in other palettes (AAP Splendor 128), at 1× and at 3× for the reflections.
4. **Critique each study against the checklist**, fix, render again. Early renders showed blocky cliff ledges, repetitive branches and a costly reflection pass; later ones caught a palette index that made some highlights transparent (the cabin windows) because ink 255 is a real colour in Duel 256.
5. **Measure.** The preview tool prints the frame time of each study; the reflection was reworked until a frame at 3× stayed within a few milliseconds.

## The checklist

- **Clusters over pixels.** Rock, snow and foliage are grouped into larger, readable shapes; no isolated single pixels ("orphans") or noisy speckle on the land. Texture comes from the shape of clusters, not from dithering everywhere.
- **Clean silhouettes and lines.** Edges of peaks, trees and the cabin keep consistent pixel steps; no jaggies from uneven runs.
- **Depth by layers and atmosphere.** Five parallax layers from far peaks to the framing pines. Each step back loses contrast and shifts toward the sky colour; the darkest values and the most detail are kept for the foreground.
- **Limited, hue-shifted ramps.** Each material is a short ramp from deepest shadow to highlight that shifts hue (cool shadows, warm light) instead of just going darker. Parallel ramps exist for night, day and sunset, and every light key remaps the same clusters of ink, so the drawing never changes, only its light.
- **A clear focal point and temperature contrast.** The cool, bright falls on the left balance the small warm cabin on the right; the lake reflects both.
- **Motion only where it belongs.** The land is still. Only the sky (aurora, clouds, stars), the falling water, the air (diamond dust, mist, snow) and the lake move, which keeps the scene serene.
- **Pixel-sharp land, finer water.** The landscape stays on the art pixel grid; the reflection is the one place drawn at screen resolution (with sharp reflections on), so it reads as hyper-real against the pixel art.

## Sources

- Pixel Joint forum, on clusters and clean pixel work: <https://pixeljoint.com/forum/forum_posts.asp?TID=11299>
- SLYNYRD, Pixelblog 11, landscapes: <https://www.slynyrd.com/blog/2018/11/16/pixelblog-11-landscape-pixeling>
- Lospec palettes (as for every scene here): <https://lospec.com/palette-list>

## Tools and dependencies

The scene itself is plain JavaScript like the rest; nothing new is needed to run it. Reviewing artwork uses `tools/preview.py`:

- Python 3.9+, `pip install playwright pillow`
- Microsoft Edge or Chrome installed (or `python -m playwright install chromium` and `--channel chromium`)

```sh
# still studies: name,hour,weather,seed,scale,time,cam,palette,option
python tools/preview.py moonveil "night,2.25,dust,11,2" "noon,13.3,clear,11,2" "dusk,16.8,mist,11,2,0,0,,stars" "storm,12,storm,31,3"
# an animated WebP
python tools/preview.py moonveil --webp docs/moonveil-falls.webp --at 2.25 --weather dust --scale 1 --frames 64
```

Studies go to `tools/previews/` (git-ignored) and each prints its frame time.

## What the engine gained

Moonveil Falls uses a few optional additions to the scene API, all backwards compatible (the other scenes are unchanged):

- `S.indexedLayer(f)`: a layer that stores ink numbers only. With `art` below, the scene owns its colours.
- `art: { colors(key), sky(ctx, sc, E, bodies), paint(ctx, sc, E, layer, pan, ink) }`: `colors` returns `{ sky, ink }` for a light key (the sky gradient stops and a palette index per ink); `sky` draws after the sky gradient (the aurora); `paint` draws on each layer (falls, mist, dust, lights).
- `reflection: { layer, y0, draw(ctx, sc, E, pan) }`: with `draw`, the scene renders its own water from the live frame instead of the engine's mirrored overlay.
- `category: 'Quiet places'`: the viewer lists the scene under that heading.
- `weather: { dust: { n: 'Diamond dust', cov, wind, haze, mist, snow, dust } }`: weather of the scene's own, offered only while it is shown. `E.wv.dust` eases in and out like the other weather values.
