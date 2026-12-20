# Settings Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the profile's Settings tab with a Discord-style settings window over the profile, with one save bar, an Appearance section whose "Edit full theme" hands off to the theme sheet and back, and intensity that works with or without a custom theme.

**Architecture:** A `SettingsWindow` component mounts on the owner's own profile and stays mounted. It owns its own unsaved guard and every section's draft, so pending changes survive switching sections and the trip into the theme sheet. The open section lives in `?settings=` through shallow routing (`pushState`, `page.state`), copying the roadmap drawer's pattern. The decisions that can be tested (URL, intensity, which requests a save sends) are pure `.ts` modules with colocated tests. The window and its sections are thin Svelte on top.

**Tech Stack:** SvelteKit + Svelte 5 runes, bits-ui Dialog through `@brskins/ui/primitives/dialog`, Convex, valibot, Vitest (server project for `.test.ts`), Bun.

**Spec:** `docs/superpowers/specs/2026-12-20-settings-window-design.md`. Mockups: https://claude.ai/artifact/6S1FVcwkKHETNSz75D7y24 (layout A).

## Global Constraints

- Work on a branch `feat/settings-window` in the main checkout (the user's dev server must see it); never `--no-verify`; commits `type(scope): summary`, no Co-Authored-By line.
- The browser never talks to Convex; saves go through `/api/me/profile`, `/api/me/theme`, `/api/me/preferences`, `/api/me/page`.
- Every string through `t()`, with an English entry (text + note) in `src/lib/i18n/dict/en/profile.ts` and Portuguese in `src/lib/i18n/dict/pt/profile.ts`.
- Spacing on the 4 px grid only (no `*-1.5`, `*-2.5`, `*-3.5`); equal padding on all sides of a box.
- Layers one up from their parent: window `bg-layer-1`; group block `bg-layer-2`; controls inside a row `layer-3`; hover = one layer up.
- shadcn-svelte primitives first (`@brskins/ui/primitives/*`); generic pieces go in `packages/ui`, app pieces in `src/lib/components` or the route.
- Intensity range 0–2 (0–200 %, step 5). It scales layers and text only; accent, on-accent, status, overlay and aliases are untouched; `kind: "manual"` tokens are never scaled.
- Window size about 1040 × 700 px capped to the viewport; sidebar 232 px; full screen below 900 px.

## Review Focus

1. **Back with pending changes.** The browser's Back (or the phone's back gesture) on an open window with pending changes must not close it and lose them. The window stays open, or reopens on the same section, and the bar shakes. Owner: Task 6, checked in Task 9.
2. **Reload while the sheet is open.** Reloading with `?settings=appearance` while the theme sheet was open shows the window on Appearance with no sheet, and nothing throws. Owner: Task 4 (URL helper test), checked in Task 9.
3. **A visitor with `?settings=links`.** Someone who isn't the owner gets the plain profile: no window, no error. Owner: Task 8 (window mounts only for the owner), checked in Task 9.
4. **A save where one part fails.** For example, a blank link: the other sections save, the bar stays with only the failed part pending, and its error shows. Owner: the existing guard's `save()`, checked in Task 9.
5. **Remove theme pending → Build a theme → Cancel.** The window comes back with the removal still pending. After Save in the sheet instead, the removal is gone and nothing is pending. Owner: Task 5 (`afterThemeSaved` test).

---

### Task 1: Intensity scales layers and text only, on top of a theme

**Files:**

- Modify: `src/lib/theme/player-theme.ts` (replace `scaleChroma` with `applyIntensity`)
- Modify: `src/lib/look.ts` (`themeOf` uses it for themes too; export `themeOf`)
- Modify: `src/lib/theme-color.ts` (`lookColors` uses `themeOf`)
- Modify: any other caller of `scaleChroma` (grep `scaleChroma`)
- Test: `src/lib/theme/player-theme.test.ts`, `src/lib/look.test.ts`

**Interfaces:**

- Produces: `applyIntensity(theme: PlayerTheme, scale: number): PlayerTheme`, `themeOf(look: Look): PlayerTheme` (exported from `src/lib/look.ts`).

- [ ] **Step 1: Write the failing tests** in `player-theme.test.ts`, `describe("applyIntensity")`:
  - `"scales layer chroma, overrides and text"`: with `DEFAULT_THEME` at scale 0.5, `layers.chroma` (follow) factor is half; a derived override added to `layers.overrides["layer-2"]` has half its chroma; `text` and `textMuted` fixed `c` are half.
  - `"scales a layer chroma series"`: a theme whose `layers.chroma` is `{kind:"series", series}` gets `from`, `to` and every pin multiplied.
  - `"leaves accent, on-accent, status, overlay and aliases alone"`: at scale 0, `toEqual` the input for `accent`, `onAccent`, `status`, `overlay`, `aliases`.
  - `"never scales hand-picked colors"`: a `{kind:"manual", css:"#ebdbb2"}` text stays equal at scale 0.
  - Replace the old `"at 0 leaves no chroma on derived tokens and keeps manual ones"` test, which is now wrong for accent.
- [ ] **Step 2: Write the failing tests** in `look.test.ts`:
  - `"a theme with intensity differs from the same theme at 1"`: `lookStyle({hue:null, chroma:0.5, theme:T})` is not equal to `lookStyle({hue:null, chroma:1, theme:T})`.
  - `"intensity 0 keeps the accent's color"`: the `--accent-color:` declaration in `lookStyle({hue:200, chroma:0, theme:null})` equals the one in `lookStyle({hue:200, chroma:1, theme:DEFAULT_THEME})`.
- [ ] **Step 3: Run** `bunx vitest run src/lib/theme/player-theme.test.ts src/lib/look.test.ts`. Expected: FAIL (`applyIntensity` not exported; theme ignores chroma).
- [ ] **Step 4: Implement.** `applyIntensity` is today's `scaleChroma` limited to `layers` (series, follow or fixed, plus `overrides`), `text` and `textMuted`. In `look.ts`: `themeOf = (look) => applyIntensity(look.theme ?? DEFAULT_THEME, clampChroma(look.chroma))`, exported. `lookStyle` keeps its `look.theme || look.chroma !== 1` guard. `theme-color.ts` `lookColors` becomes `resolvePalette(themeOf(look))`. Delete `scaleChroma`.
- [ ] **Step 5: Run** `bunx vitest run src/lib`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(theme): intensity scales layers and text, with or without a theme`.

### Task 2: Intensity saved with the theme, copied with it, and reset for themed players

**Files:**

- Modify: `convex/themes.ts` (`saveOwn` takes `chroma_scale`; `copy` copies it)
- Modify: `convex/migrations.ts` (new `resetThemedIntensity`)
- Modify: `src/routes/api/me/theme/+server.ts` (body takes `chroma_scale`)
- Test: `convex/themes.test.ts`

**Interfaces:**

- Produces: `api.themes.saveOwn` args `{ actor_osu_id, theme, hue, copyable, chroma_scale?: number }`; `PUT /api/me/theme` body `{ theme, hue, copyable, chroma_scale? }`; `internal.migrations.resetThemedIntensity({ dry: boolean }) → { dry, changed: number }`.

- [ ] **Step 1: Write the failing tests** in `convex/themes.test.ts`:
  - `"saveOwn stores chroma_scale when given"`: after `saveOwn` with `chroma_scale: 0.5`, the player's `chroma_scale` is `0.5`; a save without it leaves it as it was.
  - `"saveOwn rejects chroma_scale outside 0–2"`: `chroma_scale: 3` throws with status 400.
  - `"copy carries the source's chroma_scale"`: the source has `chroma_scale: 0.4` and a copyable theme; after `copy` the copier's `chroma_scale` is `0.4`. A source without one clears the copier's.
  - `"resetThemedIntensity resets only themed players"`: three players (a theme with 0.5, a theme with 1, no theme with 0.5). `{dry:false}` returns `changed: 1` and only the first player's `chroma_scale` becomes undefined. `{dry:true}` changes nothing.
- [ ] **Step 2: Run** `bunx vitest run convex/themes.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `saveTheme` patches `chroma_scale` only when it's a number (`fail(400, "errors.field.between")` outside 0–2, reusing the existing error key). `copy` patches `{ hue: source.hue, chroma_scale: source.chroma_scale }`. `staffMutation` `saveFor` is unchanged. The migration follows the `directDriveLinks` shape and walks `playerThemes`. The API route adds `chroma_scale: v.optional(chromaScale)` from `$lib/server/schemas`.
- [ ] **Step 4: Run** `bunx vitest run convex/themes.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): save and copy intensity with a theme`. Note in the PR body: run `bunx convex run migrations:resetThemedIntensity '{"dry": true}' --prod`, then with `false`, before the deploy that ships Task 1.

### Task 3: The theme sheet carries and saves intensity

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/theme-editor.svelte.ts`
- Modify: `src/routes/(public)/player/[osuId]/components/theme-editor-shell.svelte` (preview uses the chroma)
- Modify: `src/routes/(public)/player/[osuId]/components/theme-editor.svelte` (save body; bump `saves`)
- Test: `src/routes/(public)/player/[osuId]/theme-editor.svelte.test.ts`

**Interfaces:**

- Consumes: `PUT /api/me/theme` with `chroma_scale` (Task 2).
- Produces: `themeEditor.chroma: number`, `themeEditor.saves: number` (incremented after every successful save, before `closeThemeEditor()`), and `openThemeEditor(target: ThemeEditorTarget, saved: ThemeFile | null, chroma: number)`.

- [ ] **Step 1: Write the failing tests:**
  - `"opening takes the given chroma"`: `openThemeEditor(target, null, 0.5)` gives `themeEditor.chroma === 0.5`.
  - `"a pending chroma from the preview carries in"`: with `lookPreview.value = { hue: 40, chroma: 0.3, theme: null }`, opening with `chroma: 1` gives `0.3`.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/theme-editor.svelte.test.ts"`. Expected: FAIL.
- [ ] **Step 3: Implement.** The shell's preview effect uses `chroma: themeEditor.chroma` instead of `1`. The own-page save adds `chroma_scale: themeEditor.chroma`; the staff route doesn't. `+page.svelte` `editTheme({ fresh = false } = {})` passes `fresh ? null : (saved theme)` and `data.page_look.chroma`; the staff call stays `editTheme()`.
- [ ] **Step 4: Run** the same test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): the theme sheet previews and saves intensity`.

### Task 4: Settings URL and sections

**Files:**

- Create: `src/routes/(public)/player/[osuId]/settings/settings-url.ts`
- Create: `src/routes/(public)/player/[osuId]/settings/settings-url.test.ts`
- Modify: `src/app.d.ts` (`PageState.settings?: SettingsSection | null; settingsOpened?: boolean`)

**Interfaces:**

- Produces:
  - `SETTINGS_GROUPS: readonly { label: TKey; sections: readonly { id: SettingsSection; label: TKey; icon: IconName }[] }[]`, in this order: group `profile.settings.group.page` → `links` (icon `link`), `visibility` (`eye`); group `profile.settings.group.appearance` → `appearance` (`palette`), `others` (`users`).
  - `type SettingsSection = "links" | "visibility" | "appearance" | "others"`.
  - `openSection(state: App.PageState, url: URL): SettingsSection | null`: state wins when it has `settings` (including `null`); otherwise `?settings=`; an unknown value gives the first section.
  - `settingsUrl(url: URL, section: SettingsSection | null): URL`: sets or deletes `settings` and drops `tab=settings`.
  - `legacySettingsRedirect(url: URL): URL | null`: `?tab=settings` gives the URL with `settings=links` and no `tab`; anything else gives null.

- [ ] **Step 1: Write the failing tests:** `openSection` (state wins; `null` in state means closed even with `?settings=` in the URL; `?settings=nope` → `"links"`; nothing → null; `?settings=appearance` → `"appearance"`, which is the reload case in Review Focus 2). `settingsUrl` keeps other params such as `q`. `legacySettingsRedirect` for `?tab=settings&q=x` → `?q=x&settings=links`, and `?tab=skins` → null.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/settings/settings-url.test.ts"`. Expected: FAIL.
- [ ] **Step 3: Implement** in `settings-url.ts`. Copy the roadmap's `openCardId` shape (`src/routes/(admin)/dashboard/roadmap/open-card.ts`).
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(settings): settings window url and sections`.

### Task 5: Appearance save logic

**Files:**

- Create: `src/routes/(public)/player/[osuId]/settings/appearance.ts`
- Create: `src/routes/(public)/player/[osuId]/settings/appearance.test.ts`

**Interfaces:**

- Produces:
  - `type Appearance = { hue: number | null; chroma: number; copyable: boolean; removed: boolean }`
  - `appearanceChanged(draft: Appearance, base: Appearance, hasTheme: boolean): boolean`. Copyable and removed only count when `hasTheme`.
  - `type Req = { url: "/api/me/theme" | "/api/me/profile"; method: "PUT" | "DELETE" | "PATCH"; body?: Record<string, unknown> }`
  - `appearanceRequests(draft: Appearance, base: Appearance, savedTheme: PlayerTheme | null): Req[]`, sent in order by the section's `save`.
  - `afterThemeSaved(draft: Appearance, saved: Appearance): Appearance`. After a save in the sheet: `removed: false`, with `hue`, `chroma` and `copyable` taken from `saved`.

- [ ] **Step 1: Write the failing tests** for `appearanceRequests`:
  - Only hue changed, no theme → `[{ PATCH /api/me/profile, body: { hue } }]`.
  - Only chroma changed with a theme → `[{ PATCH /api/me/profile, body: { chroma_scale } }]`.
  - `removed` → `[{ DELETE /api/me/theme }]`, then a profile PATCH only if hue or chroma changed.
  - `copyable` changed with a theme → one `PUT /api/me/theme` with `{ theme: JSON.stringify(savedTheme), hue, copyable, chroma_scale }` and no profile PATCH.
  - Nothing changed → `[]`.
  - `afterThemeSaved`: a draft with `removed: true, hue: 10` and saved `{ hue: 200, chroma: 1, copyable: false, removed: false }` gives exactly that saved value (Review Focus 5).
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/settings/appearance.test.ts"`. Expected: FAIL.
- [ ] **Step 3: Implement** in `appearance.ts`.
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat(settings): appearance save logic`.

### Task 6: Settings group and row components, and the window shell

**Files:**

- Create: `packages/ui/src/components/settings/settings-group.svelte`, `settings-row.svelte`, `index.ts`, exported as `@brskins/ui/settings` (add the export the same way `card` is exported in `packages/ui/package.json`)
- Create: `src/routes/(public)/player/[osuId]/settings/settings-window.svelte`
- Modify: `packages/ui/README.md` (list the new component)

**Interfaces:**

- Consumes: Task 4's `SETTINGS_GROUPS`, `openSection`, `settingsUrl`.
- Produces:
  - `SettingsGroup` props: `{ title: string; description?: string; danger?: boolean; class?: string; children: Snippet }`. Renders the uppercase caption title (`text-caption font-semibold uppercase tracking-wide text-text-muted`, `text-error` when `danger`), the optional description, then a `bg-layer-2 rounded-lg` block whose rows are split by a one-pixel `layer-3` line.
  - `SettingsRow` props: `{ label: string; description?: string; id?: string; class?: string; children?: Snippet }`. Label (`text-body-strong`) and description (`text-caption text-text-muted`) on the left, `children` (the control) on the right, `p-4`, min height 56 px, wrapping under 900 px.
  - `SettingsWindow` props: `{ player: PlayerWithSkins; onEditTheme: (opts: { fresh: boolean }) => void }`. `fresh: true` opens the sheet on the site default instead of the saved theme. Task 7 renders the sections inside it.

- [ ] **Step 1: Build `SettingsGroup` and `SettingsRow`** to the mockup's layout A.
- [ ] **Step 2: Build `SettingsWindow`:**
  - `provideGuard({ tabSwitchKeepsDrafts: true, reload: () => invalidateAll(), savedMessage: t("profile.settings.saved"), failedMessage: t("profile.save_failed") })`.
  - A Dialog with `open = section !== null && !themeEditor.open` and `interactOutsideBehavior="ignore"`. The window is `w-[min(1040px,94vw)] h-[min(700px,92vh)]` with a 232 px sidebar.
  - Nav buttons with `aria-current="page"`. The round close button shows `ESC` under it.
  - `<UnsavedBar class="absolute" />` floating at the bottom of the content.
  - Below 900 px: full screen, the section list first, a back arrow inside a section.
  - Open and close follow the roadmap: `pushState(settingsUrl(url, s), { settings: s, settingsOpened: true })` to open, `replaceState` to switch sections, and to close `history.back()` when `settingsOpened`, else `replaceState(settingsUrl(url, null), { settings: null })`.
  - Esc and the close button call `guard.allow()` first and close only if it passes.
  - The last section used goes to `localStorage` key `brskins:settings-section`, read in try/catch.
- [ ] **Step 3: Back with pending changes (Review Focus 1).** Shallow `popstate` may not reach `beforeNavigate`. Add an effect: when `openSection` turns null while `guard.dirty` and the sheet is closed, `pushState` the last section back and call `guard.shake()`. Leaving the page by a link is blocked by the guard as it is.
- [ ] **Step 4: Run** `bun check` and `bun lint`. Expected: no errors.
- [ ] **Step 5: Commit** `feat(settings): settings window shell`.

### Task 7: The four sections

**Files:**

- Create in `src/routes/(public)/player/[osuId]/settings/`: `links-section.svelte`, `visibility-section.svelte`, `appearance-section.svelte`, `others-section.svelte`
- Modify: `settings-window.svelte` (render the current section; create the drafts at the window's top level and add them to its guard with `guard.add`, so they live as long as the window does)
- Modify: `src/lib/i18n/dict/en/profile.ts`, `src/lib/i18n/dict/pt/profile.ts`

**Interfaces:**

- Consumes: Task 5 (`Appearance`, `appearanceChanged`, `appearanceRequests`, `afterThemeSaved`), Task 3 (`themeEditor.saves`, `themeEditor.open`), Task 6 components.

- [ ] **Step 1: Links:** today's `links-card.svelte` draft and `LinksEditor`, inside a `SettingsGroup` titled "Your links" with "Shown on your profile under your bio." The links don't preview in the profile sidebar: the window covers it, so the spec's "if the window leaves it visible" doesn't apply.
- [ ] **Step 2: Visibility:** today's `your-page-card.svelte` logic (hide/show and delete, both acting at once after their confirm), in a `danger` group "Danger zone" with "These happen right away, after you confirm." Delete is an outlined error button.
- [ ] **Step 3: Appearance:**
  - A `createDraft<Appearance>` built from `page.data.page_look` and `page.data.page_theme`.
  - "Page color" group: Hue (`HuePicker`) and Intensity (`Slider` 0–200 step 5, `%` value), always shown.
  - "Your theme" group:
    - with a theme (and not `removed`): "Edit full theme", "Let others copy it" (switch on `draft.copyable`), "Remove theme";
    - otherwise "Build a theme";
    - the "Based on …" credit when present.
  - Preview: while `!themeEditor.open` and the draft differs, set `lookPreview.value = { hue, chroma, theme: removed ? null : saved.theme }`; clear it when the draft matches.
  - "Edit full theme" / "Build a theme" switch the section to `appearance` and call `onEditTheme({ fresh: draft.removed })`, so with Remove pending the sheet opens on the site default.
  - An effect on `themeEditor.saves` sets `draft = afterThemeSaved(draft, loaded)`.
  - `save` sends `appearanceRequests(...)` in order through `request()`.
- [ ] **Step 4: Other players' pages:** today's two Preferences switches as a pending draft `{ use_my_color, replace_others }`. The second is disabled while the first is off, and turning the first off sets the second false. `save` sends one `PATCH /api/me/preferences` with both.
- [ ] **Step 5: Copy.** Add these keys with English text and a note, plus Portuguese:

  | key                                   | en                                                                     | pt                                                                                     |
  | ------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
  | `profile.settings.title`              | Settings                                                               | Configurações                                                                          |
  | `profile.settings.close`              | Close settings                                                         | Fechar configurações                                                                   |
  | `profile.settings.saved`              | Settings saved                                                         | Configurações salvas                                                                   |
  | `profile.settings.back`               | Back to settings                                                       | Voltar pras configurações                                                              |
  | `profile.settings.group.page`         | Your page                                                              | Sua página                                                                             |
  | `profile.settings.group.appearance`   | Appearance                                                             | Aparência                                                                              |
  | `profile.settings.section.links`      | Links                                                                  | Links                                                                                  |
  | `profile.settings.section.visibility` | Visibility                                                             | Visibilidade                                                                           |
  | `profile.settings.section.appearance` | Appearance                                                             | Aparência                                                                              |
  | `profile.settings.section.others`     | Other players' pages                                                   | Páginas de outros jogadores                                                            |
  | `profile.settings.links.title`        | Your links                                                             | Seus links                                                                             |
  | `profile.settings.links.text`         | Shown on your profile under your bio.                                  | Aparecem no seu perfil, embaixo da bio.                                                |
  | `profile.settings.danger.title`       | Danger zone                                                            | Zona de perigo                                                                         |
  | `profile.settings.danger.text`        | These happen right away, after you confirm.                            | Acontecem na hora, depois que você confirma.                                           |
  | `profile.settings.color.title`        | Page color                                                             | Cor da página                                                                          |
  | `profile.settings.color.text`         | What visitors see on your page. Previews on the page as you change it. | O que os visitantes veem na sua página. A prévia aparece na página enquanto você muda. |
  | `profile.settings.intensity_text`     | How much color the backgrounds and text get. 0% is black and white.    | Quanta cor os fundos e o texto recebem. 0% é preto e branco.                           |
  | `profile.settings.theme.title`        | Your theme                                                             | Seu tema                                                                               |
  | `profile.settings.theme.text`         | Full control over every color, in the theme editor over your page.     | Controle total de cada cor, no editor de tema em cima da sua página.                   |
  | `profile.settings.theme.none`         | You don't have one yet.                                                | Você ainda não tem um.                                                                 |
  | `profile.settings.theme.remove_text`  | Goes back to hue and intensity only.                                   | Volta pra só tom e intensidade.                                                        |
  | `profile.settings.theme.copy_text`    | Shows a "Use this theme" button on your page.                          | Mostra um botão "Usar este tema" na sua página.                                        |

  Reuse the existing keys for the rest (`profile.theme.edit`, `profile.theme.create`, `profile.theme.remove`, `profile.theme.copyable`, `profile.theme.based_on`, `profile.theme.intensity`, `common.hue`, `profile.page.*`, `profile.prefs.my_color*`, `profile.prefs.replace_others*`).

- [ ] **Step 6: Run** `bun check`, `bun lint` and `bunx vitest run src/lib/i18n`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(settings): links, visibility, appearance and preferences sections`.

### Task 8: Wire it into the profile and remove the Settings tab

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/+page.svelte` (mount `<SettingsWindow>` when `isOwner`; run `legacySettingsRedirect` once on mount with `replaceState`)
- Modify: `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte` (the Settings trigger becomes a ghost `Button` with the `settings` icon that opens the window; drop `SettingsTab`, `reorder` and the `onEditTheme` prop)
- Modify: `src/routes/(public)/player/[osuId]/profile-tabs.ts` (`TabId` loses `"settings"`; `profileTabs` no longer appends it)
- Modify: `src/routes/(public)/player/[osuId]/profile-tabs.test.ts`
- Delete: `components/settings-tab.svelte`, `theme-card.svelte`, `preferences-card.svelte`, `tab-order-card.svelte`, `your-page-card.svelte`, `links-card.svelte`, and the i18n keys only they used (`profile.settings.only_you`, `profile.tab.settings_title`, `profile.tab_order.*`, `profile.prefs.title`, `profile.prefs.saves_at_once`, `profile.theme.hint`, `profile.theme.title`, `profile.page.title`). Grep each key before deleting it.

- [ ] **Step 1: Update `profile-tabs.test.ts`:** `pick("settings")` for the owner now returns the first tab; there's no `"settings"` in the owner's tabs.
- [ ] **Step 2: Run** `bunx vitest run "src/routes/(public)/player/[osuId]/profile-tabs.test.ts"`. Expected: FAIL.
- [ ] **Step 3: Implement** the changes above. Dragging tabs in Edit mode stays exactly as it is, on the profile's own bar. Staff keep `onEditTheme` on other players' pages through the header (`canEditTheme`), unchanged.
- [ ] **Step 4: Run** `bun run test`, `bun check` and `bun lint`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(settings): open settings as a window from the profile`.

### Task 9: Check it in the browser

`bun run dev` acts as the Owner with no session. Use the built-in browser at 1440 × 900, then the mobile preset.

- [ ] Settings opens the window on Links; switching sections keeps a pending link edit; the bar shows Reset and Save; Save shows one toast.
- [ ] Back, Esc and ✕ with pending changes keep the window open and shake the bar (Review Focus 1). Without changes, all three close it.
- [ ] Hue and intensity recolor the page live; intensity 0 leaves buttons and the accent colored; a themed page changes with intensity.
- [ ] Edit full theme: the window hides, the sheet opens with the pending hue and intensity. Cancel brings the window back on Appearance with the changes still pending. Save brings it back with hue and intensity no longer pending.
- [ ] Remove theme → Build a theme → Cancel: the removal is still pending. Do it again with Save: nothing pending (Review Focus 5).
- [ ] Reload on `?settings=appearance` after opening the sheet: the window shows with no sheet (Review Focus 2). `?tab=settings` becomes `?settings=links`.
- [ ] Log out (or use another player's page): `?settings=links` shows the plain profile (Review Focus 3).
- [ ] A blank link plus a hue change: Save keeps only the link pending, with its error (Review Focus 4).
- [ ] Phone: the section list, then a section with a back arrow, and the bar at the bottom above the safe area.
- [ ] Run `better-interface` on the window for one ranked review; fix what's real.
- [ ] Screenshot the window on Appearance for the PR.
