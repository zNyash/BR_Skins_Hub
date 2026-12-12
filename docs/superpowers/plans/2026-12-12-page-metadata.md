# Page titles and share cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consistent tab titles on every page, a full share card (Open Graph + Twitter + theme-color) on every public page, and generated 1200×630 share images for players, skins and the site.

**Architecture:** Pure builders in `src/lib/meta.ts` turn page data + the URL into a `PageMeta`; one `PageMeta` component renders the tags (replacing `page-heading.svelte`); pages build their meta in the component from `data` and `page.url`, so switching `?tab=` never re-runs a `load()`. Images are drawn on request by `+server.ts` routes under `src/routes/og/`, with Satori (layout → SVG) and resvg-wasm (SVG → PNG); colours come from the theme generator's `DEFAULT_THEME` at the page's hue.

**Tech Stack:** SvelteKit 2 / Svelte 5 runes, Bun, Vercel (`experimental_bun1.x`), `satori`, `@resvg/resvg-wasm`, `@fontsource/inter` (static `.woff`; Satori can't read woff2), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-page-metadata-design.md`

## Global Constraints

- Title format: `<page> · BR Skins Hub` (`TITLE_SUFFIX = "BR Skins Hub"`, separator `·`). Dashboard: `<section> · Dashboard`.
- `og:site_name` = `BR Skins Hub`, `og:type` = `website`. Images are absolute URLs; every generated image is 1200×630.
- `og:url` keeps only `?tab=`; every other param (`?q=` included) is dropped.
- `theme-color` = accent `oklch(75% 0.16 <hue>)` as hex; site default hue is `0` (`tokens.css`).
- Descriptions cut to ~200 characters on a word boundary with `…`.
- Counts and "main skin" ignore hidden skins; the main skin is the first visible `main` skin in display order (`player.skins` from `players.get` is already in display order).
- Image routes: unknown id → 404; player/skin images `cache-control: public, max-age=86400, s-maxage=86400`; site image `public, max-age=604800, s-maxage=604800`.
- Remote images are fetched server-side with a 3 s timeout and inlined as data URLs; a failure moves to the next fallback.
- Use `url.origin` of the request as the origin for absolute URLs (on prod it is `https://brskins.com`; on previews it is the preview host, which keeps previews testable). This replaces the spec's mention of `CURRENT_DOMAIN`.
- Commits: `type(scope): summary`, no Co-Authored-By trailer; never `--no-verify` (the pre-commit hook runs `bun fmt --staged`, `bun lint`, `bun check`).

## Review Focus

- Long skin names (and long player names) in the generated image: one line, cut with an ellipsis, never wrapping over the avatar. → test in Task 3.
- A player whose only skins are hidden: card says `No skins yet`, image has no count pill and no "plays" line. → tests in Tasks 2 and 3.
- `/og/player/abc.png` or a player that doesn't exist: 404, not a 500. → test in Task 3.
- A screenshot host that hangs or returns HTML (Drive download pages): falls back within the timeout instead of failing the image. → tests in Task 1 (`fetchImage`) and Task 3 (`backgroundCandidates`).
- `?tab=nonsense&q=foo`: default card text, `og:url` with neither param. → test in Task 2.

---

### Task 1: Image pipeline, colours and the site image

The riskiest piece first: prove Satori + resvg-wasm render on Bun locally and on a Vercel preview.

**Files:**

- Modify: `package.json` (deps `satori`, `@resvg/resvg-wasm`, `@fontsource/inter` via `bun add`)
- Create: `src/lib/theme-color.ts`, `src/lib/theme-color.test.ts`
- Create: `src/lib/server/og/render.ts`, `src/lib/server/og/render.test.ts`
- Create: `src/lib/server/og/fetch-image.ts`, `src/lib/server/og/fetch-image.test.ts`
- Create: `src/lib/server/og/site-card.ts`
- Create: `src/routes/og/site.png/+server.ts`

**Interfaces:**

- Produces:
  - `SITE_HUE = 0`; `themeColor(hue: number | null): string` (accent hex, `null` → `SITE_HUE`).
  - `type OgPalette = { crust: string; surface: string; layer1: string; text: string; muted: string; accent: string; onAccent: string }`; `ogPalette(hue: number | null): OgPalette`, all `#rrggbb`. Both from `resolvePalette(DEFAULT_THEME)` + `tokenAt` + `oklchToHex` in `src/routes/(admin)/dashboard/theme/` (relative import; those files are pure TS).
  - `type OgNode = { type: string; props: { style?: Record<string, unknown>; children?: OgNode | string | (OgNode | string)[]; src?: string; [k: string]: unknown } }`; `h(type: string, props: OgNode["props"]): OgNode`.
  - `renderPng(node: OgNode): Promise<Uint8Array>`: 1200×630, Inter 400/600/800 loaded once, resvg-wasm initialised once (module-level promise).
  - `pngResponse(png: Uint8Array, maxAge: number): Response` with `content-type: image/png` and the cache header from Global Constraints.
  - `fetchImage(url: string, timeoutMs = 3000): Promise<string | null>`: data URL, or `null` on timeout, non-2xx, or a non-`image/*` content type.
  - `LOGO_DATA_URL: string` (favicon.svg inlined) exported from `site-card.ts`; `siteCard(p: OgPalette): OgNode`.

- [ ] **Step 1: Add the dependencies**

Run: `bun add satori @resvg/resvg-wasm @fontsource/inter`
Expected: three entries in `package.json` dependencies, `bun.lock` updated.

- [ ] **Step 2: Write the failing tests**

`theme-color.test.ts`:

```ts
it("themeColor is the accent at the hue, default hue for null", () => {
	expect(themeColor(280)).toMatch(/^#[0-9a-f]{6}$/);
	expect(themeColor(null)).toBe(themeColor(0));
	expect(themeColor(280)).not.toBe(themeColor(0));
	expect(ogPalette(280).accent).toBe(themeColor(280));
});
it("ogPalette goes from dark crust to light text", () => {
	const p = ogPalette(null);
	expect(Object.values(p).every((v) => /^#[0-9a-f]{6}$/.test(v))).toBe(true);
	expect(p.crust < p.layer1 && p.layer1 < p.text).toBe(true); // same hue, rising lightness
});
```

`render.test.ts`: `renderPng(siteCard(ogPalette(null)))` resolves to bytes starting with the PNG signature `[0x89, 0x50, 0x4e, 0x47]`, and the IHDR width/height (bytes 16–23, big-endian) read 1200 and 630.
`fetch-image.test.ts` (stub `globalThis.fetch` with `vi.stubGlobal`): an `image/png` 200 → string starting `data:image/png;base64,`; a `text/html` 200 → `null`; a 404 → `null`; a fetch that never resolves with `timeoutMs: 20` → `null` (fetch must receive an `AbortSignal`).

- [ ] **Step 3: Run them to see them fail**

Run: `bunx vitest run src/lib/theme-color.test.ts src/lib/server/og`
Expected: FAIL, modules not found.

- [ ] **Step 4: Implement `theme-color.ts`, `fetch-image.ts`, `render.ts`, `site-card.ts`**

`render.ts` loads binary assets through Vite `?inline` imports (`@resvg/resvg-wasm/index_bg.wasm?inline`, `@fontsource/inter/files/inter-latin-{400,600,800}-normal.woff?inline`, `$lib/assets/favicon.svg?inline` for the logo) and decodes the data URLs, so Vercel's bundler carries them with no file-system paths. `siteCard`: crust ground, logo 160px centred, "BR Skins Hub" 96px/800 in `text`, under it "Brazilian osu! players, their skins and setups" 36px in `muted`.

- [ ] **Step 5: Run the tests**

Run: `bunx vitest run src/lib/theme-color.test.ts src/lib/server/og`
Expected: PASS.

- [ ] **Step 6: Add `GET /og/site.png`**

`src/routes/og/site.png/+server.ts`: `GET = async () => pngResponse(await renderPng(siteCard(ogPalette(null))), 604800)`.
Run: `bun run dev`, open `http://localhost:5173/og/site.png`. Expected: the logo card, Inter text, no tofu boxes.

- [ ] **Step 7: Commit**

```bash
git add package.json bun.lock src/lib/theme-color.ts src/lib/theme-color.test.ts src/lib/server/og src/routes/og
git commit -m "feat(og): image pipeline and the site share image"
```

- [ ] **Step 8: Prove it on Vercel (ask the user before pushing)**

Push the branch (`git push -u origin fix/page-metadata`) only after the user says yes; open the Vercel preview's `/og/site.png`. Expected: the same PNG. If the function fails to load the WASM on `experimental_bun1.x`, add `export const config = { runtime: "nodejs22.x" };` to every `src/routes/og/**/+server.ts` (this one now, the others when they're created) and recheck.

---

### Task 2: Meta builders

**Files:**

- Create: `src/lib/meta.ts`, `src/lib/meta.test.ts`

**Interfaces:**

- Consumes: nothing from Task 1.
- Produces:
  - `TITLE_SUFFIX = "BR Skins Hub"`; `pageTitle(name: string): string`.
  - `type PageMeta = { title: string; ogTitle: string; description: string; url: string; image: string; card: "summary" | "summary_large_image" }` (image always 1200×630).
  - `canonicalUrl(url: URL): string`: origin + pathname + `?tab=` when present.
  - `clip(text: string, max = 200): string`.
  - `type MetaPlayer = { name: string; osu_id: number; bio?: string; description?: string; skins: { name: string; hidden: boolean; main: boolean }[]; setup?: { main_input?: "tablet" | "mouse"; tablet?: { model?: string }; mouse?: { model?: string }; keyboard?: { model?: string }; monitor?: { model?: string } }; devices: Partial<Record<"tablet" | "mouse" | "keyboard" | "monitor", { name: string }>> }` (structural subset of `players.get`).
  - `visibleSkins(player: MetaPlayer)`, `mainSkin(player: MetaPlayer): { name: string } | null`.
  - `playerMeta(player: MetaPlayer, url: URL): PageMeta`; `skinMeta(skin: { _id: string; name: string; author?: string; download_count: number; players: unknown[] }, url: URL): PageMeta`; `staticMeta(name: string, description: string, url: URL, card: PageMeta["card"] = "summary"): PageMeta` (`ogTitle` = name, image `/og/site.png`).
  - `PLAYERS_DESCRIPTION = "Brazilian osu! players, the skins they use and their setups."`, `SKINS_DESCRIPTION = "osu! skins used by Brazilian players."`.

- [ ] **Step 1: Write the failing tests**

Fixture: NYASH-like player (bio `"Eu criei essa bagaça aqui tlgd"`, skins `[{name:"zdryash new",main:true,hidden:false},{name:"zdrafis v2",main:true,hidden:false},{name:"secret",main:false,hidden:true}]`, devices `{tablet:{name:"Wacom CTL-472"}, keyboard:{name:"Gamakay TK75HE V1"}}`, setup `{main_input:"tablet", mouse:{model:"Razer Deathadder V2 Mini"}}`), `url = new URL("https://brskins.com/player/12976255")`.

```ts
expect(pageTitle("Skins")).toBe("Skins · BR Skins Hub");
expect(canonicalUrl(new URL("https://brskins.com/player/1?q=foo&tab=setup&x=1"))).toBe(
	"https://brskins.com/player/1?tab=setup"
);
expect(canonicalUrl(new URL("https://brskins.com/?q=foo"))).toBe("https://brskins.com/");

const m = playerMeta(nyash, url);
expect(m.title).toBe("NYASH · BR Skins Hub");
expect(m.ogTitle).toBe("NYASH");
expect(m.description).toBe("Eu criei essa bagaça aqui tlgd\nUses 2 skins · main: zdryash new");
expect(m.image).toBe("https://brskins.com/og/player/12976255.png");
expect(m.card).toBe("summary_large_image");

const setup = playerMeta(nyash, withTab(url, "setup"));
expect(setup.title).toBe("NYASH · BR Skins Hub"); // tab title stays plain
expect(setup.ogTitle).toBe("NYASH · Setup");
expect(setup.description).toBe(
	"Plays on Wacom CTL-472, Razer Deathadder V2 Mini, Gamakay TK75HE V1 · tablet player"
);
expect(playerMeta(nyash, withTab(url, "skins")).description).toBe(
	"Uses 2 skins · main: zdryash new"
);
expect(playerMeta(nyash, withTab(url, "about")).description).toBe("Eu criei essa bagaça aqui tlgd");
const junk = playerMeta(nyash, new URL(url + "?tab=nonsense&q=foo"));
expect(junk.ogTitle).toBe("NYASH");
expect(junk.url).toBe("https://brskins.com/player/12976255");

const hiddenOnly = { ...nyash, bio: undefined, skins: [{ name: "x", main: true, hidden: true }] };
expect(playerMeta(hiddenOnly, url).description).toBe("No skins yet");
expect(
	playerMeta({ ...nyash, setup: undefined, devices: {} }, withTab(url, "setup")).description
).toBe("No setup yet");

expect(
	skinMeta(
		{ _id: "k1", name: "zdryash new", author: "nyash", download_count: 12, players: [{}] },
		skinUrl
	)
).toMatchObject({
	title: "zdryash new by nyash · BR Skins Hub",
	ogTitle: "zdryash new by nyash",
	description: "osu! skin by nyash · used by 1 player · 12 downloads",
	image: "https://brskins.com/og/skin/k1.png"
});
expect(
	skinMeta({ _id: "k1", name: "x", download_count: 0, players: [] }, skinUrl).description
).toBe("osu! skin");

expect(clip("a ".repeat(150))).toMatch(/…$/);
expect(clip("a ".repeat(150)).length).toBeLessThanOrEqual(201);
expect(clip("short")).toBe("short");
```

- [ ] **Step 2: Run to see it fail**

Run: `bunx vitest run src/lib/meta.test.ts` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/lib/meta.ts`**

Setup line: device names in the order tablet, mouse, keyboard, monitor, each `devices[card]?.name ?? setup[card]?.model`, joined `, `, prefixed `Plays on `, then ` · <main_input> player` when set; nothing at all → `No setup yet`. About with no bio: the description stripped to plain text (drop markdown/BBCode markup characters `[*_#>\`~]`and`[tag]…[/tag]`brackets, collapse whitespace) clipped to 160; neither → the default line. Every description goes through`clip`.

- [ ] **Step 4: Run the tests** — `bunx vitest run src/lib/meta.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/meta.ts src/lib/meta.test.ts
git commit -m "feat(meta): page title and share card builders"
```

---

### Task 3: Player share image

**Files:**

- Create: `src/lib/server/og/player-card.ts`, `src/lib/server/og/player-card.test.ts`
- Create: `src/routes/og/player/[osuId].png/+server.ts`, `src/routes/og/player/[osuId].png/server.test.ts`

**Interfaces:**

- Consumes: `h`, `renderPng`, `pngResponse`, `fetchImage`, `ogPalette`, `LOGO_DATA_URL` (Task 1); `visibleSkins`, `mainSkin` (Task 2); `convex.query(api.players.get, { osu_id })`; `osuAvatar` from `$lib/osu`.
- Produces:
  - `backgroundCandidates(player: { cover_url?: string; skins: { main: boolean; hidden: boolean; preview_images: string[] }[] }): string[]`: main skin's first screenshot, first visible skin's first screenshot, `cover_url`; empties and duplicates removed.
  - `playerCard(input: { name: string; skinCount: number; mainSkin: string | null; avatar: string | null; background: string | null; bannerColor: string }, p: OgPalette): OgNode`.

- [ ] **Step 1: Write the failing tests**

`player-card.test.ts` (walk the node tree into a list of strings with a small `texts(node)` helper in the test):

```ts
expect(
	backgroundCandidates({
		cover_url: "c",
		skins: [
			{ main: false, hidden: false, preview_images: ["a"] },
			{ main: true, hidden: true, preview_images: ["hidden"] },
			{ main: true, hidden: false, preview_images: ["m", "m2"] }
		]
	})
).toEqual(["m", "a", "c"]);
expect(backgroundCandidates({ skins: [] })).toEqual([]);

const card = playerCard(
	{
		name: "NYASH",
		skinCount: 13,
		mainSkin: "zdryash new",
		avatar: "data:x",
		background: null,
		bannerColor: "#6769c5"
	},
	ogPalette(280)
);
expect(texts(card)).toEqual(
	expect.arrayContaining(["NYASH", "13 skins", "zdryash new", "BR Skins Hub"])
);
const empty = playerCard(
	{
		name: "NYASH",
		skinCount: 0,
		mainSkin: null,
		avatar: null,
		background: null,
		bannerColor: "#6769c5"
	},
	ogPalette(280)
);
expect(texts(empty).some((t) => /skins|plays/.test(t))).toBe(false);
expect(texts(playerCard({ ...base, skinCount: 1 }, p))).toContain("1 skin");
```

Long names: the name and skin-name text nodes carry `whiteSpace: "nowrap"`, `overflow: "hidden"`, `textOverflow: "ellipsis"` and a `maxWidth` — assert those styles on the node holding `"zdryash new"`.

`server.test.ts` (mock `$lib/server/convex` and `fetchImage` with `vi.mock`): `GET` with `params.osuId = "abc"` throws a 404 (`expect(...).rejects.toMatchObject({ status: 404 })`) without calling Convex; a player `null` from Convex → 404; a player → `Response` with `content-type: image/png` and `cache-control: public, max-age=86400, s-maxage=86400`; when `fetchImage` returns `null` for the first candidate it is called with the next one.

- [ ] **Step 2: Run to see them fail** — `bunx vitest run src/lib/server/og/player-card.test.ts "src/routes/og/player"` — Expected: FAIL.

- [ ] **Step 3: Implement `player-card.ts` and the route**

Layout per the spec and `.impeccable/mocks/decision/skin-hero.html`: background image cover-fit (or a flat `layer1` when `background` is null), scrims `crust → transparent` from the left (to ~75%) and from the bottom; top-left logo 56px + "BR Skins Hub" 32px/700; top-right `accent` pill "N skins" 28px/700 in `onAccent` (hidden at 0); bottom-left avatar 160px radius 28 with a 6px `bannerColor` border, name 96px/800, "plays **<skin>**" 36px in `muted` with the skin name in `accent` (hidden without a main skin). Route: `/^\d+$/` check on `osuId` → `error(404)`; `players.get`; background = first candidate for which `fetchImage` returns non-null; avatar = `fetchImage(osuAvatar(id))`; `bannerColor` = `ogPalette(player.hue ?? null).accent` (a banner image's colour can't be known without decoding it); `pngResponse(png, 86400)`.

- [ ] **Step 4: Run the tests** — same command — Expected: PASS.

- [ ] **Step 5: Look at it**

Run the dev server, open `/og/player/12976255.png`. Expected: matches the approved mock (main skin screenshot, NYASH bottom-left, "13 skins" pill). Also open a player with no skins.

- [ ] **Step 6: Commit**

```bash
git add src/lib/server/og/player-card.ts src/lib/server/og/player-card.test.ts "src/routes/og/player"
git commit -m "feat(og): player share image"
```

---

### Task 4: Skin share image

**Files:**

- Create: `src/routes/og/skin/[skinId].png/+server.ts`, `src/routes/og/skin/[skinId].png/server.test.ts`

**Interfaces:**

- Consumes: `h`, `renderPng`, `pngResponse`, `fetchImage`, `ogPalette`, `siteCard` (Task 1); `convex.query(api.skins.get, { id })`.
- Produces: `GET /og/skin/<id>.png`.

- [ ] **Step 1: Write the failing test** (mocks as in Task 3): skin `null` → 404; a skin with a screenshot `fetchImage` resolves → PNG response with the 86400 cache header and `renderPng` called with a node whose image `src` is that data URL; no screenshots, or `fetchImage` → `null` → `renderPng` called with `siteCard(ogPalette(null))`.
- [ ] **Step 2: Run it to fail** — `bunx vitest run "src/routes/og/skin"` — Expected: FAIL.
- [ ] **Step 3: Implement** the route: the first screenshot drawn full-bleed, cover-fit, nothing on top.
- [ ] **Step 4: Run it to pass** — same command — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add "src/routes/og/skin"
git commit -m "feat(og): skin share image"
```

---

### Task 5: Share cards on every public page

**Files:**

- Create: `src/lib/components/page-meta.svelte`
- Delete: `src/lib/components/page-heading.svelte`
- Modify: `src/routes/+layout.svelte`, `src/routes/+error.svelte`, `src/routes/(public)/+page.svelte`, `src/routes/(public)/skins/+page.svelte`, `src/routes/(public)/skins/[skinId]/+page.svelte`, `src/routes/(public)/player/[osuId]/+page.svelte`, `src/routes/(public)/privacy/+page.svelte`

**Interfaces:**

- Consumes: `PageMeta`, `playerMeta`, `skinMeta`, `staticMeta`, `pageTitle`, `PLAYERS_DESCRIPTION`, `SKINS_DESCRIPTION` (Task 2); `themeColor` (Task 1).
- Produces: `<PageMeta meta={...} />` from `$comp/page-meta.svelte`.

- [ ] **Step 1: Write `page-meta.svelte`**

Props `{ meta: PageMeta }`. In `<svelte:head>`: `<title>{meta.title}</title>`, `description`, `og:site_name`, `og:type`, `og:title` (= `ogTitle`), `og:description`, `og:url`, `og:image`, `og:image:width` 1200, `og:image:height` 630, `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`.

- [ ] **Step 2: Wire the pages** (meta built in the component with `$derived` from `data` and `page.url`)

- `/`: `staticMeta("Players", PLAYERS_DESCRIPTION, page.url, "summary_large_image")`; `/skins`: `staticMeta("Skins", SKINS_DESCRIPTION, page.url, "summary_large_image")`; `/privacy`: `staticMeta("Privacy", "What BR Skins Hub stores and why.", page.url)` with `ogTitle` "Privacy Policy" (pass it via a spread override).
- player: `playerMeta(data.player, page.url)`; skin: `skinMeta(data.skin, page.url)`.
- error: `staticMeta(page.status === 404 ? "Not found" : "Error", detail ?? "", page.url)`.
- Root `+layout.svelte`: add `<meta name="theme-color" content={themeColor(hue)} />` next to the favicon (`hue` is the `pickHue` value it already derives).

- [ ] **Step 3: Check** — `bun check` and `bun run test`. Expected: no errors; no remaining import of `page-heading.svelte` (`grep -rn page-heading src` prints nothing).

- [ ] **Step 4: Look at it**

Dev server: on `/player/12976255?tab=setup&q=x` read the head with `document.head.innerHTML` (browser pane `javascript_tool`). Expected: title "NYASH · BR Skins Hub", `og:title` "NYASH · Setup", `og:url` `…/player/12976255?tab=setup`, `theme-color` the player's accent. Switch tabs: the tab title stays "NYASH · BR Skins Hub" and the network panel shows no new `__data.json` request beyond what tab switching already did.

- [ ] **Step 5: Commit**

```bash
git add src/lib/components src/routes/+layout.svelte src/routes/+error.svelte "src/routes/(public)"
git commit -m "feat(meta): share cards and titles on public pages"
```

---

### Task 6: Dashboard titles

**Files:**

- Create: `src/routes/(admin)/dashboard/dashboard-title.ts`, `src/routes/(admin)/dashboard/dashboard-title.test.ts`
- Modify: `src/routes/(admin)/dashboard/+layout.svelte`

**Interfaces:**

- Consumes: the dashboard layout's `data.players` / `data.skins` / `data.devices` (each item has `_id` and `name`).
- Produces: `dashboardTitle(pathname: string, lists: Record<"players" | "skins" | "devices", { _id: string; name: string }[]>): string`.

- [ ] **Step 1: Write the failing test**

```ts
const lists = {
	players: [{ _id: "p1", name: "NYASH" }],
	skins: [{ _id: "s1", name: "zdryash new" }],
	devices: []
};
expect(dashboardTitle("/dashboard", lists)).toBe("Dashboard · BR Skins Hub");
expect(dashboardTitle("/dashboard/players", lists)).toBe("Players · Dashboard");
expect(dashboardTitle("/dashboard/roadmap", lists)).toBe("Roadmap · Dashboard");
expect(dashboardTitle("/dashboard/theme", lists)).toBe("Theme · Dashboard");
expect(dashboardTitle("/dashboard/players/p1", lists)).toBe("NYASH · Dashboard");
expect(dashboardTitle("/dashboard/skins/s1", lists)).toBe("zdryash new · Dashboard");
expect(dashboardTitle("/dashboard/devices/missing", lists)).toBe("Devices · Dashboard");
```

- [ ] **Step 2: Run to fail** — `bunx vitest run "src/routes/(admin)/dashboard/dashboard-title.test.ts"` — Expected: FAIL.
- [ ] **Step 3: Implement** `dashboardTitle`; section name = capitalised path segment.
- [ ] **Step 4: Run to pass** — same command — Expected: PASS.
- [ ] **Step 5: Wire it**: in the dashboard `+layout.svelte`, `<svelte:head><title>{dashboardTitle(page.url.pathname, data)}</title><meta name="robots" content="noindex" /></svelte:head>`. Check with `bun check`; open `/dashboard/roadmap` and read `document.title` → "Roadmap · Dashboard".
- [ ] **Step 6: Commit**

```bash
git add "src/routes/(admin)/dashboard"
git commit -m "feat(dashboard): page titles and noindex"
```

---

### Task 7: Finish

- [ ] **Step 1:** `bun lint && bun check && bun run test`. Expected: all pass.
- [ ] **Step 2:** With the user's OK, push and paste a player link, a skin link, `/` and `/skins` from the preview into Discord (or a card validator); check each embed against the spec's table.
- [ ] **Step 3:** Move the roadmap card: `bunx convex run roadmapCli:move --prod` (after `bunx convex run roadmapCli:list --prod` for the arguments) to the stage the user names; ask before writing to prod.
