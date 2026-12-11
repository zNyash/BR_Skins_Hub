# One unsaved-changes guard (architecture refactor #1)

Roadmap: "Architecture refactor: deepen modules" → card "1 · One unsaved-changes guard".

## Why

The profile and the dashboard each have their own unsaved-changes guard
(`player/[osuId]/unsaved-guard.svelte.ts`, `dashboard/unsaved.svelte.ts` + `derive.ts`
`shouldBlock` / `onlyTabChanged`). They copy each other's rules, have drifted, and the profile side has
no tests. The Setup dialog registers with neither, so the back button, a reload or closing the tab
throws its edits away silently.

The user also wants profile editing to move to the dashboard's unsaved bar, Discord-style: blocked
navigation shakes the bar instead of asking. The current profile forms are a mess; this is the first
step of reworking how profile cards are edited (#3 profile field editor and #4 setup card draft come
later).

## Goals

- One guard module owns "this page has unsaved work": the registered editors, the bar's state
  (dirty, saving, status, shake), and what to do with a navigation. Both pages use it.
- The profile shows the same unsaved bar as the dashboard.
- The Setup dialog is guarded.
- Colors are previewed live and only saved from the bar.
- Fewer tests, at the guard's interface.

## Non-goals

- Redesigning the profile cards (#3) or the Setup dialog (#4).
- Keeping profile drafts alive across tab switches (that is #3 growing into it later).
- Changing the dashboard's behaviour.
- Moving the `?q=`/`?tab=` URL handling (#2). `onlyTabChanged` moves with the guard but keeps its
  logic.

## Anti-goals

- Two different bars, or two different wordings, on the two pages.
- An unsaved-changes "discard?" dialog anywhere except the Setup dialog.
- Any profile toggle (Preferences) being blocked by the guard.

## Behaviour

Decided with the user (Q/C tags from the conversation):

**Bar (C7).** The dashboard's bar, unchanged: "Careful — you have unsaved changes!", **Reset**,
**Save changes**, progress while saving, red ring + shake when a navigation is blocked, no shake under
reduced motion. It moves from `dashboard/components/` to `$comp` so both pages render it. On the
profile it floats at the bottom centre of the viewport; on phones it is full width minus the side
gutters.

**Navigation (C5).** With any bar editor dirty, or a save running (on both pages now; my call, see
below):
links, back/forward, switching profile tabs, turning the profile's **Edit** toggle off: blocked, the
bar shakes. Reload or closing the tab: the browser's own warning. Each page states whether a tab switch
(same path, only `?tab=`/`?q=` differ) is allowed: the dashboard allows it (its draft survives the
switch); the profile blocks it (switching tabs unmounts the card's editor).

**Several editors (C6).** One bar for all of them. **Save changes** saves every dirty editor; one that
fails stays dirty with an error toast, the others are saved. **Reset** throws all of them away.

**Profile editing (Q2 a, revised by the user at approval).** Turning the page's **Edit** toggle on is
the only step: the About description and the sidebar bio show as editable fields straight away (no
per-card pencil / "Edit" / "Add a …" buttons, no per-card **Save** or **Cancel**). The bar is the only
save and cancel. The Links card is already always editable and loses its **Save** button. Turning
**Edit** off with nothing changed closes the fields; with changes it shakes the bar (C5). After a
successful save the fields stay open while **Edit** is on, showing the saved text; **Reset** reverts
them to the saved text.

A problem that blocks saving (over the length limit, a blank link) works like the dashboard's
`createDraft`: Save shows it as an error toast and keeps the draft; the bar's Save button stays enabled.

**Drag orders join the bar (user, at approval).** Dragging skins into a custom order and dragging the
profile tabs (tab bar and the Settings tab's list) no longer save on drop: the new order is a draft
like the text fields, the bar appears, and it is saved with everything else. So one **Save changes**
can carry a bio edit and a new skin order together.

**Saving together (my call).** **Save changes** sends every dirty editor's request at the same time
(each card keeps its own endpoint: `/api/me/profile` for bio, description, links, colour and tab order;
the skin-order route for skins), then reloads once. That is the "batch" from the user's side; a single
combined endpoint isn't needed, because a failure is per card anyway (C6: the failed card stays dirty
with a toast, the others are saved).

**Still instant (my call).** Toggle-like controls keep saving at once and never register with the
guard: the Preferences switches, and each skin's main / hidden / mods switches in its options popover.

**Saving blocks on both pages (my call, revises C4).** A running save blocks navigation on the profile
too. With one shared bar both pages should behave the same, and leaving mid-save would race the reload
that follows the save.

**Colors (C8).** Picking a swatch or sliding only previews the colour (the whole site recolours live,
through `huePreview`, as today). Nothing is sent until **Save changes**; **Reset** returns to the saved
colour. The slider's save delay goes away. Leaving with an unsaved colour shakes the bar. The card's hint
("Saved as soon as you pick one") is reworded to match.

**Setup dialog (Q3 a, C1, C2).** Stays a modal with its own Save/Cancel; it covers the bar, so it keeps
asking with the existing "Discard your unsaved changes?" dialog. It registers with the guard as an
editor that asks: back/forward and links ask; confirming discards and continues the navigation; reload
and closing the tab get the browser's warning. Its X/Esc close prompt goes through the same guard
(one prompt, same wording). Its edits never show the bar.

**Dashboard.** No visible change. The three list layouts' and the Sync button's manual
`if (unsaved.dirty || unsaved.saving) unsaved.shake()` checks go through the guard.

## Approaches

- **A. One app-wide guard** (like today's dashboard guard). Smallest change, but its state is shared
  across pages: tests must reset it, and editors on different pages could see each other.
- **B. Each page creates its own guard and hands it down (chosen).** The profile page and the
  dashboard layout each create one; editors and the bar find it from the page. The rules live in one
  plain module that tests drive with a fake navigation. Discord's settings work the same way: one
  unsaved state per settings screen, leaving it blocked, one save for the whole screen.
- **C. B, plus the guard holds the drafts**, so profile drafts survive tab switches. That is #3
  arriving early.

The user picked B.

## Shape (for the builder)

- `src/lib/unsaved/`: the guard module. A factory creates a guard for a page with its options (tab
  switch allowed or not). It owns the editor registry, dirty/saving/status/shake state, save-all and
  reset-all, and the navigation decision (allow / block and shake / ask / leave). SvelteKit's
  `beforeNavigate` and `beforeunload` are the one adapter; tests use a fake navigation object and call
  the factory directly.
- Pages provide the guard through Svelte context; editors register through it; `$comp/unsaved-bar.svelte`
  reads it.
- An editor registers `isDirty`, `reset`, `save`, optional `status`, and whether it asks (Setup
  dialog) instead of using the bar.
- `dashboard/unsaved.svelte.ts`, `player/[osuId]/unsaved-guard.svelte.ts`, `discardUnsaved` and
  `derive.ts` `shouldBlock` go away; `onlyTabChanged` moves into the guard module.

## Tests (C3)

Replace, don't add. The dashboard guard's 7 tests and the ~7 `shouldBlock`/`onlyTabChanged` tests
become about 8 tests on the guard's interface, covering: allow when clean; block and shake when dirty;
tab-switch rule per page; leave → browser warning; saving blocks; save-all keeps a failed editor dirty;
reset-all; an asking editor asks and continues on confirm.

## Left to the builder

- Exact names, file split inside `src/lib/unsaved/`, how context is keyed.
- How the profile page mounts the bar and its fixed positioning classes.
- When a bar editor and the Setup dialog are both dirty: ask first (the dialog is on top), then on
  confirm apply the bar rule. Builder's call if a simpler order behaves the same in practice.
