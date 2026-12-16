# Dashboard filter chips Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Plain delete confirmation, multi-select query chips on the dashboard Players/Skins/Devices lists, `is:` removed from the search language.

**Architecture:** Chips toggle exact tokens in the `?q=` query (new `hasToken` / `toggleToken` in `src/lib/search/edit.ts`); the query stays the only filter state. The search grammar gains relative dates (`30d`, `2w`) and `has:` things that read the list context.

**Tech Stack:** SvelteKit, Svelte 5 runes, Vitest (node + Playwright browser), bits-ui toggle primitives.

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-filter-chips-design.md`

## Global Constraints

- Chips, suggestions and help write negation as `!`; typed `-` still parses.
- No `is:` field anywhere; old `is:` tokens read as plain text (unknown key).
- Delete text: "Delete **{name}**?" (pt: "Excluir **{name}**?").
- Every user-facing string goes in both `src/lib/i18n/dict/en/*` and `pt/*`.
- Every test asserts (`expect.requireAssertions`).

## Review Focus

- A query that already holds the chip's token typed with `-` (`-has:setup`): the chip shows selected, and clicking it removes that token. → test in Task 3.
- Toggling an exclusive chip when the query has the other one in a different case (`HAS:SETUP`): it is replaced, not duplicated. → test in Task 3.
- Removing a chip token in the middle of a query leaves single spaces and the rest as typed. → test in Task 3.
- `synced:after(30d)` on a never-synced player: no match. → test in Task 2.
- `updated:30d` (no word) means "within the last 30 days". → test in Task 2.

---

### Task 1: Plain delete confirmation

**Files:**

- Modify: `src/routes/(admin)/dashboard/dialogs/delete-dialog.svelte`
- Modify: `src/lib/i18n/dict/en/dashboard.ts`, `src/lib/i18n/dict/pt/dashboard.ts`
- Test: `src/routes/(admin)/dashboard/dialogs/delete-dialog.svelte.test.ts` (+ harness in `dialogs/__tests__/`)

- [ ] Test `"deletes without typing the name"`: render open with `name: "cosuichi"`, expect no textbox, click "Delete", expect `onConfirm` called once and the dialog gone.
- [ ] Test `"keeps the dialog open and toasts when delete fails"`: `onConfirm` rejects → dialog still visible.
- [ ] Run `bunx vitest run src/routes/\(admin\)/dashboard/dialogs` → FAIL.
- [ ] Remove the input, `typed`, `matches`; Delete is a plain button (not a form submit). Texts `dashboard.delete_dialog.text.{player,skin,device}` → "Delete {name}?" / "Excluir {name}?"; delete `confirm_name` from both dicts.
- [ ] Run tests → PASS. Commit `feat(dashboard): delete asks a plain confirmation`.

### Task 2: Search grammar — relative dates, `has:` with context, `!` help

**Files:**

- Modify: `src/lib/search/parse.ts`, `src/lib/search/apply.ts`, `src/lib/search/types.ts`
- Modify: `src/lib/i18n/dict/{en,pt}/public.ts` (search help lines at the "excludes" keys)
- Test: `src/lib/search/parse.test.ts`, `src/lib/search/apply.test.ts`

**Interfaces:**

- Produces: `relativeDate(value: string, now: number): number | null` in `parse.ts` — `"30d"` → `now - 30·86 400 000`, `"2w"` → `now - 14 days`; anything else null. Case-insensitive, integer ≥ 1.
- Produces: `HasKind<T, C = void>` / `HasThing<T, C = void>` with `test: (item: T, ctx: C) => boolean`; `Field<T, C>`'s `has` variant uses `HasThing<T, C>`.

- [ ] parse tests: `relativeDate("30d", now)`, `("2W", now)`, `("0d")`→null, `("30m")`→null; `parseQuery("updated:before(30d)")` gives a filter (status `filter`).
- [ ] apply tests (fixed `now` via `vi.setSystemTime`): `updated:before(30d)` keeps items older than 30 days; `updated:after(30d)` and `updated:30d` keep items from the last 30 days; a field whose `get` returns `-Infinity` matches `before(30d)` and not `after(30d)`; a `has` thing whose `test` reads `ctx` gets the ctx passed to `applyQuery`.
- [ ] Run `bunx vitest run src/lib/search` → FAIL.
- [ ] Date validity = `dateRange(v) !== null || relativeDate(v, Date.now()) !== null`. In `matches`, a relative value: `before` → `actual < t`; `after` and `eq` → `actual >= t`. Pass `ctx` to `thing.test` and kind tests.
- [ ] Help text: drop "-key:value or " so it reads "!key:value excludes" (en and pt).
- [ ] Run tests + `bun check` → PASS. Commit `feat(search): relative dates and context-aware has:`.

### Task 3: Token toggles for chips

**Files:**

- Modify: `src/lib/search/edit.ts` (remove `chipValue`, `setChip`)
- Test: `src/lib/search/edit.test.ts`

**Interfaces:**

- Produces: `hasToken(text: string, token: string): boolean` — true when a pair token in `text` equals `token` (same negation, where `-` ≡ `!`; key and rest compared case-insensitively).
- Produces: `toggleToken(text: string, token: string, exclusive: readonly string[] = []): string` — if present, removes every equal token; otherwise removes every token equal to one in `exclusive`, then appends `token` (one space before it; none when the query is empty).

- [ ] Tests: `hasToken("foo !has:setup", "!has:setup")` true; `hasToken("-has:setup", "!has:setup")` true; `hasToken("has:setup", "!has:setup")` false; `toggleToken("", "has:setup")` → `"has:setup"`; `toggleToken("a has:setup b", "has:setup")` → `"a b"`; `toggleToken("HAS:SETUP x", "!has:setup", ["has:setup"])` → `"x !has:setup"`; `toggleToken("type:mouse", "type:tablet", ["type:mouse","type:keyboard"])` → `"type:tablet"`; `toggleToken("-has:image", "!has:image")` → `""`.
- [ ] Delete the `chipValue` / `setChip` tests. Run `bunx vitest run src/lib/search/edit.test.ts` → FAIL, implement, → PASS.
- [ ] Commit `feat(search): toggle chip tokens in a query` (layouts still import the old helpers until Task 5: commit Tasks 3–5 together if the hook's `bun check` blocks).

### Task 4: List configs and chip definitions

**Files:**

- Modify: `src/routes/(admin)/dashboard/derive.ts`, `src/lib/hooks/list-query.svelte.ts` (`DEVICE_LIST`), `src/routes/(admin)/dashboard/+page.svelte` (attention links)
- Modify: dicts `en/pt` `dashboard.ts` (chip labels, field help), `public.ts` (device `has:` help)
- Test: `src/routes/(admin)/dashboard/derive.test.ts`

**Interfaces:**

- Produces: `type Chip<T, C = void> = { id: string; label: TKey; token: string; test: (item: T, ctx: C) => boolean; exclusive?: readonly string[] }`.
- Produces: `PLAYER_CHIPS: readonly Chip<Doc<"players">, PlayerListCtx>[]` — no-skins `!has:skins`, not-synced `synced:before(30d)`, no-setup `!has:setup` (exclusive `has:setup`), has-setup `has:setup` (exclusive `!has:setup`).
- Produces: `SKIN_CHIPS: readonly Chip<SkinWithPlayers>[]` — no-players `!has:players`, no-images `!has:images`.
- Produces: `DEVICE_TYPE_CHIPS` (`type:<t>`, each exclusive of the others) and `DEVICE_IMAGE_CHIPS` (`has:image` ⟷ `!has:image`), `Chip<Device>`.
- Replaces `PLAYER_FILTERS`, `SKIN_FILTERS`, `DEVICE_FILTERS`, types `PlayerFilter`, `SkinFilter`, `DeviceFilter`.

- [ ] Tests: each chip's `test` agrees with `applyQuery(parseQuery(chip.token, LIST), …)` on the fixture players/skins/devices (one table-driven test per list); `parseQuery("is:no-skins", DASHBOARD_PLAYER_LIST)` has no filters and keeps `is:no-skins` as text; never-synced player matches `synced:before(30d)`.
- [ ] Run `bunx vitest run src/routes/\(admin\)/dashboard/derive.test.ts` → FAIL.
- [ ] `DASHBOARD_PLAYER_LIST`: drop `is`; replace `playerHas` with one that adds thing `skins` (`test: (p, ctx) => (ctx.skinCounts.get(p._id) ?? 0) > 0`); add date field `synced` (`get: p => p.synced_at ?? -Infinity`, example `synced:before(30d)`). `DASHBOARD_SKIN_LIST`: drop `is`; `has:` adds `images` (`preview_images.length > 0`). `DEVICE_LIST`: add `has` with `image` (`Boolean(d.image_url)`), example `has:image`. Export `playerHas` from list-query to extend it.
- [ ] Home "Needs attention": rows from `PLAYER_CHIPS` minus `has-setup`, and `SKIN_CHIPS`; `href` = `…?q=${encodeURIComponent(chip.token)}`.
- [ ] Dict: `dashboard.filter.has_setup` "Has setup"/"Com setup", `has_image` "Has image"/"Com imagem", reuse `no_images` for devices; notes updated to the new tokens; remove `needs_attention`. Field help keys for `synced`, `has:skins`, `has:images`, `has:image`.
- [ ] Run tests → PASS.

### Task 5: Chip component and wiring

**Files:**

- Create: `src/lib/components/search/query-chips.svelte`, `query-chips.svelte.test.ts`, `__tests__/query-chips-harness.svelte`
- Modify: `src/lib/components/search/filter-chips.svelte` (pill look only; still single-select with All, used by Translations)
- Modify: `src/routes/(admin)/dashboard/{players,skins,devices}/+layout.svelte`

**Interfaces:**

- Consumes: `hasToken`, `toggleToken` (Task 3); chip lists (Task 4).
- Produces: `QueryChips` props `{ groups: { chips: { token: string; label: string; count: number; exclusive?: readonly string[] }[] }[]; query: string; onchange: (query: string) => void; label: string }`. Renders `role="group"` with `aria-label`, one `aria-pressed` button per chip, a 1px divider between groups.

- [ ] Tests: chip with its token in `query` has `aria-pressed="true"`; clicking an unselected chip calls `onchange` with `toggleToken(query, token, exclusive)`; clicking a selected one removes it; two groups render a divider (`role="separator"`); counts show.
- [ ] Run `bunx vitest run src/lib/components/search` → FAIL, implement → PASS.
- [ ] Pill style (both components): `h-11 min-[900px]:h-8 rounded-full bg-layer-2 px-3 text-body text-text-muted hover:bg-layer-3 hover:text-text`, selected `bg-accent-color/15 text-accent-color`, count `text-caption tabular-nums`; row `no-scrollbar flex gap-2 overflow-x-auto`.
- [ ] Layouts: replace `FilterChips` + `chipValue/setChip` with `QueryChips`; counts over the whole list (`items.filter(c => c.test(x, ctx)).length`). Devices passes two groups (types, image).
- [ ] Update the old FilterChips test only if the restyle changes roles (it shouldn't).
- [ ] `bun run test`, `bun lint`, `bun check` → PASS. Commit `feat(dashboard): multi-select query chips on the lists`.

### Task 6: Check in the app

- [ ] `bun run dev` + `bunx convex dev`; on each list toggle chips, check the query box and URL, back/forward, the Devices divider at phone width, the home attention links, and deleting (then restore from Deleted).
