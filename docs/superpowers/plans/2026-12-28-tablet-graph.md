# New Tablet Graph Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Setup tab's plain tablet box with a to-scale drawing (dot grid, corner brackets, sizes on the drawing, hover ring and crosshair readout), and swap the Area tile for Tablet used / Speed / Shape.

**Architecture:** All the math lives in plain functions in `src/lib/setup/setup.ts` with colocated tests. `tablet-diagram.svelte` draws a static SVG in millimetre units and puts the labels, crosshair and readout over it as HTML, the crosshair moved only with `transform`. One shared `player-ring` color goes in the UI package.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind 4, Vitest (server project for `.ts`, Playwright client project for `.svelte.test.ts`), bun.

**Spec:** `docs/superpowers/specs/2026-12-28-tablet-graph-design.md`

## Global Constraints

- Corners: tablet radius 2px, area radius 1px. No other rounding inside the drawing.
- Tablet edge always 2px: `layer-4` at rest, `player-ring` on hover, color only, `150ms ease`.
- Hover effects only under `@media (hover: hover)` (Tailwind 4 `hover:` already does this; plain CSS must wrap it).
- No rulers anywhere.
- Dots every 10 mm, or 20 mm when 10 mm is under 14 px on screen. Dot color `layer-5`.
- Corner brackets `text-muted`, 6px in from the tablet edge, 10px long, 1.5px stroke.
- Area: `accent-color` 2px stroke, `accent-color` at 16% fill. Area label `accent-color`, 6px from the area's left and 6px from its top to the cap height.
- Full size label above the drawing, `text` color, "mm" in `text-muted`.
- Readout: 8px from the pointer, flips left past the tablet's right edge, below the pointer near the top. No animation.
- Labels: `text-caption`, `nowrap`, `tabular-nums`, non-breaking space before "mm". Numbers keep dots in both languages.
- Every color is a token (player themes must follow). No new dependencies.
- Never `--no-verify`; the pre-commit hook runs fmt, lint, check.

## Review Focus

- Area with no centre set: drawn centred (as today). → Task 1 test `centres an area with no centre`.
- Area placed past an edge but smaller than the tablet: pulled inside, no warning. → Task 1 test `keeps an off-edge area inside the tablet`.
- Monitor card missing or without resolution: no Speed or Shape tile, no crash. → Task 1 tests `pixelsPerMm` / `shapeVsScreen` return null; Task 5 test.
- Zero or negative numbers typed in a field (e.g. `area_w: 0`): treated as missing, not divided by. → Task 1 test `treats zero sizes as missing`.
- Theme with a custom hue: the ring and the area follow the page hue. → Task 2 check in the browser at two hues.

---

### Task 1: Graph math

**Files:**

- Modify: `src/lib/setup/setup.ts`
- Test: `src/lib/setup/setup.test.ts`

**Interfaces:**

- Produces (all exported from `$lib/setup/setup`):
  ```ts
  type Tablet = NonNullable<Setup["tablet"]>;
  type Monitor = Setup["monitor"];
  type TabletGraph =
  	| {
  			kind: "full";
  			tablet: { w: number; h: number };
  			area: AreaBox;
  			bounds: { w: number; h: number };
  			over: boolean;
  			fullArea: boolean;
  	  }
  	| { kind: "area-only"; area: AreaBox; bounds: { w: number; h: number } }
  	| { kind: "none" };
  type AreaBox = {
  	x: number;
  	y: number;
  	w: number;
  	h: number;
  	cx: number;
  	cy: number;
  	rotation: number;
  }; // mm, x/y = top-left
  function tabletGraph(tablet: Tablet | undefined): TabletGraph;
  function tabletUsedPercent(tablet: Tablet | undefined): number | null; // area ÷ full × 100
  function pixelsPerMm(
  	tablet: Tablet | undefined,
  	monitor: Monitor
  ): { across: number; down: number; same: boolean } | null;
  function shapeVsScreen(
  	tablet: Tablet | undefined,
  	monitor: Monitor
  ): { area: number; screen: number; same: boolean } | null;
  function dotStep(pxPerMm: number): 10 | 20;
  function areaLabelFits(areaPx: { w: number; h: number }): boolean; // ≥ 96 × 30 px
  function readoutPlacement(
  	pointer: { x: number; y: number },
  	label: { w: number; h: number },
  	box: { w: number }
  ): { x: number; y: number; alignEnd: boolean }; // px, relative to the tablet's top-left
  ```
- Leaves `tabletDiagram` and `diagramRatio` in place (today's diagram still imports them); Task 4 deletes them and their tests. `centreCaption` stays.

- [ ] **Step 1: Write the failing tests** in `setup.test.ts`, beside the `tabletDiagram` block:

```ts
describe("tabletGraph", () => {
	const t = { area_w: 70, area_h: 39.38, full_w: 152, full_h: 95 };
	it("draws the area alone when the full size is missing, and nothing without an area", () => {
		expect(tabletGraph({ area_w: 70, area_h: 39.38 }).kind).toBe("area-only");
		expect(tabletGraph({ full_w: 152, full_h: 95 }).kind).toBe("none");
		expect(tabletGraph(undefined).kind).toBe("none");
	});
	it("treats zero sizes as missing", () => {
		expect(tabletGraph({ ...t, area_w: 0 }).kind).toBe("none");
		expect(tabletGraph({ ...t, full_w: 0 }).kind).toBe("area-only");
	});
	it("centres an area with no centre", () => {
		const g = tabletGraph(t);
		expect(g.kind === "full" && [g.area.cx, g.area.cy]).toEqual([76, 47.5]);
	});
	it("keeps an off-edge area inside the tablet", () => {
		const g = tabletGraph({
			area_w: 80,
			area_h: 50,
			full_w: 160,
			full_h: 100,
			center_x: 140,
			center_y: 90
		});
		expect(g.kind === "full" && [g.area.x, g.area.y, g.over]).toEqual([80, 50, false]);
	});
	it("flags an area bigger than the tablet and fits both in the bounds", () => {
		const g = tabletGraph({ ...t, area_w: 170, area_h: 95.63 });
		expect(g.kind === "full" && [g.over, g.bounds.w, g.bounds.h]).toEqual([true, 170, 95.63]);
	});
	it("knows a full area within half a millimetre", () => {
		const g = tabletGraph({ ...t, area_w: 151.6, area_h: 95 });
		expect(g.kind === "full" && g.fullArea).toBe(true);
	});
});

describe("tablet numbers", () => {
	const t = { area_w: 70, area_h: 39.38, full_w: 152, full_h: 95 };
	const screen = { res_w: 1920, res_h: 1080 };
	it("gives the share of the tablet used", () => {
		expect(tabletUsedPercent(t)).toBeCloseTo(19.09, 2);
		expect(tabletUsedPercent({ area_w: 70, area_h: 39.38 })).toBeNull();
	});
	it("gives pixels per mm, one number when across and down match", () => {
		expect(pixelsPerMm(t, screen)).toMatchObject({ same: true });
		expect(pixelsPerMm(t, screen)!.across).toBeCloseTo(27.43, 2);
		expect(pixelsPerMm({ area_w: 58, area_h: 45.24 }, screen)).toMatchObject({ same: false });
		expect(pixelsPerMm(t, undefined)).toBeNull();
		expect(pixelsPerMm(t, { res_w: 1920 })).toBeNull();
	});
	it("compares the area's shape with the screen's", () => {
		expect(shapeVsScreen(t, screen)!.same).toBe(true);
		expect(shapeVsScreen({ area_w: 58, area_h: 45.24 }, screen)).toMatchObject({ same: false });
		expect(shapeVsScreen(t, undefined)).toBeNull();
	});
	it("spaces dots 2 cm apart when 1 cm would crowd", () => {
		expect(dotStep(1.4)).toBe(10);
		expect(dotStep(1.39)).toBe(20);
	});
	it("fits the area label only in an area of at least 96 × 30 px", () => {
		expect(areaLabelFits({ w: 96, h: 30 })).toBe(true);
		expect(areaLabelFits({ w: 95, h: 40 })).toBe(false);
	});
	it("flips the readout before it leaves the tablet", () => {
		expect(readoutPlacement({ x: 10, y: 100 }, { w: 80, h: 16 }, { w: 300 })).toMatchObject({
			alignEnd: false,
			x: 18
		});
		expect(readoutPlacement({ x: 250, y: 100 }, { w: 80, h: 16 }, { w: 300 })).toMatchObject({
			alignEnd: true,
			x: 242
		});
		expect(readoutPlacement({ x: 10, y: 5 }, { w: 80, h: 16 }, { w: 300 }).y).toBeGreaterThan(5);
	});
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `bunx vitest run src/lib/setup/setup.test.ts`
Expected: FAIL, the new functions are not exported.

- [ ] **Step 3: Implement the functions in `setup.ts`** with the signatures above. Positions clamp like today's `tabletDiagram` (area inside the tablet when it fits; centred on the given centre when it's bigger). `same` means within 0.02 for the shape ratio and within 0.05 px/mm for speed. Readout: `x = pointer.x + 8` (or `- 8` with `alignEnd` when `pointer.x + 8 + label.w > box.w`), `y = pointer.y - 8 - label.h` (or `pointer.y + 8` when that would be above 0)..

- [ ] **Step 4: Run them and see them pass**

Run: `bunx vitest run src/lib/setup/setup.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/setup/setup.ts src/lib/setup/setup.test.ts
git commit -m "feat(setup): tablet graph geometry, usage, speed and shape math"
```

---

### Task 2: Shared player-ring color

**Files:**

- Modify: `packages/ui/src/theme.css`
- Modify: `src/routes/(public)/+page.svelte` (lines 99 and 152)

**Interfaces:**

- Produces: Tailwind color `player-ring` (`ring-player-ring`, `stroke-player-ring`, `border-player-ring`).

- [ ] **Step 1: Add to the `@theme inline` block in `theme.css`:**
      `--color-player-ring: oklch(70% 0.12 var(--player-hue, var(--hue)));`
      It must sit in `@theme inline` as the full expression, not as `var(--player-ring)` defined on `:root`: a variable set on `:root` resolves `--player-hue` there once, and the home page's per-card `--player-hue` would stop working.

- [ ] **Step 2: Replace `hover:ring-[oklch(70%_0.12_var(--player-hue))]` with `hover:ring-player-ring`** in both places in `+page.svelte`.

- [ ] **Step 3: Check in the browser** (dev server is on `http://localhost:5173`): hover a Recently active card and a player row; each ring still takes that player's color. Then open a profile with a custom hue and confirm `stroke-player-ring` on a test element follows the page hue (or wait for Task 4's check).

- [ ] **Step 4: Run `bun lint` and `bun check`.** Expected: no new errors.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/theme.css "src/routes/(public)/+page.svelte"
git commit -m "feat(ui): shared player-ring color"
```

---

### Task 3: Copy

**Files:**

- Modify: `src/lib/i18n/dict/en/public.ts`, `src/lib/i18n/dict/pt/public.ts`

**Interfaces:**

- Produces keys: `public.setup.tablet_used`, `public.setup.past_edge`, `public.setup.speed`, `public.setup.speed_caption`, `public.setup.speed_caption_split`, `public.setup.shape`, `public.setup.shape_same`, `public.setup.shape_screen` (`{ratio}`), `public.setup.area_past_edge`.

- [ ] **Step 1: Add the keys**, English as `{ text, note }` beside `public.setup.area`, Portuguese as plain strings:

| Key                 | English                          | Portuguese                           |
| ------------------- | -------------------------------- | ------------------------------------ |
| tablet_used         | Tablet used                      | Tablet usado                         |
| past_edge           | Past the edge                    | Passa da borda                       |
| speed               | Speed                            | Velocidade                           |
| speed_caption       | Pixels per mm                    | Pixels por mm                        |
| speed_caption_split | Pixels per mm, across · down     | Pixels por mm, horizontal · vertical |
| shape               | Shape                            | Formato                              |
| shape_same          | Same as the screen               | Igual à tela                         |
| shape_screen        | Screen is {ratio}                | A tela é {ratio}                     |
| area_past_edge      | Area goes past the tablet's edge | A área passa da borda do tablet      |

Notes say where each shows (e.g. "Tablet card tile: share of the tablet the area covers."). Remove `public.setup.area` only if nothing else uses it after Task 5 (`grep -rn "public.setup.area\"" src`); the tablet editor may still use it.

- [ ] **Step 2: Run the i18n tests**

Run: `bunx vitest run src/lib/i18n`
Expected: PASS (both dictionaries have every key).

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/dict/en/public.ts src/lib/i18n/dict/pt/public.ts
git commit -m "feat(setup): copy for the tablet graph tiles"
```

---

### Task 4: The drawing

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte`
- Create: `src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte.test.ts`

**Interfaces:**

- Consumes: Task 1's `tabletGraph`, `dotStep`, `areaLabelFits`, `readoutPlacement`, `centreCaption`; Task 2's `player-ring`; Task 3's `area_past_edge`; existing `public.setup.area_label`, `public.setup.no_full_size`.
- Produces: same props as today, `{ tablet: Tablet; class?: string }`. Still fills its slot and never sets the card's height.

- [ ] **Step 1: Write the failing browser tests** (render with the same helpers the other `*.svelte.test.ts` files in this folder use):

```ts
it("shows the full size above and the area size inside", () => {
	// tablet = { full_w: 152, full_h: 95, area_w: 70, area_h: 39.38 } in a 400 × 300 slot
	expect(screen.getByText("152 × 95")).toBeVisible(); // "mm" in its own muted span
	expect(screen.getByText("70 × 39.38")).toBeVisible();
});
it("names the drawing with the area and the centre", () => {
	expect(screen.getByRole("img").getAttribute("aria-label")).toContain("70");
	expect(screen.getByRole("img").getAttribute("aria-label")).toContain("152 × 95");
});
it("has no crosshair without a full size", () => {
	// tablet = { area_w: 70, area_h: 39.38 }
	expect(container.querySelector("[data-crosshair]")).toBeNull();
	expect(screen.getByText("Full tablet size not set")).toBeVisible();
});
it("doesn't light the edge when the area is the whole tablet", () => {
	// tablet = { full_w: 152, full_h: 95, area_w: 152, area_h: 95 }
	expect(container.querySelector("[data-full-area]")).not.toBeNull();
});
it("warns when the area is bigger than the tablet", () => {
	// tablet = { full_w: 152, full_h: 95, area_w: 170, area_h: 95.63 }
	expect(screen.getByText("Area goes past the tablet's edge")).toBeVisible();
});
it("moves the readout with the pointer", async () => {
	// pointermove over the middle of the tablet
	expect(container.querySelector("[data-readout]")!.textContent).toMatch(/^\d+\.\d, \d+\.\d mm$/);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `bunx vitest run "src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte.test.ts"`
Expected: FAIL.

- [ ] **Step 3: Rewrite `tablet-diagram.svelte`.**
  - Measure the slot with a `ResizeObserver` (or `bind:clientWidth/clientHeight`), reserve 22px above for the full-size line, and compute `scale = min(width / bounds.w, (height - 22) / bounds.h)` px per mm.
  - One `<svg>` in mm (`viewBox` from `bounds`): tablet rect (`fill-layer-1`, 2px `stroke-layer-4`, `rx` = 2px in mm, `vector-effect: non-scaling-stroke` on every stroke), dot `<pattern>` with `dotStep(scale)`, brackets, area `<g>` rotated about its centre, a small + at the centre, and for `over` the striped part outside the tablet (`warning`, clip-path that excludes the tablet). The SVG never changes on hover except the edge and bracket color.
  - Hover ring: `group` on the wrapper, `group-hover:stroke-player-ring` on the edge and brackets, `transition-[stroke] duration-base ease`, skipped when `fullArea` (add `data-full-area` there).
  - HTML over the SVG, positioned in px from the same scale: the full-size line (or `no_full_size` for `area-only`, plus `area_past_edge` in `text-warning` when `over`), the area label (inside when `areaLabelFits`, else just below the area; upright when rotated, at the top of the rotated area).
  - Crosshair (only for `kind: "full"`, `data-crosshair`): two 1px lines and a `data-readout` label, all `position: absolute` and moved only with `transform`, shown with `opacity` on `group-hover`. On `pointermove`, store the pointer and update in one `requestAnimationFrame` per frame; position from `readoutPlacement`, text `${x.toFixed(1)}, ${y.toFixed(1)} mm` with x, y clamped to the tablet.
  - Delete `tabletDiagram`, `diagramRatio` and their tests from `setup.ts` / `setup.test.ts`; nothing else imports them.
  - `role="img"` and `aria-label` = `area_label` + ". " + `centreCaption(tablet, t)` (area only: `area_label` alone). The old Popover goes.

- [ ] **Step 4: Run the tests and see them pass**, then the whole suite and checks:

Run: `bunx vitest run "src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte.test.ts"` → PASS
Run: `bun run test && bun lint && bun check` → all pass

- [ ] **Step 5: Look at it.** In the browser at `http://localhost:5173/player/<an osuId with a tablet>`, Setup tab: tall slot and full-width slot, hover (ring + crosshair, readout flips at the right edge), a rotated area, at two page hues. Phone width (375px): drawing at `h-50`, no crosshair.

- [ ] **Step 6: Commit**

```bash
git add "src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte" "src/routes/(public)/player/[osuId]/components/tablet-diagram.svelte.test.ts" src/lib/setup/setup.ts src/lib/setup/setup.test.ts
git commit -m "feat(setup): to-scale tablet graph with hover readout"
```

---

### Task 5: Tablet card tiles

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/setup-panel.svelte` (the `tabletInfo` snippet, around line 235)
- Test: `src/routes/(public)/player/[osuId]/components/setup-panel.svelte.test.ts`

**Interfaces:**

- Consumes: Task 1's `tabletUsedPercent`, `pixelsPerMm`, `shapeVsScreen`; Task 3's keys. `shape` (the slot) is already in scope.

- [ ] **Step 1: Write the failing tests** in `setup-panel.svelte.test.ts`:

```ts
it("shows Tablet used, Speed and Shape instead of Area", () => {
	// setup = { tablet: { full_w: 152, full_h: 95, area_w: 70, area_h: 39.38 }, monitor: { res_w: 1920, res_h: 1080 } }, tablet alone (full width)
	expect(screen.queryByText("Area")).toBeNull();
	expect(screen.getByText("Tablet used")).toBeVisible();
	expect(screen.getByText("19.1")).toBeVisible();
	expect(screen.getByText("Pixels per mm")).toBeVisible();
	expect(screen.getByText("Same as the screen")).toBeVisible();
});
it("leaves out Speed and Shape without a monitor resolution", () => {
	// same tablet, no monitor
	expect(screen.queryByText("Speed")).toBeNull();
	expect(screen.queryByText("Shape")).toBeNull();
});
it("keeps Shape out of the tall slot", () => {
	// tablet + mouse + monitor, so the tablet is tall
	expect(screen.queryByText("Shape")).toBeNull();
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `bunx vitest run "src/routes/(public)/player/[osuId]/components/setup-panel.svelte.test.ts"`
Expected: FAIL.

- [ ] **Step 3: Change `tabletInfo`:** drop the Area tile; keep Rotation; add Tablet used (`toFixed(1)`, `%`, or the `past_edge` text when over 100.5), Speed (one value with `speed_caption` when `same`, else `across · down` with `speed_caption_split`, unit `px/mm`), and Shape only when `shape !== "tall"` (`{area.toFixed(2)} : 1`, caption `shape_same` or `shape_screen` with `{ratio}` = `screen.toFixed(2) : 1`). Use the existing `tile` snippet; extend it with an optional caption line if it has none (`text-caption text-text-muted`).

- [ ] **Step 4: Run tests and checks**

Run: `bun run test && bun lint && bun check`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/player/[osuId]/components/setup-panel.svelte" "src/routes/(public)/player/[osuId]/components/setup-panel.svelte.test.ts"
git commit -m "feat(setup): tablet used, speed and shape tiles"
```

---

### Task 6: Performance and final check

**Files:** none changed unless a number is bad.

- [ ] **Step 1: Before numbers.** On `main` (or `git stash` the branch's work), open a profile's Setup tab and record: time to render the tablet card (Performance panel, or `performance.now()` around the tab switch), node count of the diagram, and frame times while moving the pointer over the drawing for ~4 s.
- [ ] **Step 2: After numbers.** Same three on this branch. Expected from the mockup: render under 2 ms more than before, pointer handler about 0.15 ms per move, frames steady at the screen's rate with no SVG repaint while hovering (Performance panel: no "Paint" on the SVG layer during moves).
- [ ] **Step 3: Report the before/after numbers to Nyash.** If hover frames spike, check the crosshair moves only by `transform` and that pointer updates are batched per frame.
- [ ] **Step 4: Run `bun run test && bun lint && bun check` one last time.** Expected: all pass.
- [ ] **Step 5: Update the roadmap card** for the tablet graph (stage, PR) per the vault's roadmap rules.
