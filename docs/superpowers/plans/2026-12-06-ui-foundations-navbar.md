# UI Foundations + Navbar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild workstreams A (foundations) and B (navbar, wordmark, Log in) of the UI critique cleanly on `main`, as PR 1 of the rebuild.

**Architecture:** Almost all CSS: tokens and utilities in `src/routes/layout.css`, class-string edits in shadcn primitives and a few components, `onNavigate` in `src/routes/+layout.svelte` tags the transition kind, and the navbar gains the cursor wordmark. No new logic modules, so no new unit tests (the spec says so); verification is the existing suites plus a visible browser.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, Tailwind v4, shadcn-svelte (bits-ui), tw-animate-css, View Transitions API.

**Spec:** `docs/superpowers/specs/2026-12-06-ui-critique-rebuild-design.md` (Prerequisites, Global rules, A, B). Reference implementation: `git show exp/ui-critique:<path>` (read it, never merge or cherry-pick).

## Global Constraints

- Only `transform`/`translate`/`scale`/`opacity`/colours animate; named exceptions here: navbar `max-width`, `border-radius`, `box-shadow`; the wordmark's `filter`.
- Reduced motion = fewer and gentler: fades stay, movement goes.
- The curve is `var(--ease-out)` / the `ease-out` utility, never a hand-typed bezier.
- 4px grid; dark only; no brand colour except the yellow cursor mark.
- Commits `type(scope): summary`, no Claude co-author trailer, never `--no-verify` (the pre-commit hook runs fmt, lint, check).

## Review Focus

1. Reduced motion on: a page change must still fade (150ms), never jump or rise; menus fade without zoom/slide. Checked in Task 5's browser pass.
2. Tab change / `?q=` change on the same page crossfades without the rise. Checked in Task 5 on a profile page.
3. 375px: no horizontal scroll, Log in fully inside the viewport, Players/Skins still reachable. Task 5.
4. 1280px: Players/Skins centred whether the right side shows Log in or the avatar (three-column grid). Task 5.
5. The non-clickable link chip (`<span>` variant) must not get `press`. Task 3 strips it.

---

### Task 1: Tokens, radius, gutter, press utility (A1–A4 CSS)

**Files:**

- Modify: `src/routes/layout.css`
- Modify: `src/routes/(public)/player/[osuId]/+page.svelte:43,88`

- [ ] **Step 1:** In `layout.css`: `--radius: 0.25rem`; `--radius-sm 2px`, `--radius-md 4px`, `--radius-lg 6px`, `--radius-xl 8px` (`--radius-xs` stays 2px).
- [ ] **Step 2:** Add a `@theme static` block (before `@theme inline`) with `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` and `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`. Replace the hand-typed bezier in the existing `::view-transition-new(root)` rule with the token (Task 4 rewrites that rule anyway).
- [ ] **Step 3:** `@utility section` → `flex w-full max-w-5xl flex-col gap-2 p-2 max-sm:px-4`; profile `+page.svelte` header (line 43) and content container (line 88) get `max-sm:px-4` after `px-2`.
- [ ] **Step 4:** Add `@utility press`: `transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, scale; transition-duration: 100ms; transition-timing-function: var(--ease-out);` and `&:active:not(:disabled, [aria-disabled="true"]) { scale: 0.97 }`. Comment: replaces `transition-colors duration-fast`; not for cards or list rows.
- [ ] **Step 5:** `bun check && bun lint` → both pass.
- [ ] **Step 6:** Commit `feat(ui): radius step down, phone gutter, motion tokens and press utility`.

### Task 2: Overlay motion and small duration fixes (A5)

**Files:**

- Modify: `src/routes/layout.css`
- Modify: `src/lib/components/ui/{select/select-content,dropdown-menu/dropdown-menu-content,dropdown-menu/dropdown-menu-sub-content,context-menu/context-menu-content,context-menu/context-menu-sub-content}.svelte`
- Modify: `src/lib/components/ui/switch/switch.svelte`, `ui/tabs/tabs-trigger.svelte`, `ui/progress/progress.svelte`
- Modify: `src/routes/(public)/player/[osuId]/components/preferences-card.svelte:~52`

- [ ] **Step 1:** `layout.css`: unlayered `@media (prefers-reduced-motion: reduce) { [class*="animate-in"], [class*="animate-out"] { --tw-enter-scale: 1; --tw-enter-translate-x: 0; --tw-enter-translate-y: 0; --tw-exit-scale: 1; --tw-exit-translate-x: 0; --tw-exit-translate-y: 0 } }` and `@layer base { [class*="animate-in"], [class*="animate-out"] { --tw-ease: var(--ease-out) } }`.
- [ ] **Step 2:** Add `origin-(--bits-floating-transform-origin)` to the five menu content components.
- [ ] **Step 3:** Switch thumb: `transition-transform duration-fast ease-out`. Tabs trigger: `after:duration-fast` after `after:transition-opacity`. Progress indicator: add `ease-linear`. Preferences colour knob: `absolute top-1 left-1 … transition-[translate] duration-fast ease-out`, `translate-x-5` / `translate-x-0` instead of `left-6` / `left-1`.
- [ ] **Step 4:** `bun check && bun lint` → pass.
- [ ] **Step 5:** Commit `feat(ui): menus grow from their trigger, reduced motion for overlays`.

### Task 3: Apply `press` (A4 targets present on main)

**Files:**

- Modify: `src/lib/components/ui/button/button.svelte` (base: `transition-colors duration-fast` → `press`)
- Modify: `src/lib/components/ui/toggle/toggle.svelte` (base: `transition-[color,box-shadow]` → `press`)
- Modify: `src/routes/(admin)/dashboard/components/tag-chip.svelte:19` (`transition-colors duration-fast` → `press`)
- Modify: `src/routes/(public)/player/[osuId]/components/link-button.svelte` (`classes` uses `press`; the `<span>` variant renders without it)

Old-names button and profile card "⋯"/mod toggles don't exist on `main` yet; they get `press` in their own PRs (F1, F4).

- [ ] **Step 1:** Make the four edits. In `link-button.svelte` keep the base string without `press` and add it only on the `<button>` and `<a>` variants (e.g. `cn(classes, "press")`).
- [ ] **Step 2:** `bun check && bun lint && bun run test` → pass.
- [ ] **Step 3:** Commit `feat(ui): press feedback on buttons, toggles and chips`.

### Task 4: Page transitions and favicon (A6, A7)

**Files:**

- Modify: `src/routes/+layout.svelte` (`onNavigate`)
- Modify: `src/routes/layout.css` (view-transition rules)
- Modify: `src/lib/assets/favicon.svg`

- [ ] **Step 1:** `onNavigate`: drop the reduced-motion early return; set `document.documentElement.dataset.transition = navigation.from?.url.pathname === navigation.to?.url.pathname ? "same-page" : "page"`. Keep the 100ms skip timeout. Update the comment (motion and its reduced-motion version live in layout.css).
- [ ] **Step 2:** `layout.css`: `::view-transition-old(root)` → `vt-fade-out 100ms var(--ease-out) both`; `::view-transition-new(root)` → `vt-rise-in 200ms var(--ease-out) both` (`from { opacity: 0; translate: 0 8px }`); `vt-fade-in` keyframes; `:root[data-transition="same-page"]` old+new → `vt-fade-in 150ms` with the old one `animation-direction: reverse`; reduced motion → new page `vt-fade-in 150ms`. Leave the navbar/profile-header rules.
- [ ] **Step 3:** Favicon: the cursor mark in colour, `viewBox="3.4 0.5 20 20"`, `<title>BR Skins Hub</title>`; markup = Task 5's SVG body with gradient ids `trail`/`glow`/`hex` (same as `git show exp/ui-critique:src/lib/assets/favicon.svg`).
- [ ] **Step 4:** `bun check && bun lint` → pass.
- [ ] **Step 5:** Commit `feat(ui): page rise, same-page crossfade, cursor favicon`.

### Task 5: Navbar, wordmark, Log in (B) + verification

**Files:**

- Modify: `src/routes/(public)/components/navbar.svelte`
- Modify: `src/routes/(public)/components/user-icon.svelte`
- Modify: `src/routes/layout.css` (navbar comment: 300ms → 200ms)

- [ ] **Step 1:** `<nav>`: `transition-[max-width,background-color,box-shadow,border-radius] duration-200 ease-out motion-reduce:transition-none` instead of `transition-all duration-300`; inner div loses its transition, becomes `flex … justify-between px-2 max-sm:px-4 sm:grid sm:grid-cols-[1fr_auto_1fr]`; the invisible UserIcon spacer is removed; right column `justify-self-end`.
- [ ] **Step 2:** Left column: `<a href={resolve("/")} aria-label="BR Skins Hub, home" onpointerenter={spin}>` (`group … justify-self-start rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-color`) with the 24px SVG (`size-6 overflow-visible grayscale transition-[rotate,filter] duration-700 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0`, `style:rotate="{turns * 360}deg"`, ids `wm-trail`/`wm-glow`/`wm-hex`, values exactly as spec B1 / the experiment's navbar) and `<span aria-hidden class="text-body-strong leading-none tracking-[-0.01em] whitespace-nowrap max-sm:hidden"><span class="font-[750]">BR</span> Skins Hub</span>`. `let turns = $state(0)`; `spin()` increments unless `matchMedia("(prefers-reduced-motion: reduce)")` matches.
- [ ] **Step 3:** `user-icon.svelte` logged-out: `<Button variant="ghost" onclick={login}><IOsuStandard class="size-4" /> Log in</Button>`.
- [ ] **Step 4:** Fix the navbar view-transition comment in `layout.css` (its own 200ms transition).
- [ ] **Step 5:** `bun fmt && bun lint && bun check && bun run test` → all green.
- [ ] **Step 6:** Browser (visible pane, the user's dev server): 1280px and 375px, reduced motion off and on — wordmark hover spin + colour (colour only when reduced), centred links, Log in in view, no horizontal scroll, page change rise vs. profile tab crossfade, menus from the avatar dropdown, press on a button, favicon in the tab.
- [ ] **Step 7:** Commit `feat(navbar): cursor wordmark, three-column layout, ghost Log in`.
