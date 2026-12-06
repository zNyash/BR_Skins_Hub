# UI critique rebuild: everything kept from `exp/ui-critique`

The spec for rebuilding, cleanly and from `main`, everything the user kept from the UI critique
experiments of 2026-12-05/06. It is the single document to plan from; three narrower specs it
points to stay valid and carry their own detail.

- **Source of truth for verdicts:** `docs/superpowers/notes/2026-12-05-ui-experiment-notes.md`
  (git-excluded). This spec folds every row marked **keep** in. Rows still marked _pending_ were
  built, shown and never rejected, so they are **kept too** (the user asked for the spec over
  them; drop any by striking it here before planning). Rows marked **drop** are listed under
  Non-goals so nobody rebuilds them.
- **Reference implementation:** the `exp/ui-critique` working tree. Every section names its files
  there, so a builder can read the experiment's version while writing the clean one. It is
  **uncommitted**: snapshot it first (see Prerequisites) or it can be lost.
- **Why a rebuild and not a merge:** the branch mixes experiments, dropped variants (wordmark v2/v3,
  links row, aka line) and fixes stacked on fixes. A clean rebuild gives reviewable PRs, one
  concern each, with the tests written first.
- **Critique it answers:** `.impeccable/critique/2026-12-05T13-02-49Z__src-routes-public.md`
  (score 22/40, findings F1–F32); product context in `PRODUCT.md`.

## Prerequisites

1. **Snapshot the experiment.** Commit the whole `exp/ui-critique` working tree to that branch
   (one "wip: experiment snapshot" commit, never merged) so the reference survives switching to
   `main`. The rebuild branches are cut from `main`, not from it.
2. **Update local `main`:** `git pull` (local `main` is at `b03b2e2`; `origin/main` has PR #19,
   the bundled icons). Everything below assumes the icon bundling is in.
3. **Convex:** the dev deployment already has `playerSkins.main` / `.mods` (pushed from the
   experiment). Production gets them when the profile-card PR deploys; both fields are optional,
   so no migration.

## Global rules (every workstream)

- Svelte 5 runes; shadcn primitives restyled to Design System tokens; logic in plain tested `.ts`
  modules, components thin; `bun fmt`, `bun lint`, `bun check`, `bun run test` green; commits
  `type(scope): summary`; tell the user before opening a PR; PR body with the `pr` skill.
- 4px spacing grid; dark only; **no brand colour** (every profile recolours the page hue) except
  the yellow cursor mark.
- Motion: only `transform`/`translate`/`scale`/`opacity`/colours animate (exceptions named below);
  everything respects `prefers-reduced-motion` as "fewer and gentler" (fades stay, movement goes);
  the curve is the `--ease-out` token, never a hand-typed bezier.

---

## Workstream A — Foundations (do first)

**A1. Radius one step down** (`src/routes/layout.css`): `--radius-sm 2px`, `--radius-md 4px`,
`--radius-lg 6px`, `--radius-xl 8px`, shadcn `--radius 0.25rem`. Pills (badges) and squircle
avatars unchanged.

**A2. Phone gutter 16px:** `.section` → `flex w-full max-w-5xl flex-col gap-2 p-2 max-sm:px-4`;
the profile page's own containers `px-2 max-sm:px-4`.

**A3. Motion tokens** (`layout.css`), in a `@theme static` block so the variables always exist on
`:root` (component `<style>` blocks use them):

- `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (overrides Tailwind's, so the `ease-out` utility uses
  it everywhere);
- `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
  Existing utilities stay: `duration-fast` 100ms, `duration-base` 150ms.

**A4. `press` utility** (`@utility press`): transitions colour properties **and** `scale` over 100ms
`var(--ease-out)`; `&:active:not(:disabled, [aria-disabled="true"])` → `scale: 0.97`. It replaces
`transition-colors duration-fast` where used. Apply to: `ui/button` base, `ui/toggle`, dashboard
`tag-chip` remove button, link chips (not the non-clickable span variant), the profile card "⋯"
trigger and mod toggles, the old-names button. **Not** on cards or list rows (a large surface
shrinking reads as wobble). Document it in the Design System artifact as the press token.

**A5. Reduced motion + curve for shadcn overlays** (`layout.css`):

- unlayered `@media (prefers-reduced-motion: reduce) { [class*="animate-in"], [class*="animate-out"]
{ --tw-enter-scale: 1; --tw-enter-translate-x/-y: 0; --tw-exit-scale: 1; --tw-exit-translate-x/-y:
0 } }` — the fade stays;
- `@layer base { [class*="animate-in"], [class*="animate-out"] { --tw-ease: var(--ease-out) } }`.
- Menus grow from their trigger: add `origin-(--bits-floating-transform-origin)` to
  `select-content`, `dropdown-menu-content`, `dropdown-menu-sub-content`, `context-menu-content`,
  `context-menu-sub-content`.
- Small duration/curve fixes: switch thumb `transition-transform duration-fast ease-out`; tabs
  trigger `after:duration-fast`; progress bar `ease-linear`; settings colour toggle knob
  (`preferences-card.svelte`) moves with `translate-x-0`/`translate-x-5` instead of `left`.

**A6. Page transitions** (`+layout.svelte` `onNavigate`, `layout.css`):

- new page: `vt-rise-in` (opacity 0 → 1, `translate: 0 8px` → 0), 200ms `--ease-out`; old page:
  `vt-fade-out` 100ms;
- **same pathname** (profile tabs, `?q=`): `onNavigate` sets `<html data-transition="same-page">`,
  and CSS gives both snapshots a plain 150ms crossfade (the rise made the content under the tabs
  jump). Otherwise `data-transition="page"`;
- reduced motion: no early return any more; CSS swaps the new page to a plain 150ms fade;
- unchanged: the navbar's and profile header's own `view-transition-name`s, the 100ms
  "no frame → skip" safety timeout.

**A7. Favicon:** `src/lib/assets/favicon.svg` = the cursor mark (B1) in full colour, viewBox cropped
to the artwork (`3.4 0.5 20 20`), `<title>BR Skins Hub</title>`.

Tests: none new beyond existing suites (CSS); verify in a visible browser.

## Workstream B — Navbar, wordmark, Log in

Files: `src/routes/(public)/components/navbar.svelte`, `user-icon.svelte`.

- **Layout:** three columns (`sm:grid sm:grid-cols-[1fr_auto_1fr]`) so Players/Skins stay centred;
  the old invisible Login spacer is gone. Phone: mark at the left, links, Log in at the right,
  16px gutters (fixes Log in overflowing the viewport, F30).
- **B1. Wordmark:** a link to `/` (`resolve("/")`, `aria-label="BR Skins Hub, home"`) holding a 24px
  SVG of the user's osu! cursor plus the text `<span class="font-[750]">BR</span> Skins Hub`
  (`text-body-strong leading-none tracking-[-0.01em]`, hidden below `sm`). SVG (viewBox 0 0 24 24,
  `overflow-visible`): four trail dots on a clockwise arc, oldest first —
  (9.25,17.89) r1.6 op .25 · (5.72,13.68) r2 op .42 · (6.68,8.27) r2.4 op .62 · (11.43,5.52) r2.8 op
  .85 — filled with a radial gradient `#ffffc8 → #ffff00 (0.9 at 45%) → transparent`; the head at
  (16.6,7.4): glow circle r6.4 (`#ffff00` 0.45 → 0), hexagon
  `16.6,3.2 20.24,5.3 20.24,9.5 16.6,11.6 12.96,9.5 12.96,5.3` filled `#ffffa8 → #f2e600`, stroke
  `#ffff6e` 0.6, facet lines from the centre to each vertex (`#ffffc0` 0.4, 0.6 opacity), centre dot
  r1 `#ffffe6`. Copy the exact markup from the experiment's `navbar.svelte`.
- **Behaviour:** rests `grayscale`; on hover or keyboard focus colour fades in while it spins:
  `transition-[rotate,filter] duration-700 ease-out`, `style:rotate="{turns * 360}deg"`,
  `onpointerenter` does `turns++` unless reduced motion (one-way: leaving never turns it back; it
  keeps adding turns). Reduced motion: colour fade only.
- **Float on scroll:** keep the existing behaviour, but transition only
  `max-width, background-color, box-shadow, border-radius` over 200ms `ease-out`,
  `motion-reduce:transition-none` (was `transition-all duration-300` on two elements). Fix the
  layout.css comment that still says 300ms.
- **Log in:** ghost button, osu! circle icon (`IOsuStandard`), text "Log in".

## Workstream C — Skin card and carousel (`/skins`, dashboard)

Files: `src/lib/components/skin/skin-card.svelte`, `image-carousel.svelte`, `avatar.svelte`,
`src/routes/(public)/skins/+page.server.ts`.

- **Carousel:** rebuilt on native scroll snapping (swipe on touch; fixes the Firefox squeeze).
  Images only get a `src` when someone may look (first one, then the shown one ± 1 once hovered,
  focused or swiped). Arrows wrap around, smooth scroll (instant with reduced motion); in lists
  arrows show on hover only, never on touch (`pointer-coarse:hidden`), out of the tab order; on
  the skin page always shown. Indicator: one accent "position thumb" `h-0.5`, width `100/n %`,
  `translateX(index * 100%)`, 300ms ease-out, `motion-reduce:transition-none` (no grey ticks).
  New optional prop `onopen(index, slideElement)`: when set (skin page), each slide is a
  `<button aria-label="View preview N full size" class="cursor-zoom-in">`.
- **Card:** one link: the title link stretches over the info area (`after:absolute after:inset-0`),
  images link with the mouse only (`tabindex=-1`, `aria-hidden`) → one tab stop per card. Title
  `line-clamp-2`. Footer: "used by" — up to 3 avatars (`size="xs"`, 24px, new avatar size) in an
  `AvatarGroup` + "name +N" — and the download count. Removed: copy-link button, relative date,
  separator line. Hidden skins: dimmed image + eye-off badge.
- **Data:** `/skins` load uses `skins.listWithPlayers`, trimmed to `{ osu_id, name }` per player.

Tests: carry `image-carousel.svelte.test.ts` ("opens the viewer on the image clicked").

## Workstream D — Skin page, downloads, image viewer

Files: `src/routes/(public)/skins/[skinId]/+page.svelte` / `+page.server.ts`,
`src/lib/server/drive.ts`, `src/lib/components/skin/image-viewer.svelte`, `viewer.ts`.

- **Layout:** ≥1024px preview left, an 18rem info panel right
  (`lg:grid-cols-[minmax(0,1fr)_18rem]`); phone: panel under the preview, title full width.
  Panel: `h1` + "by author", a `dl` (Downloads / Added with `RelativeTime`), **Download .osk**
  (full width) + a link-icon copy button (`aria-label`), "Used by N players" list.
- **Used by rows:** `ListRow` with `size="sm"` avatars (40px) and `text-name` names (user request);
  empty state is the heading text "No players are using this skin yet.".
- **Download feedback:** optimistic count + the arrow's `download-drop` keyframes (drops out the
  bottom, back in from the top, 0.5s `--ease-out`; none with reduced motion). No toast.
- **Drive downloads in place:** `directDownloadUrl(url)` in `drive.ts` turns a Drive file link into
  `https://drive.usercontent.google.com/download?id=<id>&export=download&confirm=t` (returns null
  otherwise); the load returns `downloadInPlace`, and the button gets `target="_blank"` only when
  it's false. Stored URLs are unchanged. (Probe: 164/164 Drive files download; `uc?export=download`
  hit the virus-scan page for 21, not size-based.) Tests in `drive.test.ts`.
- **Image viewer** — full spec: `2026-12-06-image-viewer-design.md` (option B). Summary: bits-ui
  Dialog; top bar (name, author, "3 / 6", the page's Download button passed as a snippet so the
  count and animation are shared, close); image `object-contain` in a scroll-snap strip (swipe);
  arrows hidden on touch; thumbnail strip with `aria-current`; ← → keys, Esc, clicks on any empty
  area (beside the image, empty parts of the top bar and the strip) close it; 200ms fade + 97% →
  100% open (fade only with reduced motion). Corrections from review, must be in the rebuild:
  - scroll-driven index changes are debounced 120ms and **never** call `scrollTo` (a flag skips
    the effect), so a resting finger is never fought;
  - focus returns to the opening slide via `onCloseAutoFocus` + the `opener` element (Safari
    doesn't focus clicked buttons).
    Tests: `viewer.test.ts` (`wrapIndex`), `image-viewer.svelte.test.ts` (open index, keys/arrows/
    thumbnails, swipe never re-scrolls, focus return, single image, empty-area close).

## Workstream E — Search

Full spec: `2026-12-05-search-filter-cards-design.md`; plan: `2026-12-05-search-filter-cards.md`.
Summary: filter **cards** instead of item rows (filter · one-line description · example);
`has:` (players: `setup[:kind]`, `links[:platform]`, `bio`; skins: `players`, `players(n)`);
`key:word(value)` compares (`downloads:over(100)`, `updated:before(2024-02-01)`); `>`/`<` removed;
`!` or `-` excludes; skin free text matches the author; Ctrl/Cmd+Enter opens the first result;
`SearchEmpty` ("No X found · Nothing matches "…" · Clear search") on `/`, `/skins`, profile Skins
and dashboard lists (dashboard says "No X yet." with no query); plain placeholders.

Additions after that spec (keep):

- **Ctrl+Space** opens a closed panel without typing a space; match `event.code === "Space"`
  (with an input method running, Chromium reports `key` as "Process"). Tests for both.
- **`has:setup:full`**: keyboard, monitor, in-game and PC cards filled **and** tablet **or**
  mouse (user: either, not both). Kind label "Filled every card (tablet or mouse)"; the `setup`
  thing's label "Filled any setup card · add :mouse, :full…". Test in `list-query.test.ts`.
- Final-review fixes from that build (already in its plan's ledger): a final card adds a trailing
  space; `has:` cards explain themselves; footer "-key:value or !key:value excludes".

## Workstream F — Profile page

Files under `src/routes/(public)/player/[osuId]/`.

**F1. Header** (`+page.svelte`): the name alone (`truncate text-page-title`), followed — when the
player has old osu! names — by a quiet `size-8` icon button (`history` icon, `aria-label` and
title "Old names", `press`) opening `$comp/popover.svelte` with a "Also known as" label and the
names as a list (the hidden popover-on-the-name is gone, F27). The view count (`players.views`,
already counted, never shown before) sits on the header's empty right side: eye icon +
`viewsLabel(views)` ("1,234 profile views", "1 profile view", hidden at 0) in `text-caption
text-text-muted tabular-nums`. Name and views share a `justify-between` row that stacks below `sm`
(`max-sm:flex-col`) so the name keeps its width on phones. Helper: `skin-card-meta.ts`
(`viewsLabel`), tested.

**F2. Sidebar** (`profile-sidebar.svelte`, `link-button.svelte`):

- No bio, description or links (and not editing) → no sidebar; the skins take the full width.
- Phone: bio stays on top (user); sidebar full width (`max-md:max-w-none`).
- **Links card on phones** (unchanged from `md` up): a card like Bio — header button (full width,
  `min-h-11`, `aria-expanded`/`aria-controls`) with "Links" in the card-title style, the platform
  icons (muted, fading out while open) and a chevron; open, the link buttons sit inside, 40px
  tall (`max-md:h-10`) on `bg-layer-2`. Motion (component `<style>`, phones only): grid rows
  `0fr → 1fr` 220ms `--ease-out`; buttons fade + rise 4px, staggered 30ms from 40ms in (the one
  stagger in the app — keep it there and nowhere else); closing fades buttons in 120ms;
  `visibility` delayed to the end of the fold so closed links are out of the tab order; chevron
  turns with the card; reduced motion: plain fade. `grid-template-rows` is the sanctioned
  height exception.
- **Link chips** (`LINK_NAMES` in `src/lib/links.ts`: X, Twitch, Kick, YouTube, GitHub, Discord,
  Website): `title` and `aria-label` "Twitch: znyash" (F28, option A — chips look unchanged).
- **Discord chip copy feedback:** the username never changes; only the icon does — three icons
  stacked in one grid cell crossfade (opacity + `scale 0.5 → 1` + 2px blur, 200ms `--ease-out`):
  Discord → green check for 1.5s, or → red alert alongside the error toast. Hidden
  `aria-live="polite"` region says "Copied"; `aria-label` "Discord: name, copy username"; no red
  chip background. Reduced motion: icons only fade.

**F3. Tabs** (`profile-tabs.svelte`, `ui/tabs/tabs-list.svelte`, `tabs-trigger.svelte`):

- A visitor with only the Skins tab and nothing to edit sees no tab bar (the "x of y shown" line
  carries the count).
- "Show hidden skins (N)" → "Show all skins (N more)" / "Show fewer skins", no eye icon (hiding
  tidies, it isn't private, F1).
- **Sliding underline** (line variant only): `tabs-list` draws one `data-slot="tabs-indicator"`
  bar (`h-0.5 w-px origin-left bg-accent-color`, `top-0 left-0`) placed with
  `translate: x y` + `scale: width 1`, gliding 200ms `ease-out` (`motion-reduce:transition-none`);
  first placement jumps. Measure by **layout** — sum `offsetLeft/offsetTop` up to the list (a
  reorder's flip transforms must not count) — and put it under the active tab's own row
  (`y = offsetTop + offsetHeight - 2`, so wrapped rows work). Re-measure on a MutationObserver
  (`data-state`, children), a ResizeObserver on the list and every trigger (re-attached when tabs
  change), and `document.fonts.ready`; guard against running after cleanup. Until it is placed the
  list has no `data-indicator`, and each trigger keeps its own `after:` underline (CSS:
  `[data-slot=tabs-list][data-indicator] [data-slot=tabs-trigger]::after { opacity: 0 }`), so
  the server-rendered page shows one. The bar has `view-transition-name: tabs-indicator`
  (group 200ms `--ease-out`) so a tab switch's crossfade shows one bar sliding. Tests:
  `tabs-list.svelte.test.ts` + harness (follows the active tab; ignores a transformed tab; list
  gets `data-indicator`).

**F4. Profile skin card** — full spec: `2026-12-06-profile-skin-card-design.md`, plan of the same
date. Summary: separate `profile-skin-card.svelte` (layout D) with mod tags top-left on the image
(inverse style: `--text` background, `--surface` text, 11px mono bold, `rounded-sm`, shadow
`0 0 0 1px oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.6)`), Main badge beside the title,
"author · Mon YYYY" · 👥+N (title lists the names) · downloads; "⋯" popover (shadcn Popover,
added with `bunx shadcn-svelte@latest add popover`, restyled `bg-layer-2 shadow-float rounded-lg
p-3 w-64`) in Edit mode for owner or admin with Main / "Hide from my page" switches and the seven
mod toggles; `playerSkins.main` / `.mods`; `players.get` returns `main`, `mods`, `others`;
`players.updateSkin` + `PATCH /api/players/[id]/skins/[skinId]` (owner-or-admin twice, 404 for a
skin the player doesn't use). Drag handle top-right next to ⋯, solid `bg-layer-2 shadow-float`.
Correction from review, must be in the rebuild: **saves go one at a time per card** (queue the
latest state, reload once the queue drains, failure resets to the server's values); `saveSkin`
itself doesn't reload.

**F5. Setup tab** (`setup-panel.svelte`, `setup-card.svelte`, `$comp/card.svelte`):

- Device name is the card title, the device type follows in small muted text (`Card` gains
  `caption`); no model tile in the body.
- Device photo (catalog) replaces the header icon (`Card` gains `image`); hover/tap opens a 256px
  photo popover. No empty grey image slot.
- Values the player didn't set are hidden (no "–" tiles), PC rows too.
- Tiles: `flex flex-wrap gap-3`, each `flex-1 basis-32` (`basis-64` for long values like switch or
  frame limiter), `h-18`, so rows fill without holes. Keyboard: big image + model block removed.
- Rapid-trigger tiles relabelled "RT press" / "RT release" when split; the tablet diagram is no
  longer tied to the left column's height.

## Workstream G — Home player list

Files: `src/routes/(public)/+page.svelte`, `+page.server.ts`, `skin-counts.ts`.

- Each row's trailing side: "N skins" (shown skins only) and, under it, small icons
  (`size-3.5`, `CARD_INFO` icons from `setup-panel.svelte`, Setup-tab order) for each filled setup
  card, with a title per icon and a `role="img"` label "Setup: Keyboard, Tablet, …".
- The load also fetches `skins.listWithPlayers` and counts with `skinCounts(skins)` (hidden
  relations left out), adding `skin_count` to each player; `depends("app:players", "app:skins")`.
  Test: `skin-counts.test.ts`.

## Workstream H — Error page

`src/routes/+error.svelte`: a path under `/skins` offers "Back to skins" (`/skins`), anything else
"Back to players" (F23).

## Workstream I — Dashboard motion

- **Phone editor drawer** (`list-pane.svelte`): slides up when it becomes `flex`
  (`@starting-style { translate: 0 100% }`, `translate 250ms var(--ease-drawer)`, no slide with
  reduced motion); overlay fades in 200ms. The slide uses `translate`, separate from the swipe's
  inline `transform`; while swiping (`.swiping`) the transform doesn't transition, otherwise it
  snaps back 150ms `--ease-out`.
- **Unsaved bar shake** (`unsaved.svelte.ts`, `unsaved-bar.svelte`): the store counts `shakes`;
  the bar plays the shake with `element.animate()` (translateX ±8px at 20/40/60/80%, 600ms
  ease-in-out) on each new count (ignoring counts from before it mounted), none with reduced
  motion (the red ring stays). Removes the `.unsaved-shake` class + keyframes, which also stops the
  bar's slide-in from replaying. Test: "counts each blocked attempt".
- **Rail** (`shell/rail.svelte`): width and label fades don't animate when opened by keyboard
  focus (`has-[:focus-visible]:transition-none`); hover keeps `duration-base ease-out`.

---

## Suggested PR order

Each is independent once A is in; sizes are rough.

1. **A + B** — foundations, navbar, wordmark, favicon, Log in, gutters, radius (small, visual).
2. **C + D (without the viewer)** — skin card, carousel, skin page, Drive downloads.
3. **D viewer** — image viewer (needs C's `onopen`).
4. **E** — search (biggest logic change; its own plan exists).
5. **F1–F3, F5, G, H** — profile header/sidebar/tabs, Setup tab, home rows, 404.
6. **F4** — profile skin card (schema + route; its own plan exists).
7. **I** — dashboard motion.

## Non-goals (dropped or parked — don't rebuild)

- Dropped: wordmark v2 ("BR" block, looked like Petrobras) and v3 (monochrome circle); grey
  carousel ticks; skins-before-bio on phones; the one-row links strip; the "aka" line and views
  under the name; a Privacy footer; link-chip options B/C; a brand colour.
- Parked: About page (needs the user's copy), NM/DT skin variants, download sizes (needs `size`
  stored + backfilled), author links, several download sources, per-player skin notes.
- Search non-goals from its spec (no `contains:`, no Discord message words, no pills in the input).

## Deferred minors (known, accepted for now)

- Search: `has:setup:` underlines until a kind is typed; `has:setup(` shows the number hint; `(`
  in an unquoted text value hides value suggestions; picking a word card mid-token drops the typed
  value; Tab inside `over(10` doesn't close the `)`.
- Profile card: `players.get` refetches shared players per skin; focus lost after hiding with "Show
  all skins" off; popover without an accessible name and ungrouped mod toggles; "+N" names only
  in a mouse tooltip; mod tag row without a max width.
- Viewer: clicking a not-yet-loaded image closes; arrow keys don't move focus within the strip;
  hidden carousel slides are tab stops; duplicate preview URLs would break keyed lists; the
  carousel doesn't follow the viewer's last image.
- Motion: page transition durations differ (100 out / 200 in → slight dip); shadcn overlays animate
  at tw-animate's 150ms default because `duration-fast` doesn't set `--tw-duration`.

## Verification (each PR)

- Unit/component tests listed per workstream; full suite green.
- Browser, **visible** pane or a real browser (a hidden pane freezes animations and swallows keys):
  1280px and 375px, no horizontal scroll; reduced motion on (DevTools rendering) → fades only.
- Feel-checks: page change rise, tab underline slide and same-page crossfade, links card fold,
  drawer slide-up, viewer open/close and swipe on a phone, Discord copy, press on buttons.
