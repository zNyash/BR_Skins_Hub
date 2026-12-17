# Skin Page Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the skin page's carousel + tall player list with a banner, a screenshot grid and a face pile, so the page has no empty gap.

**Architecture:** The logic (which author parts become chips, how many faces show, which image is the banner) lives in a route-local `skin-page.ts` with tests. Three route-local components render the pieces; `+page.svelte` lays them out and keeps the shared download snippet and the image viewer.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind 4, `@brskins/ui`, vitest (server project for `.ts`, client project for `*.svelte.test.ts`).

**Spec:** `docs/superpowers/specs/2026-12-17-skin-page-layout-design.md`

## Global Constraints

- Work on branch `feat/skin-page-layout` in the main checkout (the user's dev server must see it).
- Spacing in 4px multiples only. Colors from the theme tokens (`bg-layer-*`, `text-text`, `text-text-muted`, `--crust`); white/black alpha only for the chips over the banner image.
- Every new string goes in both `src/lib/i18n/dict/en/public.ts` and `src/lib/i18n/dict/pt/public.ts`, with a `note`.
- Commits: `type(scope): summary`, no Co-Authored-By line. Never `--no-verify`.
- Skin cards elsewhere keep `ImageCarousel`; only `/skins/[skinId]` stops using it.

## Review Focus

1. A very long skin name or many authors: the banner text wraps and stays inside the banner, the buttons drop under it. (Browser check in Task 5.)
2. A skin with no images (`preview_images` empty): no banner image (plain `bg-layer-1`), no grid, nothing throws. Test in Task 1 (`bannerImage`) and Task 4.
3. Back/forward from one skin to another: the face pile is collapsed again and the viewer is closed. Task 5 wraps the pile in `{#key data.skin._id}`; checked in the browser.
4. Closing the viewer after paging to another image: focus lands on that image's tile, not the one first clicked. Test in Task 4 (`tile(i)`).
5. Author text with no separators or only an osu! profile URL: one chip, linked when the player exists. Test in Task 1.

---

### Task 1: Page logic helpers

**Files:**

- Create: `src/routes/(public)/skins/[skinId]/skin-page.ts`
- Test: `src/routes/(public)/skins/[skinId]/skin-page.test.ts`

**Interfaces:**

- Consumes: `AuthorPart` from `$convex/lib/authors` (`{ text: string; osu_id?: number }`; `authorParts` puts separators at odd indices).
- Produces:
  - `authorChips(parts: AuthorPart[]): AuthorPart[]` — the names only, trimmed, separators and empty parts dropped.
  - `FIRST_FACES = 12`
  - `faces<T>(players: T[], expanded: boolean): { shown: T[]; more: number }`
  - `bannerImage(images: string[]): number | null` — index of the banner image; `0` today, `null` when there are none. (The labels card later picks the song selection image here.)

- [ ] **Step 1: Write the failing tests**

```ts
it("keeps the names and drops the separators", () => {
	expect(
		authorChips([
			{ text: "[Garin]", osu_id: 1 },
			{ text: ", " },
			{ text: "Aristia" },
			{ text: " & " },
			{ text: "Various" }
		])
	).toEqual([{ text: "[Garin]", osu_id: 1 }, { text: "Aristia" }, { text: "Various" }]);
});
it("keeps a single name, trimmed", () => {
	expect(authorChips([{ text: " Nyash ", osu_id: 2 }])).toEqual([{ text: "Nyash", osu_id: 2 }]);
});
it("shows 12 faces and counts the rest", () => {
	const p = Array.from({ length: 20 }, (_, i) => i);
	expect(faces(p, false)).toEqual({ shown: p.slice(0, 12), more: 8 });
	expect(faces(p, true)).toEqual({ shown: p, more: 0 });
	expect(faces(p.slice(0, 12), false)).toEqual({ shown: p.slice(0, 12), more: 0 });
});
it("uses the first image as the banner, none without images", () => {
	expect(bannerImage(["a", "b"])).toBe(0);
	expect(bannerImage([])).toBeNull();
});
```

- [ ] **Step 2: Run to see them fail**

Run: `bunx vitest run "src/routes/(public)/skins/[skinId]/skin-page.test.ts"`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement the three functions and the constant in `skin-page.ts`**

`authorChips`: map to `{ ...part, text: part.text.trim() }`, keep those whose text isn't empty and isn't a separator (`/^(,|&|and)$/i` after trimming).

- [ ] **Step 4: Run again**

Same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/skin-page.ts" "src/routes/(public)/skins/[skinId]/skin-page.test.ts"
git commit -m "feat(skins): skin page helpers for author chips, faces and banner image"
```

### Task 2: Author chips

**Files:**

- Create: `src/routes/(public)/skins/[skinId]/author-chips.svelte`
- Test: `src/routes/(public)/skins/[skinId]/author-chips.svelte.test.ts`

**Interfaces:**

- Consumes: `authorChips` (Task 1), `Avatar` from `$comp/avatar.svelte` (`osuId`, `size`, `name`, `class`), `playerPath` from `$lib/paths`.
- Produces: `<AuthorChips parts={AuthorPart[]} />`. Renders nothing when there are no chips.

- [ ] **Step 1: Write the failing test** (copy the dictionary setup from `image-carousel.svelte.test.ts`)

```ts
it("links players and leaves other names as plain chips", async () => {
	render(AuthorChips, {
		parts: [{ text: "Garin", osu_id: 1 }, { text: ", " }, { text: "Various" }]
	});
	await expect
		.element(page.getByRole("link", { name: "Garin" }))
		.toHaveAttribute("href", "/player/1");
	await expect.element(page.getByText("Various")).toBeInTheDocument();
	expect(page.getByRole("link").elements()).toHaveLength(1);
	expect(document.body.textContent).not.toContain(",");
});
```

- [ ] **Step 2: Run to see it fail**

Run: `bunx vitest run "src/routes/(public)/skins/[skinId]/author-chips.svelte.test.ts"`
Expected: FAIL, component not found.

- [ ] **Step 3: Build the component**

A muted `t("public.skin.by_prefix")`, then a `flex flex-wrap items-center gap-1` row.

- Linked chip: `<a>` with `h-6 gap-1 rounded-full bg-white/10 pr-2 pl-0.5 backdrop-blur-sm hover:bg-white/20 text-text text-caption font-medium`, containing `<Avatar size="xs" class="size-5 rounded-full text-[9px]" …>` and the name.
- Plain chip: `<span>` with `h-6 rounded-full px-2 text-caption text-text-muted shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]`.

The avatar's `alt` stays empty, so the link's name is the player's name.

- [ ] **Step 4: Run again**

Same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/author-chips.svelte" "src/routes/(public)/skins/[skinId]/author-chips.svelte.test.ts"
git commit -m "feat(skins): author chips for the skin page banner"
```

### Task 3: Face pile

**Files:**

- Create: `src/routes/(public)/skins/[skinId]/face-pile.svelte`
- Test: `src/routes/(public)/skins/[skinId]/face-pile.svelte.test.ts`
- Modify: `src/lib/i18n/dict/en/public.ts`, `src/lib/i18n/dict/pt/public.ts`

**Interfaces:**

- Consumes: `faces`, `FIRST_FACES` (Task 1), `Avatar`, `playerPath`.
- Produces: `<FacePile players={{ _id: string; osu_id: number; name: string; hue?: number | null }[]} />`. Holds its own `expanded` state; the page resets it by keying the component on the skin id.
- New keys:
  - `public.skin.more_players` → en `"Show {count} more players"`, pt `"Mostrar mais {count} jogadores"` (aria-label of the +N circle).
  - `public.skin.show_less` → en `"Show less"`, pt `"Mostrar menos"`.

- [ ] **Step 1: Write the failing test**

```ts
const players = Array.from({ length: 20 }, (_, i) => ({
	_id: `p${i}`,
	osu_id: i + 1,
	name: `Player ${i + 1}`
}));
it("shows 12 faces, then the rest after +8", async () => {
	render(FacePile, { players });
	expect(page.getByRole("link").elements()).toHaveLength(12);
	await page.getByRole("button", { name: "Show 8 more players" }).click();
	expect(page.getByRole("link").elements()).toHaveLength(20);
	await page.getByRole("button", { name: "Show less" }).click();
	expect(page.getByRole("link").elements()).toHaveLength(12);
});
it("has no +N with 12 players or fewer", async () => {
	render(FacePile, { players: players.slice(0, 12) });
	expect(page.getByRole("button").elements()).toHaveLength(0);
});
```

- [ ] **Step 2: Run to see it fail**

Run: `bunx vitest run "src/routes/(public)/skins/[skinId]/face-pile.svelte.test.ts"`
Expected: FAIL.

- [ ] **Step 3: Build the component and add the keys**

`flex flex-wrap gap-1`. Each face: a link to `playerPath(osu_id)` with `title={name}` and `aria-label={name}`, holding `<Avatar size="sm" class="size-9 rounded-full" …>` with a `ring-2 ring-layer-1`. The +N circle: a `button`, same size, `bg-layer-3 text-text text-caption font-medium`, text `+{more}`. "Show less" is a small text button shown beside the heading only while expanded; the heading ("Used by N players", `public.skin.used_by`) is rendered by this component so the button can sit in its row. Faces added by expanding pop in (`scale 0.6 → 1`, opacity, 200ms ease-out, 12ms stagger by position past 12), with no animation under `motion-reduce`.

- [ ] **Step 4: Run again**

Same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/face-pile.svelte" "src/routes/(public)/skins/[skinId]/face-pile.svelte.test.ts" src/lib/i18n/dict/en/public.ts src/lib/i18n/dict/pt/public.ts
git commit -m "feat(skins): used by as a face pile"
```

### Task 4: Screenshot grid

**Files:**

- Create: `src/routes/(public)/skins/[skinId]/screenshot-grid.svelte`
- Test: `src/routes/(public)/skins/[skinId]/screenshot-grid.svelte.test.ts`

**Interfaces:**

- Consumes: `optimizedSrcset(url, enabled)` from `$lib/images`, `placeholderUrl(hash)` from `$lib/thumbhash`, `dev` from `$app/environment`; the existing key `public.carousel.view_full` ("View preview {n} full size") for each tile's label.
- Produces: `<ScreenshotGrid images={string[]} hashes={string[] | undefined} onopen={(index: number, tile: HTMLElement) => void} />` and an exported `tile(index: number): HTMLElement | undefined` for focus on viewer close. Renders nothing for fewer than 2 images.

- [ ] **Step 1: Write the failing test** (tiny data-URI gifs like the carousel test)

```ts
it("opens the viewer on the tile clicked", async () => {
	const onopen = vi.fn();
	render(ScreenshotGrid, { images: [gifA, gifB, gifC], onopen });
	expect(page.getByRole("button").elements()).toHaveLength(3);
	await page.getByRole("button", { name: "View preview 2 full size" }).click();
	expect(onopen).toHaveBeenCalledWith(1, expect.any(HTMLButtonElement));
});
it("hands back a tile for focus", async () => {
	const { component } = render(ScreenshotGrid, { images: [gifA, gifB, gifC], onopen: () => {} });
	expect(component.tile(2)).toBe(
		page.getByRole("button", { name: "View preview 3 full size" }).element()
	);
});
it("shows no grid for one image or none", async () => {
	render(ScreenshotGrid, { images: [gifA], onopen: () => {} });
	expect(page.getByRole("button").elements()).toHaveLength(0);
});
```

- [ ] **Step 2: Run to see it fail**

Run: `bunx vitest run "src/routes/(public)/skins/[skinId]/screenshot-grid.svelte.test.ts"`
Expected: FAIL.

- [ ] **Step 3: Build the component**

`grid grid-cols-2 gap-2 lg:grid-cols-3`. Each tile: `button`, `aspect-video overflow-hidden rounded-md cursor-zoom-in`, holding an `<img>` with `loading="lazy"`, `decoding="async"`, `srcset={optimizedSrcset(url, !dev)}`, `sizes="(min-width: 1024px) 300px, 50vw"`, the placeholder as `background-image`, `object-cover`. On error drop the `srcset` (as the carousel does).

- [ ] **Step 4: Run again**

Same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/screenshot-grid.svelte" "src/routes/(public)/skins/[skinId]/screenshot-grid.svelte.test.ts"
git commit -m "feat(skins): screenshot grid for the skin page"
```

### Task 5: Page layout

**Files:**

- Modify: `src/routes/(public)/skins/[skinId]/+page.svelte`

**Interfaces:**

- Consumes: `AuthorChips` (Task 2), `FacePile` (Task 3), `ScreenshotGrid` + `tile()` (Task 4), `bannerImage` (Task 1); `ImageViewer` (`open`, `index`, `opener`, `onclose(index) → HTMLElement`), `StaffMenu`, the `downloadButton` snippet, `optimizedSrcset`, `placeholderUrl`.

- [ ] **Step 1: Rewrite the markup**

Order in the DOM: banner, panel, grid. Wrapper below the banner: `flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start`, with the panel placed in column 2 (`lg:col-start-2 lg:row-start-1`) and the grid in column 1, so phones read banner → panel → grid.

- Banner: `relative overflow-hidden rounded-lg bg-layer-1 h-[clamp(14rem,30vw,20rem)]`. When `bannerImage(...)` isn't null: a full-size `button` (aria-label `public.carousel.view_full` with n = 1) holding the image (`eager`, `object-cover`, its placeholder, `sizes="(min-width: 1024px) 1040px, 100vw"`) that opens the viewer at that index. Over it, `pointer-events-none` on the fade layer (`bg-linear-to-b from-transparent to-(--crust)/90` from 40%), and a bottom row (`pointer-events-auto`, `p-4`, `flex flex-wrap items-end justify-between gap-4`) with the `h1`, `<AuthorChips parts={data.skin.author_parts} />`, and the download snippet + copy-link button (`min-w-[min(100%,22rem)]`). `StaffMenu` stays as today, now in the banner's top-right corner.
- Panel: the existing `dl` (downloads, added), the existing extras button, then `{#key data.skin._id}<FacePile players={data.skin.players} />{/key}`, or the existing `public.skin.no_players` line when there are none.
- Grid: `<ScreenshotGrid bind:this={grid} images={data.skin.preview_images} hashes={data.skin.preview_hashes} onopen=… />`. `onopen` sets `viewerIndex`, `viewerOpener`, `viewerOpen` as the carousel's did.
- Viewer `onclose={(i) => grid?.tile(i) ?? bannerButton}`.
- Remove the `ImageCarousel` and `ListRow` imports and the `carousel` state.

- [ ] **Step 2: Check types and lint**

Run: `bun check && bun lint`
Expected: 0 errors (the 4 warnings in `convex/_generated` are known).

- [ ] **Step 3: Run the skin page's tests**

Run: `bunx vitest run "src/routes/(public)/skins"`
Expected: PASS.

- [ ] **Step 4: Check in the browser**

On the running dev server (`http://localhost:5173`), open a skin with many players and linked authors (e.g. vv_idke_trail) and a one-image skin, at desktop width and at 375px:

- desktop: banner, then grid beside the panel, no gap under the grid with 11 players;
- phone: banner, panel, then the 2-column grid;
- +N expands and Show less folds; clicking the banner or a tile opens the viewer; closing it after paging focuses that image's tile;
- a long name wraps inside the banner;
- dark screenshots and avatars: note any that lose their edge, and show the user rather than adding an outline.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(public)/skins/[skinId]/+page.svelte"
git commit -m "feat(skins): banner, screenshot grid and face pile on the skin page"
```
