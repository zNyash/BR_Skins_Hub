# Roadmap quick wins Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four small roadmap cards: a fullscreen viewer for request screenshots, a grip on draggable profile tabs, the players behind each "Setups to link" group, and Now/Next from the roadmap on dashboard Home.

**Architecture:** UI changes on existing pages, reusing existing parts:

- `$comp/skin/image-viewer.svelte`
- the `grip-vertical` icon
- `Avatar`
- the roadmap's `board` query, `progress()` and `lucideIconData` / `seedLucide`

The two bits of logic are plain `.ts` helpers with colocated tests: picking a group's players, and picking Now/Next cards.

**Tech Stack:** SvelteKit (Svelte 5 runes), Convex, Vitest (server and browser projects), bun.

**Spec:** `docs/superpowers/specs/2026-12-21-roadmap-quick-wins-design.md`

## Global Constraints

- Branch `feat/roadmap-quick-wins`, one commit per item, `type(scope): summary`, no Co-Authored-By line, never `--no-verify`.
- Every new string goes in both `src/lib/i18n/dict/en/*.ts` (`{ text, note }`) and `pt/*.ts` (plain string). The i18n tests check that keys match and that every entry has a note.
- Only 4px-multiple spacing, using the existing token classes (`bg-layer-*`, `text-text-muted`, `text-caption`, …). Something nested sits one layer above its parent.
- The browser never calls Convex. Home's new data comes through `+page.server.ts`.
- Keep tests lean: only the ones named here.

## Review Focus

- A click on a screenshot must open the viewer, and a drag of the same tile must still reorder without opening it. The click that follows a drag is swallowed by `sortable`.
- The grip must not show for staff editing someone else's page, or for the owner with Edit off.
- A group whose player was deleted (no matching `players` row) must not crash. That player is skipped.
- Moderators must never trigger the roadmap query: `board` is a `staffQuery("roadmap.view")` and would throw 403.
- A Home roadmap row for a card with no icon or no parts must still lay out cleanly.

---

### Task 1: Fullscreen viewer for request screenshots

**Files:**

- Modify: `src/routes/(admin)/dashboard/requests/[id]/review-form.svelte`

**Interfaces:**

- Consumes: `ImageViewer` from `$comp/skin/image-viewer.svelte`, with props `open` (bindable), `index` (bindable), `skin: { name; author?; preview_images: string[] }`, `opener`, `onclose`.

- [ ] **Step 1: Wrap each tile's `<img>` in a `<button type="button" data-sortable-handle>`**

Because the button is marked `data-sortable-handle`, `sortable` still drags from it: controls are ignored only when they aren't marked as handles. A plain click opens the viewer:

- `viewerIndex = order.indexOf(slot)`
- `viewerOpener = event.currentTarget`
- `viewerOpen = true`

Button details:

- `aria-label`: new key `dashboard.requests.view_screenshot`, "View {slot} bigger" / "Ver {slot} maior", with `{ slot: slotLabel }`.
- Classes: `cursor-grab rounded-sm focus-visible:outline-2 focus-visible:outline-accent-color`.
- The image keeps `pointer-events-none` and the dimmed style when its Keep switch is off.

- [ ] **Step 2: Render one `ImageViewer` after the grid**

- `skin={{ name: request.name, preview_images: order.map((s) => request.images[s]!) }}`
- No `download` snippet
- `opener={viewerOpener}`

Read the request's skin-name field from the component's existing props (use whatever field the form already shows as the name).

- [ ] **Step 3: Check in the browser**

On the user's dev server (localhost:5173), open a pending request under `/dashboard/requests`. Expected:

- clicking a tile opens the viewer at that screenshot
- arrows and thumbnails move through the screenshots in tile order
- Escape closes it and focus is back on the tile
- dragging a tile still reorders and doesn't open the viewer

If there's no pending request on dev, say so in the ledger and check the drag and the click on whichever request page is reachable.

- [ ] **Step 4: Commit**

```bash
git add -A src/routes/\(admin\)/dashboard/requests src/lib/i18n/dict
git commit -m "feat(requests): open request screenshots in the fullscreen viewer"
```

### Task 2: Grip on draggable profile tabs

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte`
- Test: `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte.test.ts`

- [ ] **Step 1: Extend the two existing tests**

In "shows the owner the visitor view until Edit is on, and remembers it":

- In the Edit-off loop, add `expect(tab.querySelector("[data-tab-grip]")).toBeNull();`.
- After `toggle.click()` and the Setup tab check, add:
  ```ts
  for (const tab of page.getByRole("tab").elements()) {
  	expect(tab.querySelector("[data-tab-grip]")).not.toBeNull();
  }
  ```

In "gives admins the toggle but not the Settings tab", add `expect(tab.querySelector("[data-tab-grip]")).toBeNull();` to its loop.

- [ ] **Step 2: Run it and watch it fail**

Run: `bunx vitest run 'src/routes/(public)/player/[osuId]/components/profile-tabs.svelte.test.ts'`
Expected: the owner test fails, because no `[data-tab-grip]` element exists yet.

- [ ] **Step 3: Add the grip**

Inside `Tabs.Trigger`, before the label, when `ownerEditing`:
`<Icon name="grip-vertical" data-tab-grip aria-hidden="true" class="size-4 text-text-muted" />`.
If `Icon` doesn't forward `data-*` props, wrap it in a `<span data-tab-grip>`.

- [ ] **Step 4: Run it and watch it pass**

Same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(profile): show a grip on the tabs you can drag in Edit mode" -- 'src/routes/(public)/player/[osuId]/components/profile-tabs.svelte' 'src/routes/(public)/player/[osuId]/components/profile-tabs.svelte.test.ts'
```

### Task 3: The players behind each "Setups to link" group

**Files:**

- Modify: `src/routes/(admin)/dashboard/setup-link-groups.ts`, `src/routes/(admin)/dashboard/+page.svelte`, the dashboard i18n dicts
- Test: `src/routes/(admin)/dashboard/setup-link-groups.test.ts`

**Interfaces:**

- Produces: `groupPlayers<P extends { _id: string }>(cards: { player_id: string }[], players: P[], max = 3): { shown: P[]; more: number }`

- [ ] **Step 1: Write the failing tests**

```ts
describe("groupPlayers", () => {
	const ps = ["a", "b", "c", "d", "e"].map((id) => ({ _id: id }));
	const cards = (...ids: string[]) => ids.map((player_id) => ({ player_id }));

	it("shows up to three players in card order and counts the rest", () => {
		const r = groupPlayers(cards("c", "a", "e", "b", "d"), ps);
		expect(r.shown.map((p) => p._id)).toEqual(["c", "a", "e"]);
		expect(r.more).toBe(2);
	});

	it("skips a player that no longer exists and counts each player once", () => {
		const r = groupPlayers(cards("a", "gone", "a", "b"), ps);
		expect(r.shown.map((p) => p._id)).toEqual(["a", "b"]);
		expect(r.more).toBe(0);
	});
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `bunx vitest run 'src/routes/(admin)/dashboard/setup-link-groups.test.ts'`
Expected: FAIL, because `groupPlayers` isn't exported.

- [ ] **Step 3: Implement `groupPlayers`**

Dedupe by `player_id` in order, map to the live `players` rows (dropping any that are missing), slice to `max`, and set `more` to the number left.

- [ ] **Step 4: Run and watch them pass**

Same command. Expected: PASS.

- [ ] **Step 5: Show the players in `groupInfo`**

Under the caption, add a row with each `shown` player:

- `Avatar` (`size="sm"`, the same props Home's Recent list passes) plus the name
- each is a link to `resolve(`/player/${p.osu_id}`) + "?tab=setup"`
- the name is a `text-caption` truncated name

If `more > 0`, end the row with new key `dashboard.home.more_players`: `{ one: "+{count} more", other: "+{count} more" }` / `"+{count}"`. Use the same plural shape as `dashboard.home.reports_count`.

Notes:

- The row wraps on phones.
- Ignored groups get it too, since `groupInfo` is shared.
- The links follow the eslint-disable already at the top of the markup, or use `resolve()` the way the Needs-attention links do.
- `groupInfo` gets `data.players` from the page scope.

- [ ] **Step 6: Check in the browser**

On `/dashboard` (localhost:5173), each "Setups to link" group shows its players' avatars and names, and clicking one opens that player's Setup tab. Check at 375px too.

- [ ] **Step 7: Commit**

```bash
git add -A src/routes/\(admin\)/dashboard/setup-link-groups.ts src/routes/\(admin\)/dashboard/setup-link-groups.test.ts src/routes/\(admin\)/dashboard/+page.svelte src/lib/i18n/dict
git commit -m "feat(dashboard): show who typed each setup waiting to be linked"
```

### Task 4: Now and Next from the roadmap on Home

**Files:**

- Create: `src/routes/(admin)/dashboard/home-roadmap.ts`, `src/routes/(admin)/dashboard/home-roadmap.test.ts`
- Modify: `src/routes/(admin)/dashboard/+page.server.ts`, `src/routes/(admin)/dashboard/+page.svelte`, the dashboard i18n dicts

**Interfaces:**

- Consumes: `Card`, `progress` from `$convex/lib/roadmap`; `lucideIconData` / `seedLucide` / `LucideIcon` from `@brskins/ui/lucide-icon`, as `roadmap/+page.server.ts` and `roadmap/+page.svelte` use them.
- Produces: `homeRoadmap(cards: readonly Card[]): { now: Card[]; next: Card[] }`

- [ ] **Step 1: Write the failing tests**

```ts
const card = (id: string, stage: Card["stage"], rank: number, parent_id?: string) =>
	({ _id: id, title: id, stage, rank, parent_id }) as Card;

it("takes every top-level Building card and the first three Planning ones, by rank", () => {
	const cards = [
		card("b2", "building", 2),
		card("b1", "building", 1),
		card("p4", "planning", 4),
		card("p1", "planning", 1),
		card("p3", "planning", 3),
		card("p2", "planning", 2),
		card("child", "planning", 0, "p1"),
		card("x", "backlog", 0)
	];
	const r = homeRoadmap(cards);
	expect(r.now.map((c) => c._id)).toEqual(["b1", "b2"]);
	expect(r.next.map((c) => c._id)).toEqual(["p1", "p2", "p3"]);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `bunx vitest run 'src/routes/(admin)/dashboard/home-roadmap.test.ts'`
Expected: FAIL, because the module doesn't exist.

- [ ] **Step 3: Implement `homeRoadmap`**

Take the top-level cards (no `parent_id`), filter by stage, sort by `rank`, and keep at most 3 for `next`.

- [ ] **Step 4: Run it and watch it pass**

Same command. Expected: PASS.

- [ ] **Step 5: Load it on Home**

In `+page.server.ts`, when `can(user.role, "roadmap.view")`:

- `depends("app:roadmap")`
- query `api.roadmap.board` with `actor`
- `const { now, next } = homeRoadmap(cards)`
- `progress` is computed against the full `cards`
- return `roadmap: { now, next, progress: Record<id, {done,total,parts}> }` for the cards shown, plus `icons` via `lucideIconData(used).catch(() => ({}))`

Without the permission, return `roadmap: null` and make no query. Put it in the same `Promise.all`.

- [ ] **Step 6: Render the card at the bottom of Home**

Show it after the "Setups to link" card, only when `data.roadmap` has something in `now` or `next`:

- `Card` with title new key `dashboard.home.roadmap` ("Roadmap" / "Roadmap") and icon `map`, `level={2}`.
- Two small groups, with labels new keys `dashboard.home.roadmap_now` ("Now" / "Agora") and `dashboard.home.roadmap_next` ("Next" / "Próximo"). A group with no cards is left out.
- Each row is an `<a>` styled like Home's other rows (`min-h-12 rounded-md bg-layer-2 p-3 hover:bg-layer-3`).
- Each row shows the `LucideIcon` when the card has an icon, the truncated title, and on the right the board's progress text: `t("dashboard.roadmap.parts", …)` when `parts`, else `done/total` when `total`, else nothing.
- Each row links to `resolve("/dashboard/roadmap") + "?card=" + id`.
- Call `seedLucide(data.roadmap.icons)` the way the roadmap page does.

**Ruling (vs. the spec):** rows deep-link to `?card=<id>`, which opens that card's drawer on the board, instead of the bare board. The spec only said "links to the roadmap". Update the spec line to match.

- [ ] **Step 7: Check in the browser**

On `/dashboard`, the card shows at the bottom. On dev, it lists the dev board's Building and Planning cards. Clicking a row opens that card on the roadmap.

- [ ] **Step 8: Commit**

```bash
git add -A src/routes/\(admin\)/dashboard/home-roadmap.ts src/routes/\(admin\)/dashboard/home-roadmap.test.ts src/routes/\(admin\)/dashboard/+page.server.ts src/routes/\(admin\)/dashboard/+page.svelte src/lib/i18n/dict docs/superpowers/specs/2026-12-21-roadmap-quick-wins-design.md
git commit -m "feat(dashboard): show the roadmap's Now and Next on Home"
```

## Finish

- Run `bun lint && bun check && bun run test`. Expected: all pass, with only the known `convex/_generated` lint warnings.
- Move the four roadmap cards (prod) to Building when starting, and set `pr` when the PR opens:
  - `js76zmg3b7ke256j4sjh4xe8cd8m800v`
  - `js79fa1m5wf1scmf5y3r44ghxx8mfrtx`
  - `js7b1pr7e033kw94pzb7r53dh58m7r8w`
  - `js7dnkg8jhpt9zysy4cffsn1b98kv008`

  Nested cards keep their `parent_id` (only top-level cards carry a stage). For the two children (Setups-to-link and Now+Next, under "Dashboard home redesign"), mark them `done` when the PR merges instead of moving them.
