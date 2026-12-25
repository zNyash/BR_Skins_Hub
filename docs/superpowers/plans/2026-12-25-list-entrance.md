# List Entrance and Image Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cards on the players list, `/skins` and a profile's Skins tab come in by rows; cached covers show with their card; avatars use osu!'s versioned address.

**Architecture:** The entrance is a CSS animation on a grid's children, staggered by row through `--i` (the card's index) and `--cols` (the grid's columns per breakpoint), so it starts with the server-rendered page. A pure `entrancePlays()` decides on each client navigation whether the next list should play it; the list reads that once and drops its `data-enter` attribute after the entrance so later cards don't animate. `ListRow` assumes its cover is there and only hides it when it finds it not loaded on mount. Logins and refreshes save osu!'s `avatar_url` next to `cover_url`.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind v4 (`@utility` in `src/routes/layout.css`), Convex with convex-test, vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-list-entrance-design.md`

## Global Constraints

- Card entrance: fade in and rise 8px, 300ms, `var(--ease-out)`; each row 50ms after the one above; rows staggered up to 8, later rows start with the 8th.
- Columns: 1 below `md`, 2 from `md`, 3 from `lg` (the `common-grid` breakpoints).
- Reduced motion: opacity only, no rise.
- Plays on a full load and on a link from another page; not on Back/Forward, search or filter changes, profile tab switches, or when the row/profile morph runs.
- Commits on main, none pushed. No `Co-Authored-By` line. Never `--no-verify`.

## Review Focus

- A search typed during the first second: newly shown cards must not animate. Covered by removing `data-enter` after the entrance (Task 1, Step 5 check).
- Clearing a search after the entrance: all cards return at once, no animation (Task 1 browser check).
- A cover that fails while the card is entering: the hue tint, no broken image (Task 2 browser check).
- A player with no `avatar_url` saved yet: the plain `a.ppy.sh/<id>` address, no broken image (Task 3 test `falls back to the plain avatar address`).
- osu! returning the default avatar (`/images/layout/avatar-guest.png`): saved as is, shown as is (no special case).

---

### Task 1: Row entrance

**Files:**

- Create: `src/lib/entrance.svelte.ts`, `src/lib/entrance.test.ts`
- Modify: `src/routes/layout.css`, `src/routes/+layout.svelte`, `src/routes/(public)/+page.svelte`, `src/routes/(public)/skins/+page.svelte`, `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte`

**Interfaces:**

- Produces: `entrancePlays(type: NavigationType, from: URL | undefined, to: URL | undefined, morphing: boolean): boolean`; `entrance: { play: boolean }` (starts `true` for the server-rendered load); `useEntrance(): { get on(): boolean }`, which reads `entrance.play` once and turns `on` false 1000ms after mount.
- CSS: `@utility enter-rows` on a grid; children carry `style="--i: {index}"`; optional `--row-offset` on the grid (rows before it, default 0).

- [ ] **Step 1: Write the failing tests** in `src/lib/entrance.test.ts`

```ts
const list = new URL("https://x/"),
	skins = new URL("https://x/skins"),
	prof = new URL("https://x/player/1?tab=skins");
it("plays on a link from another page", () =>
	expect(entrancePlays("link", skins, list, false)).toBe(true));
it("skips Back and Forward", () =>
	expect(entrancePlays("popstate", skins, list, false)).toBe(false));
it("skips query changes on the same page", () =>
	expect(entrancePlays("goto", prof, new URL("https://x/player/1?tab=setup"), false)).toBe(false));
it("skips when the morph runs", () => expect(entrancePlays("link", list, prof, true)).toBe(false));
```

- [ ] **Step 2: Run** `bunx vitest run src/lib/entrance.test.ts`; expected FAIL (module missing).

- [ ] **Step 3: Implement `entrancePlays`, `entrance` and `useEntrance`** in `src/lib/entrance.svelte.ts`. `entrancePlays` is true only when `type !== "popstate"`, the pathname changed and `!morphing`. `useEntrance` reads `entrance.play` untracked at init and sets a `$state` off after 1000ms (cleared on destroy).

- [ ] **Step 4: Run** the same command; expected PASS.

- [ ] **Step 5: Wire it up**
  - `+layout.svelte` `onNavigate`: set `entrance.play = entrancePlays(navigation.type, from, to, morph !== null)` before the view-transition early return (so browsers without View Transitions still get it; pass `false` for `morphing` there).
  - `layout.css`: `@keyframes row-in` (from `opacity: 0; translate: 0 8px`) and `@utility enter-rows` that, while the grid has `[data-enter]`, gives each child `animation: row-in 300ms var(--ease-out) both` with delay `calc(min(round(down, var(--i) / var(--cols)) + var(--row-offset, 0), 8) * 50ms)`, `--cols` 1 / 2 at `md` / 3 at `lg`; under `prefers-reduced-motion: reduce` the keyframe drops `translate`.
  - Each list: `const enter = useEntrance()`, grid gets `enter-rows` and `data-enter={enter.on ? "" : undefined}`, each card `style="--i: {i}"` (the players list keeps the `--player-hue` style in the same attribute). Players list: the Recently active `ul` is row 0 (`enter-rows` with `--cols` forced to its item count, i.e. one row), the grid gets `--row-offset: 1`. Profile Skins tab: the `common-grid` at `profile-tabs.svelte:264`.

- [ ] **Step 6: Check in the browser** (1440px and 375px): rows come in on reload and when clicking Players/Skins in the navbar; nothing on Back, on typing/clearing a search, on Setup→Skins; clicking a player row still morphs; with `prefers-reduced-motion: reduce` emulated, no rise. Then `bun check`, `bun lint`.

- [ ] **Step 7: Commit** `feat(lists): cards come in by rows on the players, skins and profile skins lists`

### Task 2: Cached covers show with their card

**Files:**

- Modify: `packages/ui/src/components/list-row/list-row.svelte`

**Interfaces:**

- Consumes: nothing. Keeps `data-no-cover` (no cover on screen) for callers.

- [ ] **Step 1: Change the loading state.** Replace `loaded` with `let pending = $state<string | null>(null)`: on mount (the `{@attach}` already there), if the image isn't `complete` with a `naturalWidth`, set `pending = backgroundImage`; `onload` clears it. `data-no-cover` = `!showImage || pending === backgroundImage`; the image is `opacity-0` while pending, else `opacity-20`, with the existing `transition-opacity duration-slow`. Server render: not pending, so a cached cover paints with the page.

- [ ] **Step 2: Check in the browser:** reload with covers cached, every cover is at 0.2 opacity immediately after hydration with no tint flash; block `assets.ppy.sh` in the network panel and reload, cards show the hue tint and no broken image. `bun check`.

- [ ] **Step 3: Commit** `fix(ui): a cached cover shows with its card instead of fading in after load`

### Task 3: Versioned avatars

**Files:**

- Modify: `convex/schema.ts`, `convex/validators.ts` (`playerFields`), `convex/players.ts` (`OsuFields`, `syncExisting`, `syncFromOsu`), `convex/auth.ts` (`login` args, `getUser` return), `src/lib/server/osu.ts` (`OsuProfile`, `fetchOsuProfile`), `src/routes/auth/callback/+server.ts`, `src/routes/api/players/+server.ts`, `src/routes/api/players/sync/+server.ts`, `src/lib/osu.ts`, `src/lib/components/avatar.svelte`, `src/routes/+layout.server.ts`, every `<Avatar>` caller that has the player doc
- Test: `convex/auth.test.ts`, `src/lib/osu.test.ts` (create if missing)

**Interfaces:**

- Produces: `players.avatar_url?: string`; `osuAvatar(osu_id: number, saved?: string | null): string` (the saved address when it's an `https://a.ppy.sh/` URL, else `https://a.ppy.sh/<id>`); `<Avatar avatarUrl?: string | null>`.

- [ ] **Step 1: Write the failing tests**
  - `convex/auth.test.ts`: `it("saves osu!'s avatar address", …)` logs in with `avatar_url: "https://a.ppy.sh/1?1700000000.png"` and expects the player row's `avatar_url` to equal it; a second login with a new value updates it.
  - `src/lib/osu.test.ts`: `osuAvatar(5, "https://a.ppy.sh/5?123.png")` is that URL; `it("falls back to the plain avatar address")`: `osuAvatar(5)` and `osuAvatar(5, "javascript:x")` are `https://a.ppy.sh/5`.

- [ ] **Step 2: Run** `bunx vitest run convex/auth.test.ts src/lib/osu.test.ts`; expected FAIL.

- [ ] **Step 3: Implement.** `avatar_url: v.optional(v.string())` beside every `cover_url` in the files above; `syncExisting` counts it as a change like `cover_url`; `fetchOsuProfile` and the callback pass `profile.avatar_url`; `auth.getUser` returns it and `+layout.server.ts` builds `user.avatar_url` with `osuAvatar(osu_id, authUser?.avatar_url)`; `avatar.svelte` uses `osuAvatar(osuId, avatarUrl)`; callers with a player doc pass `avatarUrl={player.avatar_url}`, the navbar and dashboard shell pass `user.avatar_url`.

- [ ] **Step 4: Run** the same tests; expected PASS. Then `bunx convex dev --once` (pushes the schema), `bun check`, `bun lint`, `bun run test`.

- [ ] **Step 5: Commit** `feat(players): avatars use osu!'s versioned address, saved at login`
