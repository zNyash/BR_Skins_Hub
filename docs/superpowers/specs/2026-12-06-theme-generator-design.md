# Theme generator

Settled through `/grill-me` on 2026-12-06. Builds on the UI library ([spec](2026-12-06-ui-library-design.md)).

## Why

`@brskins/ui` drives the whole look through CSS variables, but the values are hand-written oklch literals in `theme.css`. Tuning them means editing numbers blind. The generator is an admin page where every theme value is editable, with curves for the parts that form a series and a live preview. It outputs a CSS file that you paste over the defaults.

It also prepares the third project, **per-visitor site themes**: a theme is one serializable JSON object, so it can later be stored and applied at runtime.

## Goals

- Edit every color token, the radius scale and the motion tokens from one admin page, with nothing locked.
- Series of values (the elevation layers, the radius steps) follow **endpoints + a bezier curve**, and any single step can be pinned by hand.
- A theme can follow the player's `--hue`, ignore it (fixed hues, e.g. Gruvbox), or mix the two per token.
- A live preview with real components, tested across hues, with contrast warnings.
- The output is a readable `tokens.css` that replaces the package's file.

## Non-goals

- Storing themes in Convex, applying a theme to the whole site, or per-visitor themes. That is part 3.
- Light mode. The site is dark-only.
- Type scale, shadows, fonts and chart colors.
- A public showcase page.

## Anti-goals

The generator fails, even if it technically works, if:

- The default theme no longer matches the committed `tokens.css`: the sync test must catch drift.
- A half-edited theme makes the editor itself unreadable.
- Pasting a generated file needs hand fixes before it works.

## Decisions

### Scope

1. **Covered tokens:** all color tokens, the radius scale and the motion tokens (easing curves + durations).
2. **Color tokens:**
   - Layers: `crust`, `surface`, `layer-1…5`.
   - Text: `text`, `text-muted`.
   - Accent: `accent-color`, `on-accent-color`.
   - Status: `success`, `warning`, `error`, their `on-` pairs, and `destructive`.
   - Other: `overlay`.
   - Aliases (decision 9).

### Color model

3. **Layer series.** The 7 layers are one ordered series.
   - **Lightness:** a start value (crust), an end value (layer-5) and a cubic-bezier curve that spreads the steps in between. A straight line is the "fixed step" mode and the default shape.
   - **Chroma:** either its own start, end and curve, or **follows lightness** (`C = L × factor`). Today's layers use `L × 0.0011`.
   - **Pinning:** any step can be pinned to its own value, which takes it out of the curve.
4. **Hue source, per token:**
   - `var(--hue)`, which follows the player's color;
   - `var(--hue)` + an offset in degrees;
   - a fixed hue number.
5. **Hand-picked colors.** Any color token can be set by hand instead, which overrides L, C and H completely.
   - Input: a text field that accepts hex, `rgb()`, `hsl()` and `oklch()`, next to a native `<input type="color">` swatch.
   - The color is converted to oklch. A note shows when it's outside the sRGB gamut.
6. **Single tokens** (text, text-muted, accent, on-accent, overlay): L, chroma (fixed or follows lightness), hue source, or hand-picked. Overlay also has an alpha value.
7. **Chroma formula per token.** Every derived token chooses its own chroma mode: fixed, or follows lightness with its own factor.
8. **Status colors.** By default success, warning, error and destructive share the accent's L and C, each with its own fixed hue. The `on-` colors share `on-accent`'s L and C the same way. Any of them can be unlinked and then edited fully.
9. **Aliases.** The shadcn and semantic aliases (`background`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `border`, `input`, `ring`, `sidebar-*` and their `-foreground` pairs) are a table of dropdowns. Each one points at a palette token or at a custom color. Today's mapping is the default.
10. **Rounding in the output:** L to 1 decimal (%), C to 3 decimals, H to whole degrees. A series also has its own rounding step (`round`, e.g. 1 for whole-% lightness or whole px), applied to every step before output.

### Radius

11. **Radius scale** `xs, sm, md, lg, xl` uses the same model as the layers: start, end, bezier curve, pinning per step. Values are in px, rounded to whole px. `--radius` becomes an alias of `--radius-md`. The steps move from `@theme inline` to a plain `@theme` block, so `rounded-*` utilities read `var(--radius-*)` and the preview can override them in its scope.
12. The three input-group `calc(var(--radius) - 5px)` uses become `rounded-xs`, so no step can go below zero.

### Motion

13. **Easing curves:** `--ease-out` and `--ease-drawer`, edited with the same bezier editor. Here `y` may go outside 0–1 (overshoot).
14. **Durations become tokens:** `--duration-fast` (100ms), `--duration-base` (150ms), `--duration-slow` (200ms).
    - The `duration-fast`, `duration-base` and `press` utilities read them. A new `duration-slow` utility is added. Each duration utility also sets `--tw-duration`, so tw-animate-css enter/exit animations (menus, popovers) keep the same speed.
    - The `duration-100` uses in the menu and popover primitives become `duration-fast`.
    - The `duration-200` uses (navbar, tabs underline, the tab view-transition) become `duration-slow`.
    - `duration-300` (carousel progress) and `duration-700` (logo spin) are one-off, content-specific timings and stay literal.
15. **Motion preview:** each curve and duration has a "play" button that runs a chip press, a drawer slide and a tab underline.

### Output and sync

16. **`packages/ui/src/tokens.css`** is a new file, owned by the generator. It holds the `:root, .dark` color block, the radius steps and the motion tokens. `theme.css` imports it and keeps everything else.
17. **Readable output:** oklch literals with `var(--hue)` where a token follows the hue, grouped and commented. No internal knobs like `--layer-l-step` appear in the CSS.
18. **The default theme** is a TS object holding today's values. A test asserts that generating it produces exactly the committed `tokens.css`.
    - The default reproduces today's values **exactly**, so the first `tokens.css` is a pure move with no visual change. Layers: L from 12 to 44 on `cubic-bezier(0, 0.05, 0.3, 0.15)` with `round: 1` gives 12, 17, 21, 26, 32, 38, 44; chroma follows L × 0.0011. Radius: 2 → 8 on `cubic-bezier(0.1, 0, 0.4, 0)` with `round: 1` gives 2, 2, 4, 6, 8.
19. **Shipping a new theme:** copy the CSS and paste it over `tokens.css`, copy the JSON and commit it as the new default object. The sync test fails if only one of the two was updated.
20. **Drafts** are kept in `localStorage`, wrapped in try/catch, with JSON export and import. Convex storage waits for part 3.

### Preview

21. **Scoped preview.** The editor UI keeps the site's current theme. Only a preview panel uses the draft theme.
    - The generated variables (palette, aliases, radius, motion) are declared **on the preview wrapper itself**, together with its `--hue`. The aliases must be redeclared too, because `--card: var(--layer-1)` resolves where it is declared. That way `var(--hue)` resolves inside the preview and not at `:root`.
    - Components that normally portal (popover, dropdown, toast) are shown inline, or portaled into the preview, so they pick up the scoped variables.
22. **Sample components:** card, buttons (all variants), input, select, list rows, tabs, a popover, a toast, chips, badges for the status colors and a layer staircase.
23. **Hue testing:** a hue slider for the main preview, plus a strip of about 6 mini previews at sample hues side by side. Every mini preview is its own scope.
24. **Contrast:** APCA (Lc), warnings only, never blocking. It checks text and text-muted on every layer, on-accent on accent, and each `on-` status pair. Warning levels: Lc < 60 for text and on-colors, Lc < 45 for text-muted.

### Page and code

25. **Route:** `/dashboard/theme`, a new "Theme" item in the dashboard rail with no count. It's admin-only through the existing dashboard gate.
26. **Layout:**
    - Controls on the left, grouped: Layers, Text, Accent, Status, Aliases, Radius, Motion, Output.
    - The preview is on the right and sticky.
    - On mobile the preview stacks above the controls and gets a collapse toggle.
    - Output: "Copy CSS", "Copy JSON", "Import JSON", "Reset to default".
    - The exact layout is mocked up and confirmed before the plan is written.
27. **The logic** is plain `.ts` modules with colocated tests, in the route folder:
    - the theme model and types;
    - bezier evaluation (`y` at a given `x`);
    - color parsing and conversion (sRGB ↔ oklch, gamut check), written in-house with no `culori`;
    - APCA;
    - CSS output;
    - the default theme.
    - They move into `@brskins/ui` when part 3 needs them at runtime.
28. **Curve editor:** a generic `@brskins/ui/curve-editor` component.
    - SVG with two draggable handles, arrow keys to nudge the focused handle, and numeric inputs for `x1 y1 x2 y2`.
    - Optional dots that mark where the series' steps fall on the curve.
    - Props: a bindable `value: [x1, y1, x2, y2]`, an optional y range, and `samples`. It follows the package contract: `class`, props forwarded to the root, bindable `ref`.

## Theme shape (sketch)

```ts
type Bezier = [x1: number, y1: number, x2: number, y2: number];
type Series = {
	from: number;
	to: number;
	curve: Bezier;
	round: number;
	pins: Partial<Record<string, number>>;
};
type HueSource =
	{ kind: "page" } | { kind: "offset"; deg: number } | { kind: "fixed"; deg: number };
type Chroma = { kind: "fixed"; c: number } | { kind: "follow"; factor: number };
type Token =
	| { kind: "derived"; l: number; chroma: Chroma; hue: HueSource; alpha?: number }
	| { kind: "manual"; css: string };

type Theme = {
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
	status: Record<StatusName, { hue: number; linked: boolean; color: Token; on: Token }>;
	overlay: Token;
	aliases: Record<AliasName, { ref: PaletteName } | { custom: Token }>;
	radius: Series;
	motion: {
		easeOut: Bezier;
		easeDrawer: Bezier;
		durations: { fast: number; base: number; slow: number };
	};
};
```

The final shape is settled in the plan. `version` exists so that part 3 can migrate stored themes.
