# Staff Activity Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep who did every staff action and when, and show it on an Activity page, in the device dialog and in the skin and device editors.

**Architecture:** A `staffActivity` table gets one row inside the same mutation as the action, through `logActivity`. Staff-only Convex queries read it: a paginated list, the people in it, an item's last edit, and the device dialog's names. Public queries never touch it.

**Tech Stack:** Convex, convex-helpers, convex-test, SvelteKit, Svelte 5, valibot, vitest.

**Spec:** `docs/superpowers/specs/2026-12-31-staff-activity-design.md`

## Global Constraints

- The actor comes from the session, never from a request body.
- `activity.view` is Admin and up. The dialog's names are for `dashboard.home` (Moderator and up).
- One action is one line, and a save that changes nothing writes nothing and keeps `updated_at`.
- Edits and theme changes on your own page aren't logged.
- Visitors get no extra query and no extra bytes.
- Every line of copy exists in English (with a note) and Portuguese. Public pages can't use `dashboard.*` keys.
- No `Co-Authored-By` line in commits. Nothing is pushed.

## Review Focus

- A report about a staff member's own page: they never see its line, and "Load more" still works past it (Task 3).
- A player purged for good: no line keeps their name, whoever purged them (Task 2).
- A legacy skin with only `download_url`: an untouched save isn't an edit (Task 2).
- A bad `?person=` or `?area=` in the URL: ignored, not an error page (Task 5).
- Someone off the team, or who never logged in: still listed, by name or osu! id (Task 3).

## Files

- `convex/lib/activity.ts`: areas, actions, fields, validators, `changedFields`, `logActivity`, `logPlayerEdit`, `forgetPlayer`.
- `convex/lib/names.ts`: `nameOf`, moved out of `convex/reports.ts`.
- `convex/activity.ts`: the staff queries.
- `convex/{skins,devices,players,themes,skinRequests,reports,setupLinks,roles,deleted}.ts`: write lines.
- `src/routes/api/activity/+server.ts`, `src/routes/api/activity/last-edit/+server.ts`: reads for the browser.
- `src/lib/activity.ts`: filter parsing shared by the page and the API route.
- `src/routes/(admin)/dashboard/activity/`: page, row, and `activity-line.ts` (a row as text segments).
- `src/routes/(admin)/dashboard/components/last-edit.svelte`: the editors' line.

### Task 1: The log and its helpers

**Produces:**

- `AREAS`, `type Area`, `type Action`, `type Field`, `type ActivityEntry`, `activityFields` (validators for the table).
- `changedFields(before, after): string[]`: the keys of `after` that are defined and differ. Missing, null, "" and [] count as the same.
- `logActivity(ctx, actorOsuId, entry): Promise<void>`
- `logPlayerEdit(ctx, actorOsuId, player, action, fields?)`: skips the actor's own page.
- `forgetPlayer(ctx, playerId)`: removes their name from every line about them.

- [ ] Test `convex/lib/activity.test.ts`: `changedFields({a: undefined, b: "x", c: [1]}, {a: "", b: "y", c: [1]})` is `["b"]`; a key that's undefined in `after` is skipped; null clears a value (changed) but not a missing one.
- [ ] Run `bunx vitest run convex/lib/activity.test.ts`, expect FAIL (no module).
- [ ] Add the module, `nameOf` in `names.ts`, the table and its indexes: `by_actor`, `by_area`, `by_actor_area`, `by_target [target_id, action]`, `by_player`.
- [ ] Run again, expect PASS. Commit.

### Task 2: Every staff action writes its line

**Consumes:** Task 1. **Produces:** rows in `staffActivity`; `players.syncFromOsu` takes an optional `added_by`.

- [ ] Test `convex/activityLog.test.ts`, through the real mutations: one line with the right area, action, target and extras for each action in the spec's table. Also: untouched skin, legacy skin, device and player saves write nothing and keep `updated_at`; linking 2 setups is one line with `count: 2`; staff saving their own page writes nothing; approving is one line; purging a player leaves no row with their name.
- [ ] Test in the same file: read `convex/*.ts` as text. Every `staffMutation` export, and every `serverMutation` that calls `assertMayEditPlayer`, calls `logActivity` or `logPlayerEdit`, or is in `NOT_LOGGED` (roadmap, translations, `siteSettings.setSignups`, `devices.requestSync`).
- [ ] Run, expect FAIL. Add the calls. Run, expect PASS, with the other convex tests still green. Commit.

### Task 3: Reading the log

**Produces** (`convex/activity.ts`):

- `list` (`activity.view`) `{ actor?: number, area?: Area, paginationOpts }` → Convex page of rows plus `actor_name` and `target_live`.
- `people` (`activity.view`) → `{ osu_id, name }[]`, sorted by name.
- `lastEdit` (`content.edit`) `{ id }` → `{ name, at } | null`.
- `deviceCredits` (`dashboard.home`) `{ ids }` → `Record<id, { added_by?: string; updated_by?: string }>`.

- [ ] Test `convex/activity.test.ts`: newest first; each filter and both together; a second page through the cursor; a moderator gets 403 on `list`; a report about the viewer is missing for them and there for others; `people` has someone with no role left; `lastEdit` ignores "linked" lines; `deviceCredits` leaves out devices with no lines.
- [ ] FAIL, implement, PASS. Commit.

### Task 4: Device dialog and editors

**Consumes:** `deviceCredits`, `lastEdit`. **Produces:** `DeviceDialog` prop `credit?: { added_by?: string; updated_by?: string }`.

- [ ] Test `device-dialog.svelte.test.ts`: with a credit it shows `Added … by Ana · Updated 3 days ago by Carla`; a synced tablet shows `by OpenTabletDriver sync`; without one, no "by".
- [ ] The player page's load asks for credits only when the viewer has `dashboard.home` and the setup has catalog devices.
- [ ] `GET /api/activity/last-edit?id=` and `last-edit.svelte`, in kept space, loaded after the editor opens and again after a save.
- [ ] Checks green. Commit.

### Task 5: Activity page

**Consumes:** `list`, `people`. **Produces:** `parseActivityFilters(params: URLSearchParams): { person?: number; area?: Area }`, `GET /api/activity?person&area&cursor`.

- [ ] Mockup to Nyash, and wait for a yes before building the page's look.
- [ ] Test `parseActivityFilters`: good values kept, `?person=abc` and `?area=nope` dropped. Test `activityLine`: one line per action, a deleted player, and the changed fields.
- [ ] Add the section (`activity`, first in Manage, permission `activity.view`) and update `sections.test.ts`.
- [ ] Build the page per the spec with the UI skills. Check at 1280 and 375 px, in both languages, with worst-case names.
- [ ] Checks green. Commit.

### Task 6: Finish

- [ ] Measure the player page's load signed out and as staff, before and after.
- [ ] Update the repo's architecture notes and the vault. Review the whole branch. Say it's ready and wait before any PR.
