# Several Download Sources per Skin + Kurumiw Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A skin holds an ordered list of download sources (split Download button when there are several), then Kurumiw's 31 live skins are imported with our Drive copy first and their own link second.

**Architecture:** `skins.download_url` / `download_size` become `skins.sources: {url, size?}[]`, migrated in two deploys (both fields optional → migrate → `sources` required). One shared module (`convex/lib/sources.ts`) owns the type, the legacy fallback, size carry-over and host names; Convex, API routes, the skin page and the editor all read through it. The import is a Bun script under `scripts/` that reuses `src/lib/server/drive.ts` through a small SvelteKit-alias shim and writes through one internal Convex mutation.

**Tech Stack:** SvelteKit (Svelte 5 runes), Convex, valibot, Bun, Vitest (server + Playwright client projects), `@brskins/ui` (button-group, dropdown-menu primitives, sortable), UploadThing `UTApi`, Google Drive REST.

**Spec:** `docs/superpowers/specs/2026-12-17-skin-download-sources-design.md`

## Global Constraints

- Field name is `sources` (not `downloads`): `downloadsOf` / `withDownloads` already mean counts.
- First source is the main download. 1 to 10 sources per skin (`MAX_SOURCES = 10`).
- `size` only for Drive files, looked up on first page visit; cleared when that entry's url changes; never sent by the client.
- Every stored url goes through `directDriveLink` on write.
- Source names come from the host, never stored: "Google Drive" (`drive.google.com`, `drive.usercontent.google.com`), "MediaFire" (`mediafire.com` and subdomains), "Discord" (`cdn.discordapp.com`), else the hostname without `www.`.
- One source → the button exactly as today. Several → split button; chevron opens a menu.
- Drive sources download in place; other hosts open in a new tab. Any download counts once (`/api/skins/[id]/download`).
- Skin requests keep one `download_url`; approval makes a skin with one source.
- Only files on our Drive are trashed (`trashDriveFile` already enforces `skins` folder + `keep`).
- Prod commands (`bunx convex deploy`, `--prod` runs, the import's real run) only after the user's yes, each time.
- Commits: `type(scope): summary`; no Co-Authored-By line; never `--no-verify`. Lean tests: only meaningful ones.

## Review Focus

1. A skin saved before the migration ran (only `download_url`) still shows its Download button and size, everywhere it is read → `sourcesOf` fallback, tested in Task 1.
2. Reordering two sources keeps each one's size; editing one url clears only that one's size → `mergeSources` test in Task 1.
3. Removing a source that is our Drive file trashes it, but a url still used by another skin (or still in this skin) is kept → PATCH route test in Task 3.
4. A blank row left in the editor doesn't block or break saving; an invalid non-empty row does block → `draftError` / `skinBody` tests in Task 5.
5. Import rerun after a halfway failure doesn't create duplicates → `importSkins.createOne` test in Task 7.

---

### Task 1: Shared sources module

**Files:**

- Create: `convex/lib/sources.ts`
- Test: `convex/lib/sources.test.ts`

**Interfaces:**

- Produces:
  - `type Source = { url: string; size?: number }`
  - `sourceValidator = v.object({ url: v.string(), size: v.optional(v.number()) })`
  - `sourceInput = v.object({ url: v.string() })` (what writes accept)
  - `MAX_SOURCES = 10`
  - `sourcesOf(skin: { sources?: Source[]; download_url?: string; download_size?: number }): Source[]` — `sources` when present, else `[{ url: download_url, size: download_size }]` (size key omitted when undefined), else `[]`.
  - `mergeSources(next: { url: string }[], current: Source[]): Source[]` — each url through `directDriveLink`, `size` carried from the `current` entry with the same (normalized) url, else no size.
  - `sourceName(url: string): string` — per Global Constraints; unparsable url → the url itself.

- [ ] **Step 1: Write the failing tests** (`convex/lib/sources.test.ts`)
  - `sourcesOf` returns `sources` as-is; legacy `{download_url: "https://a", download_size: 5}` → `[{url:"https://a", size:5}]`; legacy without size → `[{url:"https://a"}]` (`toEqual`, no `size` key).
  - `mergeSources([{url:B},{url:A}], [{url:A,size:1},{url:B,size:2}])` → `[{url:B,size:2},{url:A,size:1}]`; changed url drops size; `https://drive.google.com/file/d/X/view` becomes `https://drive.google.com/uc?export=download&id=X` and keeps the size stored under that direct form.
  - `sourceName`: `https://drive.google.com/uc?export=download&id=1` → "Google Drive"; `https://www.mediafire.com/file/x/y.osk/file` → "MediaFire"; `https://download1234.mediafire.com/...` → "MediaFire"; `https://cdn.discordapp.com/a.osk` → "Discord"; `https://www.example.org/x` → "example.org".
- [ ] **Step 2:** `bunx vitest run convex/lib/sources.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `convex/lib/sources.ts` (imports `directDriveLink` from `./links`).
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** `git commit -m "feat(skins): shared download sources module" -- convex/lib/sources.ts convex/lib/sources.test.ts`

### Task 2: Schema, Convex functions and migration (deploy 1 shape)

**Files:**

- Modify: `convex/schema.ts` (skins), `convex/validators.ts` (`skinFields`), `convex/lib/insertSkin.ts`, `convex/skins.ts` (`downloadLinks`, `upsert`, `setDownloadSize` → `setSourceSizes`), `convex/deleted.ts` (`purge`), `convex/skinRequests.ts` (`approve`), `convex/migrations.ts`
- Test: `convex/skins.test.ts`, `convex/deleted.test.ts`, `convex/skinRequests.test.ts` (+ fixture updates in `convex/players.test.ts`, `inbox.test.ts`, `visibility.test.ts`)

**Interfaces:**

- Consumes: Task 1.
- Produces:
  - schema: `sources: v.optional(v.array(sourceValidator))`, `download_url: v.optional(v.string())`, `download_size` kept optional (both marked legacy in their doc comments).
  - `skinFields.sources: v.array(sourceInput)` replaces `download_url`.
  - `insertSkin(db, fields)` stores `sources: mergeSources(fields.sources, [])`; fails `400 "errors.skin.bad_sources"` when 0 or > `MAX_SOURCES`.
  - `skins.upsert`: same count check; on update `sources: mergeSources(rest.sources, sourcesOf(current))` and `download_url` / `download_size` set to `undefined`.
  - `skins.downloadLinks` → `string[]` of every url of every skin (`flatMap(sourcesOf)`), deleted included.
  - `skins.setSourceSizes` (serverMutation) args `{ id, sizes: v.array(v.object({ url, size })) }`: for a live skin, sets `size` on each entry whose url matches; if the skin is still legacy, writes `sources` from `sourcesOf` first.
  - `deleted.purge` returns `{ images, download_urls: string[] }` (`[]` for players/devices).
  - `skinRequests.approve` args take `sources` (via `skinFields`).
  - `migrations.skinSources` internalMutation `{ dry: boolean }` → `{ dry, changed, names }`: every skin without `sources` gets `sources: sourcesOf(skin)` and the two legacy fields unset; `updated_at` untouched.

- [ ] **Step 1: Write the failing tests**
  - `skins.test.ts`: upsert create with two sources stores both, Drive one made direct; update that swaps them keeps sizes; update with `[]` → 400 `errors.skin.bad_sources`; 11 sources → 400; `downloadLinks` includes every url, deleted skin too; `setSourceSizes` on a legacy skin writes `sources` with the size.
  - `migrations` (in `skins.test.ts`): legacy skin → `sources` filled, `download_url` gone, `updated_at` unchanged; dry run changes nothing.
  - `deleted.test.ts`: purge of a two-source skin returns both urls in `download_urls`.
- [ ] **Step 2:** `bunx vitest run convex/` → the new tests FAIL.
- [ ] **Step 3:** Implement the listed changes; add `errors.skin.bad_sources` to `src/lib/i18n/dict/en/errors.ts` ("A skin needs 1 to 10 download links.") and `pt/errors.ts` ("Uma skin precisa de 1 a 10 links de download."). Update existing fixtures from `download_url: X` to `sources: [{ url: X }]`.
- [ ] **Step 4:** `bunx vitest run convex/` → PASS; `bun check` shows errors only in `src/` files Task 3–5 fix.
- [ ] **Step 5:** Commit `feat(skins): store several download sources per skin`.

### Task 3: API routes and the skin page load

**Files:**

- Modify: `src/lib/server/schemas.ts`, `src/routes/api/skins/+server.ts`, `src/routes/api/skins/[id]/+server.ts`, `src/routes/api/skin-requests/[id]/approve/+server.ts`, `src/routes/api/deleted/[table]/[id]/+server.ts`, `src/routes/(public)/skins/[skinId]/+page.server.ts`, and any `src/` reader of `download_url` on a skin found by `bun check`
- Test: `src/routes/api/skins/[id]/server.test.ts` (create if missing, following `src/routes/api/deleted/[table]/[id]/server.test.ts`), the existing `deleted` and `skin-requests` server tests

**Interfaces:**

- Consumes: Tasks 1–2.
- Produces:
  - `schemas.ts`: `skinSources = v.pipe(v.array(v.object({ url: httpUrl })), v.minLength(1), v.maxLength(MAX_SOURCES))`.
  - POST `/api/skins` and PATCH `/api/skins/[id]` bodies: `sources: skinSources` instead of `download_url`.
  - PATCH trashes each url in `sourcesOf(before)` that is not in the saved list, with `keep = await skinLinks()` (read after the mutation).
  - Approve route keeps body `download_url`, calls Convex with `sources: [{ url: body.download_url }]`.
  - Deleted route trashes each of `download_urls`.
  - Skin page `load` returns `skin.sources: { url: string; size?: number; name: string; inPlace: boolean }[]` (url = `directDownloadUrl(url) ?? url`, `inPlace` = direct link existed, `name` = `sourceName(original url)`), and drops `downloadInPlace`. Missing Drive sizes: `driveFileSize` for each in parallel, then one `setSourceSizes` call (errors logged, page never fails).

- [ ] **Step 1: Write the failing tests**
  - PATCH: before `[A(our drive), B]`, body `[{url: B}]` → `trashDriveFile` called with A and the links list; body unchanged → not called.
  - Approve: Convex called with `sources: [{ url }]`.
  - Deleted: both urls trashed.
- [ ] **Step 2:** `bunx vitest run src/routes/api` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `bunx vitest run src/routes/api` → PASS.
- [ ] **Step 5:** Commit `feat(skins): API and skin page read download sources`.

### Task 4: Split Download button

**Files:**

- Create: `src/routes/(public)/skins/[skinId]/download-button.svelte`
- Modify: `src/routes/(public)/skins/[skinId]/+page.svelte` (the `downloadButton` snippet renders it, keeping the drop animation and `handleDownload`), `src/lib/i18n/dict/en/public.ts`, `src/lib/i18n/dict/pt/public.ts`
- Test: `src/routes/(public)/skins/[skinId]/download-button.svelte.test.ts`

**Interfaces:**

- Consumes: Task 3's `skin.sources` item shape.
- Produces: `<DownloadButton sources onDownload class />` where `onDownload: () => void` fires for any source.

Layout: one source → today's `Button` (icon, `public.skin.download`, "· size" for Drive). Several → `ButtonGroup` from `@brskins/ui/primitives/button-group`: the same main button for `sources[0]`, plus an icon button (`chevron-down`, `aria-label` = `public.skin.more_sources`) that opens `DropdownMenu` from `@brskins/ui/primitives/dropdown-menu`. Each menu item is a link: source name, size (tabular, muted) for entries with one, and a muted `public.skin.main_source` tag on the first. `target="_blank"` unless `inPlace`. Styling to the Design System tokens only.

New keys: `public.skin.more_sources` en "Other download sources" / pt "Outras fontes de download"; `public.skin.main_source` en "Main" / pt "Principal" (each with a `note` in en, as the dict does).

- [ ] **Step 1: Write the failing tests**
  - One source: one link with name "Download"-key text, no button named `public.skin.more_sources`.
  - Three sources: the chevron button exists; after clicking it, three menu items with "Google Drive", "MediaFire", "example.org"; clicking an item calls `onDownload`.
- [ ] **Step 2:** `bunx vitest run "src/routes/(public)/skins"` → FAIL.
- [ ] **Step 3:** Implement and wire into `+page.svelte` (page and image viewer both use the snippet).
- [ ] **Step 4:** Same command → PASS. Then browser check in the running dev server (user's own `bun run dev`; dev acts as Owner): a skin with one source looks as before; add a second source in the dashboard (after Task 5) and screenshot the open menu at desktop and 375px.
- [ ] **Step 5:** Commit `feat(skins): split Download button for several sources`.

### Task 5: Dashboard editor and creator dialog

**Files:**

- Create: `src/routes/(admin)/dashboard/skins/[id]/sources-field.svelte`
- Modify: `src/routes/(admin)/dashboard/skins/[id]/skin-fields.ts`, `skin-draft.svelte.ts`, `skin-form.svelte`, `src/routes/(admin)/dashboard/dialogs/skin-creator-dialog.svelte`, dashboard dict files (en + pt)
- Test: `src/routes/(admin)/dashboard/skins/[id]/skin-fields.test.ts`

**Interfaces:**

- Consumes: POST/PATCH body `sources: { url }[]` (Task 3); `sortable`, `moveItem`, `SORTABLE_GHOST_CLASS` from `@brskins/ui/sortable`.
- Produces:
  - `SkinDraft.skin.sources: string[]` (urls, in order) replaces `download_url`; `snapshotFromSkin` maps `sourcesOf`-shaped `s.sources` to urls.
  - `draftError`: name empty → `needs_name`; after dropping blank rows, no url and no `.osk` → `needs_link`; any non-blank invalid url → `dashboard.skins.invalid_url`.
  - `skinBody(...).sources`: non-blank trimmed urls as `{ url }`.
  - `uploadPendingOsk` puts the uploaded link first: `draft.skin.sources = [link, ...draft.skin.sources]`.
  - `<SourcesField bind:sources />`: one input row per url with drag handle (sortable) and remove button (hidden when one row), an "Add link" button (`dashboard.skins.add_source`, disabled at `MAX_SOURCES`), the first row labelled `dashboard.skins.main_source`. The `.osk` dropzone stays below it; its note becomes `dashboard.skins.osk_first_note` ("The uploaded .osk becomes the main link." / "O .osk enviado vira o link principal.").
  - Creator dialog keeps one link field and sends `sources: [{ url }]`; more links are added in the editor that opens after create.

- [ ] **Step 1: Write the failing tests** (`skin-fields.test.ts`, updating existing cases)
  - `draftError` with `sources: ["", "https://a"]` → `null`; `["nope"]` → invalid-url message; `[""]` with no osk → needs-link; `[""]` with an osk → `null`.
  - `skinBody` with `[" https://a ", "", "https://b"]` → `sources: [{url:"https://a"},{url:"https://b"}]`.
  - `draftChanged` is true after reordering two sources.
- [ ] **Step 2:** `bunx vitest run "src/routes/(admin)/dashboard/skins"` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → PASS; `bun check` and `bun lint` clean. Browser check on `/dashboard/skins/<id>`: add, reorder, remove a link, save, reload, the order holds and the skin page shows the split button.
- [ ] **Step 5:** Commit `feat(dashboard): edit several download links on a skin`.

### Task 6: Ship deploy 1, migrate, tighten the schema

**Files:**

- Modify: `convex/schema.ts`, `convex/lib/sources.ts` (`sourcesOf` keeps only `sources`), `convex/migrations.ts` (delete `skinSources` after prod run), tests touching legacy fallback

- [ ] **Step 1:** Run `bun run test` once; all pass.
- [ ] **Step 2:** On dev: `bunx convex run migrations:skinSources '{"dry": true}'`, then `'{"dry": false}'`; check the dev skin pages.
- [ ] **Step 3:** Tell the user deploy 1 is ready. Ask, then open the PR with the `create-pull-request` skill (unslop the text first). With the user's yes for each, in this order: (a) `bunx convex deploy` right before merging, so the gap where old-app writes fail is about a minute (reads keep working either way); (b) merge, and wait until Vercel shows the new build live; (c) only then `bunx convex run migrations:skinSources '{"dry": true}' --prod`, show the count, then `'{"dry": false}' --prod`. Running the migration while the old build is live would leave every Download button without a link.
- [ ] **Step 4:** Make `sources: v.array(sourceValidator)` required, drop `download_url` / `download_size` from `skins`, drop the legacy branch of `sourcesOf` and its test, delete `migrations.skinSources`. `bun check` + `bunx vitest run convex/` → PASS.
- [ ] **Step 5:** Commit `refactor(skins): sources required, legacy link fields dropped`; with the user's yes, `bunx convex deploy` again (on main, per bugfixes-on-main, or in the same PR if not merged yet).

### Task 7: Kurumiw import

**Files:**

- Create: `convex/importSkins.ts`, `scripts/kit-shim.ts`, `scripts/import-kurumiw.ts`
- Test: `convex/importSkins.test.ts`

**Interfaces:**

- Consumes: `insertSkin`, `appendPlayerSkin` (puts the new skin last, so inserting in list order gives list order), `findByOsuId`, `createDrive` / `directDownloadUrl` from `src/lib/server/drive.ts`, `UTApi.uploadFilesFromUrl`.
- Produces:
  - `importSkins.createOne` internalMutation args `{ osu_id: number, ...skinFields }` → `{ id, created: boolean }`. A live skin with the same name whose sources include this call's last source url → `{ id, created: false }` and nothing written. A live skin with the same name otherwise → throws `"name taken: <name>"`. Else `insertSkin` + `appendPlayerSkin`, `{ created: true }`. Unknown player → throws.
  - `scripts/kit-shim.ts`: a `Bun.plugin` preload resolving `$env/dynamic/private` → `export const env = process.env`, `$app/server` → `getRequestEvent()` that throws (so `tRequest` falls back to English), `$lib/*` → `src/lib/*`, `$convex/*` → `convex/*`.
  - `scripts/import-kurumiw.ts`, usage `bun --preload ./scripts/kit-shim.ts scripts/import-kurumiw.ts [--prod] [--run]`. No `--run` = dry run.

Script behaviour:

1. Fetch `https://raw.githubusercontent.com/Kurumiww/w/main/skins.md`; parse `# [name](link)` + next `![](image)`. Skip any entry whose download host is `cdn.discordapp.com` (vaxei nova, tekkito, Boop); drop a `cdn.discordapp.com` screenshot (w). Expect 31 entries, else stop.
2. Author: a fixed map in the script from entry name to author, defaulting to "Kurumiw"; names that clearly name another skinner get "Kurumiw, <Skinner>" (e.g. vaxei nomod → "Kurumiw, Vaxei", tsukasa hyeok → "Kurumiw, Tsukasa", rafisss / Kurumi rafis / pink rafis kurumiw → "Kurumiw, Rafis", Delis → "Kurumiw, Delis", CharleLee → "Kurumiw, CharleLee", Andros Varvalian → "Kurumiw, Andros"). The dry run prints all of them for the user to correct.
3. Fetch the .osk: Drive → `directDownloadUrl(link)`; MediaFire → GET the page, take the first `href="https://download…mediafire.com/…"`. Check the first 4 bytes are `PK\x03\x04`; otherwise mark the entry failed.
4. Dry run prints a table: name, author, source 1 "(our Drive)", source 2, screenshot host, size, ok/failed, and "name taken" when a live skin on the target deployment already has that name without the original url (that entry would stop the real run). Stops.
5. `--run`, per entry in list order: `drive.startUpload({ fileName: "<name>.osk", size, skinName: name, origin: "http://localhost" })`, PUT the bytes to the returned url, `drive.publish(id)` → source 1; `UTApi.uploadFilesFromUrl(image)` → preview url; `bunx convex run importSkins:createOne '<json>' [--prod]` with `sources: [{url: drive}, {url: original}]`, `preview_images: [preview]` (or `[]`). On rerun, before uploading, call `skins:list` and skip entries whose name already has the original url among its sources (no second Drive upload). Print a summary of created / skipped / failed.
6. Env: Drive + UploadThing values from the environment (`bun --env-file=<file>`); for prod the user supplies the env file.

- [ ] **Step 1: Write the failing tests** (`convex/importSkins.test.ts`): creates the skin and puts it last on the player's list; a second call with the same name + last url returns `created: false` and adds nothing; same name with another url throws; unknown osu_id throws.
- [ ] **Step 2:** `bunx vitest run convex/importSkins.test.ts` → FAIL.
- [ ] **Step 3:** Implement the mutation, the shim and the script.
- [ ] **Step 4:** Tests PASS. Dry run against dev (`bun --preload ./scripts/kit-shim.ts scripts/import-kurumiw.ts`), show the table to the user, apply author corrections.
- [ ] **Step 5:** Commit `feat(scripts): Kurumiw skins import`. Then, after Task 6's prod deploy and with the user's yes: `bunx convex deploy`, dry run `--prod`, real run `--prod --run`, then `bun scripts/backfill-preview-hashes.ts --prod` for the image placeholders. Check Kurumiw's page on prod shows 31 skins in order and two-source buttons.

### Task 8: Roadmap and wrap-up

- [ ] **Step 1:** `bunx convex run roadmapCli:list --prod`, then `roadmapCli:edit` the "Several download sources per skin" card with a plain note (what shipped, PR link) and `roadmapCli:move` it to Shipped (user's yes for prod writes).
- [ ] **Step 2:** Tell the user which import entries failed, if any. Delete `convex/importSkins.ts` and the script if the user agrees, or keep them under `scripts/`.
