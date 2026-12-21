# Player reports and the Reports page

Status: approved (gap questions answered 2026-12-21, every proposal accepted). Plan: `docs/superpowers/plans/2026-12-21-player-reports.md`. Branch: `feat/player-reports`.

Roadmap card: "Reports page under Requests" (planning, `js7cd4mhv8c1631edadn24bn1s8m92tv`).

## Goal

Every signed-in player can report a player, a skin or a device, not only staff. Reports get their own dashboard page, inside a Requests group next to Skin requests. Moderators review them too, and the reporter hears back through the inbox.

## How it works today

- Only staff file reports (`reports.file` = moderator in `convex/lib/roles.ts`); only Admin and up review (`reports.review`).
- `convex/reports.ts`: `file`, `mine`, `open`, `decide`. Table `reports` (target `player | skin` + id, reason, note, reporter, status `open | resolved | dismissed`, resolution note, handler, handled time). Validators `REPORT_REASONS`, `reportReason`, `reportTarget`, `reportStatus` in `convex/validators.ts`.
- API: `POST /api/reports` (`requirePermission("reports.file")`), `PATCH /api/reports/[id]` (`reports.review`). Schemas `reportBody`, `reportDecision` in `src/lib/server/schemas.ts`.
- UI: `$comp/staff-menu.svelte` (the "…" on a profile banner and a skin page, staff only) opens `$comp/report-dialog.svelte`. `src/lib/reports.ts` has `REPORT_LABELS` and `ReportTarget`.
- Dashboard Home: `components/reports-card.svelte` shows the open queue (reviewers) and "My reports" (Moderators).
- Sidebar: `dashboard/sections.ts`. Requests is a plain link (`brush`). The sidebar spec (`2026-12-17-dashboard-sidebar-groups-design.md`) already plans the Requests group, and `nav-list.svelte` already sums pending counts on a closed group.

## Decisions

### What can be reported

- Players, skins and devices. A player's theme is reported as the player, with the reason "inappropriate". Skin requests and setups can't be reported.
- Reasons: `wrong_info`, `inappropriate`, `duplicate`, `other` for every kind; `broken_download` for skins only. One shared function, `reasonsFor(type)`, decides this for both Convex and the dialog.
- A device has no public page. Its report link on the Reports page goes to its dashboard editor, shown as a link only to staff with `content.edit`; Moderators see its name as plain text.

### Who reports, and the limits

- Any signed-in user can report. Signed-out visitors see no "…" menu.
- Players get the same "…" menu with only Report. Staff keep their extra items (dashboard link, edit theme).
- Nobody can report their own page: the menu hides Report there, and Convex refuses it.
- Skins don't record who added them (an approved request's row is deleted when the skin is made), so the "no reporting a skin you uploaded" rule is dropped.
- One open report per person per target: a second one fails with "you already reported this".
- At most 5 open reports per person: past that, "wait for your reports to be handled".
- The target must exist and not be deleted when the report is filed.
- The reported person is never told who reported them, or that a report exists.
- That holds for staff too: a report about a staff member's own page never shows on their Reports page or in their counts, and they can't resolve or dismiss it (someone else on the team handles it).

### Where the "…" sits

- Profile banner and skin page: where staff's menu is today, now for every signed-in user.
- Devices: on a linked device's card in the Setup tab, in the card's header next to its badges, for visitors only (not while the owner is editing). A card whose device was typed, not picked from the catalog, has no menu.

### Reviewing

- Moderators review too: `reports.review` drops to moderator. `reports.file` goes away; filing only needs a session.
- Reports page at `/dashboard/reports` with two tabs:
  - **Open**, oldest first: target link (or "Deleted player/skin/device"), reason, the reporter's note, who reported it (osu! username) and when, then Resolve and Dismiss. Each opens a small form with an optional note to the reporter.
  - **Handled**, the last 100 by when they were handled: same row plus the outcome, who handled it, when, and the note.
- Home's Reports card becomes a count that links to the page, the way pending skin requests already show. Moderators' "My reports" card goes away (the inbox replaces it).
- The sidebar's pending pill counts open reports on the Reports row, summed into the Requests group row when it's closed, like skin requests.

### Feedback to the reporter

- When a report is resolved or dismissed, the reporter gets an inbox message: "Your report about {name} was resolved" / "...was dismissed", with the handler's note as its body if there is one. No link.
- The name is copied into the message when it's sent, so it still reads right if the target is deleted later.

### Sidebar

- Requests becomes a group (icon `inbox`): Skin requests (`brush`, `/dashboard/requests`), Reports (`flag`, `/dashboard/reports`). It sits right after Home, before the other groups.
- The phone bar's Requests tab still opens Skin requests.

## Data

- `reports.target_type` adds `"device"`.
- New index on `reports`: `by_reporter_status` (`reporter_osu_id`, `status`) for the limits, and `by_handled` (`handled_at`) for the Handled tab. `by_reporter` is no longer read and goes.
- `inbox.kind` adds `report_resolved` and `report_dismissed`; new optional field `target_name`. The note goes in the existing `reason` field.
- No migration: existing rows stay valid.

## Out of scope

- Reporting skin requests or setups.
- Telling the reported player anything.
- Pagination of the Handled tab past 100.
- A link from the inbox message to the target.

## Done when

- A signed-in player can report another player, a skin and a linked device, and hits the limits above.
- A Moderator sees the Requests group with both pages, resolves a report, and the reporter gets the inbox message.
- `bun lint`, `bun check` and `bun run test` pass; `bunx convex deploy` has run before merge (schema and inbox kinds change).
- The roles spec's table shows `reports.review` at moderator and no `reports.file`.
- The roadmap card moves along and links this spec and the plan.
