# Setup links page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Home's "Setups to link" card to its own page, `/dashboard/setups`, in the Requests group, with a pill and a count card on Home.

**Architecture:** A new `setups` section in `sections.ts`. The page reads the players, devices and ignored models the dashboard layout already loads and runs `linkGroups` on them; the layout runs it too for the pill. No Convex or API changes.

**Tech Stack:** SvelteKit, Svelte 5 runes, Vitest, bun.

**Spec:** `docs/superpowers/specs/2026-12-21-setup-links-page-design.md`

## Global Constraints

- Section: id `setups`, path `/dashboard/setups`, label key `dashboard.section.setups` ("Setups to link" / pt "Setups pra vincular"), icon `link`, permission `requests.handle`, Requests group `["requests", "reports", "setups"]`.
- `PHONE_TABS` stays `["players", "skins", "requests"]`.
- Pill and Home card count = groups with `ignored === null`.
- Existing `dashboard.home.*` keys the row uses are reused as they are; only new keys are added (en with `note`, and pt).
- Commits `type(scope): summary`, no Co-Authored-By line, never `--no-verify`.

## Review Focus

- A Moderator opens `/dashboard/setups`: the page works (the dashboard layout loads players and devices for anyone with `dashboard.home`, which Moderators have).
- Linking the last waiting group: the To link tab shows its empty state, the pill disappears, Home's card disappears.
- Ignoring a group moves it to the Ignored tab and lowers both tab counts and the pill at once.
- A Translator with no role: no setups section, and the layout's empty lists give a 0 pill.
- Phone width: the page is in the drawer under Requests, the bottom bar is unchanged.

---

### Task 1: The section and the pill

**Files:**

- Modify: `src/routes/(admin)/dashboard/sections.ts`, `sections.test.ts`
- Modify: `src/routes/(admin)/dashboard/+layout.svelte`
- Modify: `src/lib/i18n/dict/en/dashboard.ts`, `src/lib/i18n/dict/pt/dashboard.ts`

**Interfaces:**

- Produces: `SectionId` gains `"setups"`; `pending.setups: number` in the map passed to `Rail` and `BottomTabs`.

- [ ] **Step 1: Update `sections.test.ts`**: admin's `ids` list becomes `["home","players","skins","requests","reports","setups","devices","roadmap"]`; every `"requests:requests,reports"` becomes `"requests:requests,reports,setups"`; add `expect(groupOf("/dashboard/setups")).toBe("requests")`. Phone tab expectations stay the same.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(admin)/dashboard/sections.test.ts"`. Expected: FAIL on the new ids.
- [ ] **Step 3: Add the section** after `reports` in `SECTIONS` and `"setups"` to the Requests group; add `dashboard.section.setups` to en (note: "Dashboard page listing devices players typed that aren't linked to the catalog yet.") and pt.
- [ ] **Step 4: Run** the same test. Expected: PASS.
- [ ] **Step 5: Pill**: in `+layout.svelte`, `const pending = $derived({ ...data.pending, setups: linkGroups(data.players, data.devices, data.ignored_models).filter((g) => !g.ignored).length })`, passed to `Rail` and `BottomTabs` in place of `data.pending`.
- [ ] **Step 6: Commit** `feat(dashboard): add Setups to link to the Requests group`.

### Task 2: The page

**Files:**

- Create: `src/routes/(admin)/dashboard/setups/+page.server.ts`, `setups/+page.svelte`
- Modify: i18n en/pt

**Interfaces:**

- Consumes: the dashboard layout data (`players`, `devices`, `ignored_models`), `linkGroups`, `groupPlayers`, `LinkDeviceDialog`, `DeviceCreatorDialog`.

- [ ] **Step 1: `+page.server.ts`**: `load({ locals })` calls `assertPermissionPage(locals, "requests.handle")` and returns `{}`.
- [ ] **Step 2: `+page.svelte`**: the Reports page's frame (title `dashboard.section.setups`, `Tabs.Root` with values `"waiting"` / `"ignored"`), each tab a `Card level={2}`. Move from Home, unchanged: `ROW`, `groupInfo`, `groupCaption`, `ignore`, `unignore`, `createFor`, the row buttons and menu, the unignore row, `LinkDeviceDialog` and `DeviceCreatorDialog`. Tab labels: new keys `dashboard.setups.tab_waiting` ("To link ({count})") and `dashboard.setups.tab_ignored` ("Ignored ({count})"). Empty states use `EmptyState`: `circle-check` + `dashboard.home.nothing_to_link`, and `eye-off` + new `dashboard.setups.none_ignored` ("Nothing ignored.").
- [ ] **Step 3: Check** `bun check`. Expected: 0 errors.
- [ ] **Step 4: Browser**: on localhost:5173 (dev acts as Owner) open `/dashboard/setups`; both tabs list their groups, Ignore moves a group to Ignored and the pill drops by one, Unignore brings it back.
- [ ] **Step 5: Commit** `feat(dashboard): give setups to link their own page`.

### Task 3: Home's count card

**Files:**

- Modify: `src/routes/(admin)/dashboard/+page.svelte`, i18n en/pt

- [ ] **Step 1:** Remove the Setups to link card, its state, functions, snippet, dialogs and now-unused imports from Home. Keep `const waitingSetups = $derived(linkGroups(data.players, data.devices, data.ignored_models).filter((g) => !g.ignored).length)`.
- [ ] **Step 2:** Where the card was, add a card like Skin requests: title `dashboard.home.to_link`, icon `link`, a row linking to `/dashboard/setups` with new plural key `dashboard.home.setups_count` ("{count} device to link" / "{count} devices to link"; pt "{count} dispositivo pra vincular" / "{count} dispositivos pra vincular"), shown when `waitingSetups > 0`.
- [ ] **Step 3: Check** `bun lint && bun check`, then the browser: Home shows the count card and it opens the page.
- [ ] **Step 4: Commit** `feat(dashboard): show a count of setups to link on Home`.

## Final checks

- `bun lint && bun check && bun run test`. Expected: exit 0.
- Browser at phone width (375): drawer lists Setups to link under Requests; bottom bar unchanged.
