# Skin Requests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Players add and remove existing skins on their own profile and request new ones. Moderators and up approve or decline requests on a dashboard Requests section, and players hear back in an on-site inbox.

**Architecture:** Two PRs. Part 1 (Tasks 1–2) adds own-skin add/remove mutations and the profile UI. Part 2 (Tasks 3–10) adds a `skinRequests` table, kept apart from `skins` so no public read path changes, plus an `inbox` table, the Convex functions, API routes, the request form, the dashboard review screen and the navbar bell. Approval reuses the browser `.osk` processing and Drive upload (`uploadOsk`) and then calls one Convex mutation that creates the skin, links it, posts to the inbox and deletes the request.

**Tech Stack:** SvelteKit (Svelte 5 runes), Convex + convex-test, valibot, UploadThing, Google Drive (existing `$lib/server/drive`), Fuse.js, Vitest (server + Playwright client projects).

**Spec:** `docs/superpowers/specs/2026-12-16-skin-requests-design.md`

## Global Constraints

- Only players with a live profile (`ownPlayer(ctx, osuId)` not null) can add/remove own skins, send, see or cancel requests.
- Request review (list, approve, decline) needs `requests.handle` (Moderator and up). `skins.upsert` and `/api/skins` stay `content.edit`.
- At most **3** pending requests per player.
- Slots, in this order: `gameplay_1` (required), `gameplay_2`, `song_select` (required), `mods`, `result_top`, `result_bottom`.
- Screenshots: converted to WebP in the browser, longest side ≤ **1920px**, quality **0.8**. Uploaded on Send, not on drop.
- Decline reason: optional, ≤ **300** characters.
- Inbox: read messages deleted after **90 days** by a daily cron. Unread ones stay.
- Nothing about a request is visible to visitors. Pending cards and the inbox are for the player themself.
- Every path that deletes a request deletes its images after the DB write (`deleteUploadThingImages`).
- All copy goes in `src/lib/i18n/dict/{en,pt}/*.ts`, in both languages.
- Commits `type(scope): summary`, no Co-Authored-By trailer. Never `--no-verify`.
- API route pattern: `requireUser`/`requirePermission` → `parseBody` → `mutateAsServer` → 204/JSON. Spread the body first, then `actor_osu_id`.

## Review Focus

1. Two reviewers approve the same request at once: the second gets 404, only one skin is created, and the second reviewer's uploaded `.osk` is trashed on Drive (Task 4 test + Task 7 route).
2. The requester is soft-deleted between the list loading and Approve: approve fails with 404, nothing is created, and the request stays (Task 4 test).
3. A player already at 3 pending calls the create API directly: 409, and the images they just uploaded are deleted by the route (Task 3 test + Task 7 route).
4. Approving with every screenshot un-kept creates a skin with no preview images and deletes all six uploads (Task 4 test).
5. A slot file that isn't an image, or fails WebP conversion: the form shows a toast for that slot and keeps the other slots (Task 8 test).

---

# Part 1: add and remove your own skins (PR 1)

### Task 1: Own-skin add/remove mutations

**Files:**

- Modify: `convex/players.ts`
- Test: `convex/players.test.ts`

**Interfaces:**

- Produces: `api.players.addOwnSkin` serverMutation `{ actor_osu_id: number, skin_id: Id<"skins"> } → void`; `api.players.removeOwnSkin` serverMutation `{ actor_osu_id: number, skin_id: Id<"skins"> } → void`.

- [ ] **Step 1: Write the failing tests** in `describe("addOwnSkin")` / `describe("removeOwnSkin")`, using the file's `setup()` (add a second skin `otherSkinId` to it):
  - `adds a live skin at the end of the list`: SELF adds `otherSkinId` → its `playerSkins` row has `position` greater than the existing row's, `main`/`hidden`/`mods` unset, and the player's `edited_at` is set.
  - `refuses a player with no profile`: STRANGER → `forbidden`.
  - `refuses a deleted skin`: patch `otherSkinId` with `deleted_at` → rejects with status 404.
  - `adding a skin already on the profile does nothing`: re-add `skinId` → still exactly one row.
  - `removes only the relation`: SELF removes `skinId` → no `playerSkins` row, the skin doc still exists.
  - `removing a skin not on the profile is 404`.

- [ ] **Step 2: Run** `bunx vitest run convex/players.test.ts` → the new tests FAIL (`addOwnSkin` undefined).

- [ ] **Step 3: Implement both** with `ownPlayerId` → `fail(403, "errors.access.own_skins")`. Check the skin with `isLive(await ctx.db.get(skin_id))` → `fail(404, "errors.skin.not_found")`. Add with `position = max(existing positions, -1) + 1`. Remove with `by_player_skin` → `fail(404, "errors.skin.not_used")`. Both `patch(playerId, { edited_at: Date.now() })`.

- [ ] **Step 4: Run** the same command → PASS.

- [ ] **Step 5: Commit** `feat(profile): players add and remove their own skins (convex)`.

### Task 2: Add skin card, search, remove from menu

**Files:**

- Modify: `src/routes/api/me/skins/+server.ts` (add `POST`, `DELETE`)
- Create: `src/routes/(public)/player/[osuId]/components/add-skin-dialog.svelte`
- Modify: the Skins tab list in `src/routes/(public)/player/[osuId]/components/` (where profile skin cards render in edit mode), `skin-options.svelte`
- Modify: `src/lib/i18n/dict/{en,pt}/profile.ts`, `src/lib/i18n/dict/{en,pt}/errors.ts` if new keys
- Test: `src/routes/api/me/skins/server.test.ts`

**Interfaces:**

- Consumes: Task 1 mutations.
- Produces: `POST /api/me/skins` body `{ skin_id }` → 204. `DELETE /api/me/skins` body `{ skin_id }` → 204. `AddSkinDialog` props `{ open: boolean (bindable), ownedIds: Set<string>, onrequest?: () => void }`. With `onrequest` undefined, the "Your skin isn't here? Make a request" line is hidden (Part 2 passes it).

- [ ] **Step 1: Write failing route tests** (follow `src/routes/api/players/server.test.ts`'s mocking): POST without a session → 401. POST with `{ skin_id: "x" }` → 400 naming `skin_id`. POST valid → `mutateAsServer` called with `{ skin_id, actor_osu_id }` (the body can't override `actor_osu_id`).
- [ ] **Step 2: Run** `bunx vitest run src/routes/api/me/skins` → FAIL.
- [ ] **Step 3: Implement** `POST`/`DELETE` with `v.object({ skin_id: convexId })`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: UI.** An "Add skin" card at the end of the Skins tab, edit mode only, own profile only. It opens `AddSkinDialog`: a search input over the site's live skins (load them the way `/skins` does, Fuse.js keys `name`, `author`). Skins in `ownedIds` show an "Added" state and can't be picked. Picking one → `request("/api/me/skins", { method: "POST", body })` → toast → `invalidate("app:player:<osuId>")`. In `skin-options.svelte` add "Remove from my profile" (icon `trash-2`) → `askConfirm` → `DELETE` → invalidate. Only for the player themself, not for staff editing someone else.
- [ ] **Step 6: Verify in the browser** (`bun run dev` acts as the Owner, who must have a player page): add a skin, see it at the end; remove it, it's gone and still on `/skins`. `bun lint && bun check` clean.
- [ ] **Step 7: Commit** `feat(profile): add skin card and remove from the skin menu`.

**PR 1** ends here: open it with the `create-pull-request` skill after asking the user.

---

# Part 2: requests (PR 2)

### Task 3: Request tables, shared rules, create/cancel/mine

**Files:**

- Modify: `convex/schema.ts` (`skinRequests`, `inbox` exactly as in the spec's Data section)
- Create: `convex/lib/skinRequests.ts`, `convex/lib/skinRequests.test.ts`
- Create: `convex/skinRequests.ts`, `convex/skinRequests.test.ts`
- Modify: `convex/validators.ts` (`requestImages` validator)

**Interfaces:**

- Produces (lib, shared by Convex and the app):
  - `SLOTS = ["gameplay_1","gameplay_2","song_select","mods","result_top","result_bottom"] as const`, `type Slot`, `REQUIRED_SLOTS: Slot[] = ["gameplay_1","song_select"]`, `MAX_PENDING = 3`, `MAX_REASON = 300`
  - `type RequestImages = Partial<Record<Slot, string>> & { gameplay_1: string; song_select: string }`
  - `previewOrder(images: RequestImages, keep: Slot[]): string[]`: URLs of kept slots in `SLOTS` order
  - `imageUrls(images: RequestImages): string[]`: all URLs
  - `normalizeSkinName(name: string): string`: lowercased, whitespace collapsed and trimmed
- Produces (Convex):
  - `skinRequests.create` serverMutation `{ actor_osu_id, name, author?, download_url, images } → Id<"skinRequests">`. 403 without a live profile, 409 `errors.request.limit` at `MAX_PENDING`.
  - `skinRequests.cancel` serverMutation `{ actor_osu_id, id: string } → string[]` (image URLs to delete). 404 if missing or not theirs.
  - `skinRequests.mine` serverQuery `{ actor_osu_id } → Doc<"skinRequests">[]`, newest first.

- [ ] **Step 1: Failing lib tests**: `previewOrder` with all six kept and keep given out of order → SLOTS order. With `keep: []` → `[]`. A kept slot with no image is skipped. `normalizeSkinName("  Rafis  Blue ")` === `normalizeSkinName("rafis blue")`.
- [ ] **Step 2: Failing Convex tests** (copy `players.test.ts`'s setup style): create by SELF stores the row with `player_id`. Create by STRANGER → 403. The 4th create while 3 are pending → 409. Create by a soft-deleted player → 403. Cancel by SELF returns all image URLs and deletes the row. Cancel by another player → 404. `mine` returns only SELF's, newest first.
- [ ] **Step 3: Run** `bunx vitest run convex/lib/skinRequests.test.ts convex/skinRequests.test.ts` → FAIL.
- [ ] **Step 4: Implement.** Schema, validator, lib, then the functions.
- [ ] **Step 5: Run** → PASS. Then run `bunx convex dev --once` to regenerate `_generated`.
- [ ] **Step 6: Commit** `feat(requests): skin request table, create, cancel`.

### Task 4: Approve and decline

**Files:**

- Modify: `convex/skinRequests.ts`, `convex/skinRequests.test.ts`
- Modify: `convex/skins.ts`: pull the insert branch of `upsert` into an exported plain helper both use

**Interfaces:**

- Consumes: Task 3 lib.
- Produces:
  - `insertSkin(db: DatabaseWriter, fields: SkinFields): Promise<Id<"skins">>` in `convex/skins.ts` or `convex/lib/`: `directDriveLink`, `alignHashes`, `updated_at` exactly as `upsert` does today. `upsert` calls it.
  - `skinRequests.pending` staffQuery("requests.handle") `{} → Array<Doc<"skinRequests"> & { player: { _id, name, osu_id } }>`, oldest first, requests whose player isn't live left out.
  - `skinRequests.approve` staffMutation("requests.handle") `{ id: string, name, author?, download_url, preview_images: string[], preview_hashes?: string[], tags?: string[] } → { skin_id: Id<"skins">, unused_images: string[] }`. 404 `errors.request.not_found` if the request is gone or its player isn't live. Creates the skin, inserts a `playerSkins` row at the end of the requester's list, inserts an `inbox` row `{ osu_id: player.osu_id, kind: "skin_request_approved", skin_name: name, skin_id, created_at }` and deletes the request. `unused_images` = request URLs not in `preview_images`.
  - `skinRequests.decline` staffMutation("requests.handle") `{ id: string, reason?: string } → string[]`. Reason trimmed, `""` → undefined, > `MAX_REASON` → 400. Inbox `kind: "skin_request_declined"`. Returns all image URLs.

- [ ] **Step 1: Failing tests:**
  - `a moderator approves`: insert a `roles` row `{ role: "moderator" }`. Approve with `preview_images` = two of the request's URLs → the skin exists with those images in order, the requester has a `playerSkins` row for it, the inbox row has `skin_id`, the request is gone, and `unused_images` = the other URLs.
  - `a moderator still can't call skins.upsert` → 403.
  - `approving twice`: the second call → 404, and only one skin exists.
  - `approving after the requester was soft-deleted` → 404, and the request still exists.
  - `approving with no kept images` → skin `preview_images: []`, `unused_images` = all.
  - `a player can't approve` (no role) → 403.
  - `decline with a reason` → inbox row has `reason`, request gone, returns all URLs. A 301-character reason → 400. `"   "` → no `reason` field.
  - `pending` hides a soft-deleted requester's request and includes `player.osu_id`.
- [ ] **Step 2: Run** `bunx vitest run convex/skinRequests.test.ts convex/skins.test.ts` → new tests FAIL. `skins.test.ts` still passes.
- [ ] **Step 3: Implement** `insertSkin`, then `pending`, `approve` and `decline`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(requests): approve and decline`.

### Task 5: Inbox functions, cleanup cron, hard delete

**Files:**

- Create: `convex/inbox.ts`, `convex/inbox.test.ts`
- Modify: `convex/crons.ts`, `convex/deleted.ts` (+ its test file if there is one, else in `inbox.test.ts`)

**Interfaces:**

- Produces:
  - `inbox.mine` serverQuery `{ actor_osu_id } → { unread: number, messages: Doc<"inbox">[] }`, newest first, at most 30.
  - `inbox.markAllRead` serverMutation `{ actor_osu_id } → void`: sets `read_at` on their unread messages.
  - `inbox.remove` serverMutation `{ actor_osu_id, id: string } → void`: 404 when the message isn't theirs.
  - `inbox.cleanup` internalMutation `{} → void`: deletes messages with `read_at < now - 90 days`.
  - `crons.daily("clean read inbox messages", { hourUTC: 6, minuteUTC: 30 }, internal.inbox.cleanup, {})`.
  - `deleted.purge` for players also deletes the player's `skinRequests` and their `inbox` rows (by `osu_id`), and adds the request images to the returned `images`.

- [ ] **Step 1: Failing tests:** `mine` counts only unread, caps at 30, newest first. `markAllRead` then `mine` → `unread: 0`. `remove` someone else's → 404. `cleanup` with fake timers: one read 91 days ago is deleted, one read 89 days ago stays, one unread from 200 days ago stays. Purging a player with one pending request → request + inbox rows gone, `images` includes the request's URLs.
- [ ] **Step 2: Run** `bunx vitest run convex/inbox.test.ts convex/deleted` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(inbox): messages, read, cleanup`.

### Task 6: Upload permissions

**Files:**

- Modify: `src/lib/server/uploadthing.ts`
- Move: `src/routes/(admin)/dashboard/uploadthing.ts` → `src/lib/uploadthing.ts` (update imports). Keep the `Uploader` type import working: move `Uploader` alongside it, or keep importing from `skin-images.ts`.
- Modify: `src/routes/api/skins/osk/start/+server.ts`, `src/routes/api/skins/osk/finish/+server.ts`

**Interfaces:**

- Produces: endpoint `requestImageUploader` (`image`, `maxFileSize: "8MB"`, `maxFileCount: 6`). Its middleware allows a session user whose `api.auth.getUser` has a `player_id`, else `UploadThingError`. `createImageUploader(endpoint: "imageUploader" | "deviceImageUploader" | "requestImageUploader")`.
- osk `start`/`finish` require `requests.handle` instead of `content.edit`. This is the builder's call from the spec's Roles section: an uploaded `.osk` creates nothing by itself, since skins are still only created through `content.edit` routes or `skinRequests.approve`.

- [ ] **Step 1: Failing test** in `src/lib/server/uploadthing.test.ts`: the request middleware throws for a user with no `player_id` and passes for one with a `player_id` (export the middleware function to test it, e.g. `allowProfile`).
- [ ] **Step 2: Run** `bunx vitest run src/lib/server/uploadthing.test.ts` → FAIL.
- [ ] **Step 3: Implement**, then the move and the permission change.
- [ ] **Step 4: Run** → PASS, `bun check` clean.
- [ ] **Step 5: Commit** `feat(requests): player screenshot uploads, moderators upload .osk`.

### Task 7: API routes

**Files:**

- Create: `src/routes/api/me/skin-requests/+server.ts` (POST), `src/routes/api/me/skin-requests/[id]/+server.ts` (DELETE)
- Create: `src/routes/api/skin-requests/[id]/approve/+server.ts`, `src/routes/api/skin-requests/[id]/decline/+server.ts`
- Create: `src/routes/api/me/inbox/+server.ts` (PATCH = mark all read), `src/routes/api/me/inbox/[id]/+server.ts` (DELETE)
- Modify: `src/lib/server/schemas.ts` (`requestImages` = object of `httpUrl` per slot, required ones required)
- Test: `src/routes/api/skin-requests/server.test.ts`, `src/routes/api/me/skin-requests/server.test.ts`

**Interfaces:**

- Consumes: Tasks 3–5.
- Body schemas: create `{ name: trimmedString, author?: string, download_url: httpUrl, images: requestImages }`. Approve `{ name, author?, download_url: httpUrl, preview_images: httpUrl[], preview_hashes?, tags? }`. Decline `{ reason?: string ≤ 300 }`.
- Behaviour:
  - Create: on any mutation error, `deleteUploadThingImages(imageUrls(body.images))`, then rethrow. On success → `201 { id }`.
  - Cancel: 204, then delete the returned images.
  - Approve: `requirePermission(event, "requests.handle")`. On mutation error, `trashDriveFile(body.download_url, await skinLinks())` and rethrow. On success, delete `unused_images` → `201 { skin_id }`.
  - Decline: 204, delete the returned images.

- [ ] **Step 1: Failing route tests:** create with the mutation throwing 409 → response 409, and `deleteUploadThingImages` called with all slot URLs. Approve as a player without a role → 403. Approve with the mutation throwing 404 → `trashDriveFile` called with the body's `download_url`. Approve OK → `deleteUploadThingImages(unused_images)`. Decline with a 301-character reason → 400 naming `reason`. Create body `images` missing `song_select` → 400.
- [ ] **Step 2: Run** `bunx vitest run src/routes/api/skin-requests src/routes/api/me/skin-requests` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(requests): API routes`.

### Task 8: Request form and pending cards on the profile

**Files:**

- Create: `src/lib/images/webp.ts`, `src/lib/images/webp.svelte.test.ts`
- Create: `src/routes/(public)/player/[osuId]/components/request-skin-dialog.svelte`, `.../components/pending-request-card.svelte`
- Create: `src/routes/(public)/player/[osuId]/request-form.ts`, `request-form.test.ts`
- Modify: `src/routes/(public)/player/[osuId]/+page.server.ts` (own profile: `queryAsServer(api.skinRequests.mine, …)`, `depends("app:requests")`), the Skins tab list, `add-skin-dialog.svelte` usage (pass `onrequest`)
- Modify: dict `profile.ts` en/pt

**Interfaces:**

- Produces: `toWebp(file: File, { maxSide = 1920, quality = 0.8 } = {}): Promise<File>`. Throws if the file isn't a decodable image. Uses `createImageBitmap` + `OffscreenCanvas.convertToBlob({ type: "image/webp", quality })`. Keeps the aspect ratio and only scales down.
- `canSend(draft: { name: string; download_url: string; slots: Partial<Record<Slot, File>> }, pending: number): { ok: true } | { ok: false; reason: "name" | "link" | "slots" | "limit" }`.

- [ ] **Step 1: Failing tests.** `webp.svelte.test.ts` (browser): a 4000×1000 PNG → WebP 1920×480. An 800×600 PNG stays 800×600. A text file → rejects. `request-form.test.ts`: `canSend` with gameplay_1 only → `slots`. With 3 pending → `limit`. With a bad link → `link`. All good → ok.
- [ ] **Step 2: Run** `bunx vitest run src/lib/images src/routes/\(public\)/player/\[osuId\]/request-form.test.ts` → FAIL.
- [ ] **Step 3: Implement** `toWebp`, `canSend`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: UI.**
  - The dialog has name, author, download link (with the notice: make the link shareable with anyone, or we can't download it) and six labelled slots. Dropping into a slot runs `toWebp` right away for the preview. A failure shows a toast for that slot and leaves the other slots alone. A note shows the limit ("Up to 3 requests waiting at a time").
  - Send uploads with `createImageUploader("requestImageUploader")`, then POSTs `/api/me/skin-requests`, toasts, closes and invalidates `app:requests`.
  - Pending cards (edit mode, own profile only) show the name, the first screenshot and a "Pending" badge. Cancel → `askConfirm` → DELETE → invalidate.
  - `AddSkinDialog` gets `onrequest` to open this dialog.
- [ ] **Step 6: Verify in the browser:** send a request with the two required slots, see the pending card, cancel it. At 3 pending, the form refuses. Visitors (log out, or `?` another profile) see no pending cards.
- [ ] **Step 7: Commit** `feat(requests): request form and pending cards`.

### Task 9: Dashboard Requests section and review screen

**Files:**

- Modify: `src/routes/(admin)/dashboard/sections.ts` (+ `sections.test.ts`): `{ id: "requests", path: "/dashboard/requests", label: "dashboard.section.requests", icon: "inbox", permission: "requests.handle" }` right after `skins`
- Create: `src/routes/(admin)/dashboard/requests/+page.server.ts`, `+layout.svelte`, `+page.svelte`, `[id]/+page.svelte`, `review.ts`, `review.test.ts`
- Modify: `src/routes/(admin)/dashboard/+page.server.ts` / `+page.svelte` (pending count next to the setup-link requests, linking to the section)
- Modify: dict `dashboard.ts` en/pt

**Interfaces:**

- Consumes: `skinRequests.pending`, the approve/decline routes, `readOsk`, `uploadOsk`, `OskDropzone`, `hashImage`, `normalizeSkinName`, `previewOrder`.
- Produces (`review.ts`):
  - `fieldChoice(player: string | undefined, file: string | null | undefined): { kind: "same"; value: string } | { kind: "choose"; player: string; file: string; picked: "file" }`. Returns "same" when the values are equal after trimming, or when only one exists.
  - `duplicateOf(names: (string | null | undefined)[], skins: { _id: string; name: string }[]): { _id: string; name: string } | null`, compared with `normalizeSkinName`.
  - `declineReasonFor(match: { name: string } | null, t: Translate): string`: the pre-filled reason, or `""`.

- [ ] **Step 1: Failing tests:** `sections.test.ts`: a moderator sees `requests` after `skins`, and a player sees none. `review.test.ts`: `fieldChoice("Rafis", "rafis ")` → choose with both. `fieldChoice("A", "A ")` → same. `fieldChoice("A", null)` → same "A". `duplicateOf(["Blue  Sky"], [{ name: "blue sky" }])` → match. `duplicateOf([null, "x"], [])` → null. `declineReasonFor({ name: "X" }, english)` contains "X".
- [ ] **Step 2: Run** `bunx vitest run src/routes/\(admin\)/dashboard/sections.test.ts src/routes/\(admin\)/dashboard/requests` → FAIL.
- [ ] **Step 3: Implement** `review.ts` and the section entry.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: UI.**
  - The list (list pane + editor frame like the other sections) shows requests oldest first: name, requester avatar + username linking to their profile, relative time, first screenshot. Empty state when there are none. The load uses `depends("app:requests")` and `assertPermissionPage(…"requests.handle")`.
  - The review screen shows the requester, the sent date and a "Download from player's link" button (new tab).
  - The duplicate warning (`duplicateOf([request.name, osk?.name], data.skins)`) links to the matching skin.
  - Labelled screenshots, each with a keep toggle (on), plus reordering of the kept ones (reuse `images-field.svelte` if it fits). `OskDropzone` (optimize on) is required for Approve.
  - Name and author use `fieldChoice`, plus a free text box. Tags use `tag-input.svelte`.
  - Approve: `uploadOsk` with the status lines, then `hashImage` on each kept image, then POST approve, then toast, invalidate `app:requests` + `app:skins`, and open the next request.
  - Decline: confirm dialog with a reason textarea (max 300, pre-filled by `declineReasonFor`) → POST decline → same refresh.
  - A 404 from either shows a toast and reloads the list.
- [ ] **Step 6: Verify in the browser** as the dev Owner: approve one request (the skin shows on `/skins` with the kept images and on the requester's profile), decline one with a reason. Check a moderator's view by temporarily giving a test account the role, or rely on the Convex tests and say so.
- [ ] **Step 7: Commit** `feat(dashboard): Requests section and review screen`.

### Task 10: Inbox bell

**Files:**

- Modify: `src/routes/+layout.server.ts` (signed in with `player_id` → `inbox: await queryAsServer(api.inbox.mine, …)`, `depends("app:inbox")`, else `inbox: null`)
- Create: `src/lib/components/inbox-bell.svelte`, `src/lib/components/inbox-message.ts` (+ `.test.ts`)
- Modify: `src/routes/(public)/components/navbar.svelte` (next to the avatar), `src/routes/(admin)/dashboard/shell/rail.svelte` (account area)
- Modify: dict `common.ts` en/pt

**Interfaces:**

- Produces: `messageText(m: Doc<"inbox">, t: Translate): { title: string; body?: string; href?: string }`. Approved → title "Approved: <skin>", href `/skins/<skin_id>`. Declined → title "Declined: <skin>", body = the reason.

- [ ] **Step 1: Failing test** for `messageText`, both kinds, with and without a reason.
- [ ] **Step 2: Run** `bunx vitest run src/lib/components/inbox-message.test.ts` → FAIL.
- [ ] **Step 3: Implement**, then the bell: `@brskins/ui/popover`, an unread dot when `unread > 0`, messages newest first with `relative-time`. Opening it → PATCH `/api/me/inbox` → invalidate `app:inbox`. Each message has a delete button. Empty state "No messages yet". On phones it opens as a sheet if the popover doesn't fit.
- [ ] **Step 4: Run** → PASS. Then check in the browser: approve or decline a request from Task 9 and see the dot and the message, open it and the dot clears, delete it.
- [ ] **Step 5: Commit** `feat(inbox): bell in the navbar and rail`.

### Task 11: Wrap-up

- [ ] **Step 1:** `bun run test`, `bun lint`, `bun check` are all clean.
- [ ] **Step 2:** In `docs/superpowers/specs/2026-12-13-roles-design.md`, replace the "Skin requests from players (no such flow exists yet)" line with a pointer to the skin requests spec. Add a line about skin requests and the inbox to `CLAUDE.md`'s Architecture.
- [ ] **Step 3:** Commit `docs: skin requests in roles spec and CLAUDE.md`.
- [ ] **Step 4:** Ask the user, then open PR 2 with `create-pull-request`. Before merging: `bunx convex deploy` for the schema and the cron. Update the "Skins request system" roadmap card (`roadmapCli:edit`/`move`, plain-language note) once it's live.
