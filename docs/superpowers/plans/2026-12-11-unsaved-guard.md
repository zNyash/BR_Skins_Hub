# One Unsaved-Changes Guard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the profile's and the dashboard's two unsaved-changes guards with one per-page guard, give the profile the dashboard's unsaved bar, and guard the Setup dialog.

**Architecture:** `src/lib/unsaved/guard.svelte.ts` is a plain factory (`createUnsavedGuard`) holding the editor registry, bar state and the navigation decision; tests drive it directly with fake navigations. `src/lib/unsaved/context.svelte.ts` is the thin Svelte/SvelteKit adapter: a page calls `provideGuard(...)` (context + `beforeNavigate`), editors call `registerEditor(...)` / `registerAsking(...)`, and `$comp/unsaved-bar.svelte` reads `useGuard()`.

**Tech Stack:** Svelte 5 runes, SvelteKit (`beforeNavigate`, `goto`, `invalidate`), vitest + vitest-browser-svelte, svelte-sonner, `askConfirm` from `@brskins/ui/confirm-dialog`.

**Spec:** `docs/superpowers/specs/2026-12-11-unsaved-guard-design.md`

## Global Constraints

- Bar copy, unchanged: "Careful — you have unsaved changes!", **Reset**, **Save changes**, "Saving…" with progress; red ring + shake 600 ms, no shake under reduced motion.
- Discard dialog copy, unchanged: title "Discard your unsaved changes?", description "What you typed hasn't been saved yet.", confirm "Discard", cancel "Keep editing", destructive.
- No "discard?" dialog anywhere except the Setup dialog.
- Toggle-like controls never register: Preferences switches; each skin's main / hidden / mods switches.
- Dashboard: no visible change.
- Comments: plain-worded whys only (project rule); no doc comments that restate names.
- Commits: `type(scope): summary`, no Co-Authored-By trailer; never `--no-verify`.

## Review Focus

- Typing in a page's search (`?q=`) while something is dirty must never be blocked, including a `goto` that changes only `?q=` (Task 1 test "allows a change of only ?q= on every page").
- Reload or closing the tab with only an unsaved colour or only a dirty Setup dialog must get the browser warning (Task 1 test "leave cancels for asking editors too").
- Turning **Edit** off with fields open but unchanged must close them without a shake (Task 3 step "Edit toggle").
- **Save changes** with one invalid card (bio over the limit) and one valid card saves the valid one and keeps the invalid one dirty (Task 1 test "save keeps a failed editor dirty").
- Moving to another player's profile (same route, other `osuId`) while dirty is blocked (Task 1 test "blocks a different path").

---

### Task 1: The guard module

**Files:**

- Create: `src/lib/unsaved/guard.svelte.ts`
- Test: `src/lib/unsaved/guard.svelte.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type SaveStatus = { label: string; percent?: number | null }; // same shape as OskStatus; dashboard's SaveStatus becomes an alias of this
  export type Editor = {
  	isDirty: () => boolean;
  	reset: () => void;
  	save: () => Promise<void>; // may reject with Error; the guard toasts its message and keeps the editor dirty
  	status?: () => SaveStatus | null;
  };
  export type AskingEditor = { isDirty: () => boolean; discard: () => void };
  export type Nav = { type: string; from: URL | null; to: URL | null; cancel: () => void };
  export type GuardOptions = {
  	tabSwitchKeepsDrafts: boolean;
  	reload?: () => Promise<unknown>; // once, after a save where at least one editor succeeded
  	savedMessage?: string; // success toast when every dirty editor saved
  	confirm: () => Promise<boolean>; // the discard dialog
  	redo: (to: URL, tabSwitch: boolean) => Promise<void>; // repeat a navigation after "Discard"
  };
  export function createUnsavedGuard(options: GuardOptions): UnsavedGuard;
  export type UnsavedGuard = {
  	readonly dirty: boolean; // any bar editor dirty (asking editors excluded)
  	readonly saving: boolean;
  	readonly status: SaveStatus | null;
  	readonly shaking: boolean;
  	readonly shakes: number;
  	add(editor: Editor): () => void; // returns remove
  	addAsking(editor: AskingEditor): () => void;
  	shake(): void;
  	allow(): boolean; // true when clean and not saving; otherwise shakes and returns false
  	save(): Promise<void>;
  	reset(): void;
  	askDiscard(): Promise<boolean>; // options.confirm; on yes discards every dirty asking editor
  	handle(nav: Nav): void;
  };
  export function onlyTabChanged(from: URL, to: URL): boolean; // moved verbatim from dashboard/derive.ts
  ```

- [ ] **Step 1: Write the failing tests** in `guard.svelte.test.ts`. Helpers: `url(path)`, `nav(type, from, to)` returning `{ type, from: url(from), to: url(to), cancel: vi.fn() }`, `guard(opts?)` with `confirm: vi.fn(async () => true)`, `redo: vi.fn(async () => {})`, `tabSwitchKeepsDrafts: false`. Mock `svelte-sonner`'s `toast`.
  - `allows a navigation when nothing is dirty`: link nav `/a`→`/b`, `cancel` not called.
  - `blocks a different path and shakes`: dirty editor; `/player/1`→`/player/2`; `cancel` called; `shakes` +1; `shaking` true.
  - `shakes for 600ms, restarting on each blocked attempt` (fake timers; port of the two existing shake tests).
  - `tab switch: allowed when drafts survive it, blocked otherwise`: dirty; `/p?tab=a`→`/p?tab=b`; with `tabSwitchKeepsDrafts: true` not cancelled; with `false` cancelled + shake.
  - `allows a change of only ?q= on every page`: dirty, `tabSwitchKeepsDrafts: false`; `/p?tab=a&q=x`→`/p?tab=a&q=y`; not cancelled.
  - `leave cancels without shaking`: dirty; `nav("leave", "/p", null)`; cancelled, `shakes` unchanged. Same with only a dirty asking editor (`leave cancels for asking editors too`).
  - `blocks while saving even when clean`: editor whose `save` is pending; call `save()`; clean link nav is cancelled.
  - `save runs every dirty editor at once, one save at a time`: two dirty editors with pending saves; `save()` twice → each editor's save called once; both started before either resolves.
  - `save keeps a failed editor dirty`: editor A rejects `new Error("Bio is too long")`, B resolves; `toast.error` called with "Bio is too long"; `reload` called once; `toast.success` not called.
  - `reset resets every dirty bar editor` (and not clean ones).
  - `an asking editor asks, discards and redoes the navigation`: asking dirty; link `/p`→`/q`; cancelled; `confirm` called; `discard` called; `redo` called with `url("/q")`, `false`. With `confirm` → false: neither discard nor redo.
  - `allow() shakes and refuses while dirty`.
- [ ] **Step 2:** `bunx vitest run src/lib/unsaved/guard.svelte.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement `guard.svelte.ts`.** State in `$state`/`$state.raw`; registry as plain `Set`s (not rendered). `handle(nav)`, in order: clean and not saving and no dirty asking → return; `nav.type === "leave"` → `cancel()` (browser prompt), return; same path and only `?tab=`/`?q=` differ (`onlyTabChanged`) and (`tabSwitchKeepsDrafts` or only `?q=` changed) → return; a dirty asking editor → `cancel()`, then if not already asking: `askDiscard()`, on yes and the bar clean → `redo(to, tabSwitch)` with the guard's bypass flag set so the redone navigation passes; otherwise → `cancel()` + `shake()`. `save()`: no-op while saving; `Promise.allSettled` over dirty editors' `save()`; toast each rejection's message; `reload` once if any succeeded; `savedMessage` toast only if none failed; `saving` true until the reload settles; `status` = first editor status that isn't null.
- [ ] **Step 4:** Rerun → PASS.
- [ ] **Step 5: Commit** `feat(unsaved): one guard module for every page`.

### Task 2: Svelte adapter, shared bar, dashboard on the new guard

**Files:**

- Create: `src/lib/unsaved/context.svelte.ts`
- Move: `src/routes/(admin)/dashboard/components/unsaved-bar.svelte` → `src/lib/components/unsaved-bar.svelte`
- Modify: `src/routes/(admin)/dashboard/+layout.svelte`, `players/+layout.svelte`, `skins/+layout.svelte`, `devices/+layout.svelte`, `players/[id]/player-form.svelte`, `skins/[id]/skin-form.svelte`, `devices/[id]/device-form.svelte`, `devices/[id]/image-field.svelte`, `dashboard/draft.svelte.ts` (`SaveStatus` re-exported from the guard)
- Delete: `dashboard/unsaved.svelte.ts`, `dashboard/unsaved.svelte.test.ts`, `dashboard/__tests__/unsaved-harness.svelte`; `shouldBlock` and `onlyTabChanged` (and their tests) from `dashboard/derive.ts` / `derive.test.ts`

**Interfaces:**

- Consumes: Task 1.
- Produces:

  ```ts
  export const UNSAVED_GUARD: unique symbol; // context key, also used by component tests
  export function provideGuard(
  	options: Pick<GuardOptions, "tabSwitchKeepsDrafts" | "reload" | "savedMessage">
  ): UnsavedGuard;
  // creates the guard with confirm = askConfirm(<discard copy>) and redo = goto(to, tabSwitch ? { replaceState: true, noScroll: true, keepFocus: true } : {}),
  // setContext(UNSAVED_GUARD, guard), beforeNavigate((n) => guard.handle({ type: n.type, from: n.from?.url ?? null, to: n.to?.url ?? null, cancel: () => n.cancel() }))
  export function useGuard(): UnsavedGuard; // throws "No unsaved guard on this page" when missing
  export function registerEditor(editor: Editor): void; // $effect add/remove
  export function registerAsking(editor: AskingEditor): void;
  ```

  `unsaved-bar.svelte`: props `{ class?: string }`; reads `useGuard()`; the positioning class (`absolute` / `fixed`) comes from the caller, everything else stays as today.

- [ ] **Step 1:** Implement `context.svelte.ts` and move the bar (swap `unsaved` for `useGuard()`; add `class` merged with `cn`).
- [ ] **Step 2:** Dashboard: `+layout.svelte` calls `provideGuard({ tabSwitchKeepsDrafts: true })` and renders `<UnsavedBar class="absolute" />`. Forms call `registerEditor(editor)` from `$lib/unsaved/context.svelte` (createDraft already never rejects and reloads itself, so no `reload`). The three list layouts' `openCreator` and player-form's `sync` use `if (!guard.allow()) return`. `image-field` reads `guard.saving`.
- [ ] **Step 3:** Delete the old guard, harness, its test, and `shouldBlock`/`onlyTabChanged` + their tests.
- [ ] **Step 4:** `bun check` → 0 errors; `bunx vitest run "src/routes/(admin)/dashboard" src/lib/unsaved` → PASS.
- [ ] **Step 5: Browser check** (preview_start "dev", `/dashboard/players/<id>`): edit a field → bar shows; click another player in the list → bar shakes; switch editor tab → allowed, draft kept; Reset → bar gone.
- [ ] **Step 6: Commit** `refactor(unsaved): dashboard on the shared guard and bar`.

### Task 3: Profile on the guard: bar, About, bio, Links, Edit toggle

**Files:**

- Modify: `player/[osuId]/+page.svelte`, `components/about-panel.svelte`, `components/profile-sidebar.svelte`, `components/links-card.svelte`, `components/profile-tabs.svelte` (Edit toggle only), `save-profile.ts`
- Modify test: `components/profile-tabs.svelte.test.ts` (render with `context: new Map([[UNSAVED_GUARD, createUnsavedGuard({...})]])`)
- Delete: `player/[osuId]/unsaved-guard.svelte.ts`

**Interfaces:**

- Consumes: Task 2 (`provideGuard`, `registerEditor`, `useGuard`, `UNSAVED_GUARD`).
- Produces: `save-profile.ts` adds `sendProfile(body: Record<string, unknown>): Promise<void>` (the PATCH without the reload); `saveProfile` stays for Preferences.

- [ ] **Step 1:** `+page.svelte`: `provideGuard({ tabSwitchKeepsDrafts: false, reload: () => invalidate(\`app:player:${player.osu_id}\`), savedMessage: "Profile saved" })`; render `<UnsavedBar class="fixed" />` (bottom centre of the viewport; full width minus the 16px gutters on phones).
- [ ] **Step 2:** About description and sidebar bio: with `editable` (owner + Edit on) the field shows straight away; remove pencil / "Edit" / "Add a …" buttons and per-card Save/Cancel. Draft follows the saved value while not dirty (the Links card's `saved`/`$effect` pattern). `registerEditor({ isDirty, reset: () => (draft = saved), save })`, where `save` throws `new Error("Your bio is too long")` / `new Error("Your description is too long")` over `BIO_MAX` / `DESCRIPTION_MAX`, else `sendProfile({ bio | description: draft })`. Character counters stay.
- [ ] **Step 3:** Links card: drop its Save button; `registerEditor` with `save` throwing `new Error("Fill in or remove the blank link")` when `hasBlankLink(draft)`, else `sendProfile({ links: draft })`.
- [ ] **Step 4: Edit toggle** in `profile-tabs.svelte`: `setEditing(false)` returns early when `!guard.allow()`; otherwise turns off (unchanged open fields just close). Remove `discardUnsaved`.
- [ ] **Step 5:** Delete `unsaved-guard.svelte.ts`; update `profile-tabs.svelte.test.ts` to render with the guard context; add test `turning Edit off with nothing changed closes the editors` (toggle on, toggle off, expect no "Careful — you have unsaved changes!" and the Edit toggle unpressed).
- [ ] **Step 6:** `bun check` and `bunx vitest run "src/routes/(public)/player"` → PASS.
- [ ] **Step 7: Browser check** (owner session): Edit on → bio and description editable; type → bar; switch tab → shake; Edit off → shake; Save → "Profile saved", fields still open with saved text; bio over the limit + Save → error toast, bar stays.
- [ ] **Step 8: Commit** `feat(profile): edit with the unsaved bar`.

### Task 4: Tab order and skin order join the bar

**Files:**

- Modify: `player/[osuId]/components/profile-tabs.svelte`, `components/settings-tab.svelte` (only if its `onReorder` contract changes; it shouldn't)

**Interfaces:**

- Consumes: Task 2 `registerEditor`, Task 3 `sendProfile`.

- [ ] **Step 1:** Tab order: drop on the tab bar and `onReorder` from Settings only update `order`. `registerEditor({ isDirty: () => !sameOrder(order, resolveTabs(player.tab_order)), reset: () => (order = resolveTabs(player.tab_order)), save: () => sendProfile({ tab_order: order }) })`. Remove `saveOrder`.
- [ ] **Step 2:** Skin order: drop only updates `skinOrder`. `registerEditor({ isDirty: () => skinOrder ids differ from player.skins ids, reset: () => (skinOrder = player.skins), save: () => request("/api/me/skins", { method: "PATCH", body: { skin_ids } }) })`. Remove `saveSkinOrder`.
- [ ] **Step 3:** `bunx vitest run "src/routes/(public)/player"` → PASS. (No new component test: these editors are three-line registrations, and the save/reset rules are covered by Task 1.)
- [ ] **Step 4: Browser check:** drag a skin and edit the bio, then **Save changes** once: both saved, one reload; drag a tab, Reset → original order.
- [ ] **Step 5: Commit** `feat(profile): tab and skin order save from the bar`.

### Task 5: Colors save from the bar

**Files:**

- Modify: `player/[osuId]/components/colors-card.svelte`

- [ ] **Step 1:** Swatch pick and slider only set `huePreview.value`. Remove `SLIDER_SAVE_DELAY_MS` and the timer. `registerEditor({ isDirty: () => huePreview.value !== null && huePreview.value !== (player.hue ?? 0), reset: () => (huePreview.value = null), save: async () => { await sendProfile({ hue: huePreview.value }); } })`; after the guard's reload the saved hue comes from the player data, so clear `huePreview` when `player.hue` changes to it (an `$effect` on `player.hue`).
- [ ] **Step 2:** Hint text: "Visitors see your page in this color. Save it from the bar below." (replaces "Saved as soon as you pick one. …").
- [ ] **Step 3: Browser check:** pick a colour → site recolours, bar shows; Reset → back; pick + Save → kept after reload; pick + reload the page → browser warning.
- [ ] **Step 4: Commit** `feat(profile): colors preview until saved`.

### Task 6: Setup dialog joins the guard

**Files:**

- Modify: `player/[osuId]/components/setup-dialog.svelte`

**Interfaces:**

- Consumes: Task 2 `registerAsking`, `useGuard().askDiscard`.

- [ ] **Step 1:** `registerAsking({ isDirty: () => card !== null && dirty(), discard: onClose })`. `requestClose`: `if (saving) return; if (dirty() && !(await guard.askDiscard())) return; onClose();` (the local `askConfirm` copy goes away).
- [ ] **Step 2: Browser check:** open a Setup card, change a value: browser back → discard dialog; Keep editing → stays; Discard → dialog closes and the page goes back; reload → browser warning; Esc → same discard dialog.
- [ ] **Step 3: Commit** `fix(setup): guard unsaved setup edits on navigation`.

### Task 7: Whole-branch check

- [ ] **Step 1:** `bun lint`, `bun check`, `bun run test` → 0 errors, all pass. Report the test count before/after.
- [ ] **Step 2:** `grep -rn "unsaved-guard\|discardUnsaved\|shouldBlock\|dashboard/unsaved" src` → nothing.
- [ ] **Step 3:** Update roadmap card #1 (`js728kf6yj8wwbx1ta046byqv58kwrfe`): `plan` = this file; `pr` when opened.
