# Roadmap quick wins

Four small roadmap cards built together, picked because each is under an hour of work and none needs a design talk of its own. One branch, one PR, one commit per item.

## Why

Each fixes a small daily annoyance on the dashboard or the profile:

- review screenshots are too small to judge
- nothing tells you the profile tabs can be dragged
- "Setups to link" hides who typed each setup
- Home doesn't show what's being built

The "Dashboard controls for Main / mod tags" card was left out on purpose: the player editor will be rebuilt later, and those controls belong in that work.

## 1. Bigger screenshots on the request review page

Today, on `/dashboard/requests/<id>`, the screenshots are small tiles. You drag them to choose their order, and each has a Keep switch. There's no way to see them bigger.

Clicking a screenshot opens the fullscreen image viewer the skin page already uses (`$comp/skin/image-viewer.svelte`): arrows, thumbnails, swipe and Escape.

- Dragging still reorders, because a drag needs the pointer to move and a click doesn't.
- The viewer follows the current order and includes screenshots whose Keep switch is off.
- It has no download button.
- Its title is the request's skin name.
- Closing it puts focus back on the tile that opened it.

## 2. Tabs look draggable in Edit mode

Today, the owner can drag the profile tabs while in Edit mode, but the only signs are a grab cursor and a tooltip.

In Edit mode on your own page, each tab shows a grip icon (`grip-vertical`, muted) before its name, the same signal skin cards use in Edit mode. It only appears when both are true: Edit mode is on, and it's your own page. Staff editing someone else's profile can't reorder tabs, so they see no grip. Outside Edit mode the tabs are unchanged.

## 3. The players in "Setups to link"

Today, each group on Home shows the typed model and "N setups", with no way to know who typed them.

Each group shows the players behind its setups:

- up to 3 small avatars with names, then "+N more"
- each name links to that player's public profile, on the Setup tab (`/player/<osuId>?tab=setup`)
- ignored groups show them too

The data is already loaded on Home (`players` plus each card's `player_id`), so this only changes what the page shows.

## 4. Now and Next from the roadmap on Home

A "Roadmap" card at the bottom of Home, below the work queues (reports, requests, setups to link), so the queues stay first.

- **Now**: every top-level card in Building.
- **Next**: the first 3 top-level cards in Planning, by rank.
- Each row shows the card's icon, title and progress ("2 of 5 parts", only when it has parts), and opens that card on the roadmap (`/dashboard/roadmap?card=<id>`).
- Only Admins and the Owner see it (`roadmap.view`). Moderators can open Home but not the roadmap.
- If Building and Planning are both empty, the card doesn't show.
- Progress uses the board's existing `progress()` from `convex/lib/roadmap.ts`, so Home and the board always agree.

## Approaches

Each item has one sensible way to build it, using parts that already exist (the image viewer, the grip icon, the Home data, the roadmap's `board` query and `progress()`). The other options were settled in the questions round:

- a dashed outline and hint text instead of the grip
- linking players to the dashboard editor instead of their public Setup tab
- Backlog as "Next"
- the roadmap at the top of Home, or waiting for the Home redesign

## Out of scope

- The Home redesign itself.
- Dashboard controls for Main and mod tags.
- Bigger images on the requests list page. Its thumbnails stay links to the review page.

## Roadmap

When work starts, the four cards move to Building. They move to Shipped when the PR merges.
