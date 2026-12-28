# New tablet graph on the Setup tab

## Why

The tablet card's drawing is a plain box with the area inside. It has no scale and no "real tablet" feel, and the centre is hidden in a popover. osuconfigs.com draws tablets much better (dot grid, corner marks, sizes on the drawing, a live pointer readout). This brings the parts of that which fit our simpler look. Mockup B3 was picked (2026-12-28).

## What it looks like

```
152 × 95 mm                          ← tablet's full size, text color, "mm" muted
┌──────────────────────────────────┐ ← tablet: layer-1, 2px edge layer-4, radius 2px
│┌                                ┐│ ← corner brackets, text-muted, 6px in, 10px long
│ · · · · · · · · · · · · · · · ·  │ ← dot grid, layer-5, one dot per cm
│ · · ┌70 × 39.38 mm──┐ · · · · ·  │ ← area: accent 2px stroke, accent 16% fill, radius 1px
│ · · │       +       │ · · · · ·  │   label in accent, 6px from the area's top-left corner
│ · · └───────────────┘ · · · · ·  │ ← small + at the area's centre
│└                                ┘│
└──────────────────────────────────┘
```

- Drawn to scale in millimetres, filling the slot it gets (as today: tall beside mouse and monitor, a row of its own when full width; `max-md:h-50` stays).
- Dots every 1 cm, or every 2 cm when 1 cm is less than 14 px on screen (big tablets). The grid is centred: one dot sits exactly at the tablet's centre and the rest repeat from there, so the margins match on opposite sides.
- The area keeps its rotation, drawn the way OpenTabletDriver draws it: rotated about its own centre, position unchanged. Like OTD, a small 4 × 4 px accent square sits 1px inside the area's top-left corner and turns with it (only when rotation isn't 0), so 180° shows up as the square in the bottom-right. The label stays upright, at the top of the rotated area.
- An area too small to hold its label (under 96 × 30 px) gets the label just below it, or just above it when there's no room below, or over its middle when neither side has room. A turned area is judged by the size it shows: past 45°, width and height swap.
- Sharp corners throughout (2px tablet, 1px area). They hated the round tablet body.

## Hover (pointer devices only)

- The tablet's edge and corner brackets turn the player-color ring: 2px, color only, `150ms ease`. The edge is 2px at rest too, so nothing shifts.
- A crosshair (two 1px `text-muted` lines at 50% opacity, across the tablet) follows the pointer, with its position: `42.0, 15.0 mm`. It sits 8px from the pointer, flips left when it would pass the tablet's right edge (by its measured width) and below the pointer near the top.
- The readout follows the pointer with no animation. It updates once per frame at most.
- No rulers, not even on hover.
- No ring when the area is the whole tablet (within 0.5 mm): the crosshair still shows.
- No crosshair and no ring when the tablet's full size isn't set (there's nothing to measure from).
- Touch never triggers it (the code checks `pointerType`): phones get the drawing and labels, no crosshair.
- This replaces today's popover with the centre sentence.

## Tiles above the drawing

The **Area** tile goes away: the label on the drawing shows it. The tiles become:

| Tile        | Shows                                                                                                                     | When                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Rotation    | `25°`                                                                                                                     | Rotation set and not 0 (as today)                                        |
| Tablet used | `19.1%` (area ÷ full size), or "Past the edge"                                                                            | Full size set                                                            |
| Speed       | `27.4 px/mm`, caption "Pixels per mm"; when across and down differ: `33.1 · 23.9`, caption "Pixels per mm, across · down" | Monitor resolution set                                                   |
| Shape       | `1.78 : 1`, caption "Same as the screen" or "Screen is 1.60 : 1"                                                          | Monitor resolution set, full-width slot only (the tall slot has no room) |

In the tall slot, Speed is a line under the drawing beside the filters, not a tile, and its caption is the line's `title`. With nothing to show, there's no tile row.

Speed and Shape call the area a match for the screen within the same 1%.

Speed uses the monitor card's resolution (screen px ÷ area mm). Numbers keep dots in both languages, like the rest of the site.

## Handedness flip (tablet editor)

OTD keeps rotation and handedness apart: its "Flip > Handedness" adds 180° to the rotation and mirrors the area's position (centre X = tablet width − X, Y = tablet height − Y). Settings imported from OTD already carry that. The tablet editor gets the same action: a quiet "Flip for left hand" button beside the Rotation field (pt "Inverter pra canhoto"). The mirrored centre is kept on the tablet, so it can always be saved. A missing centre stays centred; without the tablet's full size, only the rotation changes.

## Edge cases

- **Area bigger than the tablet:** the area turns `warning`, the part past the tablet edge gets diagonal stripes, and "Area goes past the tablet's edge" shows in `warning` beside the full size. The drawing scales so both fit. An area that fits but is placed past an edge is still pulled inside, as today (`tabletGraph`). "Bigger" goes by the size the area shows once turned, with width and height swapped past 45°. A slightly tilted area whose corners poke out isn't flagged; the drawing shrinks so the corners stay in view.
- **No full size:** the area alone fills the slot, unrotated, with "Full tablet size not set" (existing string) where the full size would go.
- **No area:** the "–" placeholder, as today.
- At page hues near 90 the warning yellow equals the accent; the stripes and the text still mark it, so color isn't the only signal.

## Colors

All tokens, so player themes follow. Measured at hues 25–350, every text pair passes 4.5:1 (area label on its fill 5.4–6.2, full size 10.7, "mm" 5.9, readout 12.6, warning 6.0). The resting edge (`layer-4` on `layer-2`, 1.6:1) is below 3:1, which is fine because the corner brackets and the tablet's fill already show where it ends.

The player-color ring gets one shared token in `packages/ui/src/theme.css`: `--player-ring: oklch(70% 0.12 var(--player-hue, var(--hue)))`, with a Tailwind color so `ring-player-ring` and `stroke-player-ring` work. The home page's two literal `oklch(70%_0.12_var(--player-hue))` classes switch to it. On a profile it follows the page hue.

## Copy

| Key (new unless noted)                 | English                          | Portuguese                           |
| -------------------------------------- | -------------------------------- | ------------------------------------ |
| Tablet used                            | Tablet used                      | Uso do tablet                        |
| Past the edge                          | Past the edge                    | Passa da borda                       |
| Speed                                  | Speed                            | Velocidade                           |
| Speed caption                          | Pixels per mm                    | Pixels por mm                        |
| Speed caption, split                   | Pixels per mm, across · down     | Pixels por mm, horizontal · vertical |
| Shape                                  | Shape                            | Formato                              |
| Same as the screen                     | Same as the screen               | Igual à tela                         |
| Screen is {ratio}                      | Screen is {ratio}                | A tela é {ratio}                     |
| Oversize warning                       | Area goes past the tablet's edge | A área passa da borda do tablet      |
| `public.setup.no_full_size` (existing) | Full tablet size not set         | Tamanho total do tablet não definido |

The drawing's accessible name joins `public.setup.area_label` with the centre sentence `centreCaption` builds today, so screen readers keep what the popover used to say.

## How it's built

- `tablet-diagram.svelte` keeps its props and its "fills the slot, never decides the height" rule.
- The drawing (tablet, dots, brackets, area) is one static SVG in millimetre units. The labels are HTML positioned over it, so they use the site's text styles (`text-caption`), follow the reader's font size. The area label can't be selected with a mouse, because the hover layer covers the tablet. All labels `nowrap`, tabular numbers, a non-breaking space before "mm".
- The crosshair lines and the readout are HTML too, moved only with `transform`, so hovering never repaints the SVG (see Performance).
- The math has tests. `src/lib/setup/tablet-graph.ts` has the drawing's geometry (area box, overflow, label, dots, readout). `setup.ts` has "tablet used", speed, shape vs screen and the handedness flip. `tablet-tiles.ts` turns those into tile text, shared by the profile and the dashboard's preview.
- No new dependencies.

## Performance

Measured in the mockup (2026-12-28, 165 Hz screen, one frame = 6.06 ms):

- Drawing one graph: 1.2 ms of script, 1.4 ms with layout. 22 SVG nodes plus a few labels, one graph per page. Today's is 3 divs and a popover, so the difference is under a millisecond.
- Pointer handler: 0.14 ms per move (0.2 ms with layout).
- Frames while the crosshair moves across a 733 × 256 px graph: drawn inside the SVG, frames run 6.1–7.7 ms on average with spikes of 12–25 ms (the whole SVG and its dots repaint on every move). As HTML moved with `transform`: a steady 6.1 ms, worst 6.2 ms. Hence the HTML crosshair.
- The ring fades in with a 150 ms stroke-color change, which repaints the SVG for those frames only.

After building, check the same on the real Setup tab (render time, a hover trace) and report the numbers before and after.

## Not in this

- The other osuconfigs ideas (mouse eDPI, compare, BR stats, area export, "try this area") stay parked.
- Mini area on player cards: mockups only, not on the list.
- In the tablet editor only the handedness button, the filter rows' header and the linked device's name change.
