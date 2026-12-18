# Player Themes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Players build a color theme with the generator's controls. Everyone visiting their profile sees it, and two toggles let them see it on the rest of the site and on other players' pages.

**Architecture:**

- **Storage:** each theme is stored as JSON text in a new `playerThemes` table.
- **Where themes are read:** the viewer's own look comes back from the existing `auth.getUser` call. The profile owner's look comes with `players.get` / `getOwn`, which are already cached for 5 minutes. `players.list` never includes themes.
- **Picking and drawing:** one pure function (`pickLook`) decides which look a page shows, and the root layout writes it as CSS variables into the server-rendered `<style>`. The client re-runs the same function when an editor draft is previewed.
- **Shared code:** the generator's color logic and controls move to shared folders, so the dashboard page and the profile editor use one copy.

**Tech Stack:** SvelteKit 5 (runes), Convex (+ convex-test), valibot, Vitest (server + Playwright client projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-18-player-themes-design.md`

## Global Constraints

- **Colors only.** A player theme is the generator's `Theme` without `radius` and `motion`. Import drops those two fields.
- **Theme JSON size:** 32 KB at most, checked in the API route and again in Convex.
- **What reaches the CSS:** only values re-emitted by `tokenCss`, plus alias `var(--<palette-name>)` refs from the picklist. No player string reaches the CSS unparsed.
- **`chroma_scale`:** 0–2, missing = 1. It only applies when there's no theme.
- **The two toggles:**
  - Toggle 1 = existing `site_hue_off` (missing = on).
  - Toggle 2 = `replace_others` (missing = off).
  - Toggle 2 needs toggle 1 on, and turning toggle 1 off clears toggle 2. Convex enforces both.
- **Permission:** new `themes.edit` in `PERMISSIONS`, with lowest role `admin`.
- **Readability never blocks a save.** Failing contrast shows warnings, plus one notice on save.
- **Copying:**
  - Only when the source is `copyable` and `isPublic`, and the copier has their own page and isn't the source.
  - It copies the source's theme and its hue.
  - It's a snapshot; later changes to the source don't follow.
  - `copied_from` is cleared by the copier's next save.
- **Writes** follow the API route pattern in CLAUDE.md (`requireUser` / `requirePermission` → `parseBody` → `mutateAsServer` → 204). The session's ids go after the body spread.
- **UI and copy:**
  - Svelte 5 runes, the 4px spacing grid, Design System tokens.
  - Every new string goes in both en and pt (`src/lib/i18n/dict/{en,pt}/`), with a `note` in en.
- **Branch:** work on branch `feat/player-themes` in the main checkout, because the user's dev server must see it. Before opening a PR, ask the user, then use the `create-pull-request` skill.
- **Commits:** `type(scope): summary`, with no Co-Authored-By line. The pre-commit hook must pass; never use `--no-verify`.
- **Tests:** keep them lean. Every test asserts (`expect.requireAssertions`).

## Review Focus

1. **A hand-picked color carrying CSS** (e.g. `red;}body{display:none}`) must be rejected at parse, and the page `<style>` never contains it. Owned by Task 2.
2. **Stored theme JSON that no longer parses** (old version, hand-edited row) must render the site default for that player, not a 500. Owned by Task 3 (`lookFromStored`).
3. **Toggle 2 left on after toggle 1 is turned off** must be cleared, and setting toggle 2 while toggle 1 is off must fail. Owned by Task 4.
4. **Copying from a player who hid their page or stopped allowing copies** (button still on a stale page) must fail with 403/404 and change nothing. Owned by Task 4.
5. **A theme whose owner has no hue** (`hue: null`): tokens set to follow the page hue use `SITE_HUE`, and copying it sets the copier's hue to `null`. Owned by Tasks 3 and 4.

---

### Task 1: Move the theme logic and controls to shared places

No behavior changes. The dashboard page keeps working exactly as before.

**Files:**

- Move (`git mv`) `src/routes/(admin)/dashboard/theme/{apca,bezier,color,contrast,default-theme,draft,emit,model,resolve,theme-json}.ts` and their `*.test.ts` → `src/lib/theme/`.
- Move `src/routes/(admin)/dashboard/theme/components/*` (including `__tests__/`) → `src/lib/components/theme/`. Leave `preview.svelte` and its test in the dashboard folder (only the dashboard uses them).
- Modify: `src/routes/(admin)/dashboard/theme/+page.svelte`, `src/lib/theme-color.ts`, `page.svelte.test.ts`, and every moved file's relative imports (`../model` → `$lib/theme/model`).

**Interfaces:**

- Produces: `$lib/theme/<module>` (same exports as today) and `$comp/theme/<component>.svelte`.

- [ ] **Step 1:** `git mv` the files listed above.
- [ ] **Step 2:** Rewrite the imports, then run `rg "dashboard/theme/" src`. Expected: matches only inside `src/routes/(admin)/dashboard/theme/` itself.
- [ ] **Step 3:** Run `bun check` and `bunx vitest run src/lib/theme src/lib/components/theme "src/routes/(admin)/dashboard/theme"`. Expected: 0 errors, all PASS.
- [ ] **Step 4:** Commit with `refactor(theme): move the generator's color logic and controls to shared folders`.

### Task 2: The player theme format

**Files:**

- Create: `src/lib/theme/player-theme.ts`, `src/lib/theme/player-theme.test.ts`
- Modify: `src/lib/theme/emit.ts` (split out the color declarations)

**Interfaces:**

- Produces:
  - `type PlayerTheme = Omit<Theme, "radius" | "motion">`
  - `type ThemeFile = { theme: PlayerTheme; hue: number | null }`
  - `parseThemeFile(raw: string, t?: Translate): { ok: true; file: ThemeFile } | { ok: false; error: string }`. This is for Import, the API body and stored rows. It accepts a full generator theme JSON (and drops `radius` and `motion`), or `{ version: 1, theme, hue }` as written by the export.
  - `exportThemeFile(file: ThemeFile): string`, pretty JSON in the `{ version: 1, theme, hue }` shape.
  - `colorDeclarations(theme: PlayerTheme): [name: string, value: string][]`. These are the palette and alias entries of today's `themeDeclarations`; `themeDeclarations` now calls it.
  - `scaleChroma(theme: PlayerTheme, scale: number): PlayerTheme`. It multiplies every `derived` token's chroma (`fixed.c` and `follow.factor`), the layer chroma series `from`/`to` and the layer chroma, and leaves `manual` tokens alone.
  - `THEME_MAX_BYTES = 32_768`.

- [ ] **Step 1: Write the failing tests**
  - `parses a full generator theme and drops radius and motion`: `parseThemeFile(JSON.stringify(DEFAULT_THEME))` is ok, and its `file.theme` has neither `"radius"` nor `"motion"`, with `file.hue === null`.
  - `round-trips an exported file`: `parseThemeFile(exportThemeFile({ theme, hue: 120 }))` deep-equals `{ theme, hue: 120 }`.
  - `rejects a hand-picked color carrying CSS`: a theme whose `text` is `{ kind: "manual", css: "red;}body{display:none}" }` gives `ok: false`.
  - `rejects more than THEME_MAX_BYTES`: a string of `THEME_MAX_BYTES + 1` bytes gives `ok: false`.
  - `colorDeclarations emits no radius, motion or duration`: none of the names start with `radius`, `ease` or `duration`, and every value matches `/^(oklch\([\d.% ]+(\/ [\d.]+)?\)|var\(--[a-z0-9-]+\))$/` (adjust to `formatOklch`'s exact output and hue syntax).
  - `scaleChroma(…, 0) leaves no chroma`: every derived token resolved through `resolvePalette` has `c === 0`, and manual tokens are unchanged.
- [ ] **Step 2:** Run `bunx vitest run src/lib/theme/player-theme.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement the module, reusing `theme-json.ts`'s valibot pieces. Export the `token`, `series` and other sub-schemas from there, and build a `playerThemeSchema` without `radius`/`motion`.
- [ ] **Step 4:** Run the same command, plus `bunx vitest run src/lib/theme`. Expected: PASS.
- [ ] **Step 5:** Commit with `feat(theme): player theme format, color-only declarations and chroma scaling`.

### Task 3: The look rules

This replaces `pickHue`.

**Files:**

- Create: `src/lib/look.ts`, `src/lib/look.test.ts`, `src/lib/look-preview.svelte.ts`
- Delete: `src/lib/hue.ts` (and its test if one exists), `src/lib/hue-preview.svelte.ts`
- Modify: `src/lib/theme-color.ts` (`themeColor` takes a `Look | null`), plus every user of `huePreview` and `pickHue` (`rg "huePreview|pickHue" src`).

**Interfaces:**

- Consumes: `PlayerTheme`, `parseThemeFile`, `colorDeclarations` and `scaleChroma` from Task 2, and `DEFAULT_THEME` from Task 1.
- Produces:
  - `type Look = { hue: number | null; chroma: number; theme: PlayerTheme | null }`
  - `isEmptyLook(look: Look | null): boolean`. True when the look is null, or has `hue === null`, `chroma === 1` and `theme === null`.
  - `lookFromStored(hue: number | null | undefined, chroma: number | undefined, themeJson: string | null | undefined): Look`. It parses with `parseThemeFile`, and a failed parse gives `theme: null`.
  - `pickLook(args: { preview: Look | null; page: Look | null | undefined; viewer: Look | null; useMine: boolean; replaceOthers: boolean }): Look | null`. Here `page === undefined` means "not a profile page" and `null` means "a profile with nothing set".
  - `lookStyle(look: Look | null): string | null`. It returns `html:root{--hue:H;--name:value;…}`, or null for an empty look. It skips `--hue` when `hue` is null. With no theme and `chroma !== 1`, it uses `colorDeclarations(scaleChroma(DEFAULT_THEME, chroma))`.
  - `themeColor(look: Look | null): string`, the accent as hex.
  - `lookPreview = $state<{ value: Look | null }>({ value: null })`.

- [ ] **Step 1: Write the failing tests** (`look.test.ts`):
  - `preview wins everywhere`.
  - `on a profile the owner's look shows`: `page = A`, `viewer = B`, `useMine`, `!replaceOthers` → A.
  - `a profile with nothing shows the default, never the visitor's look`: `page = null` → null.
  - `replace others shows the viewer's look on a profile`: `page = A`, `viewer = B`, `replaceOthers` → B.
  - `replace others with an empty viewer look keeps the owner's look`.
  - `off a profile: viewer's look only when useMine`: undefined page → B with `useMine`, null without.
  - `lookFromStored ignores a theme that no longer parses`: `lookFromStored(10, 1, "{bad")` → `{ hue: 10, chroma: 1, theme: null }`.
  - `lookStyle is null for an empty look and sets only --hue for a plain hue`.
  - `lookStyle with a theme and no hue leaves --hue to the site`: the output doesn't contain `--hue`.
- [ ] **Step 2:** Run `bunx vitest run src/lib/look.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `look.ts` and `look-preview.svelte.ts`.
  - In `+layout.svelte`, replace the `pickHue`/`hue` derivation with `pickLook`. `page` comes from `page.data.page_look` and `viewer` from `data.user?.look` (both added in Task 5; until then pass `undefined`/`null`).
  - Render `{@html \`<style>${lookStyle(look)}</style>\`}`when it isn't null, and`themeColor(look)` in the meta.
  - Keep the `afterNavigate` reset, now clearing `lookPreview`.
  - Point `colors-card.svelte` at `lookPreview` (`{ hue, chroma: 1, theme: null }`) until Task 6 replaces it.
- [ ] **Step 4:** Run `bunx vitest run src/lib` and `bun check`. Expected: PASS, 0 errors.
- [ ] **Step 5:** Commit with `feat(theme): look rules for profile, site and preview colors`.

### Task 4: Convex data, permission and mutations

**Files:**

- Modify: `convex/schema.ts`, `convex/lib/roles.ts`, `convex/auth.ts`, `convex/players.ts`, `convex/deleted.ts`
- Create: `convex/themes.ts`, `convex/themes.test.ts`

**Interfaces:**

- Schema:
  - New `playerThemes`: `{ player_id: v.id("players"), theme: v.string(), copyable: v.boolean(), copied_from: v.optional(v.id("players")), updated_at: v.number(), updated_by: v.number() }`, with `.index("by_player", ["player_id"])`.
  - `players.chroma_scale: v.optional(v.number())`.
  - `authUsers.replace_others: v.optional(v.boolean())`.
- `PERMISSIONS["themes.edit"] = "admin"`.
- `convex/themes.ts`. Each mutation checks `theme.length <= 32_768` (`fail(413, "errors.theme.too_large")`), and the API route has already validated the content.
  - `saveOwn = serverMutation({ actor_osu_id, theme: v.string(), hue: v.union(v.number(), v.null()), copyable: v.boolean() })`. It upserts the row (clearing `copied_from`) and patches `players.hue`.
  - `removeOwn = serverMutation({ actor_osu_id })`.
  - `copy = serverMutation({ actor_osu_id, from_osu_id })`. It fails 403 `errors.player.no_own_page` without a page, 400 for self, and 404 `errors.theme.not_found` when the source isn't `isPublic`, has no row, or isn't `copyable`. It upserts the copier's row `{ theme, copyable: false, copied_from: source._id }` and sets the copier's `players.hue = source.hue ?? undefined`.
  - `saveFor = staffMutation("themes.edit")({ player_id, theme, hue, copyable })` and `removeFor = staffMutation("themes.edit")({ player_id })`. They do the same as the own versions for another player and record `updated_by = ctx.actorOsuId`.
- `auth.getUser` also returns `chroma_scale`, `replace_others` and `theme: string | null` (the viewer's own row).
- `auth.setUseMyColor` becomes `setPreferences({ actor_osu_id, use_my_color?: boolean, replace_others?: boolean })`:
  - turning `use_my_color` off also clears `replace_others`;
  - `replace_others: true` while toggle 1 is off fails 400 `errors.prefs.needs_site_theme`.
- `playerPage` (used by `get`/`getOwn`) adds `theme: { json: string; copyable: boolean; copied_from_name: string | null } | null`. `copied_from_name` is null unless that player `isPublic`.
- `updateOwnProfile` accepts `chroma_scale: v.optional(v.number())`, clamped to 0–2.
- `purgePlayer` deletes the player's `playerThemes` row.

- [ ] **Step 1: Write the failing tests** (`themes.test.ts`, set up like `players.test.ts`):
  - `saveOwn stores the theme and the hue, and clears copied_from`.
  - `copy takes the theme and the hue, and records the source`.
  - `copy fails when the source isn't copyable, is hidden (disabled_at), or is yourself`, with no row written.
  - `saveFor needs themes.edit`: a moderator gets 403 and an admin succeeds, with `updated_by` set.
  - `setPreferences clears replace_others when the site theme is turned off`.
  - `setPreferences refuses replace_others while the site theme is off`.
  - `purge deletes the theme row` (add to `deleted.test.ts`).
  - `players.get returns copied_from_name null when that player is hidden`.
- [ ] **Step 2:** Run `bunx vitest run convex/themes.test.ts convex/deleted.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Add the new `errors.*` keys to the i18n dicts. Run `bunx convex dev --once` so `_generated` picks up `themes.ts`.
- [ ] **Step 4:** Run `bunx vitest run convex` and `bun check`. Expected: PASS, 0 errors (fix callers of the renamed `setUseMyColor`).
- [ ] **Step 5:** Commit with `feat(theme): store player themes, copying, staff edits and two site-theme toggles`.

### Task 5: API routes and server loads

**Files:**

- Create: `src/routes/api/me/theme/+server.ts` (PUT, DELETE), `src/routes/api/me/theme/copy/+server.ts` (POST), `src/routes/api/players/[id]/theme/+server.ts` (PUT, DELETE)
- Modify:
  - `src/lib/server/schemas.ts`: `themeBody`, a string of at most `THEME_MAX_BYTES` whose `parseThemeFile` must succeed, with a 400 naming `theme`.
  - `src/routes/api/me/preferences/+server.ts`: body `{ use_my_color?, replace_others? }`.
  - `src/routes/api/me/profile/+server.ts`: `chroma_scale` (0–2).
  - `src/lib/types.ts`: `AuthUser` drops `hue` and gains `look: Look`, `replace_others: boolean`.
  - `src/routes/+layout.server.ts`.
  - `src/routes/(public)/player/[osuId]/+page.server.ts`: adds `page_look: Look` and `page_theme: { copyable, copied_from_name } | null`, and drops `page_hue`.
  - `src/routes/+layout.svelte`: wires `page_look` / `user.look` into `pickLook`.
  - `src/lib/api.ts` callers, if types break.

**Interfaces:**

- Bodies:
  - `PUT /api/me/theme` takes `{ theme: string, hue: number | null, copyable: boolean }`.
  - `POST /api/me/theme/copy` takes `{ osu_id: number }`.
  - Staff `PUT` takes the same as the own `PUT`.
- The routes store the canonical JSON `JSON.stringify(parsed.file.theme)`, not the raw body. `hue` is sent separately.
- The staff routes use `requirePermission(event, "themes.edit")`.
- `+layout.server.ts`: `user.look = lookFromStored(authUser.hue, authUser.chroma_scale, authUser.theme)`.

- [ ] **Step 1:** Write one test per new pure helper only, if any is added. The routes are thin and are covered by Task 4's Convex tests and Task 9's browser check.
- [ ] **Step 2:** Implement the routes and loads. Every write already clears the server cache through `hooks.server.ts`, so confirm it covers the new paths.
- [ ] **Step 3:** Run `bun check` and `bun run test`. Expected: 0 errors, PASS.
- [ ] **Step 4:** Run `bun run dev` (with `bunx convex dev` running) and open `/player/<owner osu id>`. Expected: it renders as before, with the same colors.
- [ ] **Step 5:** Commit with `feat(theme): theme API routes, and loads carry the profile's and the viewer's look`.

### Task 6: Theme card and the two toggles

**Files:**

- Create: `src/routes/(public)/player/[osuId]/components/theme-card.svelte` (it replaces `colors-card.svelte`, which you delete)
- Modify: `settings-tab.svelte`, `preferences-card.svelte`

**Interfaces:**

- Consumes: `lookPreview` (Task 3), `data.page_theme` and `player.theme` (Task 5), and `openThemeEditor()` from Task 7. Until Task 7 lands, make this a prop callback the profile page passes down; it's a no-op at first.

**Theme card:**

- The hue picker, registered with `registerEditor` as `colors-card` is today, previewing through `lookPreview`.
- An **Intensity** slider (`@brskins/ui/primitives/slider`, 0–200%, step 5%), shown only while the player has no theme. It's saved through `/api/me/profile` `chroma_scale` from the same unsaved bar.
- **Edit theme** opens the editor (`openThemeEditor`).
- **Remove theme** asks first (`askConfirm`), then calls `DELETE /api/me/theme`.
- **Allow others to copy** is a switch (`@brskins/ui/primitives/switch`). It saves at once through `PUT /api/me/theme`, sending the current theme and hue with the new `copyable`.
- **"Based on X's theme"** shows while `copied_from_name` is set.

**Preferences card:**

- Two switches: "My theme is my site theme" (`use_my_color`) and "Replace other players' themes" (`replace_others`, disabled while the first is off).
- Each saves at once through `PATCH /api/me/preferences`, then calls `invalidateAll()` as today.

- [ ] **Step 1:** Build both cards. Add the i18n keys in en and pt.
- [ ] **Step 2:** Run `bun check`. Expected: 0 errors.
- [ ] **Step 3:** In the browser (dev acts as Owner):
  - Moving intensity to 0% turns the page grey. Saving keeps it after a reload.
  - Turning toggle 1 off also turns toggle 2 off and greys it.
  - With toggle 2 on, another player's page shows your colors.
- [ ] **Step 4:** Commit with `feat(profile): theme card with intensity, and the two site-theme toggles`.

### Task 7: The theme editor panel and drawer

**Files:**

- Create:
  - `src/routes/(public)/player/[osuId]/components/theme-editor.svelte`: the controls, actions and contrast warnings.
  - `src/routes/(public)/player/[osuId]/components/theme-editor-shell.svelte`: the side panel on desktop, and the drawer with a pill on phones.
  - `src/routes/(public)/player/[osuId]/theme-editor.svelte.ts`: draft state, plus `openThemeEditor` / `closeThemeEditor` / `isDirty`.
  - `theme-editor.svelte.test.ts`.
- Modify: `src/routes/(public)/player/[osuId]/+page.svelte` (mount the shell at page level, plus the staff **Edit theme** entry in `StaffMenu` for `can(role, "themes.edit")` on others' pages).

**Interfaces:**

- Consumes:
  - `$comp/theme/{layers-group,status-group,aliases-group,token-editor,hue-strip,contrast-list,group-card}.svelte` (Task 1);
  - `contrastReport`, `DEFAULT_THEME` and `parseThemeFile`/`exportThemeFile` (Tasks 1–2);
  - `lookPreview` (Task 3);
  - the API routes from Task 5.
- Produces:
  - `themeEditor = $state({ open: boolean; minimized: boolean; target: { player_id; osu_id; staff: boolean } | null; draft: ThemeFile | null; saved: ThemeFile | null; copyable: boolean })`.
  - `openThemeEditor(target, saved: ThemeFile | null, copyable: boolean)` seeds the draft from `saved`, or from `{ theme: DEFAULT_THEME minus radius/motion, hue: player.hue }`.
  - `isDirty(): boolean`.

**Behavior:**

- While it's open, `lookPreview.value = { hue: draft.hue, chroma: 1, theme: draft.theme }` (an `$effect`). Closing clears it.
- **Layout:**
  - At ≥900px, a non-modal `<aside>` fixed to the right, about 400px wide, full height, scrolling inside. The page stays usable, with right padding so content isn't covered.
  - Below 900px, a bottom drawer (`@brskins/ui/primitives/drawer`, non-modal so the page stays usable) at about 70vh. Its handle or a minimize button shrinks it to a small pill at the bottom edge, and tapping the pill restores it.
  - Follow the gestures skill and the drag rules in memory.
- **Contents:** the Layers, Text (text, text-muted), Accent, Status, Overlay and Aliases group cards, as on the dashboard page; the hue strip on `draft.hue`; and `contrast-list` fed by `contrastReport(draft.theme, draft.hue ?? SITE_HUE)`.
- **Actions:**
  - Save: `PUT /api/me/theme`, or the staff route when `target.staff`.
  - Cancel: asks if `isDirty()`.
  - Reset to site default: sets the draft to the default and asks first.
  - Import JSON: a dialog like the dashboard's, using `parseThemeFile`.
  - Export JSON: copies `exportThemeFile` to the clipboard.
- **On save:** if any contrast row fails, `toast.warning(t("profile.theme.contrast_notice"))`, and save anyway. Then `invalidate("app:player:<osuId>")` plus `invalidateAll()` when it's your own theme, and close.
- **Stays open across profile tabs:** don't register with the profile's unsaved guard (it blocks tab switches). Use `beforeNavigate` and cancel only when `to.url.pathname !== from.url.pathname && isDirty()`, after `askConfirm`.

- [ ] **Step 1: Write the failing tests** (`theme-editor.svelte.test.ts`, for the state module only):
  - `opening without a saved theme seeds the site default with the player's hue`;
  - `isDirty is false right after opening and true after a draft change`.
- [ ] **Step 2:** Run `bunx vitest run "src/routes/(public)/player/[osuId]/theme-editor.svelte.test.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement the state module, the editor and the shell, then wire `openThemeEditor` into the Theme card (replacing Task 6's placeholder) and the staff menu. Add the i18n keys in en and pt.
- [ ] **Step 4:** Run the test and `bun check`. Expected: PASS, 0 errors.
- [ ] **Step 5:** Browser check at desktop width and with `resize_window` mobile:
  - edits recolor the page live;
  - switching About/Setup/Settings keeps the panel and the draft;
  - clicking the site logo with edits asks first;
  - on mobile the drawer shrinks to a pill and reopens;
  - Save persists after a reload;
  - a failing contrast still saves, with the notice.
- [ ] **Step 6:** Commit with `feat(profile): theme editor as a side panel and a phone drawer`.

### Task 8: Use this theme

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/+page.svelte` (the button in the profile header actions), and the credit line in the profile footer area of the same page.

**Interfaces:**

- Consumes: `page_theme.copyable` and `page_theme.copied_from_name` (Task 5), and `POST /api/me/theme/copy` (Task 5).

**Behavior:**

- The button shows when `page_theme?.copyable && data.user?.player_id && !isOwner`.
- When the viewer already has a theme (`data.user.look.theme !== null`), `askConfirm` first. The text says your theme and your hue will be replaced.
- After the copy: `toast.success`, `invalidateAll()`, and a toast action linking to your own profile.
- The credit "Based on X's theme" (linking to `/player/<osu id>` if public) shows on a profile whose `page_theme.copied_from_name` is set.

- [ ] **Step 1:** Implement. Add the i18n keys in en and pt.
- [ ] **Step 2:** Run `bun check`. Expected: 0 errors.
- [ ] **Step 3:** In the browser, with a second player's row made `copyable` via `bunx convex run` on the dev deployment:
  - the button shows on their page;
  - copying recolors your own page with their hue;
  - the credit shows on yours;
  - saving your theme in the editor removes the credit.
- [ ] **Step 4:** Commit with `feat(profile): copy another player's theme`.

### Task 9: Docs, roadmap and whole-feature check

**Files:**

- Modify: `CLAUDE.md` (one short paragraph under Architecture: player themes, the `playerThemes` table, look rules in `src/lib/look.ts`, the spec path).

- [ ] **Step 1:** Run `bun lint`, `bun check` and `bun run test`. Expected: all clean.
- [ ] **Step 2:** In the browser, go through the spec's Goals list once as Owner (dev) and confirm each one. Then log out (or use a private window) and confirm a profile with a theme shows it and the players list uses the site default.
- [ ] **Step 3:** Commit with `docs: player themes in CLAUDE.md`.
- [ ] **Step 4:** Update the prod roadmap: move "Per-visitor site theme" to Shipped with a plain-language note (`bunx convex run roadmapCli:list --prod`, then `edit`/`move`).
