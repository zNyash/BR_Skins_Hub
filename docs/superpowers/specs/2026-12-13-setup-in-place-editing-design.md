# Setup tab: in-place editing and the new tablet editor

Roadmap: "Setup & devices" → "Remake the editing of Tablet device" (and "Editable OTD filters").
Also does most of "Architecture refactor" card 4 · Setup card draft (the dialog it was about goes away).

Prototypes (dev-only, `bun run dev`): `/lab/tablet-editor` (the tablet editor alone) and
`/lab/setup-tab` (the whole tab, cards editing in place, "All at once" picked). Their code in
`src/routes/lab/` is the reference for this spec and is deleted when the feature ships.

## Intent

The tablet dialog is cluttered and overwhelming at first glance. The user wants it simple while keeping
the automatic fill from OpenTabletDriver, plus filters you can enter by hand. And editing should not
pull you away from the page: the cards turn into their editors where they are, and the unsaved bar
saves them, like the rest of the profile.

## Goals

- Edit on = every Setup card is its editor, in place, at its own width and column. Edit off = the
  visitor view.
- One Save on the unsaved bar saves every changed card; then Edit switches off and the cards show the
  saved data.
- The new tablet editor (design below). The other cards get plain in-place forms with their current
  fields for now; each gets its own editor later.
- Importing a `settings.json` links the tablet to its catalog device when the names match.
- Filters can be added by hand: from a list of known OpenTabletDriver filters, or free-form.

## Non-goals

- Custom editors for keyboard, mouse, monitor, in-game and PC (later, one by one).
- Syncing the known-filter list from OpenTabletDriver plugin metadata (the list is a static file for
  now; see "Known filters").
- Any change to the visitor view of the cards.

## Anti-goals

- A modal, or a "discard your changes?" prompt, anywhere on the Setup tab.
- A card changing width or column when it opens, or the page jumping under the cursor.
- Six empty editors on a fresh setup.

## Decisions (from the gap rounds)

- Q1 in place, not a dialog. Q2 every card, tablet editor first. Q3 all at once.
- Q4 Edit off: hovering your own card shows a faint pencil; clicking it switches Edit on (one click).
- Q5 plain in-place forms for the other cards meanwhile.
- Q6 after a successful Save, Edit switches off (and is remembered off, like the toggle).
- Q7 with Edit on, a card with no data shows its "Add …" prompt; clicking it opens that card's editor
  until Edit goes off.
- C12 no close buttons, Escape or click-outside: the Edit toggle is the only way in and out. Switching
  it off with unsaved changes shakes the bar.
- C13 the pencil shortcut keeps that card where it is on screen and focuses its first field.
- C14 switching Edit on/off keeps the card nearest the top of the screen in place.
- C15 cards keep their shapes and columns (below).
- C16 the plain forms keep everything the dialog has today: rapid trigger (+ split release), raw
  input, PC storage, main input.
- C17 the Setup dialog is removed; the Setup tab uses the profile's unsaved guard like About/Links.
- Import links the device on a whole-name match (done in the lab: `importedTabletDevice`).

## Behaviour

### Edit mode

- The existing Edit toggle in the tab row turns it on and off for the whole profile, as today.
- With Edit on, each Setup card with data renders its editor in place; a card without data shows its
  "Add …" prompt, which opens that card's editor.
- Edit off: the owner sees the visitor view. Hovering (or focusing) one of their cards shows a faint
  pencil (opacity 0 → 0.7); clicking it switches Edit on, keeps that card's screen position and puts
  the cursor in its first field.
- Switching Edit off with unsaved changes: the bar shakes, Edit stays on (existing `guard.allow()`).

### Saving

- The unsaved bar appears on the first change, like About. Reset puts every Setup card back; Edit
  stays on.
- Save sends the changed cards, then, if all succeeded, switches Edit off: the cards show the saved
  data, with the "Profile saved" toast. If a card failed, Edit stays on, its error shows as a toast and
  the draft is kept (existing guard behaviour).
- Leaving the page or switching profile tabs with unsaved changes behaves as on About (shake).

### Layout (C15)

- Cards never change width or column when they become editors; they only grow taller, so only content
  below them moves.
- The board is rows, not one grid: a full card alone; two halves side by side; or the tall tablet
  beside a stack of halves (Mouse over Monitor). The tablet and the stack are two independent columns,
  so growing one never stretches the other. While either side is being edited the row stops
  stretching and the tall tablet's drawing keeps a 10rem minimum.
- Editors size to their slot with container queries, not the viewport: at half width the tablet
  editor puts the drawing above the Size/Centre/Rotation rows; with room, side by side.
- Moving cards glide (translate only, never scale) with `--duration-slow` and the site curve; reduced
  motion snaps.
- Scroll: when Edit toggles (or a card opens from the shortcut) the anchor card keeps its on-screen
  position: measure its layout top (offsets, which ignore the glide) before and after, `scrollBy` the
  difference. The board sets `overflow-anchor: none` so the browser's own anchoring doesn't fight it.

## The tablet editor

Top to bottom, one page (no tabs: switching tabs reflowed the editor):

1. Header: "Tablet" and an **Import** button (popover). The popover: "Choose settings.json", where the
   file is for the visitor's OS with a copy button, and the per-OS paste tip ("Copy the path, then …").
   Dropping a file anywhere on the editor also imports (a dashed overlay says so). The popover closes
   as soon as a file comes in.
2. **Model**: the catalog device row (picture, name, "From the catalog · W × H mm", "Change") or the
   device picker; then the "This is my main input" switch.
3. **Area**: the live drawing beside (or above, when narrow) three labelled rows: Size `W × H mm`,
   Centre `X , Y mm`, Rotation `°` filling the row. Number inputs: no spinners, 8px side padding,
   tabular digits. Without a catalog device, a folded "Tablet size" row holds full width/height.
4. **Filters**: collapsed rows with a one-line summary ("Latency 0 ms · Strength 3 · +4"). Opening a
   row grows its panel (0fr → 1fr rows), the summary folds away and the chevron turns, fields settle
   in 20ms apart (capped). "Add filter" is a menu: the known filters (already-added ones disabled), a
   separator, then "Custom filter". Adding a row grows it in; removing folds it out. Known filters get
   typed fields (number + unit, on/off switch); custom and unknown imported ones get a name plus
   Setting/Value rows with "Add setting". Motion uses the site tokens; reduced motion only fades.

Import: the area and the turned-on filters fill in; if exactly one catalog device has the file's
tablet name (case and punctuation ignored) it is linked, else the name goes in as typed (the server
still links on save). The toast offers Undo. A file with several tablets asks which one.

### Known filters

A static list in the app (path, display name, one-line blurb, fields with property, label, kind
number|bool, unit, default). The lab's five are placeholders: the builder replaces them with the real
property names and defaults from the plugins' sources (Devocub Antichatter, Radial Follow, Bezier
Interpolator, Temporal Resampler, Hawku Smoothing, plus any other common one). Stored data is
unchanged: `filters: { path, settings: { property, value }[] }[]`, so known, custom and imported
filters are the same shape.

## Approaches

1. **One editor per card, each registered with the guard (picked).** Same as About/Links; Save sends
   the changed cards (one PATCH body, as today's `SetupPatch`, built from every dirty card). Simple,
   and a card's editor can be swapped for a custom one later without touching the others.
2. One draft for the whole setup: one registration, but every custom editor would have to reach into
   a shared object, which is what card 4 wanted to avoid.

## Shape (for the builder)

- `setup-panel.svelte` learns the in-place mode from the lab's `setup-board.svelte` (rows, slots,
  pencil shortcut, glide, anchoring); the Setup dialog and its register-asking path go away.
- The tablet editor moves from `src/routes/lab/tablet-editor/` into the profile route's components,
  with `filter-list.svelte` and the known-filter list. It keeps `registerEditor`; `onDone` and
  `onClose` are no longer needed (Edit owns open/close).
- The plain form grows the missing fields (C16) and becomes the editor for the five other cards.
- The client half of a card edit (load from saved, side state like rt/raw input, dirty, build the
  patch) lives in plain `.ts` next to each editor, tested there (card 4's intent).
- Save-then-Edit-off: the page switches Edit off after a fully successful `guard.save()`.

## Tests

- `importedTabletDevice` (done) and the existing `importedTablet` / `parseOtdSettings` tests.
- The board's row grouping from `setupLayout` output (full, pair, split), as a plain function.
- Each card's patch builder (keyboard rt/release, raw input, main input, storage, tablet filters).
- A browser test: Edit on shows editors, a change shows the bar, Save switches Edit off.

## Left to the builder

- The real known-filter list (above).
- Exact first-field focus for the pencil shortcut on cards whose first control is the device picker.
- Delete `src/routes/lab/` and the setup dialog's tests once the new tests cover the same ground.
