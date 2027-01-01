# Tablet Area Drag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move and resize the tablet area by dragging it on the drawing, with undo for the whole tablet card.

**Architecture:** Plain geometry in `area-drag.ts`, a pointer/keyboard layer in `area-handles.svelte`, passed by the editor into `TabletDiagram` as a snippet. Undo watches the card's draft and records steps in the existing history.

**Tech Stack:** Svelte 5 runes, vitest (node + Chromium), `@brskins/ui`. No new package.

**Spec:** `docs/superpowers/specs/2027-01-01-tablet-area-drag-design.md`

## Global Constraints

- Moves in 0.1 mm steps; arrows 0.1 mm, 1 mm with Shift; smallest dragged side 5 mm; a press becomes a drag after 3 px.
- Kept proportions: width in 0.1 mm steps, height rounded to 0.01 mm.
- Handles are 8 px squares; pressable 24 px, 44 px on touch, growing outwards.
- No motion: the area is under the pointer, and nothing plays after release.
- The public page and the dashboard preview stay view only.
- Copy in `dict/{en,pt}/profile.ts`, each English line with a `note`.
- Commits `type(scope): summary`, no `Co-Authored-By`, never `--no-verify`, never push.
- `src/lib/theme/history.ts` stays where it is: another branch is changing its importer.

## Review Focus

- Reset right after typing in a field: its own step, so Ctrl+Z brings the edit back (Task 2).
- Fresh data on an untouched card: undo never brings back the older data (Task 2).
- Resizing a rotated area at the tablet's edge: the opposite corner doesn't move (Task 1).
- A pen hovering before it touches: drags at once, without the browser scrolling instead (Task 3).
- Ctrl+Z while typing in another card: that field's own undo (Task 4).

---

### Task 1: The geometry

**Files:** create `src/lib/setup/area-drag.ts` and `area-drag.test.ts`; export `sizeToNearestQuarterTurn` from `tablet-graph.ts`.

**Produces:**

```ts
export type Corner = { x: -1 | 1; y: -1 | 1 };
export type AreaChange = Size & { cx: number; cy: number };
export function moveArea(start: AreaBox, by: Point, tablet: Size): AreaChange;
export function nudgeArea(start: AreaBox, by: Point, tablet: Size): AreaChange;
/** `ratio` keeps width / height; null resizes freely. */
export function resizeArea(
	start: AreaBox,
	corner: Corner,
	by: Point,
	tablet: Size,
	ratio: number | null
): AreaChange;
export function heightForWidth(width: number, ratio: number): number; // 0.01 mm
export function widthForHeight(height: number, ratio: number): number; // 0.01 mm
export function resizeCursor(
	corner: Corner,
	rotation: number
): "ew-resize" | "nwse-resize" | "ns-resize" | "nesw-resize";
```

Every call works from the area at the start of the drag, so rounding never adds up. An edge may not go past the tablet, or past where it already was for an oversized area.

- [ ] Write the tests: move and its edges, slide along an edge, 90° swaps the limits, oversized can't grow or move on that axis; resize from all corners at 0/25/90/180° leaves the opposite corner within 0.001 mm; smallest size; ratio; cursor.
- [ ] `bun run test --project server src/lib/setup/area-drag.test.ts` fails, implement, passes.
- [ ] Commit `feat(setup): the math for dragging a tablet area`

### Task 2: Undo for a draft

**Files:** create `src/lib/unsaved/draft-history.svelte.ts` and `draft-history.svelte.test.ts`.

**Produces:**

```ts
export function createDraftHistory<T>(options: {
	draft: () => T;
	replace: (draft: T) => void;
	isDirty: () => boolean;
	/** The loaded data; when it changes under an untouched draft, the history starts over. */
	loaded: () => unknown;
	/** After undo, redo or a fresh start put other values in. */
	onreplaced?: () => void;
}): {
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	undo(): void;
	redo(): void;
	/** Closes the current step: the next change starts a new one. */
	settle(): void;
	/** Records nothing until `release`, which makes what changed one step. */
	hold(): void;
	release(): void;
};
```

- [ ] Write the tests: edits until `settle` are one step; hold/release is one step, and none if the draft ended as it began; reset after typing can be undone; fresh data starts over when untouched and is kept as steps when dirty; undo back to saved isn't dirty; redo.
- [ ] `bun run test --project client src/lib/unsaved/draft-history` fails, implement, passes.
- [ ] Commit `feat(unsaved): undo history for a draft`

### Task 3: The layer on the drawing

**Files:** create `components/area-handles.svelte` and its test; modify `tablet-diagram.svelte`, `tablet-graph.ts` (`areaLabelSpot` takes the label's width), dictionaries.

**Produces:**

```ts
// tablet-diagram.svelte: two optional props
layer?: Snippet<[{ area: AreaBox; tablet: Size; scale: number; holdScale: (on: boolean) => void }]>;
showRatio?: boolean;
// area-handles.svelte
{ area, tablet, scale, ratio: number | null, name: string, position: string,
  selected = $bindable(false), onstart(), onchange(change: AreaChange), onend(cancelled: boolean), onnudge(change: AreaChange) }
```

The crosshair's box becomes a wrapper: the crosshair (still `aria-hidden`) and the layer are siblings inside it, so the focusable area isn't hidden from screen readers.

- [ ] Write browser tests: a 2 px press changes nothing; a drag reports mm; Esc and `pointercancel` end as cancelled; arrows nudge; touch needs a tap first; the existing diagram tests still pass.
- [ ] Implement, run `bun run test --project client "components/area-handles" "components/tablet-diagram"`.
- [ ] Commit `feat(setup): drag handles on the tablet drawing`

### Task 4: The editor

**Files:** modify `components/tablet-editor.svelte`, dictionaries; create `tablet-editor.svelte.test.ts`.

- [ ] Write browser tests: dragging updates the fields and Ctrl+Z restores them; Ctrl+Z in an input outside the card is left alone; keep proportions updates the other side while typing; Reset then Ctrl+Z.
- [ ] Implement: the layer, undo and redo buttons, the switch under Size, the touch hint, Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y.
- [ ] Commit `feat(setup): move and resize the tablet area by dragging`

### Task 5: Check it for real

- [ ] Browser at 1280, 375 and 320 px, English and Portuguese, mouse and touch; worst cases (tiny, full, oversized, 25° and 180° areas, long Portuguese labels).
- [ ] Measure frame time during a drag and the JavaScript added, against `main`.
- [ ] Whole suite, `bun check`, `bun lint`, then read the full diff.
