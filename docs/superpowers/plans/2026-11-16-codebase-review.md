# Codebase Review Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize, rename and harden the codebase per the review design without changing behavior (except the one-time logout).

**Architecture:** One branch (`review`, in `/home/nyash/Projects/BR_Skins_Hub`), five phases, one commit per phase, each leaving `check`/`lint`/`test`/`build` green. Structure first (so later diffs are on final paths), casing, auth, cleanups, script order last.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, Convex, valibot, jose, vitest (server + Playwright client projects), bun.

**Spec:** `docs/superpowers/specs/2026-11-16-codebase-review-design.md`

## Global Constraints

- Gate after every phase: `bun run check && bun run lint && bun run test && bunx vite build`, all green.
- Run `bunx convex dev --once` after any change under `convex/` to push and regenerate `convex/_generated` (committed).
- Casing: data fields snake_case; variables/functions/params/props camelCase; types PascalCase; constants SCREAMING_SNAKE; `src/` files kebab-case; `convex/` files camelCase; table names and third-party options unchanged.
- Repetition: extract only at 3+ occurrences.
- No UI/visual changes; no shadcn `ui/` edits beyond import paths.
- Commits: `type(scope): summary` + optional `- bullet` lines. **No `Co-Authored-By` trailer.**
- Security findings beyond Task 3's listed changes: report to the user before fixing; never describe an unfixed hole in a commit, spec or comment.
- Don't open the PR without asking the user.

## Review Focus

1. A visitor with an old `session` cookie after deploy → treated as logged out, no error page. (Test in Task 3.)
2. Logging in on the user's dev server (`http://localhost:5173`) still works with a `__Host-` cookie. (Manual check in Task 3: Chrome and Firefox both accept Secure cookies on localhost.)
3. The osk optimizer worker still loads after `drive-upload.ts` and the worker move (`new URL("./osk-optimize.worker.ts", import.meta.url)` must stay relative and correct). (`vite build` + manual upload check in Task 1.)
4. A renamed data field with a reader left on the old name → `undefined` at runtime (theme hue, admin link, edit mode). svelte-check catches typed readers; grep for untyped ones in Task 2.
5. A `createContext` getter called without a provider throws, unlike `getContext` which returned `undefined` → the `list-pane-harness.svelte` test must use the new setter. (Task 2.)

---

### Task 1: Phase 1: structure and dead code

**Files:** moves listed below; `.prettierignore`; `CLAUDE.md`; every importer of a moved file.

**Interfaces:**

- Produces: final paths used by all later tasks (table below).

Moves (`git mv`, then fix imports; prefer `$lib/...` for shared code and relative imports inside a route):

| From                                                                                                                                                                                                                                                           | To                                                                         | Why                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/lib/components/hold-button.svelte`                                                                                                                                                                                                                        | delete                                                                     | no importers                                                                                                     |
| `src/lib/views.ts` (+test)                                                                                                                                                                                                                                     | `src/routes/(public)/player/[osuId]/views.ts`                              | player page only                                                                                                 |
| `src/lib/edit-mode.ts`                                                                                                                                                                                                                                         | `…/player/[osuId]/edit-mode.ts`                                            | player page only                                                                                                 |
| `src/lib/profile-tabs.ts` (+test)                                                                                                                                                                                                                              | `…/player/[osuId]/profile-tabs.ts`                                         | player page only                                                                                                 |
| `src/lib/otd.ts` (+test)                                                                                                                                                                                                                                       | `…/player/[osuId]/otd.ts`                                                  | player page only                                                                                                 |
| player `.svelte` files (about-panel, colors-card, filter-chips, link-button, links-card, preferences-card, profile-sidebar, profile-tabs, settings-tab, setup-card, setup-dialog, setup-panel, tab-order-card, tablet-diagram) + `profile-tabs.svelte.test.ts` | `…/player/[osuId]/components/`                                             | route folder would exceed ~15 files                                                                              |
| `src/lib/dashboard-layout.ts` (+test)                                                                                                                                                                                                                          | `src/routes/(admin)/dashboard/dashboard-layout.ts`                         | dashboard only                                                                                                   |
| `src/lib/resizable.ts` (+test)                                                                                                                                                                                                                                 | `src/routes/(admin)/dashboard/resizable.ts`                                | dashboard only (my call: overrides the spec's `actions/` sketch, per the spec's "one route → route folder" rule) |
| `src/lib/uploadthing.ts`                                                                                                                                                                                                                                       | `src/routes/(admin)/dashboard/uploadthing.ts`                              | dashboard only                                                                                                   |
| `src/lib/components/{empty-state,tag-chip}.svelte`                                                                                                                                                                                                             | `src/routes/(admin)/dashboard/components/`                                 | dashboard only                                                                                                   |
| dashboard `editor-frame, list-pane (+test, harness), osk-dropzone, unsaved-bar`                                                                                                                                                                                | `src/routes/(admin)/dashboard/components/`                                 | dashboard root would exceed ~15 files                                                                            |
| `src/lib/constants.ts`                                                                                                                                                                                                                                         | `src/routes/(public)/constants.ts`                                         | `(public)` layout only                                                                                           |
| `src/lib/components/{navbar,user-icon}.svelte`                                                                                                                                                                                                                 | `src/routes/(public)/components/`                                          | `(public)` layout only                                                                                           |
| `src/lib/sortable.ts` (+test)                                                                                                                                                                                                                                  | `src/lib/actions/sortable.ts`                                              | shared `use:` action                                                                                             |
| `src/lib/{osk,osk-optimize,osk-optimize.worker,drive-upload}.ts` (+tests)                                                                                                                                                                                      | `src/lib/osk/`                                                             | topic                                                                                                            |
| `src/lib/{setup,devices,device-catalog}.ts` (+tests)                                                                                                                                                                                                           | `src/lib/setup/`                                                           | topic (my call: `links`, `limits`, `tags` stay top-level; they aren't setup)                                     |
| `src/lib/platform.ts` (+test), `components/{search-toolbar,filter-chips}.svelte` (+tests)                                                                                                                                                                      | `src/lib/components/search/`                                               | topic; `platform` only serves the toolbar                                                                        |
| `components/{skin-card,image-carousel}.svelte`                                                                                                                                                                                                                 | `src/lib/components/skin/`                                                 | topic                                                                                                            |
| `src/lib/server/rateLimit.ts` (+test)                                                                                                                                                                                                                          | `src/lib/server/rate-limit.ts`                                             | kebab-case                                                                                                       |
| every `*-harness.svelte`                                                                                                                                                                                                                                       | `__tests__/` next to the component it serves, test files import from there | harnesses out of component folders                                                                               |

- [ ] **Step 1: Lint baseline.** Add `.claude` to `.prettierignore`; run `bunx prettier --write src/lib/server/uploadthing.ts`. Run `bun run lint`, expected: exit 0.
- [ ] **Step 2: Apply the moves above,** fixing every import. Two `filter-chips.svelte` exist: read both; if they render the same thing, keep one in `components/search/`; otherwise rename the player one to what it shows (e.g. `setup-filter-chips.svelte`).
- [ ] **Step 3: Find leftovers.** `grep -rn "\$lib/\(views\|edit-mode\|profile-tabs\|otd\|dashboard-layout\|resizable\|uploadthing\|constants\|sortable\|osk\|drive-upload\|setup\|devices\|device-catalog\|platform\)\b\|rateLimit\|hold-button" src` expected: only new paths. Check also that no `src/` file outside `components/ui` has an uppercase letter in its name: `git ls-files src | grep -E '/[^/]*[A-Z][^/]*$' | grep -v components/ui` expected: empty.
- [ ] **Step 4: Update `CLAUDE.md`** paths that moved (e.g. `src/lib/otd.ts`, `dashboard/player-skins.ts` mentions) so its architecture notes stay true.
- [ ] **Step 5: Gate.** Run the global gate. Expected: all green.
- [ ] **Step 6: Worker check.** In the user's running dev server (`localhost:5173`, don't start one), open the dashboard skin creator and drop any `.osk`; expected: no worker error in the console (`[osk] optimizer worker crashed` must not appear).
- [ ] **Step 7: Commit** `refactor(structure): move route-only files into routes and group $lib by topic` with bullets for the moves, dead code and lint fix.

### Task 2: Phase 2: snake_case data and typed contexts

**Files:** `src/lib/types.ts`, `src/routes/+layout.server.ts`, `src/routes/+layout.svelte`, `src/lib/hue.ts`, `src/routes/(public)/player/[osuId]/+page.server.ts` and its readers, `src/routes/(admin)/dashboard/+layout.server.ts` and its readers, `src/routes/(public)/constants.ts`, `src/routes/(admin)/dashboard/skins/[id]/skin-fields.ts` (+test, draft, form), dashboard layouts/pages using context.

**Interfaces:**

- Produces: `AuthUser { osu_id; is_admin; username; player_id; avatar_url; hue; use_my_color }`; player page data `{ player, page_hue, edit_mode }`; dashboard data `{ …, device_sync, ignored_models }`; `CREATOR = { name, osu_id }`; `SkinDraft.player_ids`.
- Produces contexts, each defined in the file that provides it:
  - `dashboard/+layout.svelte`: `export const [getDashboardLayout, setDashboardLayout] = createContext<{ isDesktop: boolean }>()` (move to a `dashboard/context.ts` if a `.svelte` module export is awkward).
  - `players/+layout.svelte`: `[getPlayersList, setPlayersList] = createContext<PlayersContext>()`.
  - `skins/+layout.svelte`: `[getSkinsList, setSkinsList] = createContext<SkinsContext>()`.
  - `devices/+layout.svelte`: `[getDevicesList, setDevicesList] = createContext<DevicesContext>()`.
  - `dashboard-query`: one shared `[getDashboardQuery, setDashboardQuery] = createContext<{ value: string }>()` in `dashboard/context.ts` (set by 3 layouts, read by `editor-frame`).
  - Context objects are code, so their fields stay camelCase (`skinCounts`).

- [ ] **Step 1: Rename the data fields** listed in Produces, end to end (writers and every reader, including `hue.ts`'s `pickHue` argument names only if they're record fields; plain params stay camelCase).
- [ ] **Step 2: Hunt untyped readers.** `grep -rnE "\.(isAdmin|useMyColor|pageHue|editMode|deviceSync|ignoredModels|playerIds)\b|CREATOR\.osuId" src` expected: empty (the `isAdmin(` function call is fine).
- [ ] **Step 3: Sweep for other record-shaped camelCase data** (load returns, API JSON responses, objects stored in drafts) with `grep -rnE "^\s+[a-z]+[A-Z]\w*\??:" src --include=*.ts --include=*.svelte`, applying the rule of thumb (data → snake, code/params/props/options → camel). Rename what's data.
- [ ] **Step 4: Replace string contexts** with the getters/setters above, including `list-pane-harness.svelte` (now under `__tests__/`). Expected: `grep -rn "getContext\|setContext" src --exclude-dir=ui` is empty.
- [ ] **Step 5: Gate.** Global gate green. In the dev server: log in, check the theme color follows "use my color", the admin link shows for an admin, and the player page edit toggle remembers its state.
- [ ] **Step 6: Commit** `refactor(naming): snake_case data fields and typed dashboard contexts`.

### Task 3: Phase 3: auth and security

**Files:** `src/lib/server/auth.ts` (+test), `src/hooks.server.ts` (+test), `src/routes/auth/{login,callback,logout}/+server.ts`, `src/routes/auth/callback/callback.test.ts`, `src/lib/server/uploadthing.ts`, `src/lib/server/rate-limit.ts` (+test).

**Interfaces (all in `$lib/server/auth`):**

- `export const SESSION_COOKIE = "__Host-session"`
- `export const COOKIE_OPTIONS = { path: "/", httpOnly: true, secure: true, sameSite: "lax" } as const`
- `createSessionToken(user: SessionUser): Promise<string>`: HS256, `iss: "br-skins-hub"`, `aud: "br-skins-hub:session"`, `iat`, `exp: 30d`.
- `verifySessionToken(token: string): Promise<SessionUser | null>`: `jwtVerify(token, secret, { issuer, audience, algorithms: ["HS256"] })`, then valibot `v.object({ osu_id: v.number() })`; returns exactly `{ osu_id }`, `null` on any failure.
- `readSessionFromRequest(request: Request): Promise<SessionUser | null>`: reads `SESSION_COOKIE` from the `cookie` header.
- `createRateLimiter` unchanged signature; bucket key uses `event.getClientAddress()` only.

- [ ] **Step 1: Write failing tests** in `auth.test.ts`:
  - `verifySessionToken` round-trip: `await verifySessionToken(await createSessionToken({ osu_id: 42 }))` equals `{ osu_id: 42 }` (`toEqual`, no extra claims).
  - Returns `null` for a token signed with the same secret but no `iss`/`aud` (build it with `new SignJWT({ osu_id: 1 }).setProtectedHeader({ alg: "HS256" }).sign(secret)`).
  - Returns `null` for a correctly signed token whose payload is `{ osu_id: "1" }`.
  - `readSessionFromRequest` reads `a=1; __Host-session=<token>`, and returns `null` for `session=<valid token>` (old cookie name, Review Focus 1).
  - In `callback.test.ts`: the session is set under `__Host-session`. In `hooks.server.test.ts`: a request with only an old `session` cookie gets `locals.user === null`.
  - In `rate-limit.test.ts`: two events with the same `getClientAddress()` but different `x-forwarded-for` share one bucket (second call over a limit of 1 throws 429).
- [ ] **Step 2: Run** `bunx vitest run src/lib/server src/hooks.server.test.ts src/routes/auth`, expected: the new tests FAIL.
- [ ] **Step 3: Implement** the interfaces; use `SESSION_COOKIE` and `COOKIE_OPTIONS` in hooks, callback (`{ ...COOKIE_OPTIONS, maxAge: 60 * 60 * 24 * 30 }`), login (`oauth_state`, `post_login_redirect` with `maxAge: 60 * 10`), logout, and `uploadthing.ts`. Delete `getClientIp` from the rate limiter.
- [ ] **Step 4: Run** the same command, expected: PASS.
- [ ] **Step 5: Security sweep.** Read every `src/routes/api/**/+server.ts`, `src/routes/**/+page.server.ts` / `+layout.server.ts` and every `convex/*.ts` export. Check: right guard (`requireUser`/`requireAdmin` + Convex wrapper), body spread before session ids, every body parsed with a schema, no secret in client-reachable code. **For each finding, stop and report it to the user** (what, where, impact, proposed fix); implement only approved ones, with a test each.
- [ ] **Step 6: Gate**, then log in on the dev server (Review Focus 2): expected to land logged in, with a `__Host-session` cookie in devtools.
- [ ] **Step 7: Commit** `fix(auth): scoped session tokens and __Host- cookie` with bullets (renames, claims, payload check, cookie name, shared options, rate limiter); mention that everyone is logged out once.

### Task 4: Phase 4: repetition, complexity, names

**Files:** whole repo except `components/ui/` and `convex/_generated/`.

**Interfaces:**

- Produces: the PR's "old → new" table, kept in `docs/superpowers/notes/2026-11-16-review-changes.md` while working (local-only: add the path to `.git/info/exclude`), pasted into the PR body later.

- [ ] **Step 1: Repetition.** Look for logic repeated 3+ times (same steps, maybe different names): load/invalidate/toast patterns in dashboard drafts (`player-draft`, `skin-draft`, `device-draft`), API route boilerplate, `resolve("/(public)/player/[osuId]", …)` link building (6+ sites), cookie reads. Extract each into a function/component named for what it does, placed by the structure rules. Record each in the table.
- [ ] **Step 2: Complexity.** Read the largest files first (`sortable.ts`, `setup.ts`, `search-toolbar.svelte`, `profile-tabs.svelte`, `schemas.ts`, `drive.ts`, `dashboard/+page.svelte`). Simplify; when it's complex by design, extract the hard part behind a short descriptive function. Record each.
- [ ] **Step 3: Names.** Review every export (list in the spec). Generic ones (`apply`, `resolve`, `get`, `list`, `remove`, `update`, `upsert`, `setup`, `links`, `fail`, `tv`, `derive.ts`): rename to say what they do unless the module path already says it (Convex `api.players.get` is fine). Pick one verb per meaning across the codebase (`get` for one item, `list` for many, `remove` vs `delete`, `upsert` vs `save`) and apply it. Same-named things in different layers (`isAdmin`, `serverQuery` in `src` vs `convex`, `deviceType` validator vs schema): rename only where they mean different things (e.g. `schemas.ts`'s `deviceType` → a name ending in its role like the other schemas). Record each.
- [ ] **Step 4: Convex.** After any `convex/` rename, `bunx convex dev --once`; update `convex/crons.ts` references.
- [ ] **Step 5: Gate.** Global gate green; click through `/`, `/skins`, a skin, a player page (all tabs), and each dashboard section on the dev server; expected: no console errors.
- [ ] **Step 6: Commit** `refactor: merge repeated logic and make names explicit` with bullets summarizing the table.

### Task 5: Phase 5: script and module order

**Files:** every `.svelte` and `.ts` in `src/` outside `components/ui/`, plus `convex/` modules.

- [ ] **Step 1: Reorder `<script>` blocks** to: imports (packages → `$convex` → `$lib` → `$comp` → relative; `import type` last per group) → props → context → state/`bind:this` refs → derived → functions → effects/`onMount`. Where a component mixes two unrelated concerns and the order scatters them, extract one into a `.svelte.ts` hook or action instead.
- [ ] **Step 2: Reorder `.ts` modules** to: imports → types → constants → exported functions, private helpers directly above their first user.
- [ ] **Step 3: Gate.** Global gate green (pure moves of code, so tests must not change).
- [ ] **Step 4: Commit** `style: one order for script blocks and modules`.

### Task 6: Hand-off

- [ ] **Step 1:** Run the global gate once more on the branch tip; `git log --oneline main..review` shows the spec commit + 5 phase commits.
- [ ] **Step 2:** Tell the user the branch is ready, summarize, and **ask before opening the PR**. When approved: conventional title, body written with the unslop skill containing the "old → new" table and the one-time-logout note. No "Generated with Claude Code" line (user rule).
