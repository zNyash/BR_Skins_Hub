# Skin page redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The skin page shows its main image whole beside a details panel, a one-row gallery with a "+N" tile, name chips for "Used by", and "More from these players"; skin cards hide a 0 download count.

**Architecture:** The ranking and the image ratio are plain functions with tests (`skin-page.ts`, `$lib/thumbhash.ts`). `+page.server.ts` adds the cached `skins.listWithPlayers` and the download counts to compute "More from" (no new Convex query). The page is recomposed from the existing pieces: `ScreenshotGrid` learns to skip the main image and fold extra tiles into "+N", `FacePile` becomes `UsedByChips`, and `SkinCard` is reused as-is apart from the 0 count.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind v4, Vitest (server project for `.test.ts`, browser project for `.svelte.test.ts`), thumbhash.

**Spec:** `docs/superpowers/specs/2026-12-25-skin-page-redesign-design.md`

## Global Constraints

- Svelte 5 runes only. Spacing on the 4px grid (no `*-0.5` steps added). Nested surfaces sit one layer above their parent (panel `bg-layer-1`, chips in it `bg-layer-2`).
- New copy goes through the dictionary: an `en` entry with `text` and `note` in `src/lib/i18n/dict/en/public.ts` and its `pt` line in `src/lib/i18n/dict/pt/public.ts`.
- Work on `main` in the main checkout; commit per task, `type(scope): summary` plus `- bullet` lines, no Co-Authored-By line, never `--no-verify`. Don't push.
- Every test must assert (`expect.requireAssertions`). Lean tests only.
- Leave the untracked `.impeccable/`, `gap-questions.md`, `periwinkle-theme.json` alone.

## Review Focus

- A skin with 0 images: no image box, no gallery; the panel fills the width. (Task 5 browser check.)
- A skin with exactly 2 images: one tile filling the gallery row, no "+N". (Task 3 test.)
- The viewer closed on an image whose tile is folded into "+N": focus lands on the visible "+N" tile, not on a hidden element. (Task 3 test.)
- A player who hid this skin from their page doesn't pull their other skins into "More from". (Task 1 test.)
- Phone width: panel under the image, Download full-width, gallery 2 columns. (Task 5 browser check at 375 px.)

Before Task 1, the spec and this plan are committed together with a note at the top of `docs/superpowers/specs/2026-12-17-skin-page-layout-design.md` ("Banner and face pile replaced by 2026-12-25-skin-page-redesign-design.md."): `docs(skins): skin page redesign spec and plan`.

---

### Task 1: "More from these players" data

**Files:**

- Modify: `src/routes/(public)/skins/[skinId]/skin-page.ts`
- Modify: `src/routes/(public)/skins/[skinId]/+page.server.ts`
- Test: `src/routes/(public)/skins/[skinId]/skin-page.test.ts`

**Interfaces:**

- Produces: `moreFromPlayers<S extends RankedSkin>(skinId: string, skins: S[], limit?: number): S[]` where
  `type RankedSkin = { _id: string; name: string; download_count: number; players: { _id: string; hidden: boolean }[] }`; `limit` defaults to `MORE_FROM = 6` (exported).
- Produces: the page's `data.moreFrom: (Skin & { players: { osu_id: number; name: string }[] })[]`.

- [ ] **Step 1: Write the failing tests** in `skin-page.test.ts`, `describe("moreFromPlayers")`:
  - `"ranks by shared players, then downloads, then name"`: this skin `s0` used by `p1, p2`; `s2` by `p1, p2` (0 downloads); `s1` "C", `s3` "A" and `s4` "B" each by one of them with 5 downloads; `s5` "A" by `p1` with 1 download → ids `["s2", "s3", "s4", "s1", "s5"]`.
  - `"leaves out this skin, skins nobody shares and hidden relations"`: `p1` uses `s0` with `hidden: true` and `s1` → `[]`; `p2` uses `s0` and hides `s2` → `s2` not in the result.
  - `"stops at 6"`: 8 skins sharing `p1` → length `6`.
  - `"is empty when the skin isn't in the list"` (a skin added after the cache): `moreFromPlayers("missing", skins)` → `[]`.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/skins/[skinId]/skin-page.test.ts"` — expect FAIL (`moreFromPlayers` not exported).
- [ ] **Step 3: Implement `moreFromPlayers`** in `skin-page.ts`: the visible player ids of `skinId`'s entry (relations with `hidden: false`), then for every other skin the count of its visible players in that set; keep count > 0; sort by count desc, `download_count` desc, `name.localeCompare`; slice to `limit`.
- [ ] **Step 4: Run the same command** — expect PASS.
- [ ] **Step 5: Wire the load.** In `+page.server.ts`, add `cachedQuery(api.skins.listWithPlayers, {})` and `downloadCounts()` (from `$lib/server/counts`) to a `Promise.all` after the skin is found. Map every skin through `withDownloads(skin, downloads)`, call `moreFromPlayers(found._id, mapped)`, and return `moreFrom` with each card's `players` reduced to the visible ones as `{ osu_id, name }` (same shape `/skins` passes to `SkinCard`).
- [ ] **Step 6: Run** `bun check` — expect 0 errors.
- [ ] **Step 7: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/skin-page.ts" "src/routes/(public)/skins/[skinId]/skin-page.test.ts" "src/routes/(public)/skins/[skinId]/+page.server.ts"
git commit -m "feat(skins): rank the skins a skin's players also use" -m "- moreFromPlayers: most shared players, then downloads, then name; hidden relations left out" -m "- The skin page load returns up to 6 of them"
```

### Task 2: Skin cards hide a 0 download count (audit item 13)

**Files:**

- Modify: `src/lib/components/skin/skin-card.svelte` (the `ml-auto` downloads span, lines ~82–86)
- Test: `src/lib/components/skin/skin-card.svelte.test.ts` (create)

**Interfaces:** none.

- [ ] **Step 1: Write the failing test** `"shows no download count at 0"`: render `SkinCard` with a minimal skin (`_id`, `name: "Skin"`, `preview_images: []`, `sources: []`, `download_count: 0`) → `page.getByText("0", { exact: true })` has 0 elements; with `download_count: 3` → `page.getByText("3", { exact: true })` is in the document. Set up the dictionary as in `face-pile.svelte.test.ts`.
- [ ] **Step 2: Run** `bunx vitest run src/lib/components/skin/skin-card.svelte.test.ts` — expect FAIL on the 0 case.
- [ ] **Step 3: Wrap the downloads span** in `{#if skin.download_count > 0}`.
- [ ] **Step 4: Run the same command** — expect PASS.
- [ ] **Step 5: Commit** `fix(skins): cards hide a download count of 0` with the bullet `- A list of zeros read as nobody using the site`.

### Task 3: Gallery row with a "+N" tile

**Files:**

- Modify: `src/routes/(public)/skins/[skinId]/screenshot-grid.svelte`
- Modify: `src/routes/(public)/skins/[skinId]/skin-page.ts` (helper)
- Test: `src/routes/(public)/skins/[skinId]/screenshot-grid.svelte.test.ts`, `skin-page.test.ts`

**Interfaces:**

- Produces: `galleryFold(tiles: number, columns: number): { columns: number; more: number }` — `columns = min(tiles, columns)`; `more = tiles > columns ? tiles - columns + 1 : 0` (the "+N" tile counts itself).
- Produces: `ScreenshotGrid` props `{ images: string[]; hashes?: string[]; main: number | null; onopen: (index: number, tile: HTMLElement) => void }`; `onopen` gets the index into `images`. Exported `tile(index: number): HTMLElement | undefined` returns that image's tile when it is visible, else the visible "+N" tile, else `undefined` (the main image has no tile).
- Column caps: 2 below `sm`, 3 from `sm`, 4 from `lg`.

- [ ] **Step 1: Write the failing tests.**
  - `skin-page.test.ts` `galleryFold`: `(3, 4)` → `{ columns: 3, more: 0 }`; `(4, 4)` → `{ columns: 4, more: 0 }`; `(8, 4)` → `{ columns: 4, more: 5 }`; `(1, 2)` → `{ columns: 1, more: 0 }`.
  - `screenshot-grid.svelte.test.ts` (replace the current three; images `gif(1..6)`, `main: 0`, the test viewport is ≥ `lg` by default — assert `window.innerWidth >= 1024` first):
    - `"leaves the main image out"`: 4 images → 3 tiles; clicking "View preview 2 full size" calls `onopen(1, …)`.
    - `"folds the rest into +N"`: 6 images → 4 visible tiles, the last one's name includes "+2"; clicking it calls `onopen(4, …)`.
    - `"hands back the +N tile for a folded image"`: 6 images → `component.tile(5)` is the "+2" tile; `component.tile(1)` is the first tile; `component.tile(0)` is `undefined`.
    - `"shows no row for one image"`: `images: [gif(1)]` → 0 buttons.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/skins/[skinId]"` — expect FAIL.
- [ ] **Step 3: Implement.** `galleryFold` in `skin-page.ts`. In the grid: tiles are `images` minus `main`, each keeping its image index. Compute `galleryFold` for 2, 3 and 4 and pass the column counts as CSS variables (`--c2`, `--c3`, `--c4`) to `grid-cols-[repeat(var(--c2),minmax(0,1fr))] sm:… lg:…`. A tile past a breakpoint's columns gets that breakpoint's hide class (`max-sm:hidden`, `sm:max-lg:hidden`, `lg:hidden`); the last visible tile at each breakpoint with `more > 0` shows a `bg-crust/70` overlay with `+{more}` (one overlay span per breakpoint, shown only at its own) and adds it to its `aria-label` ("View preview {n} full size, +{more}"). `tile()` checks `el.checkVisibility()`; otherwise it returns the first tile whose overlay is visible.
- [ ] **Step 4: Run the same command** — expect PASS.
- [ ] **Step 5: Commit** `feat(skins): the gallery skips the main image and folds the rest into +N`.

### Task 4: "Used by" chips and solid author chips

**Files:**

- Rename: `face-pile.svelte` → `used-by-chips.svelte`, `face-pile.svelte.test.ts` → `used-by-chips.svelte.test.ts` (same folder, `git mv`)
- Modify: `src/routes/(public)/skins/[skinId]/author-chips.svelte`

**Interfaces:**

- Produces: `UsedByChips` with the same props as `FacePile` (`{ players: Player[] }`), keyed on the skin by the page.

- [ ] **Step 1: Update the test**: the "+N" button's accessible name stays "Show 8 more players" and its visible text is `+8`; each link's accessible name is the player's name and the name is visible text (`page.getByText("Player 1", { exact: true })` is in the document). Keep the 12 / 20 / 12 and "no +N at 12" cases.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/skins/[skinId]/used-by-chips.svelte.test.ts"` — expect FAIL on the visible name.
- [ ] **Step 3: Restyle** each face as a chip: `inline-flex h-6 items-center gap-1 rounded-full bg-layer-2 pr-2 pl-0.5 font-medium text-text hover:bg-layer-3` (note `pl-0.5` is the existing author-chip value; keep it so both chips match), a 20 px round `Avatar` (`size="xs" round class="size-5 text-[9px]"`) and the name; drop `title` and `aria-label`. The "+N" becomes a chip of the same height (`bg-layer-2 px-2`). Keep the pop-in animation and `faces()`. In `author-chips.svelte`, linked chips switch from `bg-white/10 backdrop-blur-sm hover:bg-white/20` to `bg-layer-2 hover:bg-layer-3`; unlinked from the white inset shadow to `ring-1 ring-border ring-inset`; update its top comment (no longer over an image).
- [ ] **Step 4: Run the same command** — expect PASS. Also `bunx vitest run "src/routes/(public)/skins/[skinId]/author-chips.svelte.test.ts"` — expect PASS.
- [ ] **Step 5: Commit** `feat(skins): Used by shows name chips, like the authors`.

### Task 5: The page layout

**Files:**

- Modify: `src/routes/(public)/skins/[skinId]/+page.svelte`
- Modify: `src/lib/thumbhash.ts` (helper)
- Modify: `src/lib/i18n/dict/en/public.ts`, `src/lib/i18n/dict/pt/public.ts`
- Test: `src/lib/thumbhash.test.ts` (add to it if it exists, else create)

**Interfaces:**

- Consumes: `data.moreFrom` (Task 1), `ScreenshotGrid` with `main` and `tile()` (Task 3), `UsedByChips` (Task 4).
- Produces: `aspectRatio(hash: string | undefined): number` in `$lib/thumbhash.ts` — `thumbHashToApproximateAspectRatio` of the decoded hash, `16 / 9` for none or a broken one.
- New key `public.skin.more_from`: en `"More from these players"` (note: "Heading over the skins that this skin's players also use, on the skin page."), pt `"Mais desses jogadores"`.

- [ ] **Step 1: Write the failing test** `aspectRatio`: `undefined` → `16 / 9`; `"not base64!"` → `16 / 9`; `hashFromRgba(100, 50, <opaque gray pixels>)` → `toBeCloseTo(2, 0)`.
- [ ] **Step 2: Run** `bunx vitest run src/lib/thumbhash.test.ts` — expect FAIL.
- [ ] **Step 3: Implement `aspectRatio`.**
- [ ] **Step 4: Run the same command** — expect PASS.
- [ ] **Step 5: Rebuild the page** to the spec's Layout section:
  - Top block: `lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start gap-4`, one column below `lg`. With no image, the panel spans the row.
  - Main image: a `button` (keeps `bannerButton`, the viewer opener and the failed-optimizer fallback) with `style="aspect-ratio: {aspectRatio(hash)}"`, `max-h-[70vh]`, `bg-layer-1 rounded-lg overflow-hidden`; the `img` is `size-full object-contain` with the placeholder as its background. Remove the fade div and the text over it.
  - Panel `aside` (`bg-layer-1 rounded-lg p-4 flex flex-col gap-4`): title row (`h1` + `ReportMenu` at the right; check `ReportMenu`'s own positioning classes and make it sit in the row instead of absolute), `AuthorChips`, Download (`flex-1`) + copy link, the `dl` with Downloads only when `downloads > 0`, Extras, `UsedByChips` or the no-players line.
  - Gallery: `<ScreenshotGrid main={banner} …>` under the top block, full width.
  - More from: when `data.moreFrom.length > 0`, a `section` with an `h2` (`text-label text-text-muted`, `t("public.skin.more_from")`) and a `grid gap-4 sm:grid-cols-2 lg:grid-cols-3 enter-rows` of `SkinCard`s with `style="--i: {i}"` and `data-enter` from `useEntrance()` (as `src/routes/(public)/skins/+page.svelte` does).
  - Viewer `onclose={(i) => (i === banner ? bannerButton : grid?.tile(i)) ?? bannerButton}`.
  - Add the dictionary entries.
- [ ] **Step 6: Run** `bun check` and `bunx vitest run "src/routes/(public)/skins" src/lib/thumbhash.test.ts src/lib/components/skin` — expect 0 errors, all PASS.
- [ ] **Step 7: Browser check** on `localhost:5173` at 1280 px and 375 px, with:
  - a 5-image skin (gallery 4 tiles at 1280, "+2" folding at 375 into 2 columns),
  - a 4-image skin (3 tiles in thirds),
  - a 1-image skin (no gallery row),
  - a skin with many players (12 chips, "+N", Show less),
  - a skin with no images, if dev has one (`preview_images: []`).
    Check: the image isn't cropped and nothing jumps on load; the panel lines up with the image's top; opening the viewer from a "+N" tile and pressing Escape focuses that tile; "More from" shows cards without a 0 count; no console errors.
- [ ] **Step 8: Commit** `feat(skins): the skin page shows its image whole beside a details panel` with bullets for the panel, the gallery row and More from these players.
- [ ] **Step 9: Mark audit items 12 and 13 done** in `docs/superpowers/notes/2026-12-25-ui-audit.md` (the "(Done 2026-12-25: …)" prefix, as the other items; the notes folder is git-excluded, so nothing to commit).
