# Skin Card, Carousel and Skin Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PR 2 of the UI critique rebuild: workstreams C (skin card, carousel) and D without the image viewer (skin page layout, download feedback, Drive downloads in place).

**Architecture:** One pure helper (`directDownloadUrl` in `drive.ts`, unit-tested); the rest is component work: the carousel moves to native scroll snapping, the card becomes one link with "used by" avatars, the skin page gets a preview + info-panel layout. The carousel's `onopen` prop lands here with its test (spec C); the skin page wires it in the viewer PR.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, Tailwind v4, shadcn-svelte, Convex, vitest (server + Playwright client projects).

**Spec:** `docs/superpowers/specs/2026-12-06-ui-critique-rebuild-design.md` (Global rules, C, D minus the viewer). Reference: `git show exp/ui-critique:<path>`.

## Global Constraints

- Only transform/translate/scale/opacity/colours animate; reduced motion: fades stay, movement goes; curve `--ease-out`.
- 4px grid; dark only; no brand colour.
- No search changes here (`PUBLIC_SKIN_LIST`, `SearchEmpty`, placeholders are workstream E).

## Review Focus

1. A skin with one preview: no arrows, no position thumb, nothing scrolls. Task 2.
2. Touch: list carousels never show arrows; swiping changes the shown image and loads its neighbours. Task 2 (browser).
3. Keyboard on `/skins`: one tab stop per card (the title link). Task 3 test.
4. A non-Drive download link (Proton, Mega) still opens in a new tab; Drive downloads in place. Task 1 tests + Task 4.
5. Reduced motion: no arrow drop, carousel jumps instead of smooth-scrolling, thumb doesn't slide. Task 2/4 CSS.

---

### Task 1: `directDownloadUrl` (D, Drive)

**Files:** Modify `src/lib/server/drive.ts`, `src/lib/server/drive.test.ts`, `src/routes/(public)/skins/[skinId]/+page.server.ts`

- [ ] **Step 1:** Tests in `drive.test.ts` → `describe("directDownloadUrl")`: `uc?export=download&id=abc` and `/file/d/abc/view?usp=sharing` both → `https://drive.usercontent.google.com/download?id=abc&export=download&confirm=t`; a Drive folder link and `https://drive.proton.me/urls/S7PW#key` → `null`.
- [ ] **Step 2:** `bunx vitest run src/lib/server/drive.test.ts` → FAIL (not exported).
- [ ] **Step 3:** `export function directDownloadUrl(url: string): string | null` built on `getDriveFileId`, id `encodeURIComponent`-ed; comment that `confirm=t` is undocumented.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Skin page load returns `skin` with `download_url: direct ?? skin.download_url` and `downloadInPlace: direct !== null`.
- [ ] **Step 6:** Commit `feat(skins): Drive skins download in place`.

### Task 2: Carousel on native scroll snapping (C)

**Files:** Modify `src/lib/components/skin/image-carousel.svelte`; Create `src/lib/components/skin/image-carousel.svelte.test.ts`

**Produces:** prop `onopen?: (index: number, slide: HTMLElement) => void`.

- [ ] **Step 1:** Test "opens the viewer on the image clicked": render with `linked: false, onopen`, click "View preview 2 full size" → `onopen(1, HTMLButtonElement)`. Test "has no arrows for a single preview": one image → no "Next preview" button.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Scroller `snap-x snap-mandatory overflow-x-auto overscroll-x-contain`, hidden scrollbar; `onscroll` sets `currentIndex = round(scrollLeft / clientWidth)` and warms up (src for shown ± 1). `go(i)` wraps, `scrollTo` smooth / instant with reduced motion. Linked: each slide `<a tabindex=-1 aria-hidden>`; `onopen`: each slide `<button aria-label="View preview N full size" class="cursor-zoom-in">`. Indicator: one `h-0.5` accent thumb, width `100/n %`, `translateX(index * 100%)`, `transition-transform duration-300 ease-out motion-reduce:transition-none`. Arrows `size="icon-sm"` with `aria-label` "Previous preview"/"Next preview"; in lists `opacity-0 group-hover/carousel:opacity-100 pointer-coarse:hidden`, `tabindex=-1`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(skins): carousel swipes with native scroll snapping`.

### Task 3: Skin card (C)

**Files:** Modify `src/lib/components/skin/skin-card.svelte`, `src/lib/components/avatar.svelte` (size `xs` = `size-6`), `src/routes/(public)/skins/+page.server.ts`, `+page.svelte`; Create `src/lib/components/skin/skin-card.svelte.test.ts`

**Interfaces:** `SkinCard` props `{ skin: Doc<"skins">; players?: { osu_id: number; name: string }[]; hidden?: boolean }`.

- [ ] **Step 1:** Tests: "is one tab stop" (only focusable element is the title link to `/skins/<id>`); "says who uses it" (4 players → 3 avatars, text "A +3"); no copy button (`queryByRole("button")` none).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** `<article>` with `has-[a:focus-visible]` ring; title link `line-clamp-2 after:absolute after:inset-0`; footer: `AvatarGroup` of up to 3 `size="xs"` avatars + "name +N" (`sr-only` "Used by"), downloads with `sr-only` "downloads"; hidden: dimmed image + eye-off badge. Remove copy-link, relative date, separator, name popover.
- [ ] **Step 4:** `/skins` load uses `skins.listWithPlayers`, trimmed to `{ osu_id, name }`; page passes `players={skin.players}`.
- [ ] **Step 5:** Run → PASS; `bun check`.
- [ ] **Step 6:** Commit `feat(skins): one-link skin card with who uses it`.

### Task 4: Skin page layout and download feedback (D)

**Files:** Modify `src/routes/(public)/skins/[skinId]/+page.svelte`, `src/routes/layout.css` (`download-drop`)

- [ ] **Step 1:** Layout: `.section lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start`; preview left; `<aside>` `rounded-lg bg-layer-1 p-4 gap-4`: `h1` + "by author", `dl` (Downloads tabular-nums / Added `RelativeTime` with `formatDay` title), "Download .osk" `flex-1` + secondary icon button "Copy link to this skin" (link icon → check), "Used by N players" `h2` + `ListRow`s (`size="sm"` avatars, `text-name`), empty heading "No players are using this skin yet.".
- [ ] **Step 2:** Download: `target="_blank"` only when `!data.downloadInPlace`; click → `extraDownloads++`, `drops++`, POST count; icon in `{#key drops}` gets `download-drop`. CSS keyframes: 0% none/1 → 45% `translateY(10px)`/0 → 46% `translateY(-10px)`/0 → 100% none/1, `0.5s var(--ease-out)`, none with reduced motion.
- [ ] **Step 3:** `bun fmt && bun lint && bun check && bun run test` → green.
- [ ] **Step 4:** Browser 1280 / 375: card, carousel swipe/arrows, skin page panel, download count + arrow, Drive link has no `target`.
- [ ] **Step 5:** Commit `feat(skins): skin page with info panel and download feedback`.
