# Dashboard roadmap

The roadmap moves from a claude.ai artifact into the admin dashboard as **Roadmap**, a board built with the site's own design. The owner reaches it from any device, and Claude reads and maintains it from the terminal.

## Why

- The owner has many ideas that are unrelated and hard to keep track of. Some of them belong together and ship as one feature in one PR. The profile revamp was an example: the Setup page layout, what the setup cards show, and links all shipped together. So did the theme work: the UI library, the generator and the per-visitor theme.
- The artifact works, but it doesn't follow the site's design. The dashboard does.
- Claude maintains the roadmap most of the time. The owner adds and rearranges things now and then, so adding, dragging and grouping must be fast and obvious.

## Goals

- A board with a column per stage, cards that group into features, and a drawer for the details.
- Claude reads and changes it with `bunx convex run roadmap:<fn> --prod`.
- It lives on prod, so phone and desktop show the same data.
- Drag-and-drop that feels native on desktop and phone. The drag helper moves into `@brskins/ui`, and its motion improves everywhere it's used.

## Non-goals

- Markdown in notes. Notes are plain text until the custom markdown editor ships with **Profile bio**. That work is a task on the roadmap.
- Showing Now/Next on dashboard Home. That's the separate **Dashboard home redesign** feature.
- Realtime sync, several editors at once, comments, history, due dates.

## Anti-goals

These would make it a failure even if it technically works:

- Any roadmap function touches a table other than `roadmapCards`, or a prod deploy changes existing data.
- Roadmap data can be read without admin rights (a public query).
- Drag feels laggy or jumps, a tap opens the wrong thing, or the phone fights between scrolling and dragging.
- Moving data from the artifact loses an item.

## Model

### One kind of card

Every idea is a card. A card that holds other cards is a **feature**.

**Nesting:**

- A top-level card can hold cards. A card inside a feature can hold cards too (a **part**, like "Setup layout" inside "Profile revamp"), but nothing deeper.
- So a card has at most a parent and a grandparent.

**Grouping by drop** (dropping card X onto card Y):

| Y is…                      | X is…                                     | Result                                                                                                       |
| -------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| a loose card (no children) | a loose card                              | A new feature takes Y's place in its column, holding Y then X. A name field opens, prefilled with Y's title. |
| a feature                  | a loose card                              | X goes to the end of Y.                                                                                      |
| a top-level feature        | a feature whose children have no children | X becomes a part of Y.                                                                                       |

Any other drop would go past the depth limit, so it is refused. The target doesn't highlight, and the card goes back.

**Ungrouping:**

- Dragging a card out of a feature makes it a top-level card where it's dropped.
- A feature left with no children stays a card; nothing gets deleted by surprise.
- The menu's **Ungroup** lifts every child of a feature to the feature's column, right after it, and removes the now-empty feature.

### Stages (columns)

| Stage        | Meaning                                                                |
| ------------ | ---------------------------------------------------------------------- |
| **Ideas**    | Loose thoughts; some may be bad. Usually one-line cards.               |
| **Backlog**  | Things the owner means to do, not being planned yet. Usually features. |
| **Planning** | Being designed: brainstorm, spec or plan in progress.                  |
| **Building** | A branch or PR is open.                                                |
| **Shipped**  | Done. Collapsed by default.                                            |

- Only top-level cards have a stage. Children follow their top-level card.
- Moving a card to Shipped stamps `shipped_at`. Moving it out clears that.
- Order inside a column is a fractional `rank` (a midpoint between neighbours), so a move is one write. Children have their own `rank` inside their parent.

### Card fields

- **Title**, plus an optional short **summary** (one or two lines, shown on the card).
- **Notes:** longer plain text, shown only in the drawer.
- **Size:** `S | S-M | M | M-L | L | XL`. It says how much work and tokens the card will take:
  - S: one short session.
  - M: brainstorm + a one-session build.
  - L: spec + plan + subagent build.
  - XL: several L specs.
- **Spec, plan, PR:** two repo paths and a PR number. The PR links to GitHub.
- **Needs:** other top-level cards this one waits on. It shows as a "needs <title>" chip. The card is dimmed until every card it needs is shipped.
- **Done:** a tick for cards inside a feature. A feature's progress counts its done leaf cards.
- **Show inside:** a per-card toggle (see Board). Off by default for features.
- **Dates:** `created_at`, `shipped_at`, and `done_at` for ticked cards.

**Priority is gone.** The column and the order already say what comes first.

## Board (desktop)

- **Rail and header:** "Roadmap" is a new item in the dashboard rail, and in the bottom tabs on phones. The header has the title, a search field (plain text; non-matching cards fade out) and **+ Idea**, which adds a card to the top of Ideas.
- **Columns:** Ideas · Backlog · Planning · Building, side by side, each with its count. Shipped is a thin strip on the right; clicking it opens a list of shipped cards, newest first.
- **Cards in Ideas:** slim cards with the title only, plus summary/size chips when set.
- **Feature cards are compact:** title, size, progress ("2/9", or "3 parts · 2/9"), a progress bar, and the Needs and PR chips.
  - With the card's **Show inside** toggle on, the card also lists its parts and cards. You can then drag cards in and out right on the board.
- **The drawer:** clicking a card opens it from the right, over the board, with a light scrim. Nothing on the board moves. It shows, all edited in place:
  - stage, size, created/shipped dates
  - title and summary
  - spec, plan and PR
  - Needs, with a picker of other features
  - **Inside**: the parts and cards, which you can drag to reorder, tick, open, or add an idea to
  - notes
- **Card menu:** right-click on desktop, or a ⋯ button that appears on hover and is always visible on touch. The items:
  - Move to › (stage)
  - Add to feature › (search picker)
  - Group with › (search picker)
  - Needs › (search picker)
  - Show inside (toggle)
  - Ungroup
  - Delete

  This menu is also the keyboard path, so drag is never the only way. Delete asks for confirmation (`askConfirm`) when the card has children.

## Phone

- **Columns:** one column at a time. Stage pills at the top show counts; swipe sideways or tap a pill to change column.
- **Opening a card:** a tap opens a bottom sheet. Drag it down to close.
- **Long-press**, the same as an iOS context menu:
  - Holding a card lifts it, with a haptic-style scale.
  - Released without moving, the card menu opens.
  - Moved while held, it becomes a drag. Holding it at the screen's left or right edge switches to the next column.
  - The ⋯ button on each card opens the menu too, so the menu never depends on the hold.
- **Scrolling:** a quick swipe still scrolls; only a hold picks a card up.

## Edge rules

- **Delete:**
  - Deleting a card deletes everything inside it. The confirmation names the count, e.g. "Delete Profile revamp and its 9 cards?".
  - Every `needs` entry that pointed at a deleted card is removed.
  - To keep the children, Ungroup first.
- **Needs after grouping:** a Needs link always follows the needed card's top-level card. If the needed feature becomes a part of another feature, the waiting card is ready when that top-level card ships. The picker only offers top-level cards, but stored links stay valid when a card moves.
- **Done and Shipped across levels:**
  - Shipping a feature doesn't tick its children; the drawer shows what was left unticked.
  - A ticked card dragged out to top level keeps `done` and shows a check on its card.
  - A Shipped card grouped into a feature takes the feature's stage, and its `shipped_at` is cleared.
  - Ungrouping a Shipped feature puts its children in Shipped too.
- **URL:** the open card is `?card=<id>` on `/dashboard/roadmap`, set with shallow routing (`pushState`). A link opens straight to a card, the phone's back button closes the sheet, and the board never remounts.

## Saving

- Every change saves at once: drop, tick, toggle, or when a text field loses focus. There is no Save button and no unsaved bar.
- The page updates its local state first, then calls the API. If the API fails, a toast shows the backend's message and `invalidate("app:roadmap")` restores the stored state.
- **Changes made elsewhere** (Claude's CLI edits, another device) show up when the tab regains focus, through `invalidate("app:roadmap")`. There's no realtime.

## Drag helper (`@brskins/ui`)

`src/lib/actions/sortable.ts` moves into the UI package as `@brskins/ui/sortable`. It stays generic and has no roadmap knowledge. It grows to support:

- **Several containers.** Items move between lists that share a group name. Each list reports drops through callbacks: insert at index, or drop onto an item.
- **Drop onto an item** (nesting) as well as between items. The consumer decides per pair whether nesting is allowed, so a refused target doesn't highlight.
- **Items of different sizes**, while keeping today's rule: targets come from positions measured at drag start, so moving items can't make the target flip.
- **Edge auto-scroll** inside a scrolling column. **Edge hold** switches to the next horizontal container (the phone column switch).
- **Touch:** hold to lift, a quick swipe still scrolls, and a release without movement fires a "press" callback (used for the menu).
- **Motion:** the whole drag gets designed choreography: lift, slot opening, neighbours reflowing, the nest-target highlight, settle on drop, and the return on cancel. It uses the motion tokens and honours reduced motion (fades only).

The three current users move to the new import and get the new motion: profile skin order, dashboard skin images, and profile tab order. Their behaviour stays the same.

## Data and access

### Table

`roadmapCards`:

| Field              | Type                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `title`            | string                                                                                           |
| `summary`, `notes` | optional strings                                                                                 |
| `stage`            | one of `ideas`, `backlog`, `planning`, `building`, `shipped`; only meaningful on top-level cards |
| `parent_id`        | optional `id("roadmapCards")`                                                                    |
| `rank`             | number                                                                                           |
| `size`             | optional union of the six sizes                                                                  |
| `spec`, `plan`     | optional strings                                                                                 |
| `pr`               | optional number                                                                                  |
| `needs`            | optional `array(id("roadmapCards"))`                                                             |
| `done`             | optional boolean                                                                                 |
| `done_at`          | optional number                                                                                  |
| `show_inside`      | optional boolean                                                                                 |
| `created_at`       | number                                                                                           |
| `shipped_at`       | optional number                                                                                  |

Indexes: `by_parent` (`parent_id`, `rank`) and `by_stage` (`stage`, `rank`).

### Rules in one place

`convex/lib/roadmap.ts` holds pure functions with colocated tests:

- depth checks: can X go into Y
- what a group/ungroup produces
- rank between two neighbours
- progress counts
- the Needs-ready check
- building the tree for the UI

Both access paths call it.

### For the page

- `serverQuery` `roadmap.board` loads all cards. It is not a public query.
- `adminMutation`s for create, update, move, group, ungroup and delete.
- API routes follow the usual pattern: `requireAdmin` → `parseBody` (valibot) → `mutateAsServer` → 204. They live under `src/routes/api/roadmap/**`.
- `/dashboard/roadmap/+page.server.ts` loads the board with `depends("app:roadmap")`.

### For Claude

`internalQuery` / `internalMutation`s in `convex/roadmap.ts`, callable only through the Convex CLI or dashboard:

- `list` returns the whole tree as JSON.
- `add`, `edit`, `move`, `group`, `ungroup`, `remove`.

Each one reads and writes only `roadmapCards`. Example:

```bash
bunx convex run roadmap:list --prod
```

A `bunx convex run roadmap:*` allow rule in the project settings would save approving each call.

## Moving the data over

1. Deploy the new table. This is additive; no existing table changes.
2. Export the artifact's `features` and `items` to JSON. Run a one-time `internalMutation` `roadmap:importArtifact` on prod, which maps them:
   - Feature stages: `now` → Building; `next` → Backlog, at the top in their current order; `later` → Backlog, after those; `idea` → Ideas; `shipped` → Shipped.
   - Items with a feature become that feature's cards, keeping their order and done state. Inbox items become loose cards in Ideas. Done items with no feature become loose Shipped cards, dated from `doneAt`.
   - `title`, `summary`/`notes`, `size`, `spec`/`plan`/`pr` carry over. `priority`, `why`, `difficulty`, `time`, `tokens` and `context` are dropped. Where `notes` was empty, `why` is folded into it.
   - A new **Security hardening** idea holds the two known trade-offs: no session revocation, and a rate limiter that only counts per server instance. Their details come from the security memory and stay out of the repo.
3. Check the counts: features, cards, and done cards match the artifact.
4. The artifact becomes read-only, with a note at the top pointing to the dashboard. The owner deletes it when ready.
5. The backlog memory then points at the dashboard and the CLI functions.

Dev gets a copy of the prod data through the same import, for building and testing.

**Who does the prod steps:** after the roadmap PR merges, Claude runs `bunx convex deploy`, the prod import and the count check, each as a command the owner approves when it comes up. The board isn't usable on prod until then, so these steps come right after the merge.

## Delivery

Two PRs, in this order:

1. **Drag helper:** `@brskins/ui/sortable` with several containers, nesting, different sizes, touch press and the new motion. The three current users move to it. It ships first because it changes public pages (profile tab order and skin order), so it gets its own review and browser check.
2. **Roadmap:** the table, the rules, the CLI functions, the API routes, the board, the phone UI, and the import tool.

## Approaches

- **A. Own drag helper + one card table (picked).** It feels like the rest of the dashboard, adds no dependency, and grouping is just a `parent_id` change. Drag takes more work, which is also the chance to improve drag motion site-wide.
- **B. `svelte-dnd-action` + one card table.** Cross-list drag and keyboard announcements come built in. But it adds a dependency whose drop animations would have to be fought to match the motion tokens, and dropping a card _onto_ another card isn't its strength.
- **Rejected: two tables (features + tasks)**, as in the artifact. Grouping would mean copying rows between tables, and "one kind of card" would stop being true.

## Decided by the owner

- The data lives on prod.
- A board with stage columns on desktop; one column with stage pills on phone.
- A drawer over the board on desktop and a bottom sheet on phone. Nothing shifts.
- Instant save, like Jira.
- Priority is dropped; Size stays.
- Feature cards are compact by default, with a per-card toggle to list what's inside.
- One level of features inside features.
- A separate Ideas column for loose ideas, apart from Backlog.
- Needs between features, which dims the waiting card.
- The menu opens from ⋯ and from right-click.
- Approach A, with the drag helper in `@brskins/ui` and better drag motion everywhere.
- Security items live on the board.

## Claude's calls (open to change)

- The stage names Ideas / Backlog / Planning / Building / Shipped.
- Long-press: release without moving opens the menu, moving starts a drag, and ⋯ is always there on touch.
- The grouping-by-drop table above, and refusing drops that go too deep.
- Ungroup removes the emptied feature, but a feature emptied by dragging its last card out stays.
- Search is a plain text filter that fades out non-matches.
- Changes made elsewhere refresh on tab focus.
- The mapping for moving the data over, including next → top of Backlog. Neither old "next" feature has a spec or plan yet, and Planning means design is under way.
- The edge rules: delete takes the children, Needs follows the top-level card, done/shipped across levels, and `?card=` in the URL.
- Two PRs, the drag helper first.
- The route layout under `/api/roadmap/**`.

## Left to the builder

- Exact motion values and choreography, with `better-motion`, `choreograph`, `gestures` and `emil-design-eng`.
- Sheet/drawer primitives: check the shadcn-svelte catalog first (`sheet`, `drawer`) and add them to `packages/ui`.
- The rail icon. Exact card spacing within the 4px grid.
- How the drag helper's API is shaped, as long as the three current users keep their behaviour.

## Skills to use while building

- `impeccable`: shape and build, then its AI-pattern detector before review.
- `better-layout` and `better-interface`.
- `emil-design-eng`.
- `gestures` and `choreograph`: drag and reflow.
- `better-motion`: drawer and sheet.
- `mobile-native`: phone board and sheet.
- `better-accessibility`: menu path, focus in the drawer, drag announcements.
- `break-ui`: long titles, empty columns, 40 cards in a column, deep features.

## Testing

- **Unit:** `convex/lib/roadmap.ts` covers depth rules, group/ungroup results, ranks, progress, Needs, the tree, and the artifact import mapping. The drag helper's pure parts cover slot finding across containers, nest vs insert targets, and different sizes.
- **Component (browser):** drag between columns, drop onto a card to group, long-press to menu on touch, the drawer editing a field and saving on blur. The three existing drag users still reorder.
- **Manual on the real dev server:** desktop at 1280px and phone at 375px, with reduced motion on.
