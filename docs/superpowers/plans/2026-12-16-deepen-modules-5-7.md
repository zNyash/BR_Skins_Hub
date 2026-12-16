# Deepen modules: parts 5–7

Roadmap card "Architecture refactor: deepen modules", the three parts left after PRs #35–#39. No behavior changes.

## 5 · Pending uploads in one place

- `dashboard/skin-images.ts` gets `uploadPending(items, upload, onProgress)`: uploads the `file` items, swaps them for `url` items in place, frees their blob previews, returns the urls. `Uploader` is the seam (`(files, onProgress) => Promise<string[] | undefined>`).
- `dashboard/uploadthing.ts` gets `createImageUploader()`, the one UploadThing-backed `Uploader` (holds the progress-callback workaround).
- `skin-draft` and `device-draft` call those two instead of copying the upload code. Tests: `uploadPending` with a fake uploader.
- `player-draft.svelte.ts` (glue around `createDraft`) is inlined into `player-form.svelte`.

## 6 · One "may edit this player" check

- `convex/players.ts`: `ownPlayerId(ctx, actorOsuId)` and `assertMayEditPlayer(ctx, actorOsuId, playerId, errorKey)` replace the four `authUsers` lookups.
- `convex-test` tests for `updateSetup` / `updateSkin` / `updateOwnProfile` permissions, through the real handlers.

## 7 · Profile tab model; split derive.ts

- `profile-tabs.ts`: one `profileTabs({ order, content, isOwner, showAll })` → `{ visible, pick(requested) }` replaces `visibleTabs` / `pickTab` / `withSettings` (made private). Tests go through it.
- `dashboard/derive.ts` splits by concept: `chips.ts` (chips + counts), `lists.ts` (list configs + their helpers), `format.ts` (time/area/sync text), `editor-tab.ts` (`EditorTab`, `parseTab`). Tests follow.

Verify: `bun check`, `bun lint`, `bun run test`, then the dashboard skin/device editors and a profile in the browser.
