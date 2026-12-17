# Dashboard sidebar: grouped sections

Roadmap card: "Categorize the tabs on the dashboard sidebar" (`js76pzn311ww6q3trwnrqx5ddd8m79tj`), a part of "Dashboard home redesign". Mark it done when this ships.

Mockups: https://claude.ai/artifact/HYmjfSBc8CEEcm8aVJMgiv (version 4 is the agreed design; the Q4 section shows option (a), the one picked).

## Why

The dashboard has 10 sections in one flat list. On desktop the rail is getting cluttered; on phones the bottom bar squeezes every section into one row (10 tabs of about 37px for the Owner), and the phone has no inbox, no language switch and no way back to the site. The list will keep growing (Reports and Setup links pages are coming), so the navigation has to scale without overflowing.

The dashboard also has a useless top bar (`src/routes/(admin)/+layout.svelte`: "Back to website" + "Dashboard") and a second "Back to site" link at the bottom of the rail.

## Goals

- Sections sorted into folding groups, one open at a time, so the list never overflows.
- The phone gets a short bottom bar plus a drawer with every page, the inbox, language and the way back to the site.
- Dashboard conventions: a sidebar toggle icon at the top (Ctrl+B), your profile at the bottom.
- Each role sees only what it can use, and the layout stays clean when that is only 2 pages.

## Non-goals

- Reports and Setup links pages (separate roadmap cards, added when this spec is approved).
- Global search / Ctrl+K page jump (separate roadmap idea).
- Testing on a real iPhone (nobody on the team has one). The safe-area padding still goes in; Android gesture bars need it too.

## Anti-goals

- Clutter. The user wants it clean.
- Groups that hide where you are (the active page must stay findable).
- A layout jump on first paint (collapsed/pinned state must render right from the server).

## Groups

Defined once in `sections.ts`, read by the desktop rail, the phone drawer and the phone bar.

| Group           | Sections                     | Icon     |
| --------------- | ---------------------------- | -------- |
| (none)          | Home                         | `house`  |
| (none, for now) | Requests (skin requests)     | `brush`  |
| Content         | Players, Skins, Devices      | `layers` |
| Project         | Roadmap, Translations, Theme | `kanban` |
| Manage          | Team, Deleted                | `shield` |

- Home is never in a group and always comes first.
- Requests becomes a group (icon `inbox`, children Skin requests with `brush`, Reports, Setup links) once a second requests page ships. Until then it is a plain link next to Home. The structure must make that a data change, not a redesign.
- **Role rule:** after filtering by role, a group with one visible section renders as a plain link (that section's own icon and label); a group with none disappears. Example: a Moderator sees Home and Requests, no groups, no folding.
- Group labels are new dictionary keys (`dashboard.group.content`, `.project`, `.manage`), English and Portuguese, each with a translator note. "Manage" in Portuguese: "Gerenciar".
- Pages that don't exist yet are never listed (no greyed "later" rows).

## Desktop rail

Built on the current rail (`shell/rail.svelte`): same placeholder + floating panel structure, same layer tokens and active treatment (`bg-layer-3 text-accent-color`, `aria-current="page"`).

**Top row:** the BR Skins Hub wordmark (cursor-trail art + "**BR** Skins Hub", same as the site navbar in `navbar.svelte`) and a sidebar-toggle icon button (`panel-left`, label "Collapse sidebar" / "Expand sidebar", tooltip shows Ctrl+B). The wordmark links to `/` (back to the site). This replaces the pin button and the bottom "Back to site" link.

**Groups:** an Accordion in single mode (one group open at a time). A group row is a full row (group icon, label, chevron at the end that rotates 90° when open). Its pages hang below it, indented, on a 1px `layer-3` tree line, with no icons. Rows are 36px, child rows 32px. Opening a group closes the other one, both animating at once.

**Which group is open:** the group that holds the current page opens on navigation. On Home (or any page outside a group), Content is open. Not saved anywhere.

**Counts:** Players, Skins and Devices keep their totals (muted, tabular numbers) as today.

**Pending count:** pending skin requests show as a **soft pill** (accent tinted ~18% background, accent text, 20px tall, fully rounded, tabular numbers) at the end of the Requests row. Once Requests is a group: the pill sits on the group row while the group is closed, and on each child while it's open (the group row hides its pill). When the rail is collapsed, the pill becomes a 7px accent dot on the icon's top-right, ringed in the rail's background. No pill when the count is 0.

**Collapse (pin):**

- The rail is pinned (open, in the page flow) by default. The toggle icon or Ctrl+B collapses it to a 64px icon rail; the same again pins it.
- Collapsed shows: wordmark art only, Home, Requests, the group icons (children hidden), the avatar. Labels fade out.
- Collapsed rail grows over the page (floating, with a shadow, the page doesn't move) when:
  - the mouse rests on it for ~120ms (pointer movement inside the rail, not just entering), and folds back ~200ms after the mouse leaves; coming back in cancels the fold;
  - keyboard focus moves into it (Tab), and folds back when focus leaves.
- It stays grown while the profile menu is open.
- Clicking a group icon while collapsed and not yet grown grows the rail instead of toggling the group.
- Hover growth only on devices with a fine pointer and hover.
- Motion: grow 200ms, fold 150ms, ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`); labels fade in with a ~60ms delay so they never show clipped, fade out immediately. Ctrl+B is instant (no animation). Reduced motion: opacity fades only.
- Ctrl+B does nothing while typing in an input, textarea, select or contenteditable (as today).
- State lives in the existing `dashboard_layout` cookie (`pinned`), so the server renders the right width with no jump. Change the default to `pinned: true`. Keep the existing rule that pinned only shows at viewports ≥1200px.
- Drag-to-resize of the pinned rail stays as it is today (200–320px, saved in the same cookie).

**Profile row (bottom):** avatar, name, role (e.g. "Owner"), and the inbox bell as its own icon button at the end (the existing `InboxBell`, unread dot as today). Clicking the row (not the bell) opens a menu above it:

- My page, Settings, Language (the existing language switch), Back to site, then a divider, then Log out.
- Reuse the items and links from the site's user menu (`user-icon.svelte`).
- Closes on Esc, outside click, or picking an item; focus returns to the row.
- Collapsed: the row shows only the avatar; unread inbox messages show as a dot on the avatar's top-right.

## Phone (below 900px, as today)

**Bottom bar**, built from the role, with Home always in the middle when the count is odd (it is in both cases):

| Role         | Tabs                                |
| ------------ | ----------------------------------- |
| Owner, Admin | Players, Skins, Home, Requests, You |
| Moderator    | Requests, Home, You                 |

(A Translator with no role keeps whatever they see today: Translations only. If the role leaves one section, the bar shows that section and You.)

- Tabs: icon in a 44×26px pill (pill filled `layer-3` only on the active tab), 10–11px label, at least 48px wide.
- Requests tab shows the pending count as a small solid badge on its icon.
- **You** tab: your avatar (22px, squircle), unread inbox messages as a dot on it. Active (accent outline) while the drawer is open, or when the current page has no tab of its own (e.g. Devices, Roadmap).
- Bar padding at the bottom: `env(safe-area-inset-bottom)`. The app needs `viewport-fit=cover` in `app.html` if it isn't there yet.
- No hover styles on touch, no tap flash, no text selection on long-press.

**Drawer** (the existing `@brskins/ui` Drawer primitive), opened by the You tab:

- Profile row first (same as desktop: avatar, name, role, bell button; tapping it opens the same menu items), then a divider, then every page the role can use, in the same groups and rules as desktop (option (a): pages that also have a bar tab are listed too).
- Rows 44px tall. Same accordion behaviour, same open-group rule. Opening a group scrolls it into view.
- Closes on picking a page (navigate first, then close), swipe down, or tapping outside.
- Max height ~85dvh, bottom padding includes the safe area, inner scroll doesn't scroll the page behind.

## Removed

- The dashboard top bar in `src/routes/(admin)/+layout.svelte` (the dashboard gets the full height).
- The pin button and "Back to site" link at the bottom of the rail; the language switch moves into the profile menu.
- Unused dictionary keys that go with them (`dashboard.back_to_website`, `dashboard.rail.pin`, `dashboard.rail.unpin`, `dashboard.back_to_site` if no longer used), in both languages.

## Also in scope

- **Accordion primitive:** add shadcn-svelte's Accordion to `@brskins/ui` (`bunx shadcn-svelte@latest add accordion` from `packages/ui`), restyled to the design tokens like the other primitives. Used by the rail and the drawer.
- **Avatar fallback:** `src/lib/components/avatar.svelte` currently shows a blank `layer-3` square while the osu! picture loads or when it fails. Show the player's initial on a gradient from the page hue instead, with text dark enough for 4.5:1 contrast (the mockup's first attempt was 4.3:1). Needs the name passed in where available.
- **Pending count data:** the dashboard layout doesn't load pending requests today (only the Home page and the Requests pages do). Add a cheap count for staff with `requests.handle` to the dashboard layout load, re-run on `app:requests`.

## Details settled after review

These were open after the first draft; each is a call the user can overturn.

- **Profile menu inside the phone drawer:** no menu on top of the drawer. Tapping the profile row expands its items inline, right under it (same items, 44px rows). The bell is a separate button in that row (the row is not one `<button>`); tapping it closes the nav drawer and opens the inbox in its own bottom drawer, at any phone width below 900px (`InboxBell` needs a way to force its drawer mode, since today it only uses a drawer below 640px).
- **Language item:** switches the language and keeps the menu open, so you see the change. Every other item closes the menu.
- **Viewports 900–1199px:** pinned never shows there (existing rule), so the toggle icon is hidden and Ctrl+B does nothing in that range; the rail is the collapsed one that grows on hover. At 1200px and up the toggle works as described.
- **Menu items:**
  - My page and Settings show only when the user has a player page (`player_id`), like the site menu.
  - The osu! profile link is included too, matching the site menu, before Back to site.
  - Order: My page, Settings, osu! profile, Language, Back to site, divider, Log out.
  - The role line shows the role name; a Translator with no role shows "Translator" and gets the same menu.
- **Pending count:** a new small Convex query (`skinRequests.pendingCount`, `staffQuery("requests.handle")`, same live-player filter as `pending`) loaded in the dashboard layout for staff who have the permission, registered with `depends("app:requests")`. The Requests pages already use `app:requests`, so approve and decline already re-run it.
- **Open group:** set only when the route changes, to the group of the new page. Opening another group by hand sticks until the next navigation; clicking a link into Content then opens Content again.
- **Avatar fallback colour:** the player's own `pageHue` when the caller has it, otherwise a hue derived from the osu! id (stable per player). The initial comes from the name; with no name, a user icon on the same gradient.
- **Phone bar edge cases:**
  - A Translator with no role gets Translations and You.
  - You is active when the drawer is open or the page has no tab of its own; never on Home.
  - At 320px, 5 tabs are 64px each with 10px labels; labels stay one line and truncate if a translation is too long.

## Approaches

- **A. Extend our own rail (picked).** Keep `rail.svelte` / `bottom-tabs.svelte` and the `dashboard_layout` cookie; add groups to `sections.ts`, the Accordion primitive for folding, the existing Drawer for the phone. Keeps hover-grow, resize and the no-flash cookie that already work.
- **B. shadcn-svelte's ready-made Sidebar.** Has icon-collapse, Ctrl+B, a cookie and a phone sheet, but no hover-grow, no bottom bar, no resize. We'd replace working code and fight the generated component to get the agreed behaviour. Rejected.

## Skills to use while building

`emil-design-eng` and `better-motion` (hover intent, accordion and rail motion), `mobile-native` and `gestures` (bottom bar, drawer), `better-accessibility` (accordion ARIA, focus, collapsed rail keyboard path), `break-ui` at the end (long names, many groups, role with one page).

## Left to the builder

- Where the wordmark lives (a shared component used by the navbar and the rail is fine).
- How the group/section data is shaped in `sections.ts`, as long as the one-child and empty-group rules are pure functions with tests next to it.
- Exact hover-intent implementation (an action in `.svelte.ts` is fine).
- How the pending count is queried, as long as it filters soft-deleted players like `skinRequests.pending` does.

## After shipping

- Mark the roadmap card done and move it to Shipped.
- Add roadmap cards (search the whole board for duplicates first): Reports page under Requests (priority), Setup links page under Requests (priority), Global search (dashboard + site, searches the database rather than the browser; ties into pagination and the filter chips).
