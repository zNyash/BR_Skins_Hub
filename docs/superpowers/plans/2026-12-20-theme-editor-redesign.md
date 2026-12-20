# Theme Editor Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the player theme editor and the dashboard generator as one Figma-style panel with an OKLCH picker, layers by curve or by hand, and undo, on a version 2 theme format.

**Architecture:** The color logic in `src/lib/theme/` moves to a version 2 format (one `Color` shape with a `follow` flag). The version 1 code is parked in `src/lib/theme/v1/` so the live editor keeps working while the new one is built, and an `upgrade` function turns any v1 theme into v2. New components in `$comp/theme/` (picker, rows, sections, panel) edit a v2 draft through a small history (undo). The player editor, then the dashboard, switch to the panel. A Convex migration rewrites stored themes last.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind v4, shadcn-svelte (bits-ui), valibot, Convex, Vitest (server project for `*.test.ts`, Playwright client project for `*.svelte.test.ts`), Bun.

**Spec:** `docs/superpowers/specs/2026-12-20-theme-editor-redesign-design.md` (mockups: https://claude.ai/artifact/FfNxwtcpL7sP6Lxt7YxVcE, boards "Desktop 1", "Phone", "Picker D").

## Global Constraints

- The browser never talks to Convex; saves go through `/api/me/theme` and `/api/players/[osuId]/theme`, body capped at 32 KB (`THEME_MAX_BYTES`).
- Only values re-emitted from parsed numbers reach CSS.
- shadcn-svelte primitives first (`@brskins/ui/primitives/*`: popover, slider, switch, toggle-group, accordion, input, select). Add a missing one from `packages/ui` with `bunx shadcn-svelte@latest add <name>`.
- Layers one step above their parent: panel `bg-layer-1`, picker and every floating pane `bg-layer-2`, fields inside them `bg-layer-3`.
- Spacing on the 4 px grid, same gap at every level.
- Every string through `t()`, with an entry in `src/lib/i18n/dict/en/*.ts` (text + note) and `src/lib/i18n/dict/pt/*.ts`. `src/lib/i18n/dict/dict.test.ts` must pass.
- Motion uses the site curve `expoOut` and honors reduced motion.
- Commits: `type(scope): summary`, optional `- bullet` lines, no `Co-Authored-By` line. The pre-commit hook runs `bun fmt --staged`, `bun lint`, `bun check`; never `--no-verify`. Every commit must pass it.
- Picker square range: L 100 (top) → 0 (bottom), C 0 (left) → 0.37 (right). Undo keeps the last 100 steps.
- Upgraded colors are rounded to emit precision: L 1 decimal, C 3 decimals, H whole degrees, alpha 3 decimals.

## Review Focus

1. **A v1 theme with odd values** (offset hue of −200°, alpha on a layer override, an 8-digit hex with alpha, `rgb()`/`hsl()` hand-picked colors) must upgrade to the same CSS. Test: Task 4 step 1 adds an "odd values" fixture.
2. **Undo after Import or Reset** must bring back the exact previous theme, hue and intensity, and undo back to the start must make Cancel stop asking. Test: Task 6.
3. **Typing an invalid CSS color** (`red;}body{}`, empty string) must change nothing and show the error. Test: Task 8.
4. **Switching follow ↔ exact on a color whose hue wraps** (page hue 350, color hue 10) must keep the look (offset +20, not −340). Test: Task 5.
5. **A stored row that is neither v1 nor v2** must be listed by the migration and left untouched, and still read as "no theme" on the site. Test: Task 13.

---

## File map

- `src/lib/theme/names.ts` (new, Task 1): format-independent names, ranges and `Bezier`/`Series` types.
- `src/lib/theme/v1/` (Task 1): today's `model`, `resolve`, `emit`, `contrast`, `default-theme`, `theme-json`, `player-theme`, `draft` and their tests, moved unchanged. Shrinks to `model.ts` + `schema.ts` in Task 12.
- `src/lib/theme/fixtures/` (Task 1): the two sample themes and their expected CSS.
- `src/lib/theme/model.ts`, `theme-json.ts`, `resolve.ts`, `emit.ts`, `contrast.ts`, `default-theme.ts`, `player-theme.ts`, `draft.ts` (v2, Tasks 2–4).
- `src/lib/theme/upgrade.ts` (Task 4), `picker.ts` (Task 5), `history.ts` (Task 6), `paths.ts` (Task 9).
- `src/lib/components/theme/` new: `color-square.svelte`, `color-track.svelte` (Task 7), `color-picker.svelte` (Task 8), `color-row.svelte`, `layers-section.svelte`, `curve-pane.svelte`, `status-section.svelte`, `aliases-section.svelte`, `contrast-pane.svelte` (Task 9), `theme-panel.svelte` (Task 10).
- Player editor: `src/routes/(public)/player/[osuId]/theme-editor.svelte.ts`, `components/theme-editor.svelte`, `components/theme-editor-shell.svelte` (Task 11).
- Dashboard: `src/routes/(admin)/dashboard/theme/+page.svelte` (Task 12).
- Migration: `convex/migrations.ts` (Task 13).

---

### Task 1: Park v1 and freeze the expected CSS

**Files:**

- Create: `src/lib/theme/names.ts`, `src/lib/theme/fixtures/gruvbox.json`, `src/lib/theme/fixtures/github-dark.json`, `src/lib/theme/fixtures/odd-values.json`, `src/lib/theme/v1/fixtures.test.ts`
- Move (git mv, contents unchanged except imports): `model.ts resolve.ts emit.ts contrast.ts default-theme.ts theme-json.ts player-theme.ts draft.ts` and their `*.test.ts` from `src/lib/theme/` to `src/lib/theme/v1/`
- Modify: every importer of those modules (`grep -rln '$lib/theme/' src`), plus `src/lib/theme/bezier.ts`

**Interfaces:**

- Produces: `names.ts` exports `Bezier`, `Series`, `LIGHTNESS_RANGE`, `CHROMA_RANGE`, `RADIUS_RANGE`, `LAYER_NAMES`, `STATUS_NAMES`, `RADIUS_STEPS`, `ALIAS_NAMES`, `PALETTE_NAMES` and their name types, cut from today's `model.ts`. `v1/model.ts` re-exports them. Fixture files `src/lib/theme/fixtures/<name>.css` written by the snapshot test.

- [ ] **Step 1:** Create `names.ts` from the format-independent half of `model.ts`; `git mv` the eight modules and tests into `v1/`; point `v1/model.ts`, `bezier.ts` and all importers at the new paths. No logic changes.
- [ ] **Step 2:** `git mv gruvbox-theme.json src/lib/theme/fixtures/gruvbox.json` and the same for `github-dark-theme.json` → `github-dark.json`. Write `odd-values.json`: a v1 export file (`{version:1, theme, hue: 350}`) based on `DEFAULT_THEME` with: text hue `{kind:"offset", deg:-200}`, a `layer-2` override `derived` with `alpha: 0.9`, `onAccent` `manual` `#11223380`, `overlay` `manual` `rgb(0 0 0 / 50%)`, `textMuted` `manual` `hsl(210 20% 70%)`, `accent` chroma `{kind:"follow", factor:0.002}`.
- [ ] **Step 3: Write the freezing test** `v1/fixtures.test.ts`: for each fixture, `parseThemeFile` (v1), then
  ```ts
  await expect(declarationsToStyle(colorDeclarations(file.theme))).toMatchFileSnapshot(
  	`../fixtures/${name}.css`
  );
  ```
- [ ] **Step 4:** Run `bunx vitest run src/lib/theme/v1/fixtures.test.ts`. Expected: PASS, and the three `.css` files are written. Then `bun run test` and `bun check`: all pass (nothing behaves differently).
- [ ] **Step 5: Commit** `refactor(theme): park the version 1 color code in v1/ and freeze fixture CSS`.

### Task 2: Version 2 model and schema

**Files:**

- Create: `src/lib/theme/model.ts`, `src/lib/theme/theme-json.ts`, `src/lib/theme/theme-json.test.ts`

**Interfaces:**

- Consumes: `names.ts` (Task 1).
- Produces, in `model.ts` (re-exporting everything from `names.ts`):
  ```ts
  export type Color = { l: number; c: number; h: number; alpha?: number; follow: boolean };
  export type LayerHue = { follow: boolean; h: number };
  export type LayerChroma =
  	| { kind: "series"; series: Series }
  	| { kind: "fixed"; c: number }
  	| { kind: "follow"; factor: number };
  export type StatusEntry = { matchAccent: boolean; h: number; color: Color; on: Color | null };
  export type AliasValue = { ref: PaletteName } | { custom: Color };
  export type Theme = {
  	version: 2;
  	layers: {
  		l: Series;
  		chroma: LayerChroma;
  		hue: LayerHue;
  		overrides: Partial<Record<LayerName, Color>>;
  	};
  	text: Color;
  	textMuted: Color;
  	accent: Color;
  	onAccent: Color;
  	status: Record<StatusName, StatusEntry>;
  	overlay: Color;
  	aliases: Record<AliasName, AliasValue>;
  	radius: Series;
  	motion: {
  		easeOut: Bezier;
  		easeDrawer: Bezier;
  		durations: { fast: number; base: number; slow: number };
  	};
  };
  export type PlayerTheme = Omit<Theme, "radius" | "motion">;
  ```
- Produces, in `theme-json.ts`: `colorFields` (valibot, v2), `themeSchemaV2`, `playerThemeSchemaV2`, `describeIssue(issue, t)` (moved from v1, same behavior). `parseThemeJson` comes in Task 4.

- [ ] **Step 1: Write the failing tests** in `theme-json.test.ts`:
  - `accepts a valid version 2 player theme` (build one inline with 2–3 colors set; `v.safeParse(playerThemeSchemaV2, x).success === true`).
  - `rejects a color with l 101, c 0.5, alpha 2, a missing follow, or h NaN` (one `it.each`).
  - `rejects version 1 under the v2 schema`.
- [ ] **Step 2:** Run `bunx vitest run src/lib/theme/theme-json.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Write `model.ts` and the schemas. Color schema: `l` 0–100, `c` 0–0.4 (`CHROMA_RANGE`), `h` finite, `alpha` optional 0–1, `follow` boolean. `h` isn't range-checked (the resolver wraps it).
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): version 2 theme model and schema`.

### Task 3: Resolve, emit and contrast on version 2

**Files:**

- Create: `src/lib/theme/resolve.ts`, `resolve.test.ts`, `emit.ts`, `contrast.ts`, `contrast.test.ts`, `default-theme.ts`, `default-theme.test.ts`

**Interfaces:**

- Consumes: Task 2 types.
- Produces:
  - `resolvePalette(theme: PlayerTheme): Record<PaletteName, Color>`: curve layers get `{ l, c, h: layers.hue.h, follow: layers.hue.follow }`, where `c` comes from the chroma mode (`follow` → `Number((l * factor).toFixed(3))`, `series` → `sampleSeries`, `fixed` → `c`); an override wins. A status with `matchAccent` → `{ l: accent.l, c: accent.c, h: entry.h, follow: false }`; its `on` (and every `on` that is null) → the same from `onAccent`.
  - `colorCss(color: Color): string` → `formatOklch(l, c, follow ? hueCss(h) : fmtH(wrap360(h)), alpha)` where `hueCss(0)` is `var(--hue)` and other offsets are `calc(var(--hue) ± n)` (today's `hueCss` for page/offset).
  - `colorAt(color: Color, pageHue: number): Oklch` (absolute hue, alpha defaulting to 1), `swatchCss(color, pageHue): string`.
  - `emit.ts`: `colorDeclarations(theme: PlayerTheme)`, `themeDeclarations(theme: Theme)`, `declarationsToStyle`, `themeToCss(theme: Theme)` with today's output shape.
  - `contrastReport(theme: PlayerTheme, pageHue: number): ContrastRow[]`, same pairs and thresholds as v1.
  - `DEFAULT_THEME: Theme` (version 2) and `siteDefaultPlayerTheme(): PlayerTheme` (a clone without radius and motion).

- [ ] **Step 1: Write the failing tests:**
  - `default-theme.test.ts`: port v1's two tests unchanged against the v2 `themeToCss(DEFAULT_THEME)` (tokens.css byte-equal, and the listed lines).
  - `resolve.test.ts`: `colorCss` of `{l:50,c:0.1,h:0,follow:true}` is `oklch(50% 0.1 var(--hue))`; `h:-30` → `oklch(50% 0.1 calc(var(--hue) - 30))`; exact `h:370` → `oklch(50% 0.1 10)`; alpha 0.5 → `… / 0.5)`; a matched status takes the accent's L and C with its own hue.
  - `contrast.test.ts`: the default theme at hue 250 passes every pair (port v1's test).
- [ ] **Step 2:** Run `bunx vitest run src/lib/theme/default-theme.test.ts src/lib/theme/resolve.test.ts src/lib/theme/contrast.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. `DEFAULT_THEME` in v2: layers hue `{follow:true,h:0}`, chroma `{kind:"follow",factor:0.0011}`; text/textMuted/accent/onAccent follow with `h:0`; statuses `matchAccent:true` with `h` 145/90/25 and colors `{l:75,c:0.16,h,follow:false}` / `{l:13,c:0.1,h,follow:false}`; destructive `matchAccent:false, h:25, color {l:68,c:0.2,h:25,follow:false}, on:null`; overlay `{l:0,c:0,h:0,alpha:0.6,follow:false}`; aliases, radius and motion as today.
- [ ] **Step 4:** Run the tests. Expected: PASS, `packages/ui/src/tokens.css` unchanged.
- [ ] **Step 5: Commit** `feat(theme): resolve, emit and contrast for version 2`.

### Task 4: Upgrade v1, parsers and intensity

**Files:**

- Create: `src/lib/theme/upgrade.ts`, `upgrade.test.ts`, `player-theme.ts`, `player-theme.test.ts`, `draft.ts`
- Modify: `src/lib/theme/theme-json.ts` (add `parseThemeJson`)

**Interfaces:**

- Consumes: `v1/model.ts` types, `v1/theme-json.ts` schemas (export the v1 `themeSchema` and player schema as `themeSchemaV1`, `playerThemeSchemaV1`), Task 2–3.
- Produces:
  - `upgradeTheme(theme: ThemeV1): Theme` and `upgradePlayerTheme(theme: PlayerThemeV1): PlayerTheme`. Only relative imports (`./color`, `./v1/model`, `./model`): Convex imports this file in Task 13.
  - `parseThemeJson(text, t?)`: accepts a v1 or v2 generator theme, returns `{ ok: true; theme: Theme }` (v2).
  - `parseThemeFile(raw, t?)`: accepts a v2 file `{version:2, theme, hue}`, a v1 file, or a bare v1/v2 theme (radius and motion dropped); returns `ThemeFile = { theme: PlayerTheme; hue: number | null }` (v2). Same size cap and error messages as v1.
  - `exportThemeFile(file: ThemeFile): string` → `{ version: 2, theme, hue }`.
  - `applyIntensity(theme: PlayerTheme, scale: number): PlayerTheme`.
  - `intensityEffect(theme: PlayerTheme): "all" | "some" | "none"`: `"none"` when nothing that intensity scales follows the page (layers hue exact or all seven overridden, and every override, text and textMuted exact); `"all"` when all of those follow; else `"some"`.
  - `draft.ts`: `loadDraft`, `saveDraft` as in v1, reading through the v2 `parseThemeJson` (so an old v1 draft upgrades).

- [ ] **Step 1: Write the failing tests:**
  - `upgrade.test.ts`: for each fixture, `declarationsToStyle(colorDeclarations(parseThemeFile(json).file.theme))` `toMatchFileSnapshot("fixtures/<name>.css")` with snapshot updates disabled for this file (run without `-u`; the files exist from Task 1). Also: `page` → `{follow:true,h:0}`, `offset -30` → `h:-30`, `fixed 120` → `{follow:false,h:120}`, chroma follow factor 0.002 at l 50 → `c: 0.1`, `manual "#ff0000"` → `{follow:false}` with `l`, `c`, `h` rounded to 1/3/0 decimals, status `linked` → `matchAccent`.
  - `player-theme.test.ts`: port v1's tests to v2; add `exportThemeFile writes version 2`, `parseThemeFile reads a v1 export file and returns v2`, `applyIntensity scales a following text color and leaves an exact one`, `applyIntensity leaves accent, status and overlay`, `curve layers scale only when layers hue follows`, `intensityEffect` cases for `"all"` (default theme), `"some"` (one exact override), `"none"` (gruvbox fixture).
- [ ] **Step 2:** Run `bunx vitest run src/lib/theme/upgrade.test.ts src/lib/theme/player-theme.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Upgrade rules per spec "Upgrading version 1"; a `manual` color goes through `parseColor` (it was validated, so a parse failure throws). Parsers try v2 first, then v1 + upgrade; on failure report the v2 issue when `version` is 2 and the v1 issue otherwise.
- [ ] **Step 4:** Run the tests. Expected: PASS with fixture CSS byte-equal.
- [ ] **Step 5: Commit** `feat(theme): upgrade version 1 themes, v2 parsers and intensity`.

### Task 5: Picker math

**Files:**

- Create: `src/lib/theme/picker.ts`, `picker.test.ts`

**Interfaces:**

- Produces:
  - `SQUARE_C_MAX = 0.37`.
  - `maxChroma(l: number, h: number): number` (largest in-sRGB C at that L and absolute hue, to 0.001, binary search on `inSrgbGamut`).
  - `clampToGamut(color: { l: number; c: number; h: number }): { l: number; c: number; h: number }` (keeps L and H, lowers C to `maxChroma`).
  - `toExact(color: Color, pageHue: number): Color` and `toFollow(color: Color, pageHue: number): Color` (same look; `toFollow` stores the offset wrapped into −180…180).
  - `colorFromCss(css: string, follow: false): Color | null` (via `parseColor`, rounded to emit precision; `null` when it doesn't parse).
  - `isOutOfGamut(color: Color, pageHue: number): boolean`.

- [ ] **Step 1: Write the failing tests:** `maxChroma(50, 265)` is between 0.17 and 0.2 and `inSrgbGamut` holds there and fails 0.01 above; `clampToGamut({l:70,c:0.37,h:145})` keeps l and h; `toFollow({l:60,c:0.1,h:10,follow:false}, 350)` → `h: 20`; `toExact` of that at page 350 → `h: 10`; round trip keeps `colorAt` equal; `colorFromCss("red;}body{}")` → `null`; `colorFromCss("#ff000080")` has `alpha: 0.502`.
- [ ] **Step 2:** `bunx vitest run src/lib/theme/picker.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): gamut and follow helpers for the color picker`.

### Task 6: Undo history

**Files:**

- Create: `src/lib/theme/history.ts`, `history.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type History<T> = {
  	readonly current: T;
  	readonly canUndo: boolean;
  	readonly canRedo: boolean;
  	readonly atStart: boolean;
  	commit(next: T, group?: string): void; // same group as the previous commit → merged into one step
  	endGroup(): void; // the next commit starts a new step even with the same group
  	undo(): T;
  	redo(): T;
  };
  export function createHistory<T>(start: T, limit = 100): History<T>;
  ```

  Steps are `structuredClone` snapshots; `atStart` compares `JSON.stringify(current)` with the start. A commit after an undo drops the redo branch. Plain TS (the editor wraps `current` in `$state`).

- [ ] **Step 1: Write the failing tests:** three commits then undo ×3 → `atStart` true, `canUndo` false; commits with group `"drag:1"` ×5 then one undo → back to the state before the drag; `endGroup()` splits two drags with the same group; commit after undo clears redo; 101 commits keep 100 undo steps; undo after a commit that replaced everything (Import) restores the previous snapshot exactly; committing a value equal to the start (by JSON) leaves `atStart` true.
- [ ] **Step 2:** `bunx vitest run src/lib/theme/history.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): undo history for the theme editor`.

### Task 7: Square and track controls

**Files:**

- Create: `src/lib/components/theme/color-square.svelte`, `color-track.svelte`, `color-controls.svelte.test.ts`, `__tests__/color-controls-harness.svelte`

**Interfaces:**

- Consumes: Task 5.
- Produces:
  - `ColorSquare` props: `l: number`, `c: number`, `h: number` (absolute), `label: string`, `onchange(next: { l: number; c: number }, phase: "move" | "end")`. Canvas-drawn L×C plane at hue `h`, cells outside sRGB striped; pointer drag clamps through `clampToGamut`; `role="slider"` with `aria-valuetext` "L 75, C 0.16"; arrows ±1 step (L 1, C 0.005), Shift ×10.
  - `ColorTrack` props: `kind: "l" | "c" | "h" | "alpha"`, `color: { l; c; h; alpha }` (absolute), `label: string`, `onchange(value: number, phase: "move" | "end")`. Built on the shadcn Slider (thumb, keyboard, aria) with a painted track: L and C stripe the out-of-gamut ends, H paints each hue at `min(c, maxChroma(l, hue))` (no gaps), alpha over a checkerboard. Dragging L or C into a striped end clamps.

- [ ] **Step 1: Write the failing tests** (client project): pressing ArrowUp on the square calls `onchange({l: l+1, c}, "end")`; ArrowRight on a square already at max in-gamut C keeps C; the H track's `aria-valuenow` moves by 1 with ArrowRight; a pointer drag reports `"move"` then one `"end"`.
- [ ] **Step 2:** `bunx vitest run src/lib/components/theme/color-controls.svelte.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Redraw the canvas in an `$effect` keyed on `h` (and `l`/`c` for tracks) with `requestAnimationFrame`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): color square and tracks`.

### Task 8: The color picker

**Files:**

- Create: `src/lib/components/theme/color-picker.svelte`, `color-picker.svelte.test.ts`, `__tests__/color-picker-harness.svelte`
- Modify: `src/lib/i18n/dict/en/theme.ts`, `src/lib/i18n/dict/pt/theme.ts`

**Interfaces:**

- Consumes: Tasks 5, 7; `resolvePalette`, `colorAt`, `swatchCss` (Task 3).
- Produces: `ColorPicker` props:

  ```ts
  { name: string; value: Color; before: Color; pageHue: number; scaled: boolean; // scaled: intensity applies (layers, text)
    swatches: { name: string; color: Color }[];
    onchange(next: Color, phase: "move" | "end"): void; onclose(): void;
    matchAccent?: { on: boolean; onchange(on: boolean): void }; // status pickers
    backToCurve?: () => void; } // a layer set by hand while in Curve mode
  ```

  Layout top to bottom per spec "The picker": title row (split before/now swatch, name, close), square, note (`theme.picker.gamut_note` "Striped: most screens can't show it." / `theme.picker.out_of_gamut` "This color is outside most screens." when `isOutOfGamut(value)`), L/C/H/α tracks each with a number field (H shows `+30°` when following), "From this theme" swatches, the CSS box, the follow toggle with `theme.picker.follow` "Follows my page" / `theme.picker.exact` "Exact color" and the line under it (`theme.picker.follow_scaled` "Moves with your page hue. Intensity scales it.", `theme.picker.follow_hue` "Moves with your page hue.", `theme.picker.exact_text` "Stays exactly as picked."). With `matchAccent.on`, only the hue track shows. `backToCurve` shows a "Back to curve" button in the title row.

- [ ] **Step 1: Write the failing tests:** typing `#ff0000` + Enter in the CSS box calls `onchange` with `follow: false` and `phase: "end"`; typing `red;}body{}` shows `theme.invalid_color`'s text and does not call `onchange`; toggling follow at page hue 350 on `{h:10,follow:false}` emits `{h:20,follow:true}`; the H field reads `+20°` then; clicking a "From this theme" swatch emits that swatch's color; with `matchAccent.on` only one slider (hue) is in the DOM.
- [ ] **Step 2:** `bunx vitest run src/lib/components/theme/color-picker.svelte.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement and add every new string (en + pt, with notes).
- [ ] **Step 4:** Run, plus `bunx vitest run src/lib/i18n/dict/dict.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): OKLCH color picker`.

### Task 9: Color paths and panel sections

**Files:**

- Create: `src/lib/theme/paths.ts`, `paths.test.ts`; `src/lib/components/theme/color-row.svelte`, `layers-section.svelte`, `curve-pane.svelte`, `status-section.svelte`, `aliases-section.svelte`, `contrast-pane.svelte`, `sections.svelte.test.ts`, `__tests__/sections-harness.svelte`
- Modify: i18n `theme.ts` (en, pt)

**Interfaces:**

- Produces, in `paths.ts`:
  ```ts
  export type ColorPath =
  	| "text"
  	| "textMuted"
  	| "accent"
  	| "onAccent"
  	| "overlay"
  	| `layer:${LayerName}`
  	| `status:${StatusName}`
  	| `statusOn:${Exclude<StatusName, "destructive">}`
  	| `alias:${AliasName}`;
  export function colorOf(theme: PlayerTheme, path: ColorPath): Color; // resolved (a curve layer or matched status reads its resolved color)
  export function withColor(theme: PlayerTheme, path: ColorPath, color: Color): PlayerTheme; // a layer path writes an override; an alias path writes { custom }
  export function isScaled(path: ColorPath): boolean; // layers, text, textMuted
  export function pathOfPalette(name: PaletteName): ColorPath; // for the contrast pane
  export function setLayersByHand(theme: PlayerTheme, byHand: boolean): PlayerTheme; // true: override all seven from the palette; false: clear overrides
  ```
- Produces components (each takes `theme: PlayerTheme`, `pageHue: number`, `selected: ColorPath | "curve" | "contrast" | null`, `onselect(target, anchor: HTMLElement)` and, where it changes the theme directly, `onchange(next: PlayerTheme)`):
  - `ColorRow`: swatch, name, value (`L 75 · C .160`, `matches accent`, `exact` hex for exact colors), follow icon (`link` / `unlink`), the by-hand dot, selected highlight. A `<button>`.
  - `LayersSection`: Curve/By hand ToggleGroup (shows By hand when all seven overridden; switching calls `onchange(setLayersByHand(…))`), the curve summary card (opens `"curve"`), seven `ColorRow`s.
  - `CurvePane`: today's `SeriesEditor` for `layers.l`, the chroma mode ToggleGroup (follows lightness / curve / fixed, seeded as v1's `setChromaMode`), the chroma series editor, the layer hue follow switch with offset/degrees field.
  - `StatusSection`: success, on-success, warning, on-warning, error, on-error, destructive; on-rows hidden while `matchAccent`.
  - `AliasesSection`: Accordion, collapsed summary `theme.mapped` / `theme.mapped_custom`; each alias a Select of palette names plus "Custom" (Custom opens the picker on `alias:<name>`).
  - `ContrastPane`: today's `ContrastList` rows; clicking a row calls `onselect(pathOfPalette(row.text), …)`.

- [ ] **Step 1: Write the failing tests:** `paths.test.ts`: `withColor(theme, "layer:layer-3", c)` adds an override and `colorOf` returns `c`; `colorOf(DEFAULT, "status:success")` equals the resolved palette; `withColor(theme, "alias:ring", c)` sets `{custom:c}`; `setLayersByHand(t, true)` then `colorOf` of every layer is unchanged; `setLayersByHand(t, false)` empties overrides. `sections.svelte.test.ts`: the By hand toggle with all seven overridden shows pressed; clicking a layer row calls `onselect("layer:crust", el)`; with `matchAccent` on, the on-success row is absent.
- [ ] **Step 2:** `bunx vitest run src/lib/theme/paths.test.ts src/lib/components/theme/sections.svelte.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement; add strings (en + pt).
- [ ] **Step 4:** Run, plus the dict test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): panel rows and sections`.

### Task 10: The panel

**Files:**

- Create: `src/lib/components/theme/theme-panel.svelte`, `theme-panel.svelte.test.ts`, `__tests__/theme-panel-harness.svelte`
- Modify: i18n `theme.ts` (en, pt)

**Interfaces:**

- Consumes: Tasks 6, 8, 9.
- Produces: `ThemePanel` props:

  ```ts
  { title: string; history: History<PanelState>; // PanelState = { theme: PlayerTheme | Theme; hue: number; chroma: number | null } (chroma null hides Intensity: the dashboard)
    onchange(next: PanelState, group?: string): void; // the owner commits to history and previews
    oncancel(): void; onsave(): void; busy: boolean;
    menu: Snippet; // the ⋯ menu items, owner-supplied
    extraSections?: Snippet; // dashboard: Radius, Motion
    phone: boolean; }
  ```

  Behaviour per spec "The panel": header (title, Undo, Redo, ⋯ with `menu`, Close → `oncancel`), Page color (HuePicker; Intensity Slider 0–200 step 5 with the note from `intensityEffect`: `"all"`/`"some"` → `theme.intensity_note` "Scales the layers and text. Exact colors stay as picked.", `"none"` → `theme.intensity_none` "This theme picks every color by hand, so intensity doesn't change it."), Layers, Text and accent, Status, Overlay, Advanced, `extraSections`, footer (readability badge `theme.hard_to_read` "{count} hard to read", hidden at 0; Cancel; Save). One floating spot: on wide screens a shadcn Popover with `side="left"`, anchored to the selected row (custom anchor), 280 px; it shows the picker, `CurvePane` or `ContrastPane`; selecting another row re-anchors it; Close, Esc, or a pointerdown outside the panel and the spot closes it. With `phone`, the spot is a second screen that slides in from the right inside the panel with a back arrow. Picker changes: `phase "move"` commits with group `color:<path>`, `"end"` commits the same group then `endGroup()`. Keyboard: Ctrl/Cmd+Z undo, Shift+Ctrl/Cmd+Z and Ctrl+Y redo, only when focus is inside the panel or spot and not in an `input`/`textarea`.

- [ ] **Step 1: Write the failing tests:** clicking the accent row opens a dialog-role element with "accent-color"; clicking the text row while open moves it (name changes); Esc closes it; Ctrl+Z with focus on a row calls history undo (the hue reverts), and does nothing with focus in the CSS box; the badge reads "2 hard to read" for a theme with two failing pairs and is absent for the default theme; with `chroma: null` there's no Intensity slider.
- [ ] **Step 2:** `bunx vitest run src/lib/components/theme/theme-panel.svelte.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement; strings en + pt.
- [ ] **Step 4:** Run, plus dict test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): theme editor panel`.

### Task 11: Player editor on the panel and version 2

**Files:**

- Modify: `src/lib/look.ts`, `src/lib/theme-color.ts`, `src/lib/server/schemas.ts`, `src/routes/(public)/player/[osuId]/theme-editor.svelte.ts` and its test, `components/theme-editor.svelte`, `components/theme-editor-shell.svelte`, `settings/appearance.ts` and its test, `settings/appearance-section.svelte`, `settings/settings-window.svelte` (if it reads editor state), plus any remaining importer of `$lib/theme/v1/` outside the dashboard
- Modify: i18n `profile.ts` (en, pt)

**Interfaces:**

- Consumes: everything above.
- Produces: `themeEditor` state now holds `history: History<PanelState> | null` instead of `draft`; `openThemeEditor(target, saved: ThemeFile | null, chroma)` creates the history with the carried-over settings-window hue and intensity **as the start state** (spec "Fixes folded in"); `isDirty()` → `!history.atStart`; `closeThemeEditor()` drops it.

- [ ] **Step 1: Write the failing tests:**
  - `theme-editor.svelte.test.ts`: change the existing "carries into the draft as a change" test to expect `isDirty() === false` right after opening with a pending settings hue, while `history.current.hue === 300`; a commit then makes it dirty; undo back makes it clean again.
  - `appearance.test.ts`: replace `hasManualColors` tests with `intensityEffect`-driven note keys: `"some"` → `profile.settings.intensity_manual`, `"none"` → `profile.settings.intensity_none`, `"all"` → no note.
- [ ] **Step 2:** `bunx vitest run "src/routes/(public)/player/[osuId]"`. Expected: FAIL.
- [ ] **Step 3:** Switch `look.ts`, `theme-color.ts`, `schemas.ts` (`themeBody` stores the canonical v2 JSON) and `appearance.ts` to the v2 modules. Rebuild `theme-editor.svelte` as `ThemePanel` with the header menu (Import JSON, Export JSON, Reset to site default; Import and Reset commit to history), save/cancel as today, and the preview effect reading `history.current`. Shell: `PANEL_WIDTH = 360`; pass `phone = !wide.current`. Add `profile.settings.intensity_none` (en: "Your theme picks every color by hand, so intensity doesn't change it.") and reword `intensity_manual` (en: "Exact colors in your theme stay as picked."), pt for both.
- [ ] **Step 4:** Run `bun run test` and `bun check`. Expected: PASS. Then, with the user's dev server (`bun run dev` is already running in the main checkout; don't start another), open a profile as the dev Owner: build a theme, pick colors, undo/redo, set a layer by hand, switch By hand/Curve, save, reload: colors persist; Cancel on an untouched editor opened from Settings → Appearance doesn't ask. Check a phone width (375 px) drawer flow.
- [ ] **Step 5: Commit** `feat(profile): the theme editor becomes the new panel`.

### Task 12: Dashboard on the panel, remove the old editor

**Files:**

- Modify: `src/routes/(admin)/dashboard/theme/+page.svelte`, `components/preview.svelte` (+ test)
- Delete: `src/lib/components/theme/{group-card,token-editor,hue-source-control,chroma-control,color-input,layers-group,status-group,aliases-group}.svelte` and their tests/harnesses once unused; everything in `src/lib/theme/v1/` except `model.ts` and the v1 schema (rename `v1/theme-json.ts` → `v1/schema.ts`, keep only the schemas `upgrade.ts` and the parsers need); unused i18n keys
- Modify: `radius-group.svelte`, `motion-group.svelte`, `series-editor.svelte` (restyled into rows)

- [ ] **Step 1: Write the failing test:** `preview.svelte.test.ts` (and any page test) on a v2 `Theme`; a test in `src/lib/theme/draft.test.ts` (move from v1) that a stored v1 draft loads as v2.
- [ ] **Step 2:** `bunx vitest run "src/routes/(admin)/dashboard/theme" src/lib/theme/draft.test.ts`. Expected: FAIL.
- [ ] **Step 3:** The page keeps its preview and puts `ThemePanel` in a 360 px right column with `chroma: null`, its own history, and `extraSections` = Radius and Motion. Menu: Copy CSS, Import JSON, Export JSON, Reset. Save/Cancel hide (the draft lives in local storage). Delete the dead files and keys.
- [ ] **Step 4:** `bun run test`, `bun lint`, `bun check`. Expected: PASS, no imports of deleted files. Browser-check `/dashboard/theme` (dev acts as Owner): edit, undo, Copy CSS output matches `themeToCss`.
- [ ] **Step 5: Commit** `feat(dashboard): theme generator on the new panel` with bullets for the removed editor parts.

### Task 13: Migrate stored themes

**Files:**

- Modify: `convex/migrations.ts`
- Create: `convex/migrations.test.ts` cases (or extend the existing file)

**Interfaces:**

- Consumes: `upgradePlayerTheme` from `../src/lib/theme/upgrade` (relative import; it must not import `$lib`).
- Produces: `themesToV2 = internalMutation({ args: { dry: v.boolean() } })` returning `{ dry, changed: number, skipped: number, failed: { player_id: Id<"players">; reason: string }[] }`. Per row: `JSON.parse`; `version === 2` → skipped; `version === 1` → `JSON.stringify(upgradePlayerTheme(theme))`, patched only when `!dry`, `updated_at`/`updated_by` untouched; anything else or a throw → `failed`, row untouched.

- [ ] **Step 1: Write the failing test** with `convex-test` (as other Convex tests do): a v1 row is rewritten to v2 and still produces the same `colorDeclarations`; a v2 row is skipped; a row `"{\"version\":3}"` is in `failed` and unchanged; `dry: true` changes nothing.
- [ ] **Step 2:** `bunx vitest run convex/migrations.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run, then `bun run test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(themes): migration from version 1 to version 2`.
- [ ] **Step 6 (after the PR is merged and deployed, with the user):** `bunx convex run migrations:themesToV2 '{"dry": true}' --prod`, show the user the counts and any `failed`, then run with `"dry": false` on their yes. Run it right after the deploy (spec: the copy-credit window).

### Task 14: Docs and roadmap

**Files:**

- Modify: `CLAUDE.md` (Player themes paragraph: format version 2, `upgrade.ts`, the panel in `$comp/theme/theme-panel.svelte`), the prod roadmap card `js7c7w2tpyn3d24554neg1q20n8menfm` (`plan` path, then `pr`)

- [ ] **Step 1:** Update the CLAUDE.md paragraph in two or three plain sentences.
- [ ] **Step 2:** `bunx convex run roadmapCli:edit --prod '{"id":"js7c7w2tpyn3d24554neg1q20n8menfm","patch":{"pr":<number>}}'` once the PR exists; move the card to Shipped after the merge and the migration.
- [ ] **Step 3: Commit** `docs: theme format version 2 and the editor panel`.
