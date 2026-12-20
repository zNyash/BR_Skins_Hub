# Theme editor redesign

Project 2 of 3 in the settings and theme editor rework (project 1:
`2026-12-20-settings-window-design.md`; the theme model: `2026-12-18-player-themes-design.md`).
Project 3, advanced themes (raw import, template download, "Download my theme", guide page), is
its own spec and stays out of this one.

Mockups: [Theme Editor Mockups](https://claude.ai/artifact/FfNxwtcpL7sP6Lxt7YxVcE). The chosen
boards are **Desktop 1: picker floats beside the panel** (`Main.dc.html`), **Phone** and
**Picker D**. Desktop 2 and 3 (picker inside the list, picker taking over the panel) were rejected.

## Why

The theme editor works, but it's one long column of collapsible groups (Layers, Text, Accent,
Status, Overlay, Aliases), each a stack of segmented controls and number boxes. Colors are edited
as numbers, "hand-picked" is a separate mode with a text field, setting a layer by hand hides
behind a small pin button, and nothing can be undone. Players get lost in it.

The goal is a Figma-style panel: short rows with a swatch each, a real OKLCH color picker that
opens from a row, layers set by the curve or by hand, and undo.

## Goals

- A 360 px side panel (a drawer on phones) of sections with short swatch rows. Clicking a row
  opens one color picker next to the panel.
- An OKLCH picker that shows only colors a screen can show, with sliders and fields for exact
  values, before/now, the theme's own colors to copy from, and a box that takes any CSS color.
- One idea per color: it either **follows my page** (moves with the page hue, and intensity scales
  it where intensity applies) or is **exact** (stays as picked). This replaces "derived" vs
  "hand-picked" and the hue source switch.
- Layers come from the curve, and any layer can be set by hand; "By hand" sets all seven.
- Undo and redo for everything in the editing session.
- Intensity gets its control in the editor, next to hue.
- `/dashboard/theme` (the site default generator) uses the same panel, with Radius and Motion
  sections added.
- A cleaner saved format (version 2), with every saved theme migrated and old files still
  importable.

## Non-goals

- Project 3: raw import, template download, "Download my theme", the guide page.
- Wide-gamut (P3) colors. The picker works in sRGB.
- An eyedropper, readability shading inside the picker, presets, new tokens.
- Blocking unreadable themes. Readability still only warns.
- Changing where the editor opens, the settings window flow, copying themes, or staff editing.

## Anti-goals

- A saved theme that looks different after the migration (at the intensity it's shown with).
- A picker slider with gaps in the middle of its track.
- Two controls for the same value on screen at once (the settings window's hue and intensity stay
  hidden while the editor is open, as today).
- Losing work: Cancel and leaving the page still ask when something changed.

## Approaches considered

- **A. New panel on today's format.** Map "follows / exact" onto the current tokens (page or
  offset hue vs fixed hue or hand-picked). No migration, but the format keeps two kinds of color,
  three hue sources and two chroma modes per token, and intensity needs extra rules to skip
  fixed-hue tokens.
- **B. New panel on a version 2 format (picked).** Every color becomes one shape. Saved themes are
  migrated once, and parsers upgrade any version 1 theme or file they read, so exported files keep
  working. The user prefers a cleaner format now, before project 3 builds import and export on it.
- **C. Reskin.** Today's controls inside popovers plus the new picker. Least work, but the control
  stacks stay, layers by hand stays hidden and the dashboard keeps the old look.

## Format, version 2

Every color is one shape:

```ts
type Color = {
	l: number; // 0–100
	c: number; // 0–0.4
	h: number; // follow: offset from the page hue, −180–180; exact: degrees, 0–360
	alpha?: number; // 0–1, missing = 1
	follow: boolean;
};
```

The theme:

- `version: 2`.
- `layers`: `l` (the lightness series, as today; its `pins` stay in the format but the editor
  doesn't expose them, as today), `chroma` (`series` | `{ kind: "fixed", c }` |
  `{ kind: "follow", factor }`, as today: these are the curve's chroma modes), `hue:
{ follow: boolean; h: number }` (same meaning as a color's), `overrides: Partial<Record<LayerName,
Color>>` (layers set by hand).
- `text`, `textMuted`, `accent`, `onAccent`, `overlay`: `Color`.
- `status`: per name `{ matchAccent: boolean; h: number; color: Color; on: Color | null }`
  (`linked` renamed, so it isn't confused with the follow link). A status `h` is always absolute
  degrees, as in version 1, and its hue field shows degrees.
- `aliases`: `{ ref: PaletteName } | { custom: Color }`.
- The site theme (dashboard) adds `radius` and `motion`, unchanged.
- Export file: `{ version: 2, theme, hue }`.

### Upgrading version 1

One pure function upgrades a version 1 theme; every parser (player themes, the export file, the
dashboard's JSON import and its saved draft) accepts version 1 and 2 and returns version 2.

- `derived` with hue `page` → `follow: true, h: 0`; `offset` → `follow: true, h: deg`; `fixed` →
  `follow: false, h: deg`.
- `derived` chroma `fixed` → `c`; `follow` → `c = l × factor` (the value it resolves to today).
- `manual` → its parsed OKLCH, `follow: false`.
- Status `linked` → `matchAccent`.

The rule that must hold: for every version 1 theme, the CSS emitted from the upgraded theme equals
the CSS emitted today, at intensity 1. Test it with the default theme and the sample Gruvbox and
GitHub Dark themes in the repo root (`gruvbox-theme.json`, `github-dark-theme.json`) as fixtures.

### Intensity in version 2

Intensity scales the chroma of the layers and of `text` / `textMuted`, only where they follow the
page: the curve's layers when `layers.hue.follow` is on, and each override or text color with
`follow: true`. Accent, on-accent, status, overlay and aliases are never scaled (project 1's rule).
An exact color is never touched.

Since project 1 reset `chroma_scale` to 1 for every themed player, no page changes when this ships.
The one difference from today: a version 1 layer or text color with a fixed hue was scaled, and
now it's exact and isn't.

### Migration

- Ship the code that reads both versions first, then run a one-off Convex internal mutation that
  rewrites every `playerThemes.theme` to version 2. It takes `{ dry: boolean }` and lists the
  changes, like the other migrations in `convex/migrations.ts`.
- Rows already on version 2 are skipped. A row that doesn't parse is left as is and listed (the
  site already treats it as no theme).
- `updated_at` / `updated_by` are left alone: the theme didn't change.
- Run it right after the deploy. Until then a save from the new editor sends version 2 while the
  row holds version 1, and the "Based on X" credit is cleared when the saved text differs from the
  stored one. That short window is accepted.
- `DEFAULT_THEME` is rewritten as version 2. The test that keeps it equal to `tokens.css` must still
  pass with no change to `tokens.css`.

## The panel

Layout from the **Desktop 1** mockup. 360 px wide on the right on wide screens (it still sets
`--theme-editor-inset`, so the page makes room). The drawer and pill on phones stay as they are.

**Header**: the title ("Your theme", or the staff title), Undo, Redo, the ⋯ menu (Import JSON,
Export JSON, Reset to site default, as today), Close.

**Sections**, each a small uppercase title over rows. A row is a 20 px swatch, the name, a short
value on the right, and the follow icon (linked chain, or a crossed chain for exact) where it
applies. Clicking a row opens the picker for it. The open row is highlighted.

1. **Page color**: Hue (the existing hue strip) and Intensity (0–200 %, step 5, the shadcn Slider).
   These keep the site's usual slider look; the picker's tall tracks are only in the picker. Under them, one line on what
   intensity does. It says "Scales the layers and text. Exact colors stay as picked." When every
   layer and text color is exact, it says "This theme picks every color by hand, so intensity
   doesn't change it."
2. **Layers**: a Curve / By hand switch.
   - Curve: a summary card (a small curve, "Lightness 12 → 44", "Chroma follows lightness · Hue:
     page") that opens the curve editor in the same floating spot as the picker: from, to,
     rounding, the curve, linear, the chroma mode (follows lightness, curve, fixed) and the layer
     hue (follows page with an offset, or exact). Then the seven layer rows. Opening a layer's
     picker and changing it sets that layer by hand: its row gets a dot, and its picker has a
     "Back to curve" button.
   - By hand: the seven rows only. Switching to By hand sets every layer by hand from its current
     color. Switching back to Curve drops all of them. Both are one undo step, so neither asks.
   - The switch shows By hand when all seven layers are set by hand, Curve otherwise.
3. **Text and accent**: text, text-muted, accent-color, on-accent.
4. **Status**: success, warning, error with their on-colors, and destructive. A status that matches
   the accent shows "matches accent", and its on-color row is hidden (it follows on-accent). Its
   picker has a "Match accent" switch at the top. While it's on, the picker shows only the hue
   slider. Turning it off unlocks the full picker, starting from the current color.
5. **Overlay**: one row.
6. **Advanced: aliases**, collapsed: "25 mapped" (or "N mapped, M custom"). Open, each alias is a
   row with a menu of palette colors or Custom, which opens the picker.

**Footer**: the readability badge ("2 hard to read", hidden when everything passes). It opens the
contrast list in the floating spot, and clicking a pair opens the picker for its foreground color.
Then Cancel and Save.

## The picker

Picker D from the mockups, about 280 px wide, on layer-2. Top to bottom:

1. **Title row**: a small split swatch with before (the color when the picker opened) and now, side
   by side; the color's name; Close.
2. **Square**: lightness from top (100) to bottom (0), chroma from left (0) to right (0.37), at the
   current hue. Colors outside sRGB are striped. Under it, one short line: "Striped: most screens
   can't show it."
3. **Sliders**, each with a number field on the right:
   - L and C: the track shows the color across the range, with the part outside sRGB striped (it
     can only be at the ends, so there are no gaps).
   - H: each hue drawn at the most chroma it can show at this lightness, so the track never has
     gaps. The field shows the offset ("+30°") when the color follows the page, and degrees when
     it's exact.
   - α: over a checkerboard.
4. **From this theme**: swatches of the theme's own colors (the layers, text, text-muted, accent).
   Clicking one copies its L, C, H, alpha and follow setting.
5. **Any CSS color**: shows the color as `oklch(...)`. It takes hex, rgb(), hsl() or oklch(); Enter
   or blur applies it and makes the color exact. A value that doesn't parse shows an inline error
   and changes nothing.
6. **Follow toggle**: "Follows my page" or "Exact color", with one line under it. For layers and
   text: "Moves with your page hue. Intensity scales it." For other colors: "Moves with your page
   hue." Exact: "Stays exactly as picked." Switching never changes how the color looks now: exact
   → follow stores `h = hue − page hue`, follow → exact stores the absolute hue.

Behaviour:

- **Out of gamut**: dragging the square or a slider into the striped part keeps the hue and lowers
  chroma to the most the screen can show at that point. A typed or imported color outside sRGB is
  kept as is, and the note under the square reads "This color is outside most screens."
- **Keyboard**: the square is a 2D slider (arrows move by one step, Shift by ten). Each slider and
  field works from the keyboard. Esc closes the picker, a second Esc closes nothing more.
- **Placement on desktop**: it floats left of the panel with a small arrow at its row, lined up
  with the row and kept inside the window. Clicking another row moves it there. It closes with
  Close, Esc, or a click on the page outside it and the panel.
- **Phones**: the drawer slides to the picker as its own screen, with a back arrow to the list
  (mockup **Phone**). The curve editor and contrast list open the same way.

## Undo

- Undo and Redo buttons in the header, and Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z and Ctrl+Y while focus is
  in the panel or picker but not in a text field (text fields keep their own undo).
- Every change is a step: hue, intensity, each color, the curve, the switches, Import and Reset.
  A drag or a slide is one step; typing in a field is one step when it's applied.
- The history lasts for the editing session: Save, Cancel and leaving the page clear it. It keeps
  the last 100 steps.
- Undo past the start brings the draft back to how it opened. The draft counts as unchanged then.

## Fixes folded in from project 1

- Cancel on an untouched editor no longer asks "Discard your theme changes?". The hue and intensity
  carried over from the settings window are the editor's starting point, not a change. They still
  save with the theme, and the window still keeps them pending if the editor is cancelled.
- The intensity note says what it affects, as in the Page color section above.

## The dashboard generator

`/dashboard/theme` uses the same panel and picker, as a column on the right of its preview, with
two more sections after Advanced: **Radius** and **Motion**, their current controls restyled into
rows. Its Page color section has Hue only: the site default has no intensity, and the hue there only
previews the default on any hue, as today. Its actions stay: Copy CSS, Import JSON, Export JSON and Reset, plus undo. Its saved draft in
local storage is read through the same parser, so an old draft upgrades.

## Constraints

- The browser never talks to Convex. Saves go through the existing routes (`/api/me/theme`,
  `/api/players/[osuId]/theme`), which validate version 2 and still cap the body at 32 KB.
- Only values re-emitted from parsed numbers reach the CSS (as today).
- shadcn-svelte primitives first: Popover for the floating spot, Slider, Switch, Toggle Group,
  Collapsible. Check the catalog before building anything custom.
- Layers one step above their parent: the panel on layer-1, the picker and other floating content
  on layer-2, fields inside the picker on layer-3.
- 4 px spacing grid, same gap at every level.
- Every string through `t()`, English and Portuguese.
- Motion: the picker moves between rows and opens with the site curve (`expoOut`), and respects
  reduced motion.

## Left to the builder

- File and component names. Put the picker and panel parts in `$comp/theme/`, replacing the old
  group cards, token editor and hue source and chroma controls once nothing uses them.
- How the history stores steps (whole snapshots or patches), within the rules above.
- How the migration gets at the upgrade function from Convex (import it, or run it from a script
  that feeds an internal mutation).
- How the square and tracks are drawn (canvas or CSS), as long as they redraw smoothly while
  dragging.
- Lean tests: the upgrade (CSS unchanged for the fixtures), the version 2 schema, intensity's
  follow rule, the gamut clamp, and the history (steps, coalescing, the start state counting as
  unchanged).
