# Codebase review: design

Date: 2026-11-16 · Branch: `review` (in the main checkout) · Backlog item: "Codebase review"

## Why

A lot of feature work landed since the first cleanup (PR #1, 2026-11-04): the dashboard, device
catalog, setup links, osk upload, the search query language. The code grew inconsistent: names in
two casings for the same data, `src/lib` with 53 loose entries, route-only files in `$lib`,
script blocks in different orders, and a few generic names (`apply`, `resolve`, `get`, `setup`).
The goal is a codebase that is easy to read top to bottom and where every file is where you'd
look for it.

## Goals

1. Logic repeated **3+ times** becomes one reusable function/component. 2 repetitions stay.
2. Hard-to-follow code gets simpler. If it can't (complex by design), it moves behind a function
   whose short name says what it does.
3. File structure follows SvelteKit conventions and the rules below; no crowded folders.
4. One casing convention, applied everywhere (table below).
5. One order inside `<script>` blocks and `.ts` modules.
6. Auth/JWT hardening and clearer auth names.
7. Function names that say what they do and are consistent with each other.

## Non-goals

- No new features, no UI/visual changes.
- No changes to shadcn primitives in `src/lib/components/ui/` beyond what moves require.
- No session revocation (sessions table). Rotating `JWT_SECRET` stays the kill switch.
- No database table renames, no stored-data migration.

## Anti-goals

- Abstractions that are harder to read than the code they replace (see "no over-abstraction":
  2 repetitions are fine).
- Long, sentence-like names. Explicit, but short.
- Behavior changes slipped in under "cleanup". The only intended user-visible change is the
  one-time logout from the auth phase.

## Constraints

- Every phase leaves the app working: `bun run check`, `bun run lint`, `bun run test` and
  `vite build` all pass at the end of each phase commit.
- `bun run lint` currently fails on main (prettier on `.claude/launch.json` and
  `src/lib/server/uploadthing.ts`); phase 1 fixes it so the gate means something.
- Work on branch `review` in `/home/nyash/Projects/BR_Skins_Hub` (the user's dev server must see
  it). No extra dev servers.
- Convex file names can't contain hyphens (they become API paths), so `convex/` keeps camelCase
  file names.
- Deploys: Vercel's build command is `bunx convex deploy --cmd 'bun run build'`, so Convex prod
  and the site ship together. Convex function and return-field renames are allowed. The only gap
  is the build itself (Convex is deployed first, then the old site stays live until the new build
  is promoted, about a minute or two); accepted, no compatibility code.
- During the work, `bunx convex dev` (the user's dev deployment) may be run to push functions and
  regenerate `convex/_generated`, which is committed with each phase.
- Commits: `type(scope): summary` + optional `- bullet` lines, no Co-Authored-By trailer.
- Ask the user before opening the PR.

## Approaches considered

- **A. One branch, one PR, one commit per phase (chosen).** One review, lands together. The user
  picked it: a Claude review of the PR follows, so diff size isn't a concern.
- B. Four PRs in sequence (auth, structure/casing, cleanups, script order). Smaller reviews,
  security ships first; more overhead.
- C. One PR per area (dashboard, player, lib, convex). Rejected: the snake_case renames cross
  areas (a `load()` field and the page that reads it).

Judgment calls (which repetitions to merge, which names change) are made by the builder and
listed in the PR description as an "old → new" table, instead of an approval stop.

---

## Casing rules (decided)

| What                                                                                              | Casing                                         | Example                              |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------ |
| Data fields: database rows, `load()` results, API request/response bodies, anything record-shaped | snake_case                                     | `osu_id`, `skin_counts`, `is_owner`  |
| Variables, functions, parameters                                                                  | camelCase                                      | `skinCounts`, `verifySessionToken()` |
| Component props and callbacks                                                                     | camelCase (they're the component's parameters) | `isOwner`, `onSelect`                |
| Types and component imports                                                                       | PascalCase                                     | `SessionUser`, `SkinCard`            |
| Fixed constants                                                                                   | SCREAMING_SNAKE                                | `MAX_OSK_BYTES`                      |
| Files and folders in `src/`                                                                       | kebab-case                                     | `rate-limit.ts`                      |
| Files in `convex/`                                                                                | camelCase (Convex forbids hyphens)             | `setupLinks.ts`                      |
| Database table names                                                                              | unchanged                                      | `playerSkins`                        |
| Third-party option objects                                                                        | whatever the library uses                      | `httpOnly`, `mimeType`               |

Rule of thumb: **data → snake_case, code → camelCase.** A local `skinCount` becomes
`{ skin_count }` once it's put in an object a page receives. Route params (`[osuId]`) are
variables: camelCase, unchanged.

Known camelCase data fields to convert (non-exhaustive, find the rest): `osuId`, `isOwner`,
`canEdit` (when in load data, not props), `skinCounts`, `skinId`, `skinIds`, `playerId`,
`playerIds`, `deviceId`, `skinName`, `otdPath`, `useMyColor`, `CREATOR.osuId`. Valibot schemas in
`$lib/server/schemas.ts` and the client `request()` bodies change together with them.

## Structure rules (decided)

- **A file used by one route lives in that route's folder** (SvelteKit allows non-`+` files in
  routes). Test: "if I deleted this route, would the file go with it?"
- **Shared code (2+ areas) lives in `src/lib`, grouped by topic.**
- No folder holds more than ~15 files; split by topic when it would.
- Test harness components (`*-harness.svelte`) move into a `__tests__/` folder next to what they
  test; tests themselves stay colocated.

Target shape:

```
src/lib/
  server/        auth, convex, rate-limit (renamed), schemas, drive, uploadthing, redirect, osu, validation
  components/    shared components
    ui/          shadcn (untouched)
    search/      search-toolbar, filter-chips, popover, …
  hooks/         .svelte.ts reactive helpers (as today)
  actions/       DOM helpers used with use: (sortable, resizable, popover placement)
  search/        query language (as today)
  osk/           osk, osk-optimize, osk-optimize.worker, drive-upload
  setup/         setup, devices, device-catalog, links, limits
  api.ts  hue.ts  osu.ts  dates.ts  types.ts  utils.ts   (small, used everywhere)

src/routes/(public)/player/[osuId]/
  edit-mode, otd, profile-tabs, views   ← moved in from $lib
  components/    the .svelte cards, panels, dialogs
  (+page files and .ts helpers stay at the top)
```

Known route-only `$lib` files (verify by imports): `dashboard-layout` → dashboard;
`edit-mode`, `otd`, `profile-tabs`, `views` → player page; `navbar`, `constants` → `(public)`
layout; `empty-state`, `tag-chip` → dashboard. The exact grouping of the remaining files is
left to the builder within these rules; the topic folder names above were approved by the user.

Dead code found so far: `src/lib/components/hold-button.svelte` (no importers). Remove any other
dead code found along the way. Two `filter-chips.svelte` exist (`$lib/components` and the player
route): merge if they do the same job, otherwise rename one so the names differ.

## Script and module order (decided)

```svelte
<script lang="ts">
	// 1. imports: packages → $convex → $lib → $comp → relative; `import type` last in each group
	// 2. props: let { … } = $props()
	// 3. context: getContext / typed context getters
	// 4. state: $state, bind:this element refs
	// 5. derived: $derived / $derived.by
	// 6. functions: event handlers and helpers
	// 7. effects: $effect, onMount (always last)
</script>
```

If a component mixes two unrelated concerns and the order would scatter them, extract one
concern into a hook (`.svelte.ts`) or action instead of breaking the order.

`.ts` modules: imports → types → constants → exported functions, with private helpers placed
right above the first function that uses them.

**Typed contexts:** replace string-keyed `getContext<T>("…")` / `setContext("…")` (dashboard
only: `dashboard-layout`, `players-list`, `skins-list`, `devices-list`, `dashboard-query`) with
Svelte's `createContext<T>()`, defined once next to the layout that provides it
(`const [getPlayersList, setPlayersList] = createContext<PlayersList>()`).

## Auth and security (decided)

1. Renames: `createToken` → `createSessionToken`, `verifyToken` → `verifySessionToken`,
   `getSessionUser` → `readSessionFromRequest`.
2. `verifySessionToken` validates the payload shape (valibot, `{ osu_id: number }`); anything
   else returns `null`.
3. Tokens set `iss` and `aud` claims; verification requires them and `algorithms: ["HS256"]`.
4. Session cookie renamed `session` → `__Host-session` (Secure, `path=/`, no Domain). Update
   `hooks.server.ts`, the callback, logout, and `readSessionFromRequest`'s cookie regex.
5. Cookie options (`httpOnly / secure / sameSite / path`) repeated for `session`, `oauth_state`,
   `post_login_redirect` → one shared constant in `$lib/server/auth`.
6. Rate limiter: drop the hand-written `x-forwarded-for` parsing and use
   `event.getClientAddress()` (adapter-vercel already reads it; Vercel overwrites the header so it
   can't be spoofed).

3 and 4 invalidate every existing session: **everyone is logged out once** after deploy. The user
accepted this; no transition code.

Also look for any other security issue while going through the code (missing `requireUser` /
`requireAdmin`, body fields overriding session ids, unvalidated input). **Report each one to the
user before fixing it** (what, where, impact, proposed fix); fix only what they approve. This is
the one approval stop in the work. Keep findings out of the public repo until fixed (no spec
notes, no commit messages describing an open hole).

## Repetition, complexity, names (rules; findings left to the builder)

- Merge logic repeated 3+ times. Leave 2.
- Simplify first; abstract only what is complex by design.
- Names: explicit about what the function does, short, and consistent across similar functions
  (same verb for the same kind of action: e.g. pick one of `get`/`load`/`fetch`, `remove`/`delete`,
  `upsert`/`save` per meaning and use it everywhere). Generic exports seen so far that need a
  look: `apply`, `resolve`, `get`, `list`, `remove`, `update`, `upsert`, `setup`, `links`, `fail`,
  `tv`. Convex function names are API paths (`api.players.get`), where the module already gives
  context, so short verbs are fine there if consistent.
- Duplicate names for different things: `isAdmin` (×2), `serverQuery` (×2), `deviceType` (×2):
  make each name unique to what it does, or merge if they are the same.

Every change made under this section goes in the PR description's "old → new" table.

## Phases (one commit each, in order)

1. **Structure and dead code:** fix lint on main, remove dead code, file moves and kebab-case
   renames, harness folders.
2. **Casing:** snake_case data fields end to end (Convex returns, loads, API bodies, schemas,
   pages); typed contexts.
3. **Auth and security:** the six changes above plus anything found.
4. **Repetition, complexity, names.**
5. **Script and module order.**

Structure first so every later diff is on final paths; order last so it formats final code.

## Left to the builder

- Exact grouping of `$lib` files beyond the decided folders, and subfolders for dashboard
  components if a folder passes ~15 files.
- Which repetitions to merge, what to simplify, and new names, within the rules above.
- Issuer/audience string values.
- Whether `CLAUDE.md`'s architecture notes need updating after moves (they should stay accurate).
