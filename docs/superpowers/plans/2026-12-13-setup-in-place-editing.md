# Setup in-place editing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** With the profile's Edit toggle on, every Setup card becomes its editor in place (the new tablet editor for the tablet, plain forms for the rest), saved from the unsaved bar, after which Edit switches off.

**Architecture:** Each card editor is a `createDraft` registered with the page's unsaved guard (like About/Links) and sends its own `PATCH /api/players/:id/setup`; the guard reloads once. The editing logic lives in two plain modules (`tablet-draft.ts`, `card-draft.ts`) with colocated tests; the components only bind to them. `setup-panel.svelte` renders rows (a pure `setupRows`) so a card never changes width or column. Main input is one shared draft owned by the panel, because it spans two cards.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind v4 (container queries), Convex, Vitest (server + Playwright client projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-13-setup-in-place-editing-design.md`. Reference implementation (behaviour and styling to copy): `src/routes/lab/tablet-editor/` and `src/routes/lab/setup-tab/`, deleted in Task 9.

## Global Constraints

- Svelte 5 runes only; logic in plain `.ts` with colocated `*.test.ts`; components bind to it.
- Motion uses `--duration-fast|base|slow` and `--ease-out` (`expoOut` in JS); every animation has a `prefers-reduced-motion` path (snap or fade only).
- No modal and no "discard your changes?" prompt on the Setup tab (anti-goal).
- An open card never changes width or column (anti-goal); editors size with container queries (`@container`, `@lg:`, `@xl:`), not `sm:`/`md:`.
- Spacing on the 4px grid; tokens from `packages/ui/src/theme.css` only.
- Copy, verbatim: "Add {card}…", "Choose settings.json", "Copy the path, then {howTo}", "Drop settings.json to fill this in", "Filled in from {name}", "Linked to the catalog.", "Add filter", "Custom filter", "Add setting", "No filters. Most players use one smoothing filter, or none.", "This is my main input".
- Pre-commit hook runs `bun fmt --staged` → `bun lint` → `bun check`; never `--no-verify`. Commits `type(scope): summary`, no Claude co-author trailer.

## Review Focus

- Turning on "main input" in the Tablet editor while the Mouse is main: both editors must agree (only one switch on) and one Save sends one `main_input`. → Task 4 test `main input moves between cards`.
- Saving when one card's request fails and another's succeeds: Edit must stay on and the failed draft kept. → Task 1 test `doesn't call onSaved when any editor failed`.
- Importing a `settings.json` when the device catalog can't load: the import still fills area and filters, the name goes in as typed. → Task 3 test `falls back to the typed name without a catalog`.
- Clearing a number field: the value is removed, never saved as `0`; emptying every field of a card removes the card. → Task 4 test `empty values are dropped and an empty card is null`.
- Removing every filter: the stored card loses `filters`; the visitor view shows "No filters". → Task 3 test `removing every filter sends an empty list`.

---

### Task 1: Guard calls `onSaved` after a fully successful save

**Files:**

- Modify: `src/lib/unsaved/guard.svelte.ts`, `src/lib/unsaved/context.svelte.ts`, `src/routes/(public)/player/[osuId]/+page.svelte`
- Test: `src/lib/unsaved/guard.svelte.test.ts`

**Interfaces:**

- Produces: `GuardOptions.onSaved?: () => void`; `provideGuard` accepts `onSaved` in its `Pick<…>`.

- [ ] **Step 1: Write the failing tests** in `guard.svelte.test.ts`: `calls onSaved once after every dirty editor saved` (two dirty editors resolving → `onSaved` called once, after the reload) and `doesn't call onSaved when any editor failed` (one rejects → not called; the failed editor still dirty).
- [ ] **Step 2: Run** `bunx vitest run src/lib/unsaved/guard.svelte.test.ts` → the two new tests FAIL.
- [ ] **Step 3: Implement**: in `save()`, after the fulfilled editors are reset and only when `failed.length === 0`, call `options.onSaved?.()`. Pass it through `provideGuard`.
- [ ] **Step 4: Run** the same command → PASS.
- [ ] **Step 5: Wire the profile**: in `+page.svelte` pass `onSaved: () => { editing = false; rememberEditMode(false); }` (spec Q6). `rememberEditMode` is in `../edit-mode.ts`.
- [ ] **Step 6: Commit** `feat(profile): switch Edit off after a successful save`.

### Task 2: `setupRows` groups the layout into rows

**Files:**

- Modify: `src/lib/setup/setup.ts`
- Test: `src/lib/setup/setup.test.ts`

**Interfaces:**

- Consumes: `setupLayout(present): { id: CardId; shape: Shape }[]` (existing).
- Produces: `export type SetupRow = { key: CardId; kind: "full" | "pair" | "split"; items: { id: CardId; shape: Shape }[] }` and `export function setupRows(layout): SetupRow[]`.

- [ ] **Step 1: Write the failing tests**: `a tall card takes the halves after it as its stack` (all six cards → `[full keyboard] [split tablet,mouse,monitor] [full in_game] [full pc]`), `two halves make a pair` (mouse+monitor+in_game without tablet → `[pair mouse,monitor] [full in_game]` per `setupLayout`), `a lone card is full` (only pc). Keys are the first item's id.
- [ ] **Step 2: Run** `bunx vitest run src/lib/setup/setup.test.ts` → FAIL.
- [ ] **Step 3: Implement** (algorithm in `src/routes/lab/setup-tab/setup-board.svelte`, `groups`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(setup): group the setup layout into rows`.

### Task 3: Known filters and the tablet draft

**Files:**

- Create: `src/lib/setup/known-filters.ts`, `src/routes/(public)/player/[osuId]/tablet-draft.ts`
- Test: `src/routes/(public)/player/[osuId]/tablet-draft.test.ts`

**Interfaces:**

- Consumes: `importedTablet`, `importedTabletDevice`, `normalizeModel`, `LinkedDevice` (`$lib/setup/setup`), `PickerDevice` (`$lib/setup/device-catalog`), `OtdProfile` (`../otd`), `draftFromCard`, `Draft` (`./setup-fields`).
- Produces (known-filters): `KnownField`, `KnownFilter` types as in the lab file, `KNOWN_FILTERS: KnownFilter[]`, `knownFilter(path): KnownFilter | undefined`.
- Produces (tablet-draft):
  - `type TabletDraft = { card: Draft; linked: LinkedDevice | PickerDevice | null; keptModel: string | null }`
  - `tabletDraftFrom(saved: Setup["tablet"], linked: LinkedDevice | null): TabletDraft` (filters cloned, `filters ??= []`)
  - `pickDevice(d, device)`, `unlinkDevice(d)`, `typeModel(d, value)`, `keepTyped(d)`: mutate `d` exactly as the lab editor's handlers do
  - `applyImport(d, profile: OtdProfile, catalog: readonly PickerDevice[]): PickerDevice | null` (returns the linked device for the toast)
  - `tabletChanged(a, b): boolean` (card fields, filters and linked id)
  - `tabletPatch(d): SetupPatch` → `{ tablet: card }` with null/undefined dropped, `filters` kept even when `[]`

- [ ] **Step 1: Fill `KNOWN_FILTERS` with real data.** For Devocub Antichatter, Hawku Smoothing, Radial Follow, Bezier Interpolator, Temporal Resampler (and any other filter listed as popular in the OpenTabletDriver plugin repository `github.com/OpenTabletDriver/Plugin-Repository`), read the plugin's source: the `Path` is the C# full type name as `settings.json` stores it, each `[Property("…")]` gives a field, the property's initializer or `[DefaultPropertyValue]` its default, `[Unit("…")]` its unit, `bool` → `kind: "bool"`. Blurbs: one plain line each. Keep the lab file's shape.
- [ ] **Step 2: Write the failing tests** in `tablet-draft.test.ts`: `import links the one catalog device with the file's name`, `falls back to the typed name without a catalog` (catalog `[]` → model = file name, `linked` null, area and filters filled), `import keeps the link when the file names the linked tablet`, `picking a device sets model and clears keep-as-typed`, `unlinking keeps the name as typed`, `typing back to a kept name restores the flag`, `removing every filter sends an empty list` (`tabletPatch` → `tablet.filters` equals `[]`), `tabletChanged ignores key order and nulls`.
- [ ] **Step 3: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/tablet-draft.test.ts"` → FAIL.
- [ ] **Step 4: Implement** the module from the lab editor's `pickDevice`/`unlinkDevice`/`applyProfile`/`bind:query` logic (`src/routes/lab/tablet-editor/tablet-editor.svelte`).
- [ ] **Step 5: Run** → PASS.
- [ ] **Step 6: Commit** `feat(setup): known OpenTabletDriver filters and the tablet draft`.

### Task 4: Card draft for the other five cards, and the shared main input

**Files:**

- Create: `src/routes/(public)/player/[osuId]/card-draft.ts`, `src/routes/(public)/player/[osuId]/main-input.svelte.ts`
- Modify: `src/routes/(public)/player/[osuId]/save-setup.ts`
- Test: `src/routes/(public)/player/[osuId]/card-draft.test.ts`, `src/routes/(public)/player/[osuId]/main-input.svelte.test.ts`

**Interfaces:**

- Consumes: `keyboardBody`, `rtMode` (`$lib/setup/setup`), `draftFromCard`, `Draft`, `FIELDS`, `PC_FIELDS`, `RT_OPTIONS`, `MAX_DRIVES` (`./setup-fields`).
- Produces:
  - `type PlainCard = Exclude<CardId, "tablet">`
  - `type CardDraft = { card: Draft; rt: string; splitRelease: boolean; rawInput: "" | "on" | "off" }`
  - `cardDraftFrom(id: PlainCard, setup: Setup): CardDraft` (same reads as the dialog's open effect)
  - `cardChanged(a, b): boolean`
  - `cardPatch(id, d): SetupPatch` → `{ [id]: body }`, body built like the dialog's `cardBody`, null/undefined/`""` dropped, `null` when nothing is left
  - `clearCard(d): void` (empties every field; Save then sends `{ [id]: null }`)
  - `sendSetup(playerId: string, body: SetupPatch): Promise<void>` in `save-setup.ts` (replaces `saveSetup`: only the `PATCH`, no `invalidate`, the guard reloads)
  - `createMainInput(player: () => PlayerWithSkins): MainInputDraft` with `is(card: "tablet" | "mouse"): boolean`, `set(card, on: boolean): void`, and the guard's `Editor` fields (`isDirty`, `reset`, `save` → `sendSetup(id, { main_input })`)

- [ ] **Step 1: Write the failing tests**: in `card-draft.test.ts` `keyboard keeps press and release while RT is off`, `an unchecked split clears the release`, `raw input "" is omitted, "on"/"off" are booleans`, `empty values are dropped and an empty card is null`, `storage drives with empty names are dropped`, `clearCard then cardPatch sends null`; in `main-input.svelte.test.ts` (client project) `main input moves between cards`: from `"mouse"`, `set("tablet", true)` → `is("tablet")` true, `is("mouse")` false, dirty; `set("tablet", false)` → value `null`; `reset()` → back to `"mouse"`, clean.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/card-draft.test.ts" "src/routes/(public)/player/[osuId]/main-input.svelte.test.ts"` → FAIL.
- [ ] **Step 3: Implement** `card-draft.ts`, moving the logic out of `setup-dialog.svelte` (`cardBody`, the open effect); `createMainInput` on `createDraft<MainInput | null>`; `sendSetup` in `save-setup.ts` (its old callers go away in Task 7).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(setup): card draft, shared main input and sendSetup`.

### Task 5: The tablet editor component

**Files:**

- Create: `src/routes/(public)/player/[osuId]/components/tablet-editor.svelte`, `src/routes/(public)/player/[osuId]/components/filter-list.svelte`

**Interfaces:**

- Consumes: Task 3 (`tablet-draft.ts`, `known-filters.ts`), Task 4 (`sendSetup`, `MainInputDraft`), `createDraft`, `registerEditor`, `loadDevices`, `parseOtdSettings`, `otdSettingsHint`, `TabletDiagram`, `DevicePicker`.
- Produces: `<TabletEditor player={PlayerWithSkins} main={MainInputDraft} />`.

- [ ] **Step 1: Port the lab editor** (`src/routes/lab/tablet-editor/tablet-editor.svelte`, `filter-list.svelte`) with its markup, snippets, `<style>`, motion and drag-and-drop, minus: `start`/`onSave`/`onDone`/`onClose` props, the close button, the hand-rolled snapshot. Instead: `const tablet = createDraft<TabletDraft>({ loaded: () => tabletDraftFrom(player.setup?.tablet, player.devices.tablet ?? null), isChanged: tabletChanged, send: (d) => sendSetup(player._id, tabletPatch(d)) })`; `registerEditor({ isDirty: tablet.isDirty, reset: tablet.reset, save: tablet.save })`. Handlers call Task 3's functions on `tablet.draft`. Import: `applyImport(tablet.draft, profile, await loadDevices("tablet").catch(() => []))`, toast and Undo as in the lab (Undo restores a `$state.snapshot` taken before). The main-input switch binds to Task 4's `main` (`checked = main.is("tablet")`, `set("tablet", on)`).
- [ ] **Step 2: Check** `bun check` → 0 errors (the component isn't mounted yet).
- [ ] **Step 3: Commit** `feat(setup): in-place tablet editor`.

### Task 6: Plain card editor

**Files:**

- Create: `src/routes/(public)/player/[osuId]/components/card-editor.svelte`

**Interfaces:**

- Consumes: Task 4 (`card-draft.ts`, `sendSetup`, `MainInputDraft`), `createDraft`, `registerEditor`.
- Produces: `<CardEditor id={PlainCard} {player} main={MainInputDraft} />`.

- [ ] **Step 1: Build `card-editor.svelte`**: the lab's `src/routes/lab/setup-tab/plain-editor.svelte` (header without close button; `@container` grid, `@md:grid-cols-2`) plus everything the dialog had for that card: the device field for linkable cards (catalog row / `DevicePicker`, same handlers as the tablet), keyboard rapid-trigger select + press/release with "Different release value", in-game raw input select, PC storage rows ("Add drive", max `MAX_DRIVES`), the mouse's main-input switch bound to `main`, and a ghost "Clear" button in the header that calls `clearCard` (the bar's Reset undoes it). Draft via `createDraft<CardDraft>` + `registerEditor`, sending `cardPatch`.
- [ ] **Step 2: Check** `bun check` → 0 errors.
- [ ] **Step 3: Commit** `feat(setup): plain in-place card editor and shared main input`.

### Task 7: Setup panel edits in place

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/setup-panel.svelte`, `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte`
- Create: `src/lib/scroll-anchor.ts`
- Delete: `src/routes/(public)/player/[osuId]/components/setup-dialog.svelte`, `setup-dialog.svelte.test.ts`
- Test: `src/routes/(public)/player/[osuId]/components/setup-panel.svelte.test.ts`

**Interfaces:**

- Consumes: `setupRows` (Task 2), `createMainInput` (4), `TabletEditor` (5), `CardEditor` (6), `onSaved` (1).
- Produces: `keepInPlace(find: () => HTMLElement | null, change: () => void): Promise<void>` and `topmostCard(): HTMLElement | null` (first `[data-card]` whose bottom is below the viewport top) in `scroll-anchor.ts`; panel props `{ player, editing: boolean, onPencil: (card: CardId) => void }`.

- [ ] **Step 1: Write the failing browser test** `setup-panel.svelte.test.ts` (pattern: the deleted dialog test, guard in context, `loadDevices` mocked): `Edit on shows each card's editor and Add prompts for empty ones`; `a change shows the bar; Save sends one PATCH per changed card` (mock `$lib/api` `request`); `opening an Add prompt shows that editor until Edit goes off`.
- [ ] **Step 2: Run** `bunx vitest run --project client "src/routes/(public)/player/[osuId]/components/setup-panel.svelte.test.ts"` → FAIL.
- [ ] **Step 3: Implement the panel** from `src/routes/lab/setup-tab/setup-board.svelte`: rows from `setupRows`, the `slot` snippet with `data-card`, editors when `editing` (cards with data, plus Add-prompt cards the user opened, kept in a local `Set` cleared when `editing` turns off), the split row's `split-open` / `md:items-start` and `.tall-diagram` 10rem rule, `animate:glide` on rows, `overflow-anchor: none`, the hover pencil (opacity 0 → 0.7 when not editing, calls `onPencil`). `createMainInput` once here, registered, passed to both editors.
- [ ] **Step 4: Wire `profile-tabs.svelte`**: remove `SetupDialog` and `editingCard`; `setEditing(on)` wraps the change in `keepInPlace(topmostCard, …)`; `onPencil(card)` = `keepInPlace(() => document.querySelector(`[data-card="${card}"]`), () => setEditing(true))` then focuses that card's first `input, button[role=combobox], select`.
- [ ] **Step 5: Run** the test → PASS; `bun run test` → all pass (the dialog's tests are gone with it).
- [ ] **Step 6: Commit** `feat(setup): edit setup cards in place`.

### Task 8: Check it in the running app

- [ ] **Step 1:** `bun run dev`, sign in is skipped in dev (`fcb9a5c`); open your own profile's Setup tab at 1280px and 375px.
- [ ] **Step 2:** Verify, each with a screenshot: Edit off shows the visitor view and a hover pencil; the pencil opens Edit with that card unmoved and focused; Edit on: tablet editor in its half column with Mouse/Monitor unmoved; changing two cards then Save → one toast, Edit off, cards show the new values; a failed save (stop Convex) keeps Edit on; Escape does nothing; switching Edit off while dirty shakes the bar; import a real `settings.json` (link + filters).
- [ ] **Step 3:** Fix what fails in the task that owns it; commit with that task's scope.

### Task 9: Clean up and update the roadmap

**Files:**

- Delete: `src/routes/lab/` (both labs), `src/routes/(public)/player/[osuId]/setup-fields.ts` entries no longer imported (keep what `card-draft.ts` uses)

- [ ] **Step 1:** Delete the labs; `bun lint && bun check && bun run test` → all green.
- [ ] **Step 2:** Commit `chore(setup): remove the editor labs`.
- [ ] **Step 3:** Roadmap (prod): `bunx convex run roadmapCli:list --prod`, then mark "Remake the editing of Tablet device" and "Editable OTD filters" done, note on "4 · Setup card draft" that the dialog is gone and the draft modules exist, add any deferred minors as a card under "Setup & devices".
