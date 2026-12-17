# Dashboard Sidebar Groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sort the dashboard's sections into folding groups (one open at a time), give the desktop rail a wordmark, a collapse toggle and a profile row, and give phones a role-built bottom bar plus a drawer with every page.

**Architecture:** One nav model in `sections.ts` (pure functions, tested) feeds the desktop rail, the phone bar and the phone drawer. The rail keeps its current placeholder + floating panel structure and the `dashboard_layout` cookie; folding uses a new shadcn Accordion primitive in `@brskins/ui`, the phone drawer uses the existing Drawer primitive. Hover intent is a small timer class tested with fake timers.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind 4, bits-ui (via shadcn-svelte), vaul-svelte Drawer, Convex, Vitest (server + Playwright client projects).

**Spec:** `docs/superpowers/specs/2026-12-17-dashboard-sidebar-groups-design.md`. Mockup: https://claude.ai/artifact/HYmjfSBc8CEEcm8aVJMgiv (version 4).

## Global Constraints

- Svelte 5 runes only; logic in plain `.ts` (or `.svelte.ts` when reactive) with colocated tests; components stay thin.
- `@brskins/ui` never imports from the app. App-specific components stay in `src/lib/components/` (`$comp`).
- Spacing on the 4px grid. Colors only from tokens (`bg-layer-1..5`, `text-text-muted`, `text-accent-color`, `bg-accent-color`, `on-accent`).
- Every new user-facing string is a dictionary key in `src/lib/i18n/dict/en/*.ts` (with a translator `note`) and `src/lib/i18n/dict/pt/*.ts`.
- Group labels: Content / Conteúdo, Project / Projeto, Manage / Gerenciar.
- Desktop collapsed rail 64px. Rail motion: grow 200ms, fold 150ms, `cubic-bezier(0.23, 1, 0.32, 1)`; labels fade in with a 60ms delay; Ctrl+B instant; reduced motion = opacity only.
- Hover intent: open after 120ms of pointer movement inside, close 200ms after leave, re-entry cancels close, stays open while the profile menu is open; fine pointer + hover only.
- Pinned shows only at viewports ≥1200px (`showPinned`); the toggle is hidden and Ctrl+B does nothing below that. Phone layout below 900px (existing `MediaQuery`).
- Pending count style: soft pill (accent ~18% tint background, accent text, 20px tall, fully rounded, tabular numbers); 7px accent dot ringed in the rail background when collapsed; nothing at 0.
- Commits: `type(scope): summary`; no `Co-Authored-By` line; never `--no-verify` (the pre-commit hook runs `bun fmt --staged`, `bun lint`, `bun check`).
- Every test asserts (`expect.requireAssertions` is on).

## Review Focus

- **A role that leaves one section in a group** (Admin: Project has only Roadmap): renders Roadmap as a plain link with its own icon, not a one-child group. Test in Task 1.
- **The current page is inside a closed group** (Owner on /dashboard/team after opening Content by hand): navigation opens Manage again; the active page is never hidden after a route change. Test in Task 1 (`groupOf`) + browser check in Task 7.
- **Ctrl+B while typing** in the Players search input: does not toggle the rail. Browser check in Task 7 (existing guard kept).
- **Long Portuguese labels at 320px** on the phone bar: labels truncate on one line, tabs don't wrap or overflow. Browser check in Task 8.
- **Pending count after approve/decline**: the pill updates without a reload (`app:requests`). Test in Task 2 for the query; browser check in Task 7.

---

### Task 1: Nav model in `sections.ts`

**Files:**

- Modify: `src/routes/(admin)/dashboard/sections.ts`
- Modify: `src/routes/(admin)/dashboard/sections.test.ts`
- Modify: `src/lib/i18n/dict/en/dashboard.ts`, `src/lib/i18n/dict/pt/dashboard.ts` (group keys)

**Interfaces:**

- Produces:
  - `type GroupId = "content" | "project" | "manage"`
  - `type Group = { id: GroupId; label: TKey; icon: string; sections: SectionId[] }`
  - `const GROUPS: readonly Group[]` (Content: players, skins, devices, icon `layers`; Project: roadmap, translations, theme, icon `kanban`; Manage: team, deleted, icon `shield`)
  - `type NavEntry = { kind: "link"; section: Section } | { kind: "group"; group: Group; sections: Section[] }`
  - `navTree(role: Role | null | undefined, translator?: boolean): NavEntry[]` — Home first, then Requests, then groups in `GROUPS` order; a group with one visible section becomes `{ kind: "link" }`; empty groups dropped.
  - `groupOf(pathname: string): GroupId | null` — the group holding the section at `pathname` (via `sectionAt`), else `null`.
  - `phoneTabs(role, translator?): Section[]` — the bar's section tabs before "You": Owner/Admin `[players, skins, home, requests]`, Moderator `[requests, home]`, Translator-only `[translations]`; generally: `players`, `skins`, `home`, `requests` filtered by role, falling back to all visible sections when that leaves none.
- Requests icon changes to `brush`.

- [ ] **Step 1: Write failing tests** in `sections.test.ts`:

```ts
const tree = (role: Role | null, translator = false) =>
	navTree(role, translator).map((e) =>
		e.kind === "link" ? e.section.id : `${e.group.id}:${e.sections.map((s) => s.id).join(",")}`
	);

it("gives the Owner Home, Requests and three groups", () => {
	expect(tree("owner")).toEqual([
		"home",
		"requests",
		"content:players,skins,devices",
		"project:roadmap,translations,theme",
		"manage:team,deleted"
	]);
});
it("turns a group with one visible section into a plain link", () => {
	expect(tree("admin")).toEqual(["home", "requests", "content:players,skins,devices", "roadmap"]);
});
it("gives a Moderator only plain links", () => {
	expect(tree("moderator")).toEqual(["home", "requests"]);
});
it("gives a Translator with no role only Translations", () => {
	expect(tree(null, true)).toEqual(["translations"]);
});
it("finds the group of a page, nested paths included", () => {
	expect(groupOf("/dashboard/skins")).toBe("content");
	expect(groupOf("/dashboard/players/abc")).toBe("content");
	expect(groupOf("/dashboard/team")).toBe("manage");
	expect(groupOf("/dashboard")).toBeNull();
	expect(groupOf("/dashboard/requests")).toBeNull();
});
it("builds the phone bar from the role", () => {
	const ids = (r: Role | null, tr = false) => phoneTabs(r, tr).map((s) => s.id);
	expect(ids("owner")).toEqual(["players", "skins", "home", "requests"]);
	expect(ids("admin")).toEqual(["players", "skins", "home", "requests"]);
	expect(ids("moderator")).toEqual(["requests", "home"]);
	expect(ids(null, true)).toEqual(["translations"]);
});
```

- [ ] **Step 2: Run** `bunx vitest run "src/routes/(admin)/dashboard/sections.test.ts"` — expect FAIL (`navTree` not exported).
- [ ] **Step 3: Implement** the exports above in `sections.ts`; add `dashboard.group.content|project|manage` keys (en with notes, pt). Keep `visibleSections` and `sectionAt` as they are.
- [ ] **Step 4: Run** the same command — expect PASS (old tests included).
- [ ] **Step 5: Commit** `feat(dashboard): group the sections in the nav model`

### Task 2: Pending count + pinned by default

**Files:**

- Modify: `convex/skinRequests.ts`, `convex/skinRequests.test.ts`
- Modify: `src/routes/(admin)/dashboard/+layout.server.ts`
- Modify: `src/routes/(admin)/dashboard/dashboard-layout.ts`, `dashboard-layout.test.ts`

**Interfaces:**

- Produces: `skinRequests.pendingCount` = `staffQuery("requests.handle")`, no args, returns `number` (pending requests of live players, same filter as `pending`).
- Produces: dashboard layout data gains `pendingRequests: number` (0 for users without `requests.handle`), with `depends("app:requests")`.
- `DEFAULT_LAYOUT.pinned` becomes `true`.

- [ ] **Step 1: Write failing tests.** In `convex/skinRequests.test.ts` (call it the way the file's `pending` tests do): `"counts pending requests of live players only"` — insert one request for a live player and one for a soft-deleted player; expect `pendingCount` to be `1`; and `"refuses pendingCount without requests.handle"` → rejects with the file's `forbidden` matcher. In `dashboard-layout.test.ts`: `expect(DEFAULT_LAYOUT.pinned).toBe(true)` and `expect(parseLayout(undefined).pinned).toBe(true)`.
- [ ] **Step 2: Run** `bunx vitest run convex/skinRequests.test.ts "src/routes/(admin)/dashboard/dashboard-layout.test.ts"` — expect FAIL.
- [ ] **Step 3: Implement** `pendingCount`; flip the default; in the dashboard `+layout.server.ts` add `depends("app:requests")` and load `pendingCount` (in the same `Promise.all`) only when `can(user.role, "requests.handle")`, returning `pendingRequests` in both return branches (0 in the non-staff one).
- [ ] **Step 4: Run** the same command — expect PASS. Run `bunx convex dev --once` (or let the user's `bunx convex dev` push) so `_generated` knows the query, then `bun check`.
- [ ] **Step 5: Commit** `feat(requests): pending count for the dashboard nav`

### Task 3: Accordion primitive in `@brskins/ui`

**Files:**

- Create: `packages/ui/src/primitives/accordion/*` (generated)
- Modify: `packages/ui/README.md` if it lists primitives

**Interfaces:**

- Produces: `import * as Accordion from "@brskins/ui/primitives/accordion"` with `Root` (`type="single"`, bindable `value: string`), `Item` (`value`), `Trigger`, `Content`.

- [ ] **Step 1:** From `packages/ui`: `bunx shadcn-svelte@latest add accordion`.
- [ ] **Step 2:** Restyle only class strings to tokens: no borders between items, trigger without underline on hover, content animates with the existing accordion keyframes from `tw-animate-css` at 200ms ease-out, chevron rotate 150ms. Remove any color that isn't a token.
- [ ] **Step 3: Run** `bun check` and `bun lint` — expect clean.
- [ ] **Step 4: Commit** `feat(ui): add the accordion primitive`

### Task 4: Avatar fallback

**Files:**

- Create: `src/lib/avatar-fallback.ts`, `src/lib/avatar-fallback.test.ts`
- Modify: `src/lib/components/avatar.svelte`
- Modify: callers that have a name/hue at hand (`skin-card.svelte`, dashboard `+page.svelte`, `player-row.svelte`, `player-form.svelte`, `request-row.svelte`, `review-form.svelte`, public `+page.svelte`) to pass `name` and `hue`

**Interfaces:**

- Produces: `fallbackHue(osuId: number, hue?: number | null): number` (the hue when it's a valid 0–360 number via `clampHue`, else `Math.round((osuId * 137.508) % 360)`), `initial(name?: string | null): string | null` (first letter, uppercased; `null` when empty).
- Produces: `<Avatar osuId size name? hue? alt? />`; fallback = initial (or `user-round` icon) on `linear-gradient(135deg, oklch(80% 0.1 h), oklch(66% 0.13 h+40))`, text `oklch(18% 0.04 h)`, shown while loading or on error (bits-ui `Avatar.Fallback`).

- [ ] **Step 1: Write failing tests:** `fallbackHue(5, 200)` → `200`; `fallbackHue(5, null)` → `Math.round((5 * 137.508) % 360)`; same osuId twice → same value; `initial("nyash")` → `"N"`; `initial("")` → `null`; `initial(null)` → `null`.
- [ ] **Step 2: Run** `bunx vitest run src/lib/avatar-fallback.test.ts` — FAIL.
- [ ] **Step 3: Implement** the helpers and the component change; pass `name`/`hue` where the caller has a player (players have `name` and `hue`).
- [ ] **Step 4: Run** the test — PASS; `bun check` clean.
- [ ] **Step 5: Commit** `feat(avatar): initial on a hue gradient while the picture loads`

### Task 5: Hover intent

**Files:**

- Create: `src/routes/(admin)/dashboard/shell/hover-intent.ts`, `hover-intent.test.ts`

**Interfaces:**

- Produces: `class HoverIntent { constructor(onChange: (open: boolean) => void, delays?: { open: number; close: number }); move(): void; leave(): void; hold(on: boolean): void; focus(inside: boolean): void; reset(): void; get open(): boolean }` with defaults `{ open: 120, close: 200 }`. `hold(true)` (profile menu open) keeps it open and cancels pending closes; `hold(false)` closes only if the pointer already left. `focus(true)` opens at once; `focus(false)` closes at once unless held.

- [ ] **Step 1: Write failing tests** with `vi.useFakeTimers()`: opens after `move()` + 120ms, not at 119ms; `leave()` closes after 200ms; `move()` within those 200ms cancels the close; `leave()` before 120ms never opens; `hold(true)` then `leave()` + 500ms stays open, `hold(false)` then closes; `focus(true)` opens with no delay; `onChange` fires once per change (no repeats).
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(admin)/dashboard/shell/hover-intent.test.ts"` — FAIL.
- [ ] **Step 3: Implement** with `setTimeout`/`clearTimeout`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(dashboard): hover intent for the collapsed rail`

### Task 6: Shared pieces: wordmark, profile menu items, i18n, viewport

**Files:**

- Create: `src/lib/components/wordmark.svelte` (the cursor-trail SVG + "**BR** Skins Hub" moved out of `navbar.svelte`; props `class`, `nameClass` for the fading label)
- Modify: `src/routes/(public)/components/navbar.svelte` (use it)
- Create: `src/routes/(admin)/dashboard/shell/profile-menu-items.ts` (+ test)
- Modify: `src/lib/components/inbox-bell.svelte` (prop `sheet?: boolean` forces the drawer mode)
- Modify: `src/lib/components/language-switch.svelte` (prop `item?: boolean` renders as a full-width menu row: flag in the 20px icon column, label "Language: English/Português")
- Modify: `src/app.html` (`viewport-fit=cover`)
- Modify: en/pt `dashboard.ts` (`dashboard.rail.collapse`, `dashboard.rail.expand`, `dashboard.you` "You"/"Você", `dashboard.role.owner|admin|moderator|translator`, `dashboard.lang_item` "Language: {name}")

**Interfaces:**

- Produces: `type MenuItem = { id: "page" | "settings" | "osu"; href: string; external?: boolean; label: TKey; icon: string }` and `profileMenuItems(user: AuthUser): MenuItem[]` — `page` and `settings` only with `player_id`; `osu` always (`https://osu.ppy.sh/users/<id>`, external). Language, Back to site and Log out are rendered by the menu itself in that order after these, Log out behind a separator.
- Produces: `roleLabel(user: AuthUser): TKey` — the role key, `translator` when the role is null and the badge is set.

- [ ] **Step 1: Write failing tests** for `profileMenuItems` (with/without `player_id`: ids `["page","settings","osu"]` vs `["osu"]`; `settings` href ends with `?tab=settings`) and `roleLabel` (`{role:null, translator:true}` → `"dashboard.role.translator"`).
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(admin)/dashboard/shell/profile-menu-items.test.ts"` — FAIL.
- [ ] **Step 3: Implement** the helpers, the wordmark extraction, the two new props, the keys and the viewport meta.
- [ ] **Step 4: Run** the test — PASS; `bun check`; open `/` in the preview and confirm the navbar wordmark looks unchanged.
- [ ] **Step 5: Commit** `refactor(nav): shared wordmark, profile menu items and phone props`

### Task 7: Desktop rail

Use `emil-design-eng`, `better-motion` and `better-accessibility` while building.

**Files:**

- Modify: `src/routes/(admin)/dashboard/shell/rail.svelte` (rewrite)
- Create: `src/routes/(admin)/dashboard/shell/nav-list.svelte` (Home/Requests links + Accordion groups; shared with the drawer; prop `dense: boolean` for 36/32px desktop rows vs 44px phone rows, bindable `open: GroupId | ""`)
- Create: `src/routes/(admin)/dashboard/shell/profile-row.svelte` (avatar, name, role, `InboxBell`; desktop: DropdownMenu above the row; prop `inline` for the drawer's expand-in-place list)
- Create: `src/routes/(admin)/dashboard/shell/pending-pill.svelte` (soft pill / dot)
- Modify: `src/routes/(admin)/+layout.svelte` (remove the top bar; children fill `h-dvh`)
- Modify: `src/routes/(admin)/dashboard/+layout.svelte` (pass `pendingRequests`; Ctrl+B only when `innerWidth >= 1200`)

**Interfaces:**

- Consumes: `navTree`, `groupOf` (Task 1), `pendingRequests` and `pinned` default (Task 2), `Accordion` (Task 3), `Avatar` with `name`/`hue` (Task 4), `HoverIntent` (Task 5), `Wordmark`, `profileMenuItems`, `roleLabel`, `LanguageSwitch item`, `InboxBell` (Task 6).
- `NavList` props: `dense: boolean`, bindable `open: GroupId | ""`, `counts: Partial<Record<SectionId, number>>` (muted totals), `pending: Partial<Record<SectionId, number>>` (soft pills; `{ requests: pendingRequests }`), `collapsed: boolean`. A group row shows the sum of its children's `pending` only while closed, so Requests needs no change when it becomes a group.
- `open` is set from `groupOf(page.url.pathname) ?? "content"` in an `$effect` keyed on the pathname only, so a hand-opened group sticks until the next navigation.

- [ ] **Step 1:** Build `nav-list.svelte`: links use the existing row classes and active rule (`exact` for Home); group rows are `Accordion.Trigger` (icon, label, pending pill when closed if a child has one, chevron); children indented 44px, no icons, 1px `bg-layer-3` tree line at 21px; `aria-current="page"` on the active link.
- [ ] **Step 2:** Build `profile-row.svelte` and `pending-pill.svelte` to the spec (menu order: items from `profileMenuItems`, Language, Back to site, separator, Log out; Esc/outside click close and return focus; picking Language switches it and keeps the menu open, every other item closes it; bell is its own button, not inside the row's button).
- [ ] **Step 3:** Rewrite `rail.svelte`: top row = `Wordmark` (link to `/`) + toggle (`panel-left` icon, `aria-pressed`, label `dashboard.rail.collapse/expand`, title with "Ctrl+B"; hidden below 1200px); `NavList`; `ProfileRow`. Keep the placeholder/floating panel and the resize handle (pinned only). Collapsed: labels/counts/chevrons fade, children hidden, pill → dot, unread → dot on the avatar; growth driven by `HoverIntent` (`pointermove`/`pointerleave` on the panel, `focusin`/`focusout`, `hold` bound to the menu's open state), gated by `(hover: hover) and (pointer: fine)` for pointer events. Clicking a group trigger while collapsed and not grown grows the rail instead of toggling.
- [ ] **Step 4:** Remove the top bar from `(admin)/+layout.svelte`; make Ctrl+B a no-op below 1200px.
- [ ] **Step 5: Verify in the browser** (dev server, acts as Owner): groups fold one at a time; Content open on Home; going to /dashboard/team opens Manage; Ctrl+B collapses instantly and not while typing in the Players search; collapsed rail grows after a short rest, not on a quick pass, and stays grown with the menu open; Tab into the collapsed rail grows it; pending pill shows and updates after declining a test request (or check the count against `/dashboard/requests`); reload keeps the collapsed state with no jump; console has no errors. Screenshot pinned and collapsed.
- [ ] **Step 6: Run** `bun lint && bun check && bun run test` — all pass.
- [ ] **Step 7: Commit** `feat(dashboard): grouped rail with profile row and collapse toggle`

### Task 8: Phone bar and drawer

Use `mobile-native` and `gestures` while building.

**Files:**

- Modify: `src/routes/(admin)/dashboard/shell/bottom-tabs.svelte` (rewrite)
- Create: `src/routes/(admin)/dashboard/shell/nav-drawer.svelte`

**Interfaces:**

- Consumes: `phoneTabs` (Task 1), `NavList` with `dense={false}`, `ProfileRow inline` (Task 7), `Avatar`, `InboxBell sheet` (Task 6), `Drawer` primitive.

- [ ] **Step 1:** Rewrite `bottom-tabs.svelte`: tabs from `phoneTabs` + You, `grid-template-columns` by count; icon in a 44×26px pill (`bg-layer-3` only when active), label 10px one line with `truncate`; Requests tab gets a solid count badge (`bg-accent-color text-on-accent`, 16px, ringed `ring-layer-1`) when `pendingRequests > 0`; You tab = 22px Avatar with an unread dot, active when the drawer is open or the current section isn't in `phoneTabs`; `pb-[env(safe-area-inset-bottom)]`, `touch-action: manipulation`, no tap highlight, `select-none`.
- [ ] **Step 2:** Build `nav-drawer.svelte`: Drawer with max height 85dvh, bottom padding `calc(16px + env(safe-area-inset-bottom))`, `overscroll-behavior: contain`; content = `ProfileRow inline` (tapping expands the items in place; the bell closes this drawer then opens the inbox drawer), separator, `NavList dense={false}` showing every page; opening a group calls `scrollIntoView({ block: "nearest" })`; picking a page navigates, then closes.
- [ ] **Step 3: Verify in the browser** at the `mobile` preset (375×812) and at 320×640: Owner bar = Players, Skins, Home, Requests, You with Home centred; drawer opens, lists every page, folds one group at a time, closes on pick/swipe/outside tap; switch the dev user to a Moderator if the dev setup allows it, otherwise check `phoneTabs` tests cover it; Portuguese labels fit at 320px (switch language in the drawer); no horizontal scroll. Screenshot bar and open drawer.
- [ ] **Step 4: Run** `bun lint && bun check && bun run test` — all pass.
- [ ] **Step 5: Commit** `feat(dashboard): role-built phone bar and nav drawer`

### Task 9: Cleanup and wrap-up

**Files:**

- Modify: en/pt dictionaries (remove `dashboard.back_to_website`, `dashboard.rail.pin`, `dashboard.rail.unpin`, `dashboard.back_to_site` if nothing uses them; grep first)
- Modify: `rail.svelte`/`language-switch.svelte`/`inbox-bell.svelte` (drop the old `rail`/`labelClass` props if nothing uses them any more)

- [ ] **Step 1:** `grep -rn` each key/prop; remove the unused ones.
- [ ] **Step 2:** Run `break-ui` on the rail and drawer (long names, a role with one page, Portuguese); fix what breaks.
- [ ] **Step 3: Run** `bun lint && bun check && bun run test` — all pass.
- [ ] **Step 4: Commit** `chore(dashboard): drop the old rail strings and props`
- [ ] **Step 5:** Tell the user the branch is ready; open the PR only with their go-ahead (`create-pull-request` skill). After merge: mark the roadmap card `js76pzn311ww6q3trwnrqx5ddd8m79tj` done and move it to Shipped; add the cards from the spec's "After shipping" (search the board for duplicates first).
