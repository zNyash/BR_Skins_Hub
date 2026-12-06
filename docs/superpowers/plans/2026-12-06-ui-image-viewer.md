# Skin Image Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PR 3 of the UI critique rebuild: the skin page's fullscreen image viewer (rebuild spec D, "Image viewer"; option B of `2026-12-06-image-viewer-design.md`).

**Architecture:** `wrapIndex` in a plain tested module; `image-viewer.svelte` on bits-ui Dialog (focus trap, Esc) with a scroll-snap strip like the carousel; the skin page opens it through the carousel's existing `onopen` and passes its Download button as a snippet so both count the same way.

**Tech Stack:** Svelte 5 runes, bits-ui Dialog, Tailwind v4, vitest (server + Playwright client).

**Spec:** `docs/superpowers/specs/2026-12-06-ui-critique-rebuild-design.md` (D, viewer bullets) and `docs/superpowers/specs/2026-12-06-image-viewer-design.md`. Reference: `git show exp/ui-critique:src/lib/components/skin/image-viewer.svelte`.

## Global Constraints

- Motion: 200ms fade + 97% → 100% open, fade only with reduced motion; curve `--ease-out`.
- Scroll-driven index changes debounce 120ms and never call `scrollTo`.
- Focus returns to the opening slide via `onCloseAutoFocus` + `opener`.
- Nothing in the URL. Viewer on the skin page only.

## Review Focus

1. A resting finger mid-swipe is never fought by a programmatic scroll. Task 2 test "never moves the strip".
2. Two quick "Next" clicks land two images on, not one (smooth scroll passing a slide must not reset the index). Task 2 browser check.
3. Single preview: no counter, arrows or thumbnails. Task 2 test.
4. Closing by Esc, close button, or empty-area click returns focus to the opening image (Safari doesn't focus clicked buttons). Task 2 test.
5. Download inside the viewer bumps the page's count and plays the arrow. Task 3 browser check.

---

### Task 1: `wrapIndex`

**Files:** Create `src/lib/components/skin/viewer.ts`, `viewer.test.ts`

- [ ] Test "wraps past either end": `(6,6)→0`, `(-1,6)→5`, `(2,6)→2`, `(0,0)→0`. Run → FAIL.
- [ ] `export function wrapIndex(index: number, total: number): number`. Run → PASS. Commit with Task 2.

### Task 2: `ImageViewer`

**Files:** Create `src/lib/components/skin/image-viewer.svelte`, `image-viewer.svelte.test.ts`

**Interfaces:** props `open` (bindable), `index` (bindable), `skin: { name; author?; preview_images }`, `download?: Snippet`, `opener?: HTMLElement | null`.

- [ ] Tests: opens on chosen image ("4 / 6", thumb "Preview 4" `aria-current`), → key, "Next image" twice wraps to "1 / 6", thumb click; strip never `scrollTo`s while a swipe rests (snap off, scrollLeft 0.6w, 250ms); focus back to `opener` on Close; click on empty header / `[data-viewer-thumbs]` closes; single preview shows no arrows, thumbs or counter. Run → FAIL.
- [ ] Build per spec: top bar (Title, "by author", counter, `download` snippet, Close), strip with `object-contain` images (`loading` eager for index ± 1), arrows `pointer-coarse:hidden` "Previous image"/"Next image", thumbnail strip `aria-label="Preview N"` keeps current in view; keys ← →; `closeOnEmpty` on header, slides and strip; open animation in component `<style>`.
- [ ] Run → PASS. Commit `feat(skins): fullscreen image viewer`.

### Task 3: Skin page wiring

**Files:** Modify `src/routes/(public)/skins/[skinId]/+page.svelte`

- [ ] The Download button becomes `{#snippet downloadButton(className = "")}` rendered in the panel (`flex-1`) and passed to the viewer; carousel `onopen={(i, slide) => { viewerIndex = i; viewerOpener = slide; viewerOpen = true; }}`.
- [ ] `bun fmt && bun lint && bun check && bun run test` → green. Browser 1280 / 375: open on image 2, keys, close focus, single-preview skin.
- [ ] Commit `feat(skins): open skin previews full size`.
