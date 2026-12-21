# Player Reports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Any signed-in player can report a player, skin or device; Moderators and up handle reports on a new `/dashboard/reports` page inside a Requests sidebar group, and the reporter gets an inbox message with the outcome.

**Architecture:** Shared rules (reasons per target, the open-report cap) live in `convex/lib/reports.ts`, read by Convex, the API schema and the dialog. Filing becomes a `serverMutation` behind `requireUser`; reviewing stays a `staffMutation("reports.review")`, now at moderator. The staff "…" menu becomes a report menu for everyone signed in, and the dashboard gets a Reports section grouped with Skin requests.

**Tech Stack:** SvelteKit (Svelte 5 runes), Convex + convex-test, valibot, Vitest, bun.

**Spec:** `docs/superpowers/specs/2026-12-21-player-reports-design.md`

## Global Constraints

- Branch `feat/player-reports`, working in the main checkout. Commits `type(scope): summary`, no Co-Authored-By line. Never `--no-verify`.
- Every new user-facing string goes in both `src/lib/i18n/dict/en/*` and `src/lib/i18n/dict/pt/*`; Convex errors are dictionary keys passed to `fail(status, key)`.
- Reasons: `wrong_info`, `inappropriate`, `duplicate`, `other` for every target; `broken_download` only for `skin`.
- Max **5** open reports per reporter; one open report per reporter per target.
- Note fields: at most **500** characters (reporter note and handler note), trimmed.
- Handled tab: last **100** by `handled_at`, newest first.
- Every read of a player, skin or device target goes through `isLive()`.
- API routes that pass `actor_osu_id` spread the body first.
- UI: design-system tokens only (`bg-layer-*`, `text-text-muted`, `text-accent-color`), 4px spacing grid, nested surfaces one layer above their parent.
- Lean tests: only behaviour that matters; don't rerun suites that just passed.

## Review Focus

- A player opens their own profile: no Report item (staff still see their other items), and a forged POST is refused with 403.
- A report whose target was deleted after filing: the row reads "Deleted player/skin/device" on both tabs, Resolve/Dismiss still work, and the inbox message falls back to a generic line (the name is copied at decide time, from the live target only). Pinned by Task 2's `decide on a deleted target` and Task 3's generic-line test.
- A Moderator opens a device report: plain name, no link to `/dashboard/devices/…` (they lack `content.edit`).
- Two staff resolve the same report at once: the second gets 409 "already handled" and no second inbox message.
- A sixth open report, or a second one on the same target, fails with a readable toast and nothing is inserted.

---

### Task 1: Shared rules, roles, schema

**Files:**

- Create: `convex/lib/reports.ts`, `convex/lib/reports.test.ts`
- Modify: `convex/lib/roles.ts`, `convex/lib/roles.test.ts`, `convex/validators.ts`, `convex/schema.ts`, `docs/superpowers/specs/2026-12-13-roles-design.md`

**Interfaces:**

- Produces: `reasonsFor(type: ReportTargetType): readonly ReportReason[]`, `MAX_OPEN_REPORTS = 5`, `type ReportTargetType = "player" | "skin" | "device"`, `REPORT_TARGETS = ["player", "skin", "device"] as const` (in `convex/validators.ts`, next to `REPORT_REASONS`).
- Schema: `reports.target_type` includes `"device"`; new indexes `by_reporter_status` (`reporter_osu_id`, `status`) and `by_handled` (`handled_at`). `by_reporter` stays until Task 2 deletes `mine`. `inbox.kind` adds `"report_resolved" | "report_dismissed"`; `inbox.target_name: v.optional(v.string())`.
- Permissions: `reports.review: "moderator"`. `reports.file` stays until Task 4 removes its last use (the pre-commit `bun check` must pass at every commit).

- [ ] **Step 1: Write the failing tests**

`convex/lib/reports.test.ts`:

```ts
it("offers broken download only for skins", () => {
	expect(reasonsFor("skin")).toContain("broken_download");
	expect(reasonsFor("player")).toEqual(["wrong_info", "inappropriate", "duplicate", "other"]);
	expect(reasonsFor("device")).toEqual(["wrong_info", "inappropriate", "duplicate", "other"]);
});
```

`convex/lib/roles.test.ts`: replace the `reports.file` assertion with `expect(can("moderator", "reports.review")).toBe(true);`.

- [ ] **Step 2: Run them to see them fail**

Run: `bunx vitest run convex/lib/reports.test.ts convex/lib/roles.test.ts`
Expected: FAIL (`reasonsFor` missing; moderator can't review).

- [ ] **Step 3: Implement**

`reasonsFor` filters `REPORT_REASONS` (order kept). Lower `reports.review`. `reportTarget` becomes `v.union(...REPORT_TARGETS.map(v.literal))`. Schema changes as listed. In the roles spec table, drop the `reports.file` row and tick Moderator on `reports.review`.

- [ ] **Step 4: Run them to see them pass**

Run: `bunx vitest run convex/lib/reports.test.ts convex/lib/roles.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add convex/lib/reports.ts convex/lib/reports.test.ts convex/lib/roles.ts convex/lib/roles.test.ts convex/validators.ts convex/schema.ts docs/superpowers/specs/2026-12-13-roles-design.md
git commit -m "feat(reports): shared report rules, device targets, moderators review"
```

---

### Task 2: Convex reports functions

**Files:**

- Modify: `convex/reports.ts`, `convex/schema.ts` (drop `by_reporter`), `src/routes/(admin)/dashboard/+page.server.ts`, `+page.svelte`, `components/reports-card.svelte`
- Create: `convex/reports.test.ts` (setup modelled on `convex/skinRequests.test.ts`: `convexTest(schema, modules)`, stubbed `CONVEX_SERVER_SECRET` / `OWNER_OSU_ID`, a `roles` row for a Moderator)

**Interfaces:**

- Consumes: Task 1's `reasonsFor`, `MAX_OPEN_REPORTS`, indexes.
- Produces:
  - `file` — `serverMutation({ actor_osu_id: v.number(), target_type, target_id: v.string(), reason, note?: v.string() })`, returns `null`.
  - `open` — `staffQuery("reports.review")`, returns `ReportRow[]` oldest first.
  - `handled` — `staffQuery("reports.review")`, returns `ReportRow[]`, newest `handled_at` first, at most 100.
  - `openCount` — `staffQuery("reports.review")`, returns `number` (open reports, any target).
  - `decide` — unchanged args; also inserts the inbox message.
  - `ReportRow = Doc<"reports"> & { target: { name: string; path: string } | null; reporter_name: string; handler_name?: string }`. Device path is `/dashboard/devices/<id>`.
  - `mine` is deleted, with its Home use: the `mine` call in the Home load and the "My reports" `ReportsCard` go; `reports-card.svelte` types its rows from `api.reports.open`. (Task 6 replaces the card.)
- Error keys (add to `src/lib/i18n/dict/{en,pt}/errors.ts`): `errors.report.self` (403), `errors.report.duplicate` (409), `errors.report.too_many` (429), `errors.report.reason` (400, reason not allowed for this target). Existing: `errors.report.target_gone`, `errors.report.not_found`, `errors.report.handled`.

- [ ] **Step 1: Write the failing tests**

In `convex/reports.test.ts`:

- `files a report on another player` → one row, `status: "open"`, `reporter_osu_id` = actor.
- `refuses reporting your own page` → rejects with status 403.
- `refuses a second open report on the same target` → 409; after the first is resolved, a new one is accepted.
- `refuses a sixth open report` → five on five different skins pass, the sixth rejects with 429.
- `refuses broken download on a player` → 400.
- `refuses a deleted device` → 404 (`deleted_at` set).
- `lets a Moderator decide and tells the reporter` → after `decide({ status: "resolved", note: "fixed" })`, the reporter's inbox has `{ kind: "report_resolved", target_name: <name>, reason: "fixed" }`.
- `decide twice` → second call 409, still exactly one inbox row.
- `decide on a deleted target` → succeeds; the inbox row has no `target_name` (the message falls back to a generic line).
- `handled lists newest first and names the handler` → two decided reports come back by `handled_at` desc with `handler_name` from `authUsers.username`; open ones aren't listed.

- [ ] **Step 2: Run them to see them fail**

Run: `bunx vitest run convex/reports.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement in `convex/reports.ts`**

`targetOf` gains the device branch (`normalizeId("devices", …)`, `isLive`). `file` checks in this order: target live (404), self (player target whose `osu_id` = actor, 403), reason in `reasonsFor` (400), open reports of this reporter via `by_reporter_status` (`open`): same target (409), count ≥ `MAX_OPEN_REPORTS` (429). Note is trimmed; empty drops it. `file` keeps working with the current POST route, which already passes `actor_osu_id`. Names come from `authUsers` by `by_osu_id` (fallback: the osu id as a string). `handled` reads `by_handled` with `q.gt("handled_at", 0)`, `.order("desc").take(100)`. `decide` inserts the inbox row with `target_name` from `targetOf` when live, `reason` = note when given.

- [ ] **Step 4: Run them to see them pass**

Run: `bunx vitest run convex/reports.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add convex/reports.ts convex/reports.test.ts convex/schema.ts "src/routes/(admin)/dashboard" src/lib/i18n/dict
git commit -m "feat(reports): any player files reports, reviewers' queue and handled list"
```

---

### Task 3: API routes and inbox messages

**Files:**

- Modify: `src/routes/api/reports/+server.ts`, `src/lib/server/schemas.ts`, `src/lib/components/inbox-message.ts`, `src/lib/components/inbox-message.test.ts`, `src/lib/i18n/dict/{en,pt}/common.ts` (next to `inbox.approved`)

**Interfaces:**

- Consumes: `api.reports.file` (Task 2), `REPORT_TARGETS`.
- Produces: `POST /api/reports` for any session (`requireUser`), body `{ target_type, target_id, reason, note? }`; new keys `inbox.report_resolved`, `inbox.report_dismissed` (`{name}`), `inbox.report_resolved_generic`, `inbox.report_dismissed_generic`.

- [ ] **Step 1: Write the failing test** in `inbox-message.test.ts`:

```ts
it("says a report was resolved, with the handler's note", () => {
	const m = message({
		kind: "report_resolved",
		skin_name: undefined,
		target_name: "Cookiezi",
		reason: "Fixed the link"
	});
	expect(messageText(m, t)).toEqual({
		title: t("inbox.report_resolved", { name: "Cookiezi" }),
		body: "Fixed the link"
	});
});
it("falls back to a generic line when the target is gone", () => {
	const m = message({ kind: "report_dismissed", skin_name: undefined });
	expect(messageText(m, t).title).toBe(t("inbox.report_dismissed_generic"));
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `bunx vitest run src/lib/components/inbox-message.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

`messageText` handles both kinds (no `href`). The POST route uses `requireUser(event)` and passes `{ ...body, actor_osu_id: user.osu_id }`. `reportBody.target_type` becomes `v.picklist(REPORT_TARGETS, oneOf(REPORT_TARGETS))`. Copy, en: "Your report about {name} was resolved" / "Your report about {name} was dismissed"; generic: "Your report was resolved" / "Your report was dismissed". Write the pt lines to match.

- [ ] **Step 4: Run it to see it pass**

Run: `bunx vitest run src/lib/components/inbox-message.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/routes/api/reports src/lib/server/schemas.ts src/lib/components/inbox-message.ts src/lib/components/inbox-message.test.ts src/lib/i18n/dict
git commit -m "feat(reports): open filing to every player, inbox messages for outcomes"
```

---

### Task 4: Report menu for everyone

**Files:**

- Rename: `src/lib/components/staff-menu.svelte` → `src/lib/components/report-menu.svelte`
- Modify: `convex/lib/roles.ts` (delete `reports.file`), `src/lib/components/report-dialog.svelte`, `src/lib/reports.ts`, `src/routes/(public)/player/[osuId]/+page.svelte`, `src/routes/(public)/skins/[skinId]/+page.svelte`, `src/routes/(public)/player/[osuId]/components/setup-panel.svelte`, `src/routes/(public)/player/[osuId]/components/setup-card.svelte`, i18n dicts

**Interfaces:**

- Consumes: `reasonsFor` (Task 1), `POST /api/reports` (Task 3).
- Produces: `ReportMenu` props `{ target: ReportTarget; canReport?: boolean = true; dashboardHref?: string; onEditTheme?: () => void; inline?: boolean = false }`. `ReportTarget.type` is `ReportTargetType`. `inline` drops the absolute banner positioning and hover fade so it sits in a card header. With no item to show (own page, not staff) the parent doesn't render it. `SetupCard` gains an optional `menu?: Snippet` rendered at the end of its `trailing` row.

- [ ] **Step 1: Implement the menu and dialog**

The dialog lists `reasonsFor(target.type)` instead of every `REPORT_LABELS` entry and resets `reason` when the target type changes. The Report item shows only when `canReport`.

- [ ] **Step 2: Wire the pages, then delete `reports.file` from `PERMISSIONS`** (no use is left once the pages check `data.user`)

- Player page: render when `data.user` is set; `canReport = data.user.osu_id !== player.osu_id`; render nothing when `!canReport` and there's no staff item.
- Skin page: render when `data.user` is set.
- Setup panel: for `keyboard | tablet | mouse | monitor` cards with `player.devices[id]`, while `!editing` and `data.user` is set, pass a `menu` snippet with `<ReportMenu inline target={{ type: "device", id: device._id, name: device.name }} dashboardHref={…content.edit…} />`. The panel gets the signed-in user from `page.data.user`.
- Aria label for the inline trigger uses the existing `errors.report_form.menu` key.

- [ ] **Step 3: Check in the browser**

`bun run dev` acts as the Owner. On someone else's profile, skin page and a setup card with a linked device: the "…" opens, Report lists the right reasons (Broken download only on the skin), sending shows the success toast. On the Owner's own profile: dashboard and theme items, no Report. Screenshot the device card menu at 375px and desktop width.

- [ ] **Step 4: Commit**

```bash
git add convex/lib/roles.ts src/lib/components src/lib/reports.ts "src/routes/(public)" src/lib/i18n/dict
git commit -m "feat(reports): report menu for every signed-in player, devices included"
```

---

### Task 5: Requests group and pending counts

**Files:**

- Modify: `src/routes/(admin)/dashboard/sections.ts`, `sections.test.ts`, `src/routes/(admin)/+layout.server.ts`, `src/routes/(admin)/dashboard/+layout.svelte`, `shell/rail.svelte`, `shell/nav-drawer.svelte`, `shell/bottom-tabs.svelte`, i18n dicts (`dashboard.section.reports`, `dashboard.group.requests`)

**Interfaces:**

- Consumes: `api.reports.openCount` (Task 2).
- Produces: section `{ id: "reports", path: "/dashboard/reports", label: "dashboard.section.reports", icon: "flag", permission: "reports.review" }` right after `requests` in `SECTIONS`; `GroupId` adds `"requests"`; `GROUPS` starts with `{ id: "requests", label: "dashboard.group.requests", icon: "inbox", sections: ["requests", "reports"] }`. Admin layout returns `pending: Partial<Record<SectionId, number>>` (`requests`, `reports`) instead of `pendingRequests`, and `depends("app:reports")`. Rail, drawer and bottom tabs take `pending` (bottom tabs keep showing only `pending.requests` on the Requests tab).

- [ ] **Step 1: Update the tests** in `sections.test.ts`:
- Owner tree: `["home", "requests:requests,reports", "content:…", "project:…", "manage:…"]`.
- Admin tree: `["home", "requests:requests,reports", "content:players,skins,devices", "roadmap"]`.
- Moderator tree: `["home", "requests:requests,reports"]`.
- `groupOf("/dashboard/reports")` is `"requests"`; `groupOf("/dashboard/requests/abc")` is `"requests"`.
- Phone tabs unchanged.

- [ ] **Step 2: Run them to see them fail**

Run: `bunx vitest run "src/routes/(admin)/dashboard/sections.test.ts"`
Expected: FAIL.

- [ ] **Step 3: Implement** the section, group, layout load and the `pending` prop. Fix the comment above `GROUPS` (Requests is now a group).

- [ ] **Step 4: Run them to see them pass**

Run: `bunx vitest run "src/routes/(admin)/dashboard/sections.test.ts"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(admin)" src/lib/i18n/dict
git commit -m "feat(dashboard): Requests group with Skin requests and Reports"
```

---

### Task 6: Reports page and Home card

**Files:**

- Create: `src/routes/(admin)/dashboard/reports/+page.server.ts`, `+page.svelte`, `report-row.svelte`, `decide-form.svelte`
- Modify: `src/routes/(admin)/dashboard/+page.server.ts`, `+page.svelte`, i18n dicts
- Delete: `src/routes/(admin)/dashboard/components/reports-card.svelte`

**Interfaces:**

- Consumes: `api.reports.open`, `api.reports.handled`, `api.reports.openCount`, `ReportRow` (Task 2); `PATCH /api/reports/[id]` (unchanged).
- Produces: page load `{ open: ReportRow[]; handled: ReportRow[] }`, `assertPermissionPage(locals, "reports.review")`, `depends("app:reports")`. Home load returns `openReports: number` (via `openCount`, only with `reports.review`) instead of `reports`.

- [ ] **Step 1: Build the page**

Tabs primitive (`@brskins/ui/primitives/tabs`), Open and Handled with counts in the labels. `report-row.svelte` shows: target link (devices: link only when `can(role, "content.edit")`, otherwise plain text; gone targets: `dashboard.reports.deleted_player | deleted_skin | deleted_device`), reason label, note, "reported by {name} · {timeAgo}"; on Handled also the outcome, "by {handler} · {timeAgo}" and the handler's note. Open rows end with Resolve and Dismiss; each opens `decide-form.svelte` (a popover with a 500-char textarea "Note to the reporter (optional)" and a confirm button), then `PATCH` → `invalidate("app:reports")` → toast. Empty states reuse `components/empty-state.svelte` (`dashboard.reports.none_open`, new `dashboard.reports.none_handled`). Move what's still useful from `reports-card.svelte` (status labels, toast keys) before deleting it, and drop dictionary keys nothing reads anymore (`dashboard.reports.mine`, `none_mine`).

- [ ] **Step 2: Home card**

Replace both `ReportsCard` uses with a card shaped like the skin-requests one: shown when `openReports > 0`, `flag` icon, text `dashboard.home.reports_count` (`{count}` open reports, plural forms like `skin_requests_count`), links to `/dashboard/reports`.

- [ ] **Step 3: Check in the browser**

As the Owner (dev): file a report from Task 4, see the Requests group pill count it, open `/dashboard/reports`, resolve with a note, see it move to Handled and the inbox bell show the message (the Owner is the reporter in dev). Check 375px width (phone bar, drawer) and that Home shows the count card. Screenshot both tabs.

- [ ] **Step 4: Full checks**

Run: `bun lint && bun check && bun run test`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(admin)" src/lib/i18n/dict
git commit -m "feat(dashboard): Reports page with open and handled tabs"
```

---

### Task 7: Wrap-up

**Files:**

- Modify: `CLAUDE.md` (Roles paragraph: reports are filed by any signed-in player and reviewed by Moderators; mention `/dashboard/reports` under Routes)

- [ ] **Step 1:** Update `CLAUDE.md` in two sentences, commit `docs: reports in CLAUDE.md`.
- [ ] **Step 2:** Roadmap: `bunx convex run roadmapCli:list --prod`, find "Reports page under Requests", move it to the stage after Planning and set its note to link this spec and plan (plain wording). Moves to Shipped only once the PR merges.
- [ ] **Step 3:** Before merge (not now): `bunx convex deploy` for the schema and inbox kinds. Say this in the PR description.
