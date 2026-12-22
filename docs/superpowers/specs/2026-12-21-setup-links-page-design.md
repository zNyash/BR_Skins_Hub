# Setup links page under Requests

## Why

Setups waiting to be linked to a catalog device are a queue staff work through, like skin requests and reports. Today they sit in a big card on Home. They get their own page in the Requests group, and Home gets lighter.

## What gets built

- **New section** `setups`: path `/dashboard/setups`, label "Setups to link" (pt: "Setups pra vincular"), icon `link`, permission `requests.handle`. It goes in the Requests group after Reports: `["requests", "reports", "setups"]`. Moderators and up see it. The phone bar stays as it is; the page is reached through the drawer.
- **The page** follows the Reports page: a title, then two tabs, "To link (N)" and "Ignored (N)", each holding one card with the list.
  - To link: the groups waiting, with the same row as on Home today: icon, typed model, caption, closest match, players, and Create / Choose / "…" (Ignore, Ignore forever).
  - Ignored: the ignored groups with their Unignore button. The tabs replace Home's "N ignored" toggle.
  - Empty states: "Nothing left to link" on To link, "Nothing ignored" on Ignored.
  - It needs no new loading: the dashboard layout already loads players, devices and ignored models. A `+page.server.ts` checks `requests.handle`, like the other sections.
- **Sidebar pill**: the number of groups waiting (not setups, and not ignored groups). It comes from `linkGroups(players, devices, ignored_models)` in the dashboard `+layout.svelte`, merged into the `pending` map the shell already reads, so it changes as soon as a link or ignore re-runs the lists.
- **Home** keeps a small count card, "N devices to link →" (the same number as the pill: one group is one typed device), linking to the page, shown only when something is waiting, like the Skin requests and Reports cards. The full list, its dialogs and the ignore actions leave Home.

## Approaches

Only one fits: move the existing section as it is into a route of its own and keep every API route and Convex function unchanged. A new Convex count query for the pill was set aside, because the lists are already in the browser and a server count would lag behind a link until the next reload.

## Left to the builder

- The row and its actions move into the new page as they are; whether the row becomes its own component is the builder's call.
- The pill count reuses `linkGroups`; no new logic module unless a helper earns a test.
