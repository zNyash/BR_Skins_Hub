# Automatic BR Profiles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Brazilian osu! player who logs in without a page gets one if their account passes the activity checks. This is behind an hourly cap and two Owner switches, and comes with self-disable and self-delete.

**Architecture:** One Convex mutation, `auth.login`, makes every login decision in a single transaction: logins paused, the account checks, automatic profiles paused, the hourly cap. It records a `loginEvents` row and returns an outcome. `/auth/callback` turns that outcome into a session (or none), a redirect and a one-time notice cookie that the root layout shows as a toast. The checks are pure functions in `convex/lib/autoProfile.ts`. "Hidden" (disabled) players are filtered out of public read paths by a new `isPublic()` next to `isLive()`.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, Convex (+ convex-test), valibot, vitest, Vercel Cron.

**Spec:** `docs/superpowers/specs/2026-12-17-br-auto-profiles-design.md`

## Global Constraints

- Checks: `country_code === "BR"`, not `is_bot`, not `is_restricted`, `join_date` ≥ 365 days ago, `statistics.play_time` ≥ 72 000 s (20 h), ≥ 6 `monthly_playcounts` entries with `count > 0`.
- Cap: 25 `created` login events in the trailing 60 minutes. Owner cap message: at most one per UTC clock hour.
- Self-delete: players are told 30 days; purged for good 60 days after `deleted_at`, only when `deleted_self === true`.
- Login rate limit on `/auth/callback`: 10 per minute per IP.
- Staff (Moderator and up) bypass the "new logins" switch. Admin-added players (`POST /api/players`) skip every check.
- Every new UI string goes in both `src/lib/i18n/dict/en` and `src/lib/i18n/dict/pt` (the dict test enforces parity).
- API routes follow the project pattern: `requireUser` / `requirePermission` → `parseBody` → `mutateAsServer` → 204. Spread the body first, then `actor_osu_id`.
- Commits: `type(scope): summary`, no Co-Authored-By line. Never `--no-verify`.

## Review Focus

- A login whose osu! profile lacks `monthly_playcounts` or `statistics` (osu! omits them for some accounts): it must count as failing the checks, not crash the login. Test in Task 1.
- Two first logins by the same user at once (double-clicked callback): only one player row. The single mutation and `findByOsuId` inside it guarantee it. Test in Task 3.
- A disabled player's skins: the skin page and the `/skins` list must not show them as a user of the skin. Test in Task 2.
- The owner of a disabled page opening it while logged out: they get "not found" like everyone else. Test in Task 6.
- Exactly 25 created in the last hour with the 25th 59 minutes old: the next login is capped. At 61 minutes it is not. Test in Task 3.

---

### Task 1: Account checks (pure)

**Files:**

- Create: `convex/lib/autoProfile.ts`
- Test: `convex/lib/autoProfile.test.ts`

**Interfaces:**

- Produces:
  - `type OsuAccount = { country_code: string; is_bot: boolean; is_restricted: boolean; join_date: string; play_time: number | null; monthly_playcounts: { start_date: string; count: number }[] | null }`
  - `type AccountProblem = "not_br" | "bot_or_restricted" | "too_new" | "too_little_play" | "too_few_months"`
  - `accountProblem(a: OsuAccount, now: number): AccountProblem | null`. The order of checks is the order of the union.
  - Constants: `MIN_ACCOUNT_AGE_MS = 365 * DAY_MS`, `MIN_PLAY_TIME_S = 20 * 3600`, `MIN_ACTIVE_MONTHS = 6`, `AUTO_PROFILES_PER_HOUR = 25`, `HOUR_MS`, `DAY_MS`, `SELF_DELETE_NOTICE_DAYS = 30`, `SELF_DELETE_PURGE_DAYS = 60`.
  - `osuAccountValidator`: a Convex `v.object` matching `OsuAccount`, for the mutation args.

- [ ] **Step 1: Write the failing tests.** Start from a `passing` fixture (BR, joined 2 years ago, 72 000 s, 6 months with count 1). Each case changes one field:
  - `accountProblem(passing, NOW)` → `null`
  - `country_code: "PT"` → `"not_br"`
  - `is_bot: true` → `"bot_or_restricted"`, and the same for `is_restricted: true`
  - joined `NOW - 364 days` → `"too_new"`, joined exactly `NOW - 365 days` → `null`
  - `play_time: 71_999` → `"too_little_play"`, `play_time: null` → `"too_little_play"`
  - 6 months where one has `count: 0` → `"too_few_months"`, `monthly_playcounts: null` → `"too_few_months"`
- [ ] **Step 2:** `bunx vitest run convex/lib/autoProfile.test.ts`. Expected: FAIL, the module is missing.
- [ ] **Step 3:** Implement `accountProblem` and the constants.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat(players): account checks for automatic profiles`.

### Task 2: Schema, hidden players and the empty-page filter

**Files:**

- Modify: `convex/schema.ts`, `convex/lib/live.ts`, `convex/lib/setup.ts`, `convex/players.ts`, `convex/skins.ts`
- Test: `convex/players.test.ts`, `convex/skins.test.ts`, `convex/lib/live.test.ts` (create if missing)

**Interfaces:**

- Produces:
  - Schema changes:
    - `players`: add `disabled_at?: number` and `deleted_self?: boolean`.
    - New table `siteSettings: { auto_profiles_off?: boolean; logins_off?: boolean }`, one row. Missing row or field means on.
    - New table `loginEvents: { osu_id: number; at: number; first: boolean; outcome: LoginOutcome; problem?: AccountProblem }`, with indexes `by_outcome_at ["outcome","at"]` and `by_osu_id ["osu_id"]`.
    - `inbox.kind`: add `"profile_created"` and `"signup_cap_reached"`. `inbox.skin_name` becomes optional.
  - `type LoginOutcome = "existing_player" | "created" | "no_page_checks" | "no_page_capped" | "no_page_paused" | "self_deleted" | "deleted_by_staff" | "blocked_paused"`, exported from `convex/lib/autoProfile.ts` with its validator. `deleted_by_staff` is beyond the spec's list: staff-deleted players log in with no page and no notice.
  - `isPublic(doc)` in `convex/lib/live.ts`: `isLive(doc) && doc.disabled_at === undefined`.
  - `hasSetupData(setup?: Setup | null): boolean` in `convex/lib/setup.ts`: any card key with a value.

- [ ] **Step 1: Write the failing tests.**
  - `players.get` returns `null` for a player with `disabled_at`.
  - `players.listWithSkinCounts` leaves out disabled players and players with 0 visible skins and no setup. It keeps a player with one visible skin, and one with only `setup.mouse`.
  - `players.list` still returns disabled players, with `disabled_at` set. The dashboard needs them.
  - `skins.listWithPlayers` and `skins.get` don't list a disabled player among a skin's players.
  - `isPublic` is false for deleted, false for disabled, true otherwise.
- [ ] **Step 2:** `bunx vitest run convex/players.test.ts convex/skins.test.ts convex/lib/live.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Make the schema changes. Switch `players.get`, `listWithSkinCounts` and the player lookups in `convex/skins.ts` (lines ~42, ~72, ~89) from `isLive`/`live` to `isPublic`. Add the empty-page filter to `listWithSkinCounts` only. Leave `players.list`, `ownPlayer` and `syncFromOsu` on `isLive`, so the owner of a page can still edit and admins can still see it. Fix `messageText` in `src/lib/components/inbox-message.ts` for the optional `skin_name`. The new kinds get their text in Task 3.
- [ ] **Step 4:** Run again, then `bun check`. Expected: PASS, no type errors.
- [ ] **Step 5:** Commit `feat(players): hide disabled and empty players from public lists`.

### Task 3: `auth.login`, the login decision

**Files:**

- Modify: `convex/auth.ts`, `convex/players.ts` (extract `syncExisting`), `src/lib/components/inbox-message.ts`, `src/lib/i18n/dict/{en,pt}/common.ts`
- Test: `convex/auth.test.ts`, `src/lib/components/inbox-message.test.ts`

**Interfaces:**

- Consumes: `accountProblem`, constants and `osuAccountValidator` (Task 1). `LoginOutcome` and the tables (Task 2). `roleOf` and `ownerOsuId` from `convex/lib/roles.ts`.
- Produces:
  - `auth.login` is a `serverMutation` with args `{ osu_id, username, locale?, cover_url?, previous_usernames: string[], account: OsuAccount }`. It returns `{ session: boolean; outcome: LoginOutcome; problem?: AccountProblem; player_osu_id?: number; deleted_at?: number }`.
  - `syncExisting(ctx, existing: Doc<"players">, fields)` in `convex/players.ts` is the body of `syncFromOsu`'s existing-player branch, moved out unchanged. `syncFromOsu` calls it.
  - Inbox keys: `inbox.profile_created` (links to `/player/<osu_id>`) and `inbox.signup_cap` (links to `/dashboard`).

The decision order the mutation runs (each step returns; every path inserts one `loginEvents` row with `first` = no earlier row for this osu! id):

1. `logins_off` and `roleOf` isn't moderator-or-up → `blocked_paused`, `session: false`. No user upsert.
2. Upsert the `authUsers` row (today's `upsertUser` logic; keep `upsertUser` for now, since tests use it).
3. A row exists: live → `syncExisting`, `existing_player`. Deleted with `deleted_self` → `self_deleted` + `deleted_at`. Deleted otherwise → `deleted_by_staff`.
4. `accountProblem(account, now)` → `no_page_checks` + `problem`.
5. `auto_profiles_off` → `no_page_paused`.
6. At least `AUTO_PROFILES_PER_HOUR` `created` events with `at > now - HOUR_MS` → `no_page_capped`. If the Owner has no `signup_cap_reached` inbox row since the start of the current UTC hour, insert one.
7. Insert the player (the same fields as `syncFromOsu`'s insert), send the player a `profile_created` inbox row → `created`, `player_osu_id`.

Every outcome except `blocked_paused` returns `session: true`.

- [ ] **Step 1: Write the failing tests** in `convex/auth.test.ts`, with a `passingAccount` fixture:
  - A new BR account → `created`. The player row exists, the event is `first: true`, and the player has a `profile_created` message.
  - The same login twice in a row → the second is `existing_player`, there is one player row, and the second event is `first: false`.
  - `country_code: "PT"` → `no_page_checks`, `problem: "not_br"`, no player row.
  - With the `siteSettings` row `auto_profiles_off: true` → `no_page_paused`.
  - `logins_off: true` → `blocked_paused` and `session: false` for a stranger. A moderator gets `session: true`.
  - 25 `created` events at `now - 59 min` → `no_page_capped`, and the Owner has one `signup_cap_reached` message. A second capped login in the same hour adds no second message. The same 25 events at `now - 61 min` → `created`.
  - A self-deleted row → `self_deleted` with its `deleted_at`. A staff-deleted row → `deleted_by_staff`. Neither row is recreated.
  - In `inbox-message.test.ts`: both new kinds produce a title and their `href`.
- [ ] **Step 2:** `bunx vitest run convex/auth.test.ts src/lib/components/inbox-message.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `auth.login`, `syncExisting`, the two `messageText` branches and the i18n keys.
- [ ] **Step 4:** Run again. Expected: PASS. Then `bunx vitest run convex/players.test.ts`. Expected: still PASS after the extraction.
- [ ] **Step 5:** Commit `feat(auth): decide automatic profiles on login`.

### Task 4: Callback, rate limit and login notices

**Files:**

- Modify: `src/routes/auth/callback/+server.ts`, `src/lib/server/auth.ts` (cookie name), `src/routes/+layout.server.ts`, `src/routes/+layout.svelte`, the i18n dicts (`src/lib/i18n/dict/{en,pt}/common.ts`)
- Create: `src/lib/login-notice.ts` (+ `login-notice.test.ts`)
- Test: `src/routes/auth/callback/callback.test.ts`

**Interfaces:**

- Consumes: `auth.login` (Task 3).
- Produces:
  - `LOGIN_NOTICE_COOKIE = "__Host-login_notice"` in `$lib/server/auth`. It uses `COOKIE_OPTIONS` with `maxAge: 120`.
  - `type LoginNotice = { kind: "checks" | "paused" | "capped" | "self_deleted" | "logins_paused"; until?: number }`.
  - `noticeFor(result): LoginNotice | null`, in `src/lib/login-notice.ts`. `until` = `deleted_at + 30 days` for `self_deleted`.
  - `encodeNotice` / `decodeNotice` (JSON). `decodeNotice` returns `null` for anything malformed.
  - The root layout data gains `login_notice: LoginNotice | null`. The layout reads the cookie, then deletes it.

- [ ] **Step 1: Write the failing tests.**
  - `login-notice.test.ts`: each outcome maps to its notice. `existing_player`, `created` and `deleted_by_staff` map to `null`. `self_deleted` maps to `until` = `deleted_at + 30 days`. `decodeNotice("garbage")` → `null`.
  - `callback.test.ts`: mock `mutateAsServer` to return each outcome.
    - `created` → redirect to `/player/<id>` and a session cookie set.
    - `blocked_paused` → redirect to `/`, no session cookie, a notice cookie set.
    - `no_page_checks` → the session cookie and the notice cookie are both set, and the redirect goes to the post-login target.
    - The 11th call from the same IP within a minute → redirect to `/auth/login`, and `authorize` is not called.
- [ ] **Step 2:** `bunx vitest run src/lib/login-notice.test.ts src/routes/auth/callback/callback.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Rate-limit first thing in `GET`, with `createRateLimiter({ key: "oauth-callback", maxRequests: 10, windowMs: 60_000 })`. Catch the 429 the limiter throws and redirect instead. Build the `account` argument from the authorize profile: `statistics.play_time`, `monthly_playcounts`, `country_code`, `is_bot`, `is_restricted`, `join_date`. Pass `null` where a field is missing. Before trusting `authorize`'s shape, log one real dev login and check that `monthly_playcounts` and `statistics` are present. If they're not, fetch `v2.users.details` in `fetchOsuProfile` style and take them from there. In `+layout.svelte`, toast `data.login_notice` once on mount. The copy:
  - `checks`: "Pages are for Brazilian players with an osu! account at least a year old, 20 hours played and plays in 6 different months."
  - `paused` / `capped`: "New pages are paused for now. Log in again later to get yours."
  - `self_deleted`: "Your page was deleted. Message the site owner on osu! by {date} to get it back." It links to `https://osu.ppy.sh/users/<OWNER_OSU_ID>`. Expose the id to the layout through a server load value.
  - `logins_paused`: "Logins are paused for now. Try again later."
- [ ] **Step 4:** Run the tests again. Expected: PASS. Then run `bun run dev` and log in as a fresh account in the preview to see the toast.
- [ ] **Step 5:** Commit `feat(auth): login notices and a rate limit on the osu! callback`.

### Task 5: Owner's Sign-ups card

**Files:**

- Create: `convex/siteSettings.ts` (+ test), `src/routes/api/signups/+server.ts`, `src/routes/(admin)/dashboard/components/signups-card.svelte`
- Modify: `convex/lib/roles.ts` (`"signups.manage": "owner"`), `src/lib/server/schemas.ts`, `src/routes/(admin)/dashboard/+page.server.ts`, `src/routes/(admin)/dashboard/+page.svelte`, the i18n dicts

**Interfaces:**

- Consumes: `siteSettings` and `loginEvents` (Task 2), `AUTO_PROFILES_PER_HOUR` (Task 1).
- Produces:
  - `siteSettings.signups` is a `staffQuery("signups.manage")` returning `{ auto_profiles: boolean; logins: boolean; created_last_hour: number }`.
  - `siteSettings.setSignups` is a `staffMutation("signups.manage")` with args `{ auto_profiles?: boolean; logins?: boolean }`. It upserts the single row.
  - `PATCH /api/signups` takes the body `SignupsBody = v.object({ auto_profiles: v.optional(v.boolean()), logins: v.optional(v.boolean()) })` and returns 204.
  - Dashboard home data gains `signups` (null unless `signups.manage`). It depends on `"app:signups"`.

- [ ] **Step 1: Write the failing tests** in `convex/siteSettings.test.ts`:
  - No row → both `true`, `created_last_hour: 0`.
  - After `setSignups({ logins: false })` → `logins: false` and `auto_profiles` still `true`.
  - An Admin calling either function → 403.
  - Two `created` events in the last hour and one older → `created_last_hour: 2`.
- [ ] **Step 2:** `bunx vitest run convex/siteSettings.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the Convex functions and the route. Build the card with two `Switch` rows ("Automatic profiles" and "New logins", each with a one-line hint) and a "{n} of 25 pages made in the last hour" caption. It's shown on dashboard home only when `data.signups` is set. Toggling calls `request()` then `invalidate("app:signups")`.
- [ ] **Step 4:** Run the tests again. Expected: PASS. Then open `/dashboard` in the preview (dev acts as Owner), flip both switches, reload and check they stuck. Take a screenshot.
- [ ] **Step 5:** Commit `feat(dashboard): Sign-ups card to pause automatic profiles and logins`.

### Task 6: Disable and delete your own page

**Files:**

- Modify: `convex/players.ts`, `src/routes/(public)/player/[osuId]/+page.server.ts`, `.../+page.svelte`, `.../components/settings-tab.svelte`, the dashboard players list rows (`src/routes/(admin)/dashboard/players/`), the i18n dicts
- Create: `src/routes/api/me/page/+server.ts`, `.../components/your-page-card.svelte`, `.../components/hidden-banner.svelte`
- Test: `convex/players.test.ts`, `src/routes/api/me/page/page.test.ts`

**Interfaces:**

- Consumes: `disabled_at` and `deleted_self` (Task 2), `SELF_DELETE_NOTICE_DAYS` (Task 1).
- Produces:
  - `players.getOwn` is a `serverQuery({ actor_osu_id })` that returns the same shape as `players.get`, for the actor's own live player, disabled or not. Move `get`'s body into a shared `playerPage(ctx, player)`.
  - `players.setOwnDisabled` is a `serverMutation({ actor_osu_id, disabled: boolean })`.
  - `players.deleteOwn` is a `serverMutation({ actor_osu_id, username: string })`. It fails with 400 `errors.player.username_mismatch` unless `username.trim().toLowerCase()` equals the `authUsers` username lowercased. Then it sets `deleted_at`, `deleted_by: actor_osu_id` and `deleted_self: true`.
  - `POST /api/me/page` takes `{ disabled: boolean }`. `DELETE /api/me/page` takes `{ username: string }`. Both return 204.

- [ ] **Step 1: Write the failing tests.**
  - `setOwnDisabled(true)` → `players.get` is `null`, while `players.getOwn` for that actor returns the page with `disabled_at`. `setOwnDisabled(false)` → `players.get` returns the page again.
  - `deleteOwn` with the wrong name → 400 and the row untouched. With `" SELF "` → deleted, with `deleted_self: true` and `deleted_by: SELF`.
  - `deleteOwn` or `setOwnDisabled` by an account without a page → 403 with the new key `errors.player.no_own_page`.
  - The route test: no session → 401, and the body can't override `actor_osu_id`.
- [ ] **Step 2:** `bunx vitest run convex/players.test.ts src/routes/api/me/page/page.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. The profile load calls `queryAsServer(api.players.getOwn, …)` when `locals.user?.osu_id === Number(params.osuId)`, and `players.get` otherwise.
  - `hidden-banner.svelte`: "Your page is hidden. Only you can see it." with a "Show my page" button. It appears on the page when `player.disabled_at` is set.
  - `your-page-card.svelte` goes last in the Settings grid, with:
    - a "Hide my page" button (and "Show my page" when it's hidden);
    - a destructive "Delete my page" button. It opens `askConfirm`, whose body says you have 30 days to ask the site owner to bring it back. That's followed by a second dialog with a text field whose submit stays disabled until the typed value matches the username case-insensitively.
  - After the delete, `goto("/")` and a toast.
  - The dashboard players list shows a "Hidden" chip on rows with `disabled_at`.
- [ ] **Step 4:** Run the tests again. Expected: PASS. Then, in the preview, hide and unhide a page and delete a test page through both dialogs. Take screenshots.
- [ ] **Step 5:** Commit `feat(profile): players can hide or delete their own page`.

### Task 7: The Deleted page label and the 60-day purge

**Files:**

- Modify: `convex/deleted.ts`, `src/routes/(admin)/dashboard/deleted/+page.svelte`, `src/routes/api/deleted/[table]/[id]/+server.ts`, the i18n dicts, `example.env`, `vercel.json` (create if missing)
- Create: `src/routes/api/cron/purge-self-deleted/+server.ts` (+ test)
- Test: `convex/deleted.test.ts` (create if missing)

The purge has to trash request images through UploadThing, which only the SvelteKit side can do. So the daily job is a Vercel Cron calling an API route, not a Convex cron.

**Interfaces:**

- Consumes: `deleted_self` (Task 2), `SELF_DELETE_PURGE_DAYS` (Task 1).
- Produces:
  - `deleted.list` items gain `deleted_self: boolean`.
  - `purgePlayer(ctx, doc): Promise<{ images: string[] }>` is the existing players branch of `purge`, moved out unchanged.
  - `deleted.purgeExpiredSelfDeleted` is a `serverMutation({})`. It purges every player with `deleted_self` and `deleted_at < now - 60 days`, then returns `{ images: string[]; count: number }`.
  - `GET /api/cron/purge-self-deleted` needs `Authorization: Bearer ${CRON_SECRET}` (else 401). It calls that mutation, runs `deleteUploadThingImages(images)` and returns `json({ count })`. The cron runs daily at 07:00 UTC in `vercel.json`. `CRON_SECRET` goes in `example.env`.

- [ ] **Step 1: Write the failing tests.**
  - `purgeExpiredSelfDeleted` removes a self-deleted player 61 days old, along with its relations and requests. It keeps one 59 days old, and a staff-deleted one 400 days old.
  - The route: no header or a wrong header → 401; the right header → 200 with `{ count }`.
- [ ] **Step 2:** `bunx vitest run convex/deleted.test.ts src/routes/api/cron/purge-self-deleted`. Expected: FAIL.
- [ ] **Step 3:** Implement. On the Deleted page, self-deleted rows say "Deleted by the player {ago} · deleted for good on {date}" instead of the `dashboard.deleted.by` line.
- [ ] **Step 4:** Run the tests again. Expected: PASS. Then `bun lint && bun check`. Expected: clean.
- [ ] **Step 5:** Commit `feat(deleted): purge self-deleted pages after 60 days`.

### Task 8: Wrap-up

- [ ] **Step 1:** Update `CLAUDE.md`. In **Auth**, a line on `auth.login` deciding automatic profiles, the Sign-ups switches and `loginEvents`. In **Soft delete**, `disabled_at` / `isPublic` and the self-delete purge.
- [ ] **Step 2:** `bun run test`, `bun lint`, `bun check`. Expected: all green.
- [ ] **Step 3:** Remind the user to set `CRON_SECRET` on Vercel. It's not needed on Convex.
- [ ] **Step 4:** Commit `docs: automatic BR profiles in CLAUDE.md`.
