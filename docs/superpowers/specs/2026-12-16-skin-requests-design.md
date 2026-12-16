# Skin requests

Date: 2026-12-16. Status: decided in chat, awaiting approval. Roadmap card: "Skins request system"
(Planning).

## Why

Today only staff can put a skin on a player's profile, and only staff can add a skin to the site.
Players should be able to keep their own skin list: add a skin the site already has, take one off,
and ask for a skin that isn't here yet. Requests come with screenshots so whoever reviews them can
judge the skin without downloading it first, and approving one should be about as quick as adding
a skin by hand today.

## Goals

- A player adds an existing skin to their own profile, or removes one, from their Skins tab.
- A player requests a skin the site doesn't have, with labelled screenshots and a download link.
- Moderators and up review requests on a new dashboard Requests section: approve or decline.
- Approving creates the skin through the usual .osk processing and Drive upload, and puts it on
  the requester's profile.
- Players hear back through a small on-site inbox.

## Non-goals

- Fetching the .osk automatically from the player's link. The reviewer downloads it and drops it
  in (see Approaches).
- Email, Discord or push messages. The inbox is on-site only.
- Requests from people without a profile on the site.
- Other inbox message kinds (reports, device links). The inbox table allows them later; this
  feature only posts request results.

## Anti-goals

- A requested skin must never show anywhere public before it's approved: not in lists, search,
  the skin page or the player's profile as seen by visitors.
- Moderators must not gain general skin editing. They create a skin only from a request, on the
  review screen.
- Declining or cancelling must not leave screenshots behind on UploadThing.

## Approaches

1. **A `skinRequests` table apart from `skins` (picked).** Approving creates a real skin from it.
   Nothing public reads the table, so the anti-goal above holds without touching any read path.
2. **A skin with a pending flag.** Saves a table, but every read path (lists, search, skin page,
   profile, OG images, counts) would have to hide pending skins as well as deleted ones. Soft
   delete already shows how easy that is to miss.
3. **Server-side .osk fetch (Drive API copy).** Fully automatic approval, but Drive links only,
   and processing runs in the browser today (jsquash workers), so the server would need its own
   optimizer. Too much for the gain; download-and-drop works with any host.

The user picked 1 with download-and-drop.

## Roles

`requests.handle` (Moderator and up) now also covers skin requests: list, approve, decline. This
replaces the roles spec's "Skin requests from players (no such flow exists yet)" note. Moderators
still can't create, edit or delete skins, players or devices anywhere else. Linking devices to
players from the dashboard already needs only `requests.handle`, so nothing changes there.

The routes approval needs (`/api/skins/osk/start`, `/finish`, the image uploader) must accept
`requests.handle` when the upload is for a request approval. The builder picks the shape: a
dedicated approval upload route or a request id that the route checks. A Moderator calling the
normal skin create route must still get 403.

## Part 1: add and remove your own skins

Shipped first, as its own PR. The request form (part 2) hangs off it.

- **Who:** a signed-in player with a live profile on the site, on their own profile. Staff keep
  their existing dashboard tools.
- **Add:** in edit mode, the Skins tab ends with an "Add skin" card. It opens a search of the
  site's live skins (Fuse.js over the skin list, same as `/skins`). Skins already on the profile
  show as added and can't be picked again. Picking one adds it at the end of the list (same rules
  as staff assignment: not main, not hidden, no mods).
- **Below the results, always:** "Your skin isn't here? Make a request", which opens the request
  form (part 2). In part 1's PR the link is left out.
- **Remove:** the profile skin card's "…" menu gets "Remove from my profile", with a confirm.
  It deletes only the `playerSkins` row. The skin stays on the site even if no one uses it.
- Both bump the player's `edited_at` like reordering does, and `invalidate("app:player:<osuId>")`.
- Server: new `players.addOwnSkin` / `players.removeOwnSkin` server mutations (own player only,
  refuse deleted players and skins), `POST` / `DELETE` on `/api/me/skins`.

## Part 2: requests

### The request form

Opened from the search's "isn't here?" link. Fields:

| Field                  | Rule                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Skin name              | required, trimmed                                                                                     |
| Author                 | optional                                                                                              |
| Download link          | required, http(s) URL. Notice under it: make the link shareable with anyone, or we can't download it. |
| Gameplay 1             | required screenshot                                                                                   |
| Gameplay 2             | optional                                                                                              |
| Song select            | required                                                                                              |
| Mods                   | optional                                                                                              |
| Result screen (top)    | optional                                                                                              |
| Result screen (bottom) | optional, only if the skin's result screen scrolls                                                    |

- Each slot takes one image (drop or pick). In the browser it's converted to WebP, longest side
  at most 1920px, quality about 80, before upload.
- Images upload to UploadThing on Send, not on drop, like the skin editor, so an abandoned form
  uploads nothing. A new uploader endpoint for players: signed in with a live profile, max 6 files,
  same size cap as today's images.
- **Limit:** at most 3 pending requests per player. The form says so and the Send button is off
  when the limit is reached.
- **Who:** only players with a live profile, on their own profile.
- Sending closes the form, toasts, and shows the request on the Skins tab as pending.

### Pending requests on the profile

- Only the player themself sees them (and staff through the dashboard). Visitors never do.
- Shown on the Skins tab in edit mode: a "Pending" card per request with name, first screenshot
  and a Cancel button. Cancelling (with confirm) deletes the request and its images.

### Dashboard: Requests section

- New section `requests` after Skins in `SECTIONS`, permission `requests.handle`, icon
  `inbox`. Path `/dashboard/requests`.
- **List:** pending requests, oldest first: skin name, who sent it (avatar, username, link to
  their profile), when, the first screenshot. Selecting one opens the review screen (list + editor
  frame, like the other sections).
- **Home:** shows the number of pending requests next to the setup-link requests, linking to the
  section.

### The review screen

Same for Moderators, Admins and the Owner.

- Top: requester, sent date, the download link with a "Download from player's link" button
  (opens in a new tab).
- Screenshots shown in their labelled slots. Each has a "keep" toggle, on by default. Kept ones
  become the skin's preview images in slot order: gameplay 1, gameplay 2, song select, mods,
  result top, result bottom. The reviewer can reorder them before approving.
- .osk drop zone (the existing `osk-dropzone.svelte`, optimize on by default). Required to
  approve.
- **Name and author:** once the .osk is read (`readOsk`), each field shows two choices,
  "Player: X" and "From file: Y", with the file's value picked by default, plus a free text box.
  When both match, it's one plain field. Before a file is dropped, the player's values are shown.
- **Already on the site?** When a live skin's name matches the request's name, or the name read
  from the .osk (case and spacing ignored), a warning at the top lists the match with a link to
  its page. There is no "link to existing" approve path: the reviewer declines. With a match
  showing, the decline dialog's reason starts filled in with "This skin is already on the site:
  add <name> from your Skins tab", which the reviewer can edit. `skins.upsert` doesn't block
  duplicates and still doesn't; the warning is the only check.
- Tags: the normal tag input, optional.
- **Approve:** processes and uploads the .osk to Drive (`uploadOsk`, same status lines as the
  skin creator), then creates the skin with the chosen name, author, tags, kept images and their
  ThumbHashes. Adds it to the requester's profile (end of list), deletes the request and the
  images not kept, and posts an "approved" inbox message. If any step fails, the request stays
  pending and nothing is deleted; an uploaded .osk with no skin is trashed on Drive.
- **Decline:** a confirm dialog with an optional reason (up to 300 characters). Deletes the
  request and all its images, posts a "declined" inbox message with the reason.
- After either, the next pending request opens, or the empty state if none is left.
- If the request was cancelled or handled by someone else meanwhile: 404 with a toast, and the
  list reloads.

### Inbox

- A bell next to the avatar in the public navbar (and the dashboard rail's account area), for
  signed-in players with a profile. An unread dot when anything is unread.
- Opening it shows messages newest first and marks them read. Each message can be deleted.
- Messages in this feature:
  - "Approved: <skin>" linking to the skin's page.
  - "Declined: <skin>", with the reason when given.
- Read messages are deleted after 90 days (a daily cron in `convex/crons.ts`). Unread ones stay.
- The inbox loads in the root layout's `load` for signed-in users (count + latest messages), with
  `depends("app:inbox")`. No realtime, like the rest of the app.

## Data

```ts
skinRequests: defineTable({
  player_id: v.id("players"),        // the requester
  name: v.string(),
  author: v.optional(v.string()),
  download_url: v.string(),
  images: v.object({                 // UploadThing URLs by slot
    gameplay_1: v.string(),
    gameplay_2: v.optional(v.string()),
    song_select: v.string(),
    mods: v.optional(v.string()),
    result_top: v.optional(v.string()),
    result_bottom: v.optional(v.string())
  }),
  created_at: v.number()
}).index("by_player", ["player_id"]),

inbox: defineTable({
  osu_id: v.number(),                // the recipient
  kind: v.union(v.literal("skin_request_approved"), v.literal("skin_request_declined")),
  skin_name: v.string(),
  skin_id: v.optional(v.id("skins")),  // approved only
  reason: v.optional(v.string()),      // declined only
  created_at: v.number(),
  read_at: v.optional(v.number())
}).index("by_recipient", ["osu_id", "created_at"])
```

- A request row exists only while pending: approve, decline and cancel all delete it. History is
  in the inbox message, not on the request.
- A request whose player gets soft-deleted is hidden from the queue (filter with `isLive` on the
  player) and comes back if the player is restored. Hard-deleting a player deletes their requests
  and images, and their inbox (`convex/deleted.ts`).
- Request images are not preview images until approval, so the existing image cleanup doesn't
  know about them. Every path that deletes a request deletes its images (`deleteUploadThingImages`
  after the write, as today).

## Copy

All new text goes through the i18n dictionary (`$lib/i18n/dict`), in both languages.

## What's left to the builder

- The exact shape of the approval upload permission (see Roles).
- The inbox's look (popover vs. sheet on phones), following the Design System and existing
  popover components.
- How the review screen's image reorder works (reuse the skin editor's images field if it fits).
- Tests: the new mutations (own-player checks, the 3-pending limit, deleted players/skins,
  Moderator can approve but not call `skins.upsert`), the 90-day cleanup, slot-to-preview order.
