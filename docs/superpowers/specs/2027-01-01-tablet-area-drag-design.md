# Drag the tablet area in the editor

## Why

People try to drag the area on the drawing in the tablet editor, because that's how OpenTabletDriver (OTD) works, and nothing happens. It should move and resize there, with the numbers following. Dragging also makes accidents easy, so undo comes with it.

## What it looks like

```
Area                                      [undo] [redo]
┌───────────────────────────┐   Size
│ 152 × 95 mm               │   [ 70    mm] × [ 39.38 mm]
│ ┌───────────────────────┐ │
│ │   ▫───────────────▫   │ │   Keep proportions   ( o)
│ │   │70 × 39.38 mm  │   │ │
│ │   │  · 1.78 : 1   │   │ │   Centre
│ │   │       +       │   │ │   [ 76    mm] , [ 47.5  mm]
│ │   ▫───────────────▫   │ │
│ └───────────────────────┘ │   Rotation
└───────────────────────────┘   [ 0      °] [Flip for left hand]
```

On phones the fields go under the drawing, as today.

- **Aspect ratio:** on the drawing, on the same line as the area's size: `70 × 39.38 mm · 1.78 : 1`. That's where you look while dragging, and OTD draws it inside the area too. It uses the format of the Shape tile. When the line doesn't fit inside the area it goes below it, as the size label already does. A tilted area always gets it below, or its slanted edges would cross it. Only in the editor: the public page has the Shape tile.
- **The drawing is bigger** when the fields sit under it: 4:3, up to 288 px tall (it was 160 px). At the old size one pixel was almost a millimetre.
- **Keep proportions:** a switch directly under Size, because that's what it changes. Off every time the editor opens, and never saved.
- **Corner handles:** 8 px squares in the accent color, centred on the corners. The pressable part is 24 px with a mouse and 44 px on touch, and grows outwards so a small area can still be grabbed in the middle.
- **Undo and redo:** two small icon buttons at the end of the "Area" title row, disabled when there's nothing to undo or redo.

## How it behaves

### Moving and resizing

- Dragging inside the area moves it. Dragging a corner resizes it, and the opposite corner stays still.
- The area follows the pointer exactly, with no easing and nothing after release. A press only becomes a drag after 3 px, so a click changes nothing.
- Position and size go in 0.1 mm steps. With proportions kept, the width goes in 0.1 mm steps and the height follows, rounded to 0.01 mm, so 16:9 stays 16:9.
- It stops at the tablet's edge, using the same rule as the drawing (past 45° of rotation, width and height swap). It slides along an edge instead of sticking to it. The smallest size by dragging is 5 mm a side; typing can go lower.
- An area typed bigger than the tablet keeps today's warning. It can be dragged smaller, never bigger.
- A rotated area moves with the pointer and resizes along its own sides. The corner marker that shows the rotation moves inwards to clear the handle.
- A missing centre counts as centred. It gets written on the first real move, not on a click.
- The drawing's scale is frozen during a drag, so nothing shifts under the pointer. The crosshair hides during it.
- Esc during a drag puts the area back and leaves no undo step. So does the browser cancelling the gesture.

### Keeping proportions

- Holding Shift while dragging a corner keeps them, whatever the switch says.
- With the switch on, typing a width updates the height and the other way around. Emptying a field changes nothing else.
- The ratio is the one the area had when the switch was turned on. An import, undo, redo or Reset takes the new area's ratio.

### Keyboard

- The area can be focused. Arrow keys move it 0.1 mm, or 1 mm with Shift, in the direction of the arrow on screen.
- Handles aren't tab stops: the Size fields already resize from the keyboard.
- Screen readers hear the area's name with its size and centre, and the new position after a move.

### Touch

- Tap the area to select it, then drag it or its corners. Until then, touching it scrolls the page. Tapping anywhere else deselects it.
- A line under the drawing says "Tap the area to move or resize it". Its space stays reserved, so selecting shifts nothing. It only shows on touch.

### Undo

- Covers the whole tablet card: area, rotation, flip, tablet size, model, filters and OTD import. The "main input" switch is shared with the mouse card, so it's left out.
- One step per drag, per field you typed in, per run of arrow presses, and per button. Up to 100 steps.
- Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo (Cmd on macOS).
- The keys work with focus in the tablet card or nowhere in particular. Typing in any other field keeps the browser's own undo.
- Reset is a step too, so it can be undone.
- Undoing back to the saved values hides the save bar.
- The history lives in memory, until you save or leave the page. Fresh data arriving on an untouched card starts it over.

### When there's no dragging

- No area yet, or no full tablet size: the drawing stays as it is today. Typing still works, and so does undo.
- The public page and the dashboard's preview stay view only.

## Copy

| Where                    | English                                     | Portuguese                               |
| ------------------------ | ------------------------------------------- | ---------------------------------------- |
| Switch                   | Keep proportions                            | Manter proporções                        |
| Touch hint               | Tap the area to move or resize it           | Toque na área pra mover ou redimensionar |
| Undo button              | Undo                                        | Desfazer                                 |
| Redo button              | Redo                                        | Refazer                                  |
| Area, for screen readers | Active area. Use the arrow keys to move it. | Área ativa. Use as setas pra mover.      |

## Approaches

1. **A layer of its own over the drawing (chosen).** The editor passes it into `TabletDiagram`, which only gives it the scale and origin. The math is a plain module with its own tests. The public drawing stays simple.
2. **Dragging inside `TabletDiagram`, behind a prop.** Fewer files, but the drawing is already 320 lines and the public page would carry editing code inside it.
3. **A library (Moveable, interact.js).** They handle dragging, but not millimetres, the tablet's edge rule or our undo, so most of the work would stay. It's also more JavaScript.

## How it's built

- `src/lib/setup/area-drag.ts`: plain functions from a starting area and a distance in mm to a new area. Move, resize, limits, rounding and ratio. Reuses the geometry in `tablet-graph.ts`.
- `components/area-handles.svelte`: pointer, touch and keyboard, calling those functions.
- `TabletDiagram` takes an optional snippet for the layer and an optional ratio in its label.
- Undo reuses `src/lib/theme/history.ts`. A small `.svelte.ts` helper connects it to the card's draft.
- No Convex, schema or API change.

## References

- OTD 0.6.x, read in source: dragging moves the area, the ratio is drawn inside it, and ratio locking is in the right-click menu. It has no corner handles.
- react-image-crop, read in source: arrow keys nudge, Shift nudges further, handles are focusable. It blocks scrolling over the box on touch, which is what tap-to-select avoids here.
- Cropper.js, documented: Shift keeps the ratio while resizing.

## Not included

- Snapping or align buttons, a rotation handle, and side handles.
- Undo on the other setup cards.
- Drawing a new area from nothing.

## Testing

- Unit: move and resize from each corner, at 0°, 25°, 90° and 180°; the edges; the smallest size; an oversized area; kept proportions; rounding.
- Unit: undo grouping, Reset as a step, fresh data, and back to saved meaning not dirty.
- Browser: drag, Esc, arrow keys, Ctrl+Z inside and outside the card, tap to select with a touch pointer.
- By hand at 1280, 375 and 320 px, in both languages.
- Measured before and after: frame time during a drag (target: no frame over 16.7 ms on this PC) and the profile page's JavaScript (target: under 3 KB more, gzipped).

Results (2027-01-01): 16.7 ms median and 16.8 ms at worst over a 5-second drag, in headless Chromium. The profile page's file went from 43.6 to 47.5 KB gzipped, so 3.9 KB more, 0.9 KB over the target.
