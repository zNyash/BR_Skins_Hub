# Dashboard Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Roadmap board in the admin dashboard. It is backed by one `roadmapCards` Convex table on prod, and Claude can read and edit it through internal Convex functions.

**Architecture:**

- **Rules:** pure functions in `convex/lib/roadmap.ts` hold every rule: depth, group/ungroup, ranks, progress, Needs, delete cascade, and the import mapping.
- **Two thin access layers call those rules:**
  - `adminMutation`s and a `serverQuery` for the page (through `/api/roadmap/**`)
  - `internalQuery` / `internalMutation`s for the CLI
- **The page** is a Svelte board built on `@brskins/ui/sortable` grouped mode (plan `2026-12-10-sortable-v2.md`, which must be merged first). It saves instantly with optimistic updates.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, Convex, valibot, Tailwind v4, `@brskins/ui`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-dashboard-roadmap-design.md`

## Global Constraints

- Stages are exactly `ideas | backlog | planning | building | shipped`. Sizes are exactly `S | S-M | M | M-L | L | XL`.
- Nesting stops at depth 3: top → part → card. A card has at most a parent and a grandparent.
- Roadmap functions read and write only `roadmapCards`. No public `query` returns roadmap data.
- Saving is instant and optimistic. On failure, show a toast with the backend message and run `invalidate("app:roadmap")`.
- On window focus, run `invalidate("app:roadmap")`.
- The open card is `?card=<id>`, set with shallow routing (`pushState`/`replaceState` from `$app/navigation`).
- Data fields are snake_case and code is camelCase. Files in `src/` are kebab-case; files in `convex/` are camelCase. Follow the `<script>` order convention from CLAUDE.md memory.
- Spacing uses only multiples of 4px, with equal card padding on every side. Dark mode only, with the theme tokens.
- The UI skills from the spec are required while building: `impeccable`, `better-layout`, `better-interface`, `emil-design-eng`, `gestures`, `choreograph`, `better-motion`, `mobile-native`, `better-accessibility`, `break-ui`.
- Commits follow `type(scope): summary`, with no Claude co-author trailer and never `--no-verify`.

## Review Focus

1. **A move that would put a card inside its own descendant** (dragging a feature onto one of its parts) must be refused by Convex, not only by the UI. Test it in `canPlace`.
2. **Two fast drags before the first save returns.** Ranks must stay unique and ordered. Use midpoint ranks computed from the optimistic local state, and test `rankBetween` with equal neighbours (it must re-space them).
3. **A Needs link to a card that was later grouped or deleted:** the ready check must follow the top-level card, and deleting must strip the link. Test `isReady` and `deletionPlan`.
4. **A very long title or summary** must not widen columns or overflow on phones. Cover it in the `break-ui` pass, Task 9.
5. **Importing twice by mistake** must refuse when `roadmapCards` isn't empty. Test it in the import handler task.

---

### Task 1: Schema and pure rules

**Files:**

- Modify: `convex/schema.ts`, adding the `roadmapCards` table with indexes `by_parent` [`parent_id`, `rank`] and `by_stage` [`stage`, `rank`], fields as listed in the spec table
- Modify: `convex/validators.ts`, adding `roadmapStage` and `roadmapSize` (literal unions)
- Create: `convex/lib/roadmap.ts`
- Test: `convex/lib/roadmap.test.ts`

**Interfaces (produces):**

```ts
export const STAGES = ["ideas", "backlog", "planning", "building", "shipped"] as const;
export type Stage = (typeof STAGES)[number];
export type Card = {
	_id: string;
	parent_id?: string;
	stage: Stage;
	rank: number;
	done?: boolean;
	needs?: string[];
	title: string;
	shipped_at?: number; /* + other optional fields */
};
export function topOf(cards: Card[], id: string): Card; // the card's top-level ancestor (itself if top)
export function depthBelow(cards: Card[], id: string): 0 | 1 | 2; // how many levels hang under it
export function canPlace(cards: Card[], id: string, parentId: string | null): boolean; // depth ≤ 3 and no cycle
export function rankBetween(before: number | null, after: number | null): number;
export function groupPlan(
	cards: Card[],
	dragged: string,
	target: string
):
	| { kind: "append"; parent: string }
	| { kind: "new"; stage: Stage; rank: number; children: [string, string] }
	| null;
export function ungroupPlan(
	cards: Card[],
	featureId: string
): { moves: { id: string; parent_id: null; stage: Stage; rank: number }[]; remove: string };
export function deletionPlan(
	cards: Card[],
	id: string
): { remove: string[]; stripNeeds: { id: string; needs: string[] }[] };
export function progress(cards: Card[], id: string): { done: number; total: number; parts: number }; // leaf cards only
export function isReady(cards: Card[], id: string): boolean; // every Needs → its top is shipped
export function stageChange(
	stage: Stage,
	now: number
): { stage: Stage; shipped_at: number | undefined };
export type TreeCard = Card & { children: TreeCard[] };
export function buildBoard(cards: Card[]): Record<Stage, TreeCard[]>; // ranked, children ranked
```

- [ ] **Step 1: Write the failing tests** in `roadmap.test.ts`, one `describe` per function. Use a fixture made by `make(id, {parent_id?, stage?, rank?, ...})`. Pin these cases:
  - **canPlace:**
    - a loose card can go into a top card
    - a top card holding parts can't go into anything (it would make depth 4)
    - a card can't go into itself or into its own child
    - `null` parent is always OK
  - **rankBetween:** `(null,null)` → `0`; `(null,4)` → `3`; `(4,null)` → `5`; `(2,4)` → `3`; `(2,2)` → `2.5` (re-space nudge, strictly greater than `before`).
  - **groupPlan:**
    - loose onto loose → `kind "new"`, with the target's stage/rank and children `[target, dragged]`
    - loose onto a feature → `append`
    - a feature with parts onto a feature → `null`
    - a card onto itself → `null`
  - **ungroupPlan:** children land right after the feature, in their order. In a shipped feature they land in `shipped`. `remove` is the feature's id.
  - **deletionPlan:** deleting a feature removes it and its whole subtree, and strips its id (and its children's ids) from every other card's `needs`.
  - **progress:** a feature with 2 parts (3 and 2 cards, 2 done) → `{done:2,total:5,parts:2}`.
  - **isReady:** A needs B; B is a part of C. Not ready while C is in backlog; ready once C is shipped.
  - **stageChange:** `shipped` sets `shipped_at = now`; any other stage gives `shipped_at: undefined`.
  - **buildBoard:** columns sorted by rank, children by rank, and non-top cards never appear as columns' top items.
- [ ] **Step 2:** Run `bunx vitest run convex/lib/roadmap.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement each function in `convex/lib/roadmap.ts`, and add the table plus validators.
- [ ] **Step 4:** Run the same command, then `bun check`. Expected: PASS, 0 errors.
- [ ] **Step 5:** Commit: `feat(roadmap): roadmapCards table and board rules`.

### Task 2: Convex functions (page + CLI)

**Files:**

- Create: `convex/roadmap.ts`
- Test: `convex/lib/roadmap.test.ts` (handler-level cases through a small in-memory ctx is overkill, so keep the logic in `lib` and the handlers thin)

**Interfaces (produces):**

- Shared handlers `(ctx, args) => …` for each operation, used twice:
  - **Page:** `board` (`serverQuery`, returns `Card[]`); `create`, `update`, `move`, `group`, `ungroup`, `remove` (`adminMutation`).
  - **CLI:** `list` (`internalQuery`, returns `buildBoard` output plus the ready flag and progress per card); `add`, `edit`, `move`, `group`, `ungroup`, `remove` with the same names (`internalMutation`).
- The internal names are what Claude runs, e.g. `bunx convex run roadmap:add '{"title":"…","stage":"ideas"}' --prod`.
- **Args:**
  - `create {title, stage?, parent_id?, summary?, notes?, size?}`: rank goes at the end, `created_at = Date.now()`.
  - `update {id, patch: {title?, summary?, notes?, size?, spec?, plan?, pr?, needs?, done?, show_inside?}}`: ticking sets or clears `done_at`.
  - `move {id, parent_id: id | null, stage?, rank}`: checks `canPlace`. The stage applies only when top-level, through `stageChange`. A card that becomes a child loses `shipped_at` (spec edge rule).
  - `group {dragged, target, title?}`: uses `groupPlan`. For `new`, it inserts the feature with `title ?? target.title`.
  - `ungroup {id}`
  - `remove {id}`: uses `deletionPlan`.
- Every failure goes through `fail(400|404, message)`.

- [ ] **Step 1:** Implement `convex/roadmap.ts`, with one handler function per operation and two exports per operation.
- [ ] **Step 2:** Run `bunx convex dev --once`. Expected: the deploy succeeds and `convex/_generated` gains `roadmap`.
- [ ] **Step 3:** Smoke-test on dev. Run `bunx convex run roadmap:add '{"title":"Smoke","stage":"ideas"}'`, then `roadmap:list`, then `roadmap:remove` with the returned id. Expected: the card appears, then is gone.
- [ ] **Step 4:** Run `bun check && bunx vitest run convex`. Expected: green.
- [ ] **Step 5:** Commit: `feat(roadmap): Convex functions for the page and the CLI`.

### Task 3: API routes

**Files:**

- Create: `src/routes/api/roadmap/+server.ts` (POST create)
- Create: `src/routes/api/roadmap/[id]/+server.ts` (PATCH update, DELETE remove)
- Create: `src/routes/api/roadmap/[id]/move/+server.ts` (POST)
- Create: `src/routes/api/roadmap/[id]/group/+server.ts` (POST `{target, title?}`)
- Create: `src/routes/api/roadmap/[id]/ungroup/+server.ts` (POST)
- Create: `src/routes/api/roadmap/body.ts` (valibot schemas, as in `api/devices/body.ts`)

- [ ] **Step 1:** Each handler follows the usual pattern: `requireAdmin(event)` → `parseBody` → `mutateAsServer(api.roadmap.<op>, {...body, actor_osu_id, id: event.params.id})` → 204 (POST create returns `{id}` with 201). Spread the body first.
- [ ] **Step 2:** Run `bun check`. Expected: 0 errors.
- [ ] **Step 3:** Commit: `feat(roadmap): admin API routes`.

### Task 4: Page shell and board

**Files:**

- Modify: `src/routes/(admin)/dashboard/shell/rail.svelte` and `shell/bottom-tabs.svelte`, adding a Roadmap item (icon chosen from lucide, e.g. `kanban`). The bottom tabs grid goes to 6 columns.
- Create: `src/routes/(admin)/dashboard/roadmap/+page.server.ts`: `depends("app:roadmap")`, loads `queryAsServer(api.roadmap.board, {})`
- Create: `src/routes/(admin)/dashboard/roadmap/+page.svelte`
- Create: `src/routes/(admin)/dashboard/roadmap/board.svelte.ts`: the optimistic board state class (`RoadmapBoard`), holding the `Card[]` and the derived `buildBoard`
- Create: `src/routes/(admin)/dashboard/roadmap/components/` with `board-column.svelte`, `roadmap-card.svelte`, `shipped-strip.svelte`
- Test: `src/routes/(admin)/dashboard/roadmap/board.svelte.test.ts`

**Interfaces (produces):**

- `class RoadmapBoard { cards: Card[]; columns: Record<Stage, TreeCard[]>; apply(op: Op): void; reset(cards: Card[]): void }`.
- `type Op` is a union mirroring the Convex ops. `apply` updates locally with the same `convex/lib/roadmap.ts` functions, so the optimistic state matches the server.
- `save(op: Op): Promise<void>` calls `request()` on the matching route. On error it shows a toast and runs `invalidate("app:roadmap")`.

- [ ] **Step 1: Write the failing test** `board.svelte.test.ts`:
  - `"apply move re-ranks between neighbours"`
  - `"apply group new creates a feature in the target's place"`
  - `"reset replaces local state"`
- [ ] **Step 2:** Run `bunx vitest run src/routes/(admin)/dashboard/roadmap`. Expected: FAIL.
- [ ] **Step 3: Implement `RoadmapBoard` and the board UI**, using the `impeccable` shape → build flow, `better-layout` and `emil-design-eng`.
  - **Header:** title, search field (a plain text filter that fades non-matches with `opacity-40`), and **+ Idea**. It creates at the top of Ideas, with an inline title input on the new card.
  - **Columns:** Ideas, Backlog, Planning and Building with counts. Ideas cards are slim.
  - **Feature cards** are compact: title, size chip, progress chip plus bar, Needs chips, and a PR chip linking to `https://github.com/zNyash/BR_Skins_Hub/pull/<n>`. With `show_inside`, the card also lists parts and cards.
  - **Dimmed cards:** `isReady` false → `opacity-55`. A top-level card with `done` shows a check.
  - **Shipped strip:** opens a list, newest first.
  - **On window focus,** run `invalidate("app:roadmap")`. In an `$effect` on `data`, run `board.reset(data.cards)`.
- [ ] **Step 4:** Run the tests, then `bun check`, then check the board in the browser at 1280px on the dev server. Expected: PASS, and the board shows the dev data.
- [ ] **Step 5:** Commit: `feat(roadmap): dashboard board`.

### Task 5: Drawer (desktop) and sheet (phone)

**Files:**

- Add primitives from `packages/ui` with `bunx shadcn-svelte@latest add sheet drawer`, after checking the catalog first; restyle them to the tokens.
- Create: `src/routes/(admin)/dashboard/roadmap/components/card-drawer.svelte` and `components/needs-picker.svelte`
- Modify: `+page.svelte`, which opens the drawer from `?card=` via `pushState`, closes it with `history.back()`, and opens it straight from a link on load

- [ ] **Step 1: Build the drawer** with `better-motion` and `mobile-native`.
  - **Placement:** desktop is a right-hand sheet over the board with a light scrim, where nothing moves. Phone (<900px, the dashboard's `isDesktop`) is a bottom drawer you drag down to close.
  - **Fields** are all edited in place, each saving on blur or change through `save()`: stage, size, dates, title, summary, spec, plan, PR, Needs (picker over top-level cards except itself), Inside, and notes.
  - **Inside:** a sortable list with ticks, open, and **+ Add an idea**.
- [ ] **Step 2:** Check in the browser that editing a title and blurring updates the card, that reload keeps it, that a `?card=` link opens directly, and that back closes the drawer on phone. Expected: all true.
- [ ] **Step 3:** Commit: `feat(roadmap): card drawer and phone sheet`.

### Task 6: Drag on the board

**Files:**

- Modify: `components/board-column.svelte`, `components/roadmap-card.svelte`, `components/card-drawer.svelte`
- Create: `components/group-name-dialog.svelte`

- [ ] **Step 1: Wire `use:sortable` grouped mode** (`group: "roadmap"`) with `gestures` and `choreograph`.
  - **Lists:** each column is a list (`list: stage`). Each shown "inside" list and the drawer's Inside list is a list too (`list: "in:<cardId>"`).
  - **`canNest`** is `groupPlan(...) !== null`.
  - **`onOver`** renders the placeholder.
  - **`onTransfer`:**
    - `between` maps to a `move` op: the parent is `null` for column lists or the card id for `in:` lists, and the rank comes from `rankBetween` with the neighbours.
    - `onto` maps to `group`. When the plan is `new`, it opens `group-name-dialog` prefilled with the target title.
  - **Same-column reorders** use `onDrop` → `move`.
  - **Flip:** neighbours use `animate:flip` at `--duration-base`.
- [ ] **Step 2:** Check in the browser that a card moves between columns, reorders, groups loose-onto-loose (dialog), and appends onto a feature, and that a too-deep drop doesn't highlight. Reload after each: the state persists. Expected: all true.
- [ ] **Step 3:** Commit: `feat(roadmap): drag to move, reorder and group`.

### Task 7: Card menu

**Files:**

- Create: `components/card-menu.svelte`, using bits-ui context menu and dropdown with the same item list
- Modify: `components/roadmap-card.svelte`

- [ ] **Step 1: Build the menu.**
  - **Items:** Move to › (stages), Add to feature › and Group with › (search pickers over top-level cards), Needs ›, Show inside (toggle), Ungroup (only when it has children), Delete.
  - **Opened by** right-click, the ⋯ button (on hover on desktop, always on touch), and sortable's `onPress` (touch hold release).
  - **Delete** uses `askConfirm` with "Delete <title> and its N cards?" when there are children.
  - **Keyboard:** Shift+F10 / the context-menu key opens it on the focused card (`better-accessibility`).
- [ ] **Step 2:** In the browser, test every item on desktop and with touch emulation. Expected: all work, and long-press opens the menu without dragging.
- [ ] **Step 3:** Commit: `feat(roadmap): card menu`.

### Task 8: Phone board

**Files:**

- Modify: `+page.svelte` and `components/board-column.svelte`

- [ ] **Step 1: Build the phone board** with `mobile-native`.
  - **Below 900px:** one column at a time, with stage pills showing counts at the top. A horizontal swipe changes column through scroll-snap, and a pill tap scrolls to it.
  - **Edge hold:** sortable's `onEdge` switches the column mid-drag.
  - **Safe areas:** respected above the bottom tabs.
- [ ] **Step 2:** Check in the browser at 375px with touch: swiping changes columns, a quick swipe never drags, and a hold drags with edge switching. Expected: all true.
- [ ] **Step 3:** Commit: `feat(roadmap): phone board`.

### Task 9: Import, polish, PR, prod

**Files:**

- Modify: `convex/lib/roadmap.ts`, adding `mapArtifact(features, items): Omit<Card,"_id">[]` and a parent-reference scheme using temporary keys. Add its tests to `convex/lib/roadmap.test.ts`.
- Modify: `convex/roadmap.ts`, adding `importArtifact` as an `internalMutation` that refuses when the table isn't empty
- Modify: `CLAUDE.md`, adding a line under Architecture for the roadmap CLI functions

- [ ] **Step 1: Write the failing tests** for `mapArtifact`:
  - stage mapping now→building, next→backlog top, later→backlog after, idea→ideas, shipped→shipped
  - feature items become children in order and keep done
  - inbox items become loose ideas
  - loose done items become shipped cards with `shipped_at` from `doneAt`
  - `why` is folded into empty notes
  - priority is dropped
- [ ] **Step 2:** Implement `mapArtifact` and `importArtifact`, then run the tests. Expected: PASS.
- [ ] **Step 3:** Export the artifact data with `ArtifactData list` `features` and `items` to JSON. Run `bunx convex run roadmap:importArtifact "$(cat export.json)"` on **dev**. Compare the counts from `roadmap:list` with the export. Add the **Security hardening** idea with the two trade-offs. Expected: the counts match.
- [ ] **Step 4:** Run `break-ui` (long titles, empty columns, 40 cards, depth-3 features) and fix what breaks. Run the impeccable detector and `better-interface` review, then the full `bun lint && bun check && bun run test`. Expected: green, with findings triaged.
- [ ] **Step 5:** Run a fresh whole-branch review (`superpowers:requesting-code-review`). Then tell the user and open the PR (body via the `pr` skill, deferred minors listed).
- [ ] **Step 6: After merge**, with the user approving each command: `bunx convex deploy`, the import on `--prod`, and the count check. Then put a read-only note on the artifact, move the roadmap feature to Shipped through `roadmap:move`, and update `memory/backlog.md` to point at the dashboard and the CLI.
