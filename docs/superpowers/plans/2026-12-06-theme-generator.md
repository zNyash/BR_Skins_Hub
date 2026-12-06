# Theme Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an admin page at `/dashboard/theme` where every color, radius and motion token can be edited, with curves for series values, a scoped live preview and APCA warnings. It outputs a `tokens.css` that you paste over `packages/ui/src/tokens.css`.

**Architecture:**

- A theme is one serializable `Theme` object.
- Pure `.ts` modules in the route folder turn it into concrete values. Each has a colocated test:
  - model and bezier;
  - color and APCA;
  - resolve, then emit;
  - contrast;
  - draft storage and JSON import.
- `emit.ts` produces both the full `tokens.css` text and the declaration list that the preview applies on its own wrapper.
- The editable tokens move from `theme.css` into a generated `tokens.css`. A test keeps `DEFAULT_THEME` and that file identical.
- The page is Svelte 5 components on top of these modules. There's one new generic component, `@brskins/ui/curve-editor`.

**Tech Stack:** SvelteKit 2 / Svelte 5 runes, Tailwind v4, `@brskins/ui` (bits-ui/shadcn primitives), valibot, Vitest (node + Playwright browser projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-06-theme-generator-design.md`. Read it with this plan. Its decisions are numbered (D1–D28) and referenced below. The approved layout is the mockup canvas https://claude.ai/artifact/HmMpVbxCzqrowkWpoXXrPf: desktop, other groups, mobile.

## Global Constraints

- **Branch:** `feat/theme-generator`, cut from `main`, worked in the main checkout (not a worktree), so the user's own dev server sees it. Don't start extra dev servers.
- **Pre-commit hook:** never use `--no-verify`. The hook runs `bun fmt --staged`, then `bun lint`, then `bun check`.
- **Commits:**
  - Format: `type(scope): summary`, optionally followed by `- bullet` lines.
  - **No `Co-Authored-By` trailer.**
- **Gates after every task:** `bun run test`, `bun check` and `bun lint` all pass.
- **Route folder:** all app code lives in `src/routes/(admin)/dashboard/theme/`, called `theme/` below, with components in `theme/components/`. The pure modules must not import `$app`, `$lib/server` or Svelte.
- **Package rules (`packages/ui`):**
  - Nothing there imports from the app.
  - Generic components take `class`, forward other props to their root and expose a bindable `ref`.
- **Output rounding (D10):** L to 1 decimal %, C to 3 decimals, H to whole degrees, with trailing zeros dropped (`12%`, `0.16`, `0.013`, `145`). A series rounds each step to its own `round` first.
- **Styling:**
  - Use existing tokens and utilities (`bg-layer-*`, `text-text-muted`, `text-accent-color`, `rounded-md`, `duration-fast`, `press`).
  - Spacing on a 4px grid only (multiples of 4px), with equal card padding on all sides.
  - Dark only.
  - Follow the mockup.
- **Icons:** the bundler finds icon names by scanning quoted string literals. Every icon name must appear as a literal in source; never build one from a variable.
- **Comments:** keep section dividers and plain-worded "why" comments. No docs that only restate a name.

## Review Focus

1. **Bad hand-picked color.** Input like `"rgb(300 0 0"` or `"banana"` must never reach the output. `ColorInput` doesn't commit an invalid value, and `tokenCss` throws on an invalid manual token rather than emitting broken CSS. → Tests in Task 3 and Task 8.
2. **Old or broken draft in localStorage.** Corrupt JSON, `version: 2` or missing keys → `loadDraft()` returns a fresh default and the page still renders. → Test in Task 5.
3. **Aliases leaking out of the preview scope.** If the preview declares only palette tokens, `bg-card` still shows the site's `layer-1`. `themeDeclarations` must include every alias, radius and motion variable. → Test in Task 3.
4. **Negative and wrapping hue offsets.** An offset of −30 emits `calc(var(--hue) - 30)`, not `+ -30`. Resolving offset 30 at page hue 350 gives 20. → Test in Task 3.
5. **Overshooting curves in a series.** A layer or radius curve with `y` outside 0–1 must not produce L < 0, L > 100 or a negative radius. `sampleSeries` clamps to the given range. → Test in Task 1.

---

### Task 1: Theme model and bezier sampling

**Files:**

- Create: `theme/model.ts`, `theme/bezier.ts`
- Test: `theme/bezier.test.ts`

**Interfaces:**

- Produces (`model.ts`), exactly these names:
  ```ts
  export type Bezier = [x1: number, y1: number, x2: number, y2: number];
  export type Series = {
  	from: number;
  	to: number;
  	curve: Bezier;
  	round: number;
  	pins: Partial<Record<string, number>>;
  };
  export type HueSource =
  	{ kind: "page" } | { kind: "offset"; deg: number } | { kind: "fixed"; deg: number };
  export type Chroma = { kind: "fixed"; c: number } | { kind: "follow"; factor: number };
  export type Token =
  	| { kind: "derived"; l: number; chroma: Chroma; hue: HueSource; alpha?: number }
  	| { kind: "manual"; css: string };
  export const LAYER_NAMES = [
  	"crust",
  	"surface",
  	"layer-1",
  	"layer-2",
  	"layer-3",
  	"layer-4",
  	"layer-5"
  ] as const;
  export const STATUS_NAMES = ["success", "warning", "error", "destructive"] as const;
  export const RADIUS_STEPS = ["xs", "sm", "md", "lg", "xl"] as const;
  export const ALIAS_NAMES = [
  	/* the 25 in theme.css, in its order: background, foreground, card, card-foreground,
  	popover, popover-foreground, primary, primary-foreground, secondary, secondary-foreground, muted,
  	muted-foreground, accent, accent-foreground, border, input, ring, sidebar, sidebar-foreground,
  	sidebar-primary, sidebar-primary-foreground, sidebar-accent, sidebar-accent-foreground,
  	sidebar-border, sidebar-ring */
  ] as const;
  export const PALETTE_NAMES = [
  	...LAYER_NAMES,
  	"text",
  	"text-muted",
  	"accent-color",
  	"on-accent-color",
  	"success",
  	"on-success",
  	"warning",
  	"on-warning",
  	"error",
  	"on-error",
  	"destructive",
  	"overlay"
  ] as const;
  export type LayerName = (typeof LAYER_NAMES)[number]; // likewise StatusName, RadiusStep, AliasName, PaletteName
  export type StatusEntry = { hue: number; linked: boolean; color: Token; on: Token | null }; // destructive: on = null
  export type AliasValue = { ref: PaletteName } | { custom: Token };
  export type Theme = {
  	version: 1;
  	layers: {
  		l: Series;
  		chroma: { kind: "series"; series: Series } | Chroma;
  		hue: HueSource;
  		overrides: Partial<Record<LayerName, Token>>;
  	};
  	text: Token;
  	textMuted: Token;
  	accent: Token;
  	onAccent: Token;
  	status: Record<StatusName, StatusEntry>;
  	overlay: Token;
  	aliases: Record<AliasName, AliasValue>;
  	radius: Series;
  	motion: {
  		easeOut: Bezier;
  		easeDrawer: Bezier;
  		durations: { fast: number; base: number; slow: number };
  	};
  };
  ```
- Produces (`bezier.ts`):
  - `bezierY(curve: Bezier, x: number): number`
  - `sampleSeries<N extends string>(series: Series, names: readonly N[], range: [min: number, max: number]): Record<N, number>`

- [ ] **Step 1: Create the branch and commit the design docs.**
  - Run `git switch -c feat/theme-generator`.
  - Commit the spec and this plan: `docs(theme): theme generator spec and plan`.
- [ ] **Step 2: Write the failing tests** in `bezier.test.ts`:
  - `bezierY([0, 0, 1, 1], 0.25)` ≈ `0.25` (`toBeCloseTo(0.25, 4)`).
  - `bezierY([0.16, 1, 0.3, 1], 0.5)` ≈ `0.9718` (precision 3).
  - Endpoints: `bezierY(c, 0) === 0` and `bezierY(c, 1) === 1` for any `c`.
  - `sampleSeries({ from: 12, to: 44, curve: [0, 0.05, 0.3, 0.15], round: 1, pins: {} }, LAYER_NAMES, [0, 100])` → `{ crust: 12, surface: 17, "layer-1": 21, "layer-2": 26, "layer-3": 32, "layer-4": 38, "layer-5": 44 }`.
  - `sampleSeries({ from: 2, to: 8, curve: [0.1, 0, 0.4, 0], round: 1, pins: {} }, RADIUS_STEPS, [0, 64])` → `{ xs: 2, sm: 2, md: 4, lg: 6, xl: 8 }`.
  - A pin wins: `pins: { md: 5 }` → `md: 5`, and the other steps are unchanged.
  - `round: 0.1` gives one-decimal values with no float noise: `21.4`, not `21.400000000000002`.
  - **Review Focus 5:** a curve `[0.2, -0.6, 0.8, 1.6]` from 0 to 100 has every value within `[0, 100]`. Radius with `from: 0` and an undershooting curve gives no value below 0.
- [ ] **Step 3: Run the tests and check they fail.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/bezier.test.ts"`.
  - Expected: FAIL, because the module can't be resolved.
- [ ] **Step 4: Implement `model.ts` and `bezier.ts`.**
  - `bezierY` solves `t` from `x(t)` by bisection (≥ 40 iterations; `x(t)` is monotonic for `x1`, `x2` in [0, 1]), then returns `y(t)`.
  - `sampleSeries`:
    - step `i` of `n` sits at `x = i / (n - 1)`;
    - value = `from + (to - from) * bezierY(curve, x)`;
    - clamp to `range`;
    - round to `round` with `Math.round(v / round) * round`, then `Number(v.toFixed(4))`;
    - then apply the pins.
- [ ] **Step 5: Run the tests and check they pass.** Same command. Expected: PASS.
- [ ] **Step 6: Commit.**
  - Message: `feat(theme): theme model and bezier series sampling`.

### Task 2: Color parsing, oklch ↔ sRGB, APCA

**Files:**

- Create: `theme/color.ts`, `theme/apca.ts`
- Test: `theme/color.test.ts`, `theme/apca.test.ts`

**Interfaces:**

- Produces (`color.ts`):
  - `type Oklch = { l: number; c: number; h: number; alpha: number }`. `l` is 0–100.
  - `type Rgb = [r: number, g: number, b: number]`. sRGB gamma-encoded, 0–1, not clamped.
  - `parseColor(input: string): Oklch | null`
  - `rgbToOklch(rgb: Rgb, alpha?: number): Oklch`
  - `oklchToRgb(o: Pick<Oklch, "l" | "c" | "h">): Rgb`
  - `inSrgbGamut(o): boolean`
  - `clampRgb(rgb: Rgb): Rgb`
  - `fmtL(l: number): string` → `"12%"`, `"16.1%"`
  - `fmtC(c: number): string` → `"0.013"`, `"0.16"`, `"0"`
  - `fmtH(h: number): string` → whole degrees
  - `formatOklch(l: number, c: number, hueCss: string, alpha?: number): string` → `oklch(12% 0.013 var(--hue))` or `oklch(0% 0 0 / 0.6)`; the `/ a` part appears only when `alpha` is defined and < 1.
- Produces (`apca.ts`): `apcaContrast(text: Rgb, bg: Rgb): number`. It returns signed Lc and clamps its inputs.

- [ ] **Step 1: Write the failing tests.**
  - `parseColor`:
    - `"#ff0000"` → `l` ≈ 62.8, `c` ≈ 0.2577, `h` ≈ 29.23 (precision 1/3/1).
    - `"#fff"` → `l` ≈ 100, `c` < 0.0001, **`h === 0`**: achromatic colors get hue 0, not atan noise.
    - `"#88888880"` → `alpha` ≈ 0.502.
    - `"rgb(255 0 0)"`, `"rgb(255, 0, 0)"`, `"rgba(255,0,0,0.5)"` and `"hsl(0 100% 50%)"` all give red's L, C and H.
    - `"oklch(75% 0.16 0)"` → `{ l: 75, c: 0.16, h: 0, alpha: 1 }`.
    - `"oklch(0.75 0.16 0 / 0.6)"` → `l: 75`, `alpha: 0.6`.
    - Surrounding whitespace and uppercase are accepted.
  - Invalid input returns `null` (Review Focus 1): `"banana"`, `"rgb(300 0 0"`, `"#12"`, `""`, `"oklch(75% 0.16)"`.
  - Round-trip: `rgbToOklch(oklchToRgb({ l: 62.8, c: 0.2577, h: 29.23 }))` is close to the input.
  - `inSrgbGamut({ l: 75, c: 0.16, h: 0 })` is true. `inSrgbGamut({ l: 75, c: 0.4, h: 0 })` is false.
  - `formatOklch(12, 0.013, "var(--hue)")` → `"oklch(12% 0.013 var(--hue))"`. `formatOklch(0, 0, "0", 0.6)` → `"oklch(0% 0 0 / 0.6)"`.
  - `apcaContrast`:
    - black on white ≈ `106.04`;
    - white on black ≈ `-107.88`;
    - `#888` text on white ≈ `63.06` (precision 1);
    - identical colors → `0`.
- [ ] **Step 2: Run the tests and check they fail.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/color.test.ts" "src/routes/(admin)/dashboard/theme/apca.test.ts"`.
  - Expected: FAIL.
- [ ] **Step 3: Implement the conversions.**
  - Use Björn Ottosson's OKLab reference matrices, with the sRGB transfer function (linear below 0.04045 / 0.0031308).
  - `inSrgbGamut` allows ±0.0005 per channel.
  - The parser handles hex (3, 4, 6 or 8 digits), `rgb()`/`rgba()` (comma or space syntax, numbers or %), `hsl()`/`hsla()`, and `oklch()` (L as % or 0–1, optional `/ alpha`).
- [ ] **Step 4: Implement `apcaContrast`** (APCA-W3 0.1.9, constants as given):
  ```ts
  // Y = 0.2126729·R^2.4 + 0.7151522·G^2.4 + 0.0721750·B^2.4   (R,G,B clamped 0–1, gamma-encoded)
  // soft clamp: Y < 0.022 → Y + (0.022 − Y)^1.414 ;  |Ybg − Ytxt| < 0.0005 → 0
  // Ybg > Ytxt: S = (Ybg^0.56 − Ytxt^0.57)·1.14 ; Lc = S < 0.1 ? 0 : S − 0.027
  // else:       S = (Ybg^0.65 − Ytxt^0.62)·1.14 ; Lc = S > −0.1 ? 0 : S + 0.027
  // return Lc·100
  ```
- [ ] **Step 5: Run the tests and check they pass.** Same command. Expected: PASS.
- [ ] **Step 6: Commit.**
  - Message: `feat(theme): color parsing, oklch conversion and APCA contrast`.

### Task 3: Resolve, emit, default theme, and the `tokens.css` move

The default reproduces today exactly (D18), so this task is a pure move with no visual change.

**Files:**

- Create: `theme/resolve.ts`, `theme/emit.ts`, `theme/default-theme.ts`, `packages/ui/src/tokens.css` (generated)
- Modify: `packages/ui/src/theme.css`:
  - remove the `:root, .dark` block;
  - remove the `@theme static` motion block;
  - remove `--radius-xs…xl` from `@theme inline`;
  - add `@import "./tokens.css";` after the existing imports.
- Modify: `packages/ui/README.md`. Add one paragraph: `tokens.css` is generated by `/dashboard/theme`. Don't hand-edit it; paste the generator's output and commit the matching JSON as `DEFAULT_THEME`.
- Test: `theme/resolve.test.ts`, `theme/emit.test.ts`, `theme/default-theme.test.ts`

**Interfaces:**

- Consumes: Task 1 and Task 2 exports.
- Produces (`resolve.ts`):
  - `hueCss(src: HueSource): string`
  - `hueValue(src: HueSource, pageHue: number): number`
  - `resolvePalette(theme: Theme): Record<PaletteName, Token>`. Every derived token comes out with `chroma.kind === "fixed"` (follow already applied and rounded to 3 decimals). Linked status entries take `l` and `c` from `accent`, with hue `{ kind: "fixed", deg: entry.hue }`; their `on` takes `l` and `c` from `onAccent`.
  - `tokenCss(token: Token): string`. Throws `Error("Invalid color: <css>")` for a manual token that `parseColor` rejects.
  - `tokenAt(token: Token, pageHue: number): Oklch`
- Produces (`emit.ts`):
  - `themeDeclarations(theme: Theme): [name: string, value: string][]`. Names without the `--`. Covers palette, aliases, `radius`, `radius-xs…xl`, `ease-out`, `ease-drawer` and `duration-fast/base/slow`. **No `hue`.**
  - `declarationsToStyle(decls): string`. A `style` attribute string: `--a: x; --b: y`.
  - `themeToCss(theme: Theme): string`. The whole `tokens.css`.
- Produces (`default-theme.ts`): `DEFAULT_THEME: Theme`.

- [ ] **Step 1: Write the failing tests.**
  - `resolve.test.ts`:
    - `hueCss`:
      - `{ kind: "page" }` → `"var(--hue)"`;
      - `{ kind: "offset", deg: 30 }` → `"calc(var(--hue) + 30)"`;
      - **`deg: -30` → `"calc(var(--hue) - 30)"`** (Review Focus 4);
      - `{ kind: "fixed", deg: 145 }` → `"145"`.
    - `hueValue({ kind: "offset", deg: 30 }, 350) === 20`.
    - `resolvePalette(DEFAULT_THEME)`:
      - `"layer-3"` → derived, `l: 32`, chroma fixed `0.035`;
      - `"on-success"` → `l: 13`, `c: 0.1`, hue fixed 145.
    - Unlinking `warning` and setting its color `l: 60` changes only `warning`.
    - A layer override of `{ kind: "manual", css: "#000" }` replaces that layer only.
    - Layer chroma `{ kind: "series", series: { from: 0.01, to: 0.05, curve: [0, 0, 1, 1], round: 0.001, pins: {} } }` gives `crust` C 0.01 and `layer-5` C 0.05.
    - `tokenCss({ kind: "manual", css: "banana" })` throws (Review Focus 1).
    - `tokenCss({ kind: "manual", css: "#e8f0a0" })` returns an `oklch(...)` literal with a numeric hue.
  - `emit.test.ts`:
    - `themeDeclarations(DEFAULT_THEME)` includes `["card", "var(--layer-1)"]`, `["radius-md", "4px"]`, `["ease-out", "cubic-bezier(0.16, 1, 0.3, 1)"]` and `["duration-fast", "100ms"]`, and has no `"hue"` entry (Review Focus 3).
    - An alias set to `{ custom: <derived token> }` emits an oklch literal instead of `var(...)`.
  - `default-theme.test.ts`, the sync test (D18):
    - `themeToCss(DEFAULT_THEME)` equals `readFileSync("packages/ui/src/tokens.css", "utf8")`.
    - The output contains these exact lines:
      - `--crust: oklch(12% 0.013 var(--hue));`
      - `--surface: oklch(17% 0.019 var(--hue));`
      - `--layer-1: oklch(21% 0.023 var(--hue));`
      - `--layer-2: oklch(26% 0.029 var(--hue));`
      - `--layer-3: oklch(32% 0.035 var(--hue));`
      - `--layer-4: oklch(38% 0.042 var(--hue));`
      - `--layer-5: oklch(44% 0.048 var(--hue));`
      - `--text: oklch(90% 0.025 var(--hue));`
      - `--accent-color: oklch(75% 0.16 var(--hue));`
      - `--on-accent-color: oklch(13% 0.1 var(--hue));`
      - `--success: oklch(75% 0.16 145);`
      - `--on-error: oklch(13% 0.1 25);`
      - `--destructive: oklch(68% 0.2 25);`
      - `--overlay: oklch(0% 0 0 / 0.6);`
      - `--radius: var(--radius-md);`
      - `--radius-xs: 2px;`
      - `--radius-xl: 8px;`
      - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);`
- [ ] **Step 2: Run the tests and check they fail.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/"`.
  - Expected: the new files FAIL.
- [ ] **Step 3: Implement `resolve.ts`, `emit.ts` and `default-theme.ts`.**
  - `DEFAULT_THEME` values:
    - Layers:
      - L series `{ from: 12, to: 44, curve: [0, 0.05, 0.3, 0.15], round: 1, pins: {} }`;
      - chroma `{ kind: "follow", factor: 0.0011 }`;
      - hue page; no overrides.
    - text 90 / fixed 0.025 / page; textMuted 70 / fixed 0.025 / page.
    - accent 75 / fixed 0.16 / page; onAccent 13 / fixed 0.1 / page.
    - status:
      - success 145, warning 90 and error 25, all linked;
      - destructive unlinked, 68 / 0.2 / fixed 25, `on: null`.
    - overlay `l: 0`, fixed 0, hue fixed 0, `alpha: 0.6`.
    - aliases: today's mapping from `theme.css`, except `sidebar-border` → `{ ref: "layer-5" }`. It was `var(--border)`, same value.
    - radius `{ from: 2, to: 8, curve: [0.1, 0, 0.4, 0], round: 1, pins: {} }`.
    - motion: easeOut `[0.16, 1, 0.3, 1]`, easeDrawer `[0.32, 0.72, 0, 1]`, durations 100 / 150 / 200.
  - `themeToCss` layout:
    - Header comment: `/* Generated by the theme generator (/dashboard/theme). Paste its output over this file; don't edit by hand. */`
    - `:root,\n.dark {` holding:
      - `--hue: 0;`;
      - the palette, grouped under `/* Layers */`, `/* Text */`, `/* Accent */`, `/* Status */`, `/* Other */`;
      - `/* Aliases */`;
      - `--radius`;
      - `/* Durations */`.
    - `@theme {` with `--radius-xs…xl`.
    - `@theme static {` with the two eases. Keep the two comments that `theme.css` has on them today.
    - Tab indentation and a trailing newline, so `bun fmt` leaves the file unchanged.
- [ ] **Step 4: Generate `tokens.css` and slim `theme.css`.**
  - Run: `bun -e "import { DEFAULT_THEME } from './src/routes/(admin)/dashboard/theme/default-theme.ts'; import { themeToCss } from './src/routes/(admin)/dashboard/theme/emit.ts'; await Bun.write('packages/ui/src/tokens.css', themeToCss(DEFAULT_THEME))"`
  - Then edit `theme.css` as listed under Files.
  - Run `bun fmt packages/ui/src/tokens.css && git diff --stat packages/ui/src/tokens.css`. Expected: fmt changes nothing. If it does, fix the emitter, not the file.
- [ ] **Step 5: Run the tests and gates.**
  - Run: `bun run test && bun check && bun lint`.
  - Expected: all pass.
  - Also run `bun run build`. Expected: it succeeds and `rounded-md` compiles to `border-radius: var(--radius-md)`.
  - Check with: `grep -o "rounded-md{[^}]*}" .svelte-kit/output/client/_app/immutable/assets/*.css | head -1`.
- [ ] **Step 6: Commit.**
  - Message: `feat(theme): generated tokens.css from a default theme object`.
  - Bullets: tokens split out of theme.css; radius steps become variables; sync test.

### Task 4: Duration tokens wired in

**Files:**

- Modify: `packages/ui/src/theme.css`:
  - `@utility duration-fast` / `duration-base`: `transition-duration: var(--duration-fast|base); --tw-duration: var(--duration-fast|base);`.
  - New `@utility duration-slow` in the same shape.
  - `press`: `transition-duration: var(--duration-fast)`.
  - `::view-transition-group(tabs-indicator)`: `animation-duration: var(--duration-slow)`.
- Modify: `duration-100` → `duration-fast` in:
  - `packages/ui/src/primitives/context-menu/context-menu-content.svelte`
  - `packages/ui/src/primitives/context-menu/context-menu-sub-content.svelte`
  - `packages/ui/src/primitives/dropdown-menu/dropdown-menu-content.svelte`
  - `packages/ui/src/primitives/dropdown-menu/dropdown-menu-sub-content.svelte`
  - `packages/ui/src/primitives/popover/popover-content.svelte`
- Modify: `duration-200` → `duration-slow` in:
  - `packages/ui/src/primitives/tabs/tabs-list.svelte:117`
  - `src/routes/(public)/components/navbar.svelte:21`
- Modify (D12): `rounded-[calc(var(--radius)-5px)]` → `rounded-xs` in `packages/ui/src/primitives/input-group/input-group-addon.svelte` and `input-group-button.svelte`.
- Leave `duration-300` (carousel) and `duration-700` (logo) as they are (D14).

- [ ] **Step 1: Make the edits.**
- [ ] **Step 2: Check that no listed literal is left.**
  - Run: `grep -rnE "duration-(100|200)\b|calc\(var\(--radius\)" src packages --include=*.svelte`.
  - Expected: no output.
- [ ] **Step 3: Run the gates and the build.**
  - Run: `bun run test && bun check && bun lint && bun run build`.
  - Expected: all pass.
  - Then run `grep -o "\.duration-fast{[^}]*}" .svelte-kit/output/client/_app/immutable/assets/*.css | head -1`. Expected: it shows both `--tw-duration` and `transition-duration`.
- [ ] **Step 4: Commit.**
  - Message: `refactor(ui): durations read --duration-* tokens`.

### Task 5: Contrast report, draft storage, JSON import

**Files:**

- Create: `theme/contrast.ts`, `theme/draft.ts`, `theme/theme-json.ts`
- Test: `theme/contrast.test.ts`, `theme/draft.test.ts`

**Interfaces:**

- Consumes: `resolvePalette` and `tokenAt` (Task 3), `oklchToRgb` and `clampRgb` (Task 2), `apcaContrast`.
- Produces (`contrast.ts`):
  - `type ContrastRow = { text: PaletteName; bg: PaletteName; lc: number; min: number; pass: boolean }`. `lc` is the absolute value rounded to 1 decimal.
  - `contrastReport(theme: Theme, pageHue: number): ContrastRow[]`. 18 rows, in this order:
    - `text` on each of the 7 layers (min 60);
    - `text-muted` on each of the 7 layers (min 45);
    - `on-accent-color` on `accent-color` (min 60);
    - `on-success`, `on-warning`, `on-error` on their colors (min 60).
- Produces (`theme-json.ts`): `parseThemeJson(text: string): { ok: true; theme: Theme } | { ok: false; error: string }`, using a valibot schema of `Theme` with `version: v.literal(1)`. The error names the first bad path, e.g. `"layers.l.round: Invalid type"`.
- Produces (`draft.ts`):
  - `DRAFT_KEY = "theme-generator:draft"`
  - `loadDraft(storage?: Storage): Theme`. Returns `structuredClone(DEFAULT_THEME)` when the stored value is missing or invalid.
  - `saveDraft(theme: Theme, storage?: Storage): void`
  - Both wrap storage access in try/catch.

- [ ] **Step 1: Write the failing tests.**
  - `contrastReport(DEFAULT_THEME, 0)` has length 18. Rows (precision 0):
    - `text` on `crust` ≈ 85.8, passes;
    - `text-muted` on `layer-5` ≈ 33.8, fails;
    - `on-accent-color` on `accent-color` ≈ 56.5, fails.
  - `parseThemeJson(JSON.stringify(DEFAULT_THEME))` is ok and deep-equals the default.
  - `parseThemeJson("{")` is `ok: false`.
  - `parseThemeJson` of a theme with `version: 2` is `ok: false`, with an error that contains `version`.
  - Review Focus 2: `loadDraft` with an in-memory `Storage` stub works like this:
    - corrupt JSON → equals `DEFAULT_THEME`;
    - a missing key → equals `DEFAULT_THEME`;
    - after `saveDraft(t)` → equals `t`;
    - a storage whose `getItem` throws → `DEFAULT_THEME`, without throwing.
- [ ] **Step 2: Run the tests and check they fail.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/contrast.test.ts" "src/routes/(admin)/dashboard/theme/draft.test.ts"`.
  - Expected: FAIL.
- [ ] **Step 3: Implement the three modules.**
- [ ] **Step 4: Run the tests and check they pass.** Same command. Expected: PASS.
- [ ] **Step 5: Commit.**
  - Message: `feat(theme): contrast report, draft storage and JSON import`.

### Task 6: `@brskins/ui/curve-editor`

**Files:**

- Create: `packages/ui/src/components/curve-editor/curve-editor.svelte`, `packages/ui/src/components/curve-editor/index.ts` (`export { default as CurveEditor } from "./curve-editor.svelte";`)
- Modify: `packages/ui/src/components/contract-harness.svelte` (add the case) and `contract.svelte.test.ts` (`"curve-editor": "gap-3"`)
- Test: `packages/ui/src/components/curve-editor/curve-editor.svelte.test.ts`

**Interfaces:**

- Produces: `CurveEditor`, with props:
  - `value = $bindable<[number, number, number, number]>()`;
  - `label: string` (accessible name);
  - `yRange?: [number, number] = [0, 1]` (the y clamp; the motion curves pass `[-0.5, 1.5]`);
  - `samples?: number[]`: x positions, drawn as dots on the curve (`bezierY` lives in the app, so dots are computed by a local copy of the same bisection inside the component);
  - `class`, `ref = $bindable()`, `...rest` on the root.

- [ ] **Step 1: Write the failing browser tests.**
  - Render with `value: [0.4, 0.25, 0.8, 0.95]`.
  - Focus the first handle (`getByRole("slider", { name: /start handle/i })`) and press `ArrowRight` → `value[0]` is `0.41`.
  - `Shift+ArrowUp` → `value[1]` is `0.35`.
  - Pressing `ArrowRight` 100 times leaves `value[0]` at `1` (clamped).
  - Filling the `x2` input with `0.5` → `value[2] === 0.5`.
  - With `samples: [0, 0.5, 1]`, three `circle[data-sample]` elements render.
  - Contract test passes for `curve-editor`.
- [ ] **Step 2: Run the tests and check they fail.**
  - Run: `bunx vitest run packages/ui/src/components/curve-editor packages/ui/src/components/contract.svelte.test.ts`.
  - Expected: FAIL.
- [ ] **Step 3: Implement it, following the mockup's curve box and number column.**
  - Markup:
    - An SVG with a grid and the curve path (`stroke: var(--accent-color)`).
    - Two handle lines and two handles, each a `<circle role="slider" tabindex="0">` with `aria-label` "Start handle" / "End handle" and `aria-valuetext="x 0.40, y 0.25"`.
    - Four `Input` primitives (`x1 y1 x2 y2`, `type="number"`, `step="0.01"`).
  - Keyboard: arrows move the focused handle 0.01, Shift moves 0.1. Left/Right move x, clamped to [0, 1]. Up/Down move y, clamped to `yRange`. Round values to 2 decimals.
  - Pointer: drag with `setPointerCapture`; `touch-action: none` on the svg.
  - Focus ring: `outline-accent-color`.
- [ ] **Step 4: Run the tests and check they pass.** Same command. Expected: PASS.
- [ ] **Step 5: Commit.**
  - Message: `feat(ui): curve-editor component`.

### Task 7: Page shell, navigation and scoped preview

**Files:**

- Create: `theme/+page.svelte`, `theme/components/group-card.svelte`, `theme/components/preview.svelte`, `theme/components/hue-strip.svelte`, `theme/components/contrast-list.svelte`
- Modify: `src/routes/(admin)/dashboard/shell/rail.svelte`. Add `{ href: resolve("/dashboard/theme"), label: "Theme", icon: "swatch-book", count: null }` after Devices.
- Modify: `src/routes/(admin)/dashboard/shell/bottom-tabs.svelte`. Add the same tab, minus `count`.
- Test: `theme/components/preview.svelte.test.ts`

**Interfaces:**

- Consumes:
  - `loadDraft` / `saveDraft` / `parseThemeJson` (Task 5);
  - `themeToCss` / `themeDeclarations` / `declarationsToStyle` (Task 3);
  - `contrastReport` (Task 5);
  - `askConfirm` from `@brskins/ui/confirm-dialog`; `toast` from `svelte-sonner`.
- Produces:
  - `GroupCard` props: `title: string`, `icon: string`, `open = $bindable(false)`, `summary?: Snippet`, `children: Snippet`. A header button with `aria-expanded` toggles the body.
  - `Preview` props: `theme: Theme`, `hue = $bindable(250)`.
  - `HueStrip` props: `theme: Theme`, `hues?: number[] = [0, 60, 120, 180, 240, 300]`.
  - `ContrastList` props: `rows: ContrastRow[]`.

- [ ] **Step 1: Write the failing browser test** (`preview.svelte.test.ts`).
  - Render `Preview` with `DEFAULT_THEME` modified so `layers.overrides["layer-1"] = { kind: "manual", css: "#ff0000" }`.
  - The sample element with `data-testid="sample-card"` (it uses `bg-card`) must have computed `background-color` red (`rgb(255, 0, 0)` or the oklch equivalent). This proves the aliases are redeclared in scope (Review Focus 3).
  - The page outside the preview (`document.body`) is not red.
- [ ] **Step 2: Run the test and check it fails.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/components/preview.svelte.test.ts"`.
  - Expected: FAIL.
- [ ] **Step 3: Implement `Preview`, `HueStrip` and `ContrastList`** to match the mockup's preview column.
  - **Preview wrapper:** `style={declarationsToStyle(themeDeclarations(theme)) + "; --hue: " + hue}`, with `bg-background text-foreground`.
  - **Toolbar:** "Preview" heading, a "draft theme" caption, a hue slider (`HuePicker` from `@brskins/ui/hue-picker` if its API fits; otherwise a native `input type="range"` 0–360 with the hue gradient track) and a number input.
  - **Layer staircase:** 7 columns, each `background: var(--<layer>)`.
  - **Sample card:** `data-testid="sample-card"`, `bg-card`. Name in `text-accent-color`, body text, muted caption, labeled `Input`, and `Button` in each variant.
  - **`Tabs`**, two list rows, then status badges and a chip.
  - **Popover:** a real `Popover` opened with `portalProps={{ to: wrapperEl }}`, so it renders inside the scope.
  - **Toast:** a static replica that uses the sonner primitive's toast classes.
  - **`HueStrip`:** each mini declares the same declarations plus its own `--hue`.
- [ ] **Step 4: Implement `+page.svelte` and `GroupCard`.**
  - **Draft state:** `let theme = $state(loadDraft())` and `$effect(() => saveDraft($state.snapshot(theme)))`.
  - **Header:** title "Theme", caption "Draft saved in this browser", and these actions:
    - "Reset to default": `askConfirm`, then `theme = structuredClone(DEFAULT_THEME)`.
    - "Import JSON": a `Dialog` with a `Textarea`. `parseThemeJson` errors show inline, below the field.
    - "Copy JSON".
    - "Copy CSS" (primary). Uses `navigator.clipboard.writeText(themeToCss(theme))`, then `toast.success("CSS copied")`. If `themeToCss` throws, `toast.error` with the message.
  - **Layout:**
    - Desktop: a controls column (`max-w-[520px]`) next to the sticky preview (`sticky top-6`).
    - Mobile: the preview first, collapsible through its own header button; Copy CSS stays in the header and the other actions go into a `DropdownMenu`.
  - **Groups:** one `GroupCard` per group (Layers, Text, Accent, Status, Aliases, Radius, Motion). For this task each body can be a "coming in Task 8" placeholder line; it must still render.
- [ ] **Step 5: Run the tests and check they pass.**
  - Run: `bun run test && bun check && bun lint`.
  - Expected: PASS.
- [ ] **Step 6: Commit.**
  - Message: `feat(theme): dashboard page with scoped live preview`.

### Task 8: Control groups

**Files:**

- Create in `theme/components/`:
  - `series-editor.svelte`
  - `hue-source-control.svelte`
  - `chroma-control.svelte`
  - `color-input.svelte`
  - `token-editor.svelte`
  - `layers-group.svelte`
  - `status-group.svelte`
  - `aliases-group.svelte`
  - `radius-group.svelte`
  - `motion-group.svelte`
- Modify: `theme/+page.svelte` (replace the Task 7 placeholders).
- Test: `theme/components/color-input.svelte.test.ts`, `theme/components/token-editor.svelte.test.ts`

**Interfaces:**

- Consumes: `CurveEditor` (Task 6), `sampleSeries` (Task 1), `resolvePalette` / `tokenAt` / `tokenCss` (Task 3), `parseColor` / `inSrgbGamut` / `formatOklch` (Task 2), and the `ToggleGroup`, `Input`, `Select`, `Button` primitives.
- Produces:
  - `SeriesEditor` props: `series = $bindable<Series>()`, `names: readonly string[]`, `unit: "%" | "px"`, `range: [number, number]`, `label: string`. It shows from / to / round inputs, a `CurveEditor` with `samples` at each step's x, and a "Linear" button that sets the curve to `[0, 0, 1, 1]`.
  - `HueSourceControl` props: `value = $bindable<HueSource>()`. A ToggleGroup (Page hue / Page hue + offset / Fixed) plus a degree input when needed.
  - `ChromaControl` props: `value = $bindable<Chroma>()`. A ToggleGroup (Follows lightness / Fixed) and the factor or C input.
  - `ColorInput` props: `css = $bindable<string>()`, `label: string`. It has:
    - a text field and a native `input type="color"` swatch;
    - a caption `= oklch(…)` from `parseColor`;
    - a warning line when `!inSrgbGamut`;
    - an error line when parsing fails.
    - **`css` updates only on a valid value.**
  - `TokenEditor` props: `token = $bindable<Token>()`, `name: PaletteName`, `pageHue: number`. It holds a swatch, L/alpha inputs, `ChromaControl`, `HueSourceControl`, and a "Hand-picked" / "Derive" switch:
    - switching to hand-picked seeds `css` with the current `tokenCss` value, using a numeric hue;
    - switching back seeds a derived token from `tokenAt(token, pageHue)`.

- [ ] **Step 1: Write the failing browser tests.**
  - `ColorInput` (Review Focus 1):
    - typing `banana` leaves the bound `css` unchanged and shows `role="alert"` text;
    - typing `#e8f0a0` updates `css`;
    - `oklch(75% 0.4 0)` shows the gamut warning.
  - `TokenEditor`:
    - clicking "Hand-picked" on a derived `accent-color` turns the token into `kind: "manual"`, with a `css` that `parseColor` accepts;
    - clicking "Derive" turns it back into `kind: "derived"` with `l` ≈ 75.
- [ ] **Step 2: Run the tests and check they fail.**
  - Run: `bunx vitest run "src/routes/(admin)/dashboard/theme/components/"`.
  - Expected: the new tests FAIL.
- [ ] **Step 3: Implement the controls and groups.** Layout follows the mockup boards.
  - **Layers:**
    - a `SeriesEditor` for L (`range [0, 100]`, `unit "%"`);
    - the chroma mode as a 3-way ToggleGroup (Follows lightness / Curve / Fixed). Curve shows a second `SeriesEditor` (`range [0, 0.4]`, `round 0.001`);
    - a `HueSourceControl`;
    - the step list, one row per layer, with a swatch (`tokenAt` → `formatOklch`), the L and C values, and a pin button. The pin is `aria-pressed`; pinning creates `overrides[name]` from that step's resolved token and opens an inline `TokenEditor` for it, and unpinning deletes the override.
  - **Text:** two `TokenEditor`s (`text`, `text-muted`).
  - **Accent:** `accent-color` and `on-accent-color`.
  - **Status:** a row per status, with swatches, a hue input and a Linked / Unlinked toggle. An unlinked status shows full `TokenEditor`s for `color` and `on`.
  - **Aliases:** a row per alias, with a `Select` of `PALETTE_NAMES` plus "Custom…". Custom shows a `ColorInput`. Show the first 6 rows and a "Show all 25" button.
  - **Radius:** a `SeriesEditor` (`unit "px"`, `range [0, 64]`), then 5 tiles showing each step's radius and pin state.
  - **Motion:**
    - a `CurveEditor` per ease (`yRange [-0.5, 1.5]`) with a Play button that animates a sample bar across a track using `transition-timing-function: cubic-bezier(...)` from the draft;
    - duration number inputs (ms), each with a Play button.
    - Under `prefers-reduced-motion`, Play jumps straight to the end state.
  - **Card summaries:** each `GroupCard` `summary` shows the mockup's short values (e.g. "L 75 · C 0.16", "2 · 2 · 4 · 6 · 8 px").
  - **Number inputs** clamp: L 0–100, C 0–0.4, hue 0–360 (wrap), round > 0, durations 0–2000.
- [ ] **Step 4: Run the tests and gates.**
  - Run: `bun run test && bun check && bun lint`.
  - Expected: PASS.
- [ ] **Step 5: Commit.**
  - Message: `feat(theme): editors for layers, text, accent, status, aliases, radius and motion`.

### Task 9: End-to-end check and docs

**Files:**

- Modify: `CLAUDE.md`. In the UI paragraph, add one line: `tokens.css` is generated by `/dashboard/theme` and kept in sync with `DEFAULT_THEME` by a test.

- [ ] **Step 1: Check the page in the browser pane.**
  - Open `/dashboard/theme` on the user's running dev server (ask for the port if it isn't 5173; don't start another server). Sign-in is the user's.
  - Check that:
    1. the page renders with no console errors;
    2. dragging the layer curve updates the preview and leaves the editor chrome unchanged;
    3. the hue slider recolors only the preview;
    4. Copy CSS, then paste over `packages/ui/src/tokens.css` (default theme): `git diff` is empty;
    5. the mobile preset shows the preview first and the "Theme" bottom tab.
  - Take one desktop screenshot and one mobile screenshot as proof.
- [ ] **Step 2: Run the final gates.**
  - Run: `bun run test && bun check && bun lint && bun run build`.
  - Expected: all pass.
- [ ] **Step 3: Commit.**
  - Message: `docs: theme generator in CLAUDE.md`.
