# Player Row → Profile Morph Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clicking a player row on `/` morphs its avatar, name and cover into the profile header's avatar, title and banner. Back plays the reverse.

**Architecture:** Builds on the existing View Transition in `onNavigate` (`src/routes/+layout.svelte`). Both sides mark their morphable parts with `data-morph="avatar|name|cover"` inside a scope with `data-morph-player="<osuId>"`. For a row ↔ profile navigation, `onNavigate` names the old side's parts before the snapshot and the new side's parts after the DOM updates. It clears every name when the transition finishes. Names exist only during that navigation, so a profile → profile navigation and tab switches never morph.

**Tech Stack:** SvelteKit, Svelte 5 runes, View Transitions API, Tailwind 4, Vitest (server and Playwright client projects).

**Spec:** `docs/superpowers/specs/2026-12-11-player-morph-transition-design.md`

## Global Constraints

- Only `/` ↔ `/player/[osuId]` morphs. Every other navigation keeps today's `page` / `same-page` behavior.
- Morphing pieces run about 300ms with `var(--ease-out)`. The rest of the profile rises in with an 80ms delay during a morph.
- Reduced motion (`prefers-reduced-motion: reduce`): no names are set, so it's today's plain crossfade.
- No View Transitions support: nothing changes (the early `return` in `onNavigate` stays).
- `@brskins/ui` must not learn about players. `ListRow` only gains a generic prop.
- The 100ms "never block a navigation" fallback in `onNavigate` stays as is.
- Commits: `type(scope): summary`, no Co-Authored-By trailer, never `--no-verify`. Work on branch `feat/player-morph` in the main checkout.

## Review Focus

1. A player with no cover (or a failed cover): the row has no cover image, so the banner fades in with no morph and nothing throws.
2. Back after scrolling the list, or with a `?q=` search that hides the player: if the row isn't on screen after the update, no new-side names are set and the old parts fade out.
3. A second click while the morph is running (the transition gets skipped): the names are still cleared, so the next navigation doesn't morph the wrong elements.
4. Profile → another profile, and tab switches on a profile: no morph (no names present), with the same dissolve as today.
5. The creator footer link or the navbar user icon from `/` to a player whose row is on screen also morphs from that row. This is accepted: it's still that player's row.

Items 1–3 are pinned by tests in Task 2. Item 4 is pinned in Task 1. Items 2–5 are checked in the browser in Task 4.

---

### Task 0: Branch

- [ ] **Step 1:** `git switch -c feat/player-morph`, then commit the spec and this plan: `docs(transition): player morph spec and plan`.

### Task 1: Which navigations morph

**Files:**

- Modify: `src/lib/transition.ts`
- Test: `src/lib/transition.test.ts`

**Interfaces:**

- Produces: `morphPlayer(from: URL | undefined, to: URL | undefined): number | null` returns the osu! id of the player to morph, or `null`. It also widens `TransitionKind` to `"page" | "same-page" | "morph"`.

- [ ] **Step 1: Write the failing tests** (`describe("morphPlayer")`):

```ts
it("morphs from the players list to a profile", () => {
	expect(morphPlayer(url("/"), url("/player/123"))).toBe(123);
	expect(morphPlayer(url("/?q=abc"), url("/player/123?tab=setup"))).toBe(123);
});
it("morphs back from a profile to the list", () => {
	expect(morphPlayer(url("/player/123?tab=skins"), url("/"))).toBe(123);
});
it("doesn't morph anything else", () => {
	expect(morphPlayer(url("/player/1"), url("/player/2"))).toBeNull();
	expect(morphPlayer(url("/player/1?tab=a"), url("/player/1?tab=b"))).toBeNull();
	expect(morphPlayer(url("/skins"), url("/player/1"))).toBeNull();
	expect(morphPlayer(url("/"), url("/skins"))).toBeNull();
	expect(morphPlayer(url("/player/abc"), url("/"))).toBeNull();
	expect(morphPlayer(undefined, url("/player/1"))).toBeNull();
});
```

- [ ] **Step 2:** `bunx vitest run src/lib/transition.test.ts`. Expected: FAIL, `morphPlayer` is not exported.
- [ ] **Step 3:** Implement `morphPlayer`. One side's pathname is exactly `/` and the other matches `/player/<digits>` (digits only, parsed to a number). Add `"morph"` to `TransitionKind` and update its comment. `transitionKind` itself doesn't change.
- [ ] **Step 4:** Run the test again. Expected: PASS.
- [ ] **Step 5:** Commit `feat(transition): detect row ↔ profile navigations`.

### Task 2: Naming the morph parts

**Files:**

- Create: `src/lib/morph.ts`
- Test: `src/lib/morph.svelte.test.ts` (the client project, so it has a real DOM and layout)

**Interfaces:**

- Produces:
  - `MORPH_PARTS = ["avatar", "name", "cover"] as const`. The transition names are `player-avatar`, `player-name` and `player-cover`.
  - `nameMorphParts(root: ParentNode, osuId: number): (() => void) | null` finds `[data-morph-player="<osuId>"]` in `root`. It returns `null` if the scope is missing or doesn't intersect the viewport (`getBoundingClientRect` against `innerWidth` / `innerHeight`). Otherwise it sets `style.viewTransitionName = "player-<part>"` on every `[data-morph="<part>"]` inside the scope that exists, and returns a function that clears those names.

- [ ] **Step 1: Write the failing tests.** Build the DOM with `document.body.innerHTML`:
  - `"names every part inside the player's scope"`: a scope with all three parts gets `player-avatar`, `player-name` and `player-cover`. Parts of another player's scope stay unnamed.
  - `"skips a missing part"`: a scope with no `cover` names avatar and name and doesn't throw. (Review Focus 1.)
  - `"returns null when the scope is off screen"`: the scope has `style="position:absolute; top:5000px"`, so it returns `null` and nothing is named. (Review Focus 2.)
  - `"returns null when the player isn't on the page"`. (Review Focus 2, filtered by search.)
  - `"the returned function clears every name"`: after calling it, all `style.viewTransitionName` values are `""`. (Review Focus 3.)
- [ ] **Step 2:** `bunx vitest run src/lib/morph.svelte.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `src/lib/morph.ts` per the interface.
- [ ] **Step 4:** Run the test again. Expected: PASS.
- [ ] **Step 5:** Commit `feat(transition): name a player's morph parts`.

### Task 3: Mark the parts on both pages

**Files:**

- Modify: `packages/ui/src/components/list-row/list-row.svelte`. Add the prop `backgroundProps?: HTMLImgAttributes`, spread on the background `<img>`. It is generic, with no player knowledge.
- Modify: `src/routes/(public)/+page.svelte`. The row gets `data-morph-player={player.osu_id}` (forwarded through ListRow's `...rest`) and `backgroundProps={{ "data-morph": "cover" }}`. The `<Avatar>` is wrapped in `<div data-morph="avatar" class="shrink-0">`. The name `<span>` gets `data-morph="name"`.
- Modify: `src/routes/(public)/player/[osuId]/+page.svelte`. The `<header>` gets `data-morph-player={player.osu_id}` and keeps its `profile-header` name. The banner box (`aspect-2400/640` div) gets `data-morph="cover"`, the avatar `<a>` gets `data-morph="avatar"`, and the `<h1>` gets `data-morph="name"`.

- [ ] **Step 1:** Make the edits above. A `display: contents` wrapper is not allowed, because it has no box to snapshot.
- [ ] **Step 2:** Run `bun check` and `bunx vitest run packages/ui`. Expected: no type errors, the ui contract test passes (ListRow still forwards props and `ref`), and there are no visual changes.
- [ ] **Step 3:** Commit `feat(transition): mark avatar, name and cover on rows and the profile header`.

### Task 4: Run the morph

**Files:**

- Modify: `src/routes/+layout.svelte` (`onNavigate`)
- Modify: `src/routes/layout.css`

**Interfaces:**

- Consumes: `morphPlayer` (Task 1) and `nameMorphParts` (Task 2).

- [ ] **Step 1: `onNavigate`.** Get `osuId = morphPlayer(from, to)` and skip it when `matchMedia("(prefers-reduced-motion: reduce)").matches`. Before `startViewTransition`, call `clearOld = nameMorphParts(document, osuId)`. If it isn't `null`, set `dataset.transition = "morph"`. Inside the update callback, after `await navigation.complete`, call `clearOld?.()` (the old snapshot is already taken) and `clearNew = nameMorphParts(document, osuId)`. Then call `transition.finished.finally(() => clearNew?.())`, which also runs when the transition is skipped. Keep the 100ms fallback, and clear the old names there too.
- [ ] **Step 2: CSS** in `layout.css`, next to the existing rules:
  - `::view-transition-group(player-avatar|player-name|player-cover)`: `animation-duration: 300ms; animation-timing-function: var(--ease-out)`.
  - Cover old and new images: `height: 100%; object-fit: cover`, so the image keeps its crop and never stretches. The old image already carries the row's 20% opacity, so the crossfade reads as 20% → full.
  - Name old and new images: `width: auto; height: 100%` (scale by text height, left-aligned).
  - `:root[data-transition="morph"]::view-transition-new(root)`: keep `vt-rise-in` with `animation-delay: 80ms`.
- [ ] **Step 3: Verify in the browser** (the user's `bun run dev`, via preview), with a recording or screenshots in the middle of the transition:
  - Row → profile: all three parts morph.
  - Back with the row on screen: the reverse morph.
  - Back after scrolling the row away, or with `?q=` hiding it: a plain fade.
  - A player with no cover: the banner fades in.
  - Profile → profile, via a skin's "used by": the dissolve, no morph.
  - A tab switch: the header stays still.
  - A double click on a row mid-morph: the next navigation doesn't morph.
  - A 375px width.
  - Emulated reduced motion: a crossfade only.
  - No console errors.
- [ ] **Step 4:** Run `bun lint`, `bun check` and `bun run test`. Expected: everything passes.
- [ ] **Step 5:** Commit `feat(transition): morph player rows into the profile header`.
