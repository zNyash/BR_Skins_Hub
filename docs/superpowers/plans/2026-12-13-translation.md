# Translation (English and Portuguese) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every piece of site text in English and Brazilian Portuguese. The language is picked from the account, a cookie or the browser, and switched from the navbar. Portuguese fixes made on a dashboard Translations page go live without a deploy.

**Architecture:** Typed dictionaries in `src/lib/i18n/` hold each line's English, its context note and the first Portuguese pass, split per area so tasks can run in parallel. A Convex `translations` table holds only the fixes made on the page. `hooks.server.ts` picks the locale and merges the dictionaries with the fixes into `locals.dict`. The root layout passes that to the page, and components call `t(key, params)`.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, Convex, valibot, native `Intl` (PluralRules, NumberFormat, DateTimeFormat, RelativeTimeFormat), vitest. No i18n library.

**Spec:** `docs/superpowers/specs/2026-12-13-translation-design.md`

## Global Constraints

- Locales are `"en"` and `"pt"`. `<html lang>` is `en` / `pt-BR`. `Intl` locales are `en-US` / `pt-BR`.
- English is the default and the fallback. A missing Portuguese line shows its English.
- Portuguese is Brazilian with an informal "você". osu! terms stay as players say them: skin, mods, tablet, area, sens, pp.
- Never translated: player-written text (bios, descriptions, skin names, device names, roadmap cards, report notes) and search keywords (`has:setup`, …).
- Always English: `og:title`, `og:description` and the embed images (`src/lib/server/og`, `src/routes/og`).
- The Privacy page is not in the dictionaries. It gets a hand-written Portuguese version in the code.
- Pages keep the same URLs. There are no `/pt/` routes.
- History keeps the last 10 versions per fixed line.
- Every key in `en` has a `pt` line, and its `{placeholders}` match (enforced by a test).
- Commits: `type(scope): summary`, no Co-Authored-By trailer. The pre-commit hook (`bun fmt --staged`, `bun lint`, `bun check`) must pass, so never use `--no-verify`.

## Review Focus

- `Accept-Language: en-US,pt-BR;q=0.8` → `en` (the visitor's first supported choice wins, by q-value). `pt-PT` → `pt`. Task 1 test.
- A `lang=fr` (or garbage) cookie is ignored and falls through to the browser language. Task 1 test.
- A fix for a key that no longer exists is ignored by the site (no crash, no stray text). Task 1 test.
- A Translator whose linked player is soft-deleted, or who has no linked player, can't edit. Task 2 test.
- An empty or whitespace-only fix is rejected (it would blank a line on the live site). Task 7 test.

---

## Phase 1: Plumbing (sequential)

### Task 1: i18n core

**Files:**

- Create: `src/lib/i18n/core.ts`, `src/lib/i18n/core.test.ts`
- Create: `src/lib/i18n/dict/en/common.ts`, `src/lib/i18n/dict/pt/common.ts` (a handful of real keys: `common.save`, `common.cancel`, `common.close`, `common.confirm`, `lang.switch_label`, and a plural pair `common.items.one` / `common.items.other` with `{count}`)
- Create: `src/lib/i18n/dict/index.ts`, `src/lib/i18n/dict/dict.test.ts`

**Interfaces:**

- Produces:
  - `type Locale = "en" | "pt"`, `LOCALES: readonly Locale[]`, `intlLocale(l: Locale): "en-US" | "pt-BR"`, `htmlLang(l: Locale): "en" | "pt-BR"`
  - `type Entry = { text: string; note: string }` (each `dict/en/<area>.ts` is `export default { "<area>.<name>": { text, note }, … } as const satisfies Record<string, Entry>`)
  - each `dict/pt/<area>.ts` is `export default { … } satisfies Partial<Record<keyof typeof enArea, string>>`
  - `dict/index.ts`: `en: Record<Key, Entry>` (spread of every area), `pt: Partial<Record<Key, string>>`, `type Key`, `type PluralBase<K> = K extends \`${infer B}.one\` ? B : never`, `type TKey = Key | PluralBase<Key>`. Areas added later register here: one import line per area.
  - `pickLocale(input: { account?: string | null; cookie?: string | null; acceptLanguage?: string | null }): Locale`
  - `type Override = { key: string; locale: Locale; text: string }`
  - `mergeDictionary(locale: Locale, overrides: Override[]): Record<string, string>`: repo English → English fixes → (pt only) repo Portuguese → Portuguese fixes. Unknown keys are dropped.
  - `translate(dict: Record<string, string>, locale: Locale, key: TKey, params?: Record<string, string | number>): string`: when `params.count` is a number and `key + ".one"` exists, pick the form with `new Intl.PluralRules(intlLocale(locale)).select(count)` (fall back to `.other`). Replace `{name}` with the param; a number param is formatted with `formatNumber`. A missing key returns the key itself.
  - `placeholders(text: string): string[]` (sorted, unique)
  - `formatNumber(n: number, l: Locale): string`, `formatDate(ms: number, l: Locale, opts?: Intl.DateTimeFormatOptions): string`

- [ ] **Step 1: Write the failing tests** in `core.test.ts`:
  - `pickLocale`: `{account:"pt"}` → `pt` even with an English browser. `{cookie:"pt"}` → `pt`. `{cookie:"fr", acceptLanguage:"pt-BR"}` → `pt`. `{acceptLanguage:"en-US,pt-BR;q=0.8"}` → `en`. `{acceptLanguage:"pt-PT"}` → `pt`. `{acceptLanguage:"fr-FR,pt;q=0.5"}` → `pt` (French is unsupported, so the first supported language wins). `{acceptLanguage:"de"}` → `en`. `{}` → `en`.
  - `mergeDictionary("pt", [{key:"common.save", locale:"pt", text:"Salvar já"}, {key:"gone.key", locale:"pt", text:"x"}])` has `common.save === "Salvar já"` and no `"gone.key"`. `mergeDictionary("en", [{key:"common.save", locale:"pt", text:"x"}])["common.save"] === "Save"`.
  - `translate(d, "pt", "common.items", {count: 1})` uses the `.one` form, `count: 3` uses `.other`, and `count: 1234` renders `1.234` in pt and `1,234` in en. `translate(d, "en", "nope.key" as TKey) === "nope.key"`.
  - `placeholders("Hi {name}, {count} {name}")` equals `["count", "name"]`.
- [ ] **Step 2: Write `dict.test.ts`.** Every key in `en` has a non-empty `pt` line, and `placeholders(en[k].text)` equals `placeholders(pt[k])`. On failure it lists the bad keys by name.
- [ ] **Step 3: Run** `bunx vitest run src/lib/i18n`. Expected: FAIL (the modules don't exist yet).
- [ ] **Step 4: Implement** `core.ts`, `dict/index.ts` and the `common` dictionaries.
- [ ] **Step 5: Run** `bunx vitest run src/lib/i18n`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(i18n): dictionaries, locale picking and translate`

### Task 2: Convex: locale, fixes table, Translator badge and permission

**Files:**

- Modify: `convex/schema.ts` (add `authUsers.locale: v.optional(v.union(v.literal("en"), v.literal("pt")))` and a `translations` table)
- Modify: `convex/validators.ts` (add `"translator"` to `BADGE_IDS`), `src/lib/badges.ts` (`translator: { label: "Translator", icon: "languages", hue: 260, description: "Helps translate the site" }`)
- Modify: `convex/lib/roles.ts`, `convex/lib/roles.test.ts`, `convex/lib/functions.ts`
- Create: `convex/lib/translator.ts`, `convex/lib/translator.test.ts`
- Modify: `convex/auth.ts` (`setLocale`, and `upsertUser` takes an optional `locale` it saves only when the row has none)
- Create: `convex/translations.ts` (only `overrides` here; staff functions come in Task 7)
- Modify: `convex/roles.ts` (`viewer`)

**Interfaces:**

- Produces:
  - `translations` table: `{ key: string; locale: "en" | "pt"; text: string; base_en: string; base_pt: string; updated_by: number; updated_at: number; history: { text: string; by: number; at: number }[] }`, with index `by_key_locale` on `["key", "locale"]`
  - `PERMISSIONS["translations.edit"] = "owner"`, and `can(role, permission, translator = false)`: `translations.edit` is true when `translator` is true or the ladder allows it. Every other permission ignores `translator`.
  - `hasTranslatorBadge(player: { badges?: { id: string }[]; deleted_at?: number } | null): boolean` in `convex/lib/translator.ts`. It is false for null or deleted players.
  - `isTranslator(ctx, osuId): Promise<boolean>`: authUsers by osu id → `player_id` → `hasTranslatorBadge`
  - `staffOnly` computes `translator` and passes it to `can`. The handler ctx gains `translator: boolean`.
  - `api.roles.viewer` (serverQuery `{osu_id}`) → `{ role: Role | null; translator: boolean; locale: Locale | null }`
  - `api.translations.overrides` (public query) → `Override[]`, holding only key, locale and text
  - `api.auth.setLocale` (serverMutation `{actor_osu_id, locale}`)

- [ ] **Step 1: Failing tests.**
  - `translator.test.ts`: `hasTranslatorBadge(null)` is false. A player with `[{id:"translator"}]` is true. The same player with `deleted_at: 1` is false. A player with `[{id:"supporter"}]` is false.
  - `roles.test.ts`: `can(null, "translations.edit", true)` is true. `can("admin", "translations.edit")` is false. `can("owner", "translations.edit")` is true. `can(null, "content.edit", true)` is false.
- [ ] **Step 2: Run** `bunx vitest run convex/lib`. Expected: FAIL.
- [ ] **Step 3: Implement** the schema, badge, `can`, translator helpers, `staffOnly`, `viewer`, `overrides`, `setLocale` and the `upsertUser` change.
- [ ] **Step 4: Run** `bunx vitest run convex/lib && bunx convex dev --once && bun check`. Expected: PASS, and the functions push.
- [ ] **Step 5: Commit** `feat(i18n): locale on accounts, translations table, Translator badge`

### Task 3: Request locale, merged dictionary, `t` and `<html lang>`

**Files:**

- Modify: `src/app.d.ts` (`Locals.locale: Locale`, `Locals.dict: Record<string, string>`, `PageData.locale`, `PageData.dict`), `src/app.html` (`lang="%lang%"`)
- Modify: `src/lib/server/auth.ts` (`LocalUser` gains `translator: boolean`, and `hasPermission`, `requirePermission` and `assertPermissionPage` pass it to `can`)
- Modify: `src/hooks.server.ts`, `src/routes/+layout.server.ts`
- Modify: `src/routes/auth/callback/+server.ts` (pass the current `event.locals.locale` to `upsertUser`)
- Create: `src/lib/i18n/t.svelte.ts`, `src/lib/i18n/server.ts`

**Interfaces:**

- Consumes: `pickLocale`, `mergeDictionary`, `translate`, `htmlLang` (Task 1), and `api.roles.viewer` and `api.translations.overrides` (Task 2)
- Produces:
  - `hooks.server.ts`: one `viewer` query per signed-in request (it replaces `roleFor`). It sets `locals.locale = pickLocale({account, cookie: cookies.get("lang"), acceptLanguage})` and `locals.dict = mergeDictionary(locale, overrides)`, and resolves with `transformPageChunk: ({html}) => html.replace("%lang%", htmlLang(locale))`.
  - The root load returns `locale` and `dict` and calls `depends("app:locale")`.
  - `t.svelte.ts`: `t(key: TKey, params?)` reads `page.data.dict` / `page.data.locale` from `$app/state`, so it re-renders on switch. It also has `locale()`, `fmtNumber(n)` and `fmtDate(ms, opts?)`.
  - `server.ts`: `tFor(locals: App.Locals)` returns `(key, params?) => string`, and `tRequest()` does the same through `getRequestEvent()`.
- [ ] **Step 1:** Implement the changes above. The logic is already tested in Task 1, so this task is wiring.
- [ ] **Step 2: Verify** with `bun check`, then with the user's dev server running, `curl -s -H 'Accept-Language: pt-BR' localhost:5173/ | grep -o '<html lang="[^"]*"'` → `pt-BR`, and without the header → `en`.
- [ ] **Step 3: Commit** `feat(i18n): pick the locale per request and expose t()`

### Task 4: Language switch

**Files:**

- Create: `src/routes/api/me/locale/+server.ts`, `src/lib/components/language-switch.svelte`
- Modify: `src/routes/(public)/components/navbar.svelte` (place the switch right before `<UserIcon />`), and the dashboard shell's `rail.svelte` / `bottom-tabs.svelte` (place it near the account controls)

**Interfaces:**

- Consumes: `api.auth.setLocale`
- Produces:
  - `PUT /api/me/locale` takes the body `{ locale: "en" | "pt" }` (valibot `picklist`). It always sets the `lang` cookie (path `/`, one year, `sameSite: "lax"`, httpOnly: only the server reads it). When signed in, it also calls `setLocale`. It returns 204 and works logged out (no `requireUser`).
  - The switch is a small "EN / PT" button that shows the other language, with `aria-label={t("lang.switch_label")}`. On click: `request()` → `invalidate("app:locale")`.
- [ ] **Step 1:** Implement.
- [ ] **Step 2: Verify** in the preview on the user's dev server (don't sign in through osu! there). Clicking PT turns `common.*` text and `<html lang>` to Portuguese with no reload, and the choice survives a reload.
- [ ] **Step 3: Commit** `feat(i18n): language switch in the navbar`

### Task 5: `@brskins/ui` takes text and locale from the app

**Files:**

- Modify: `packages/ui/src/lib/dates.ts`, `packages/ui/src/lib/utils.ts` (date helpers take a `locale: string` parameter, default `"en-US"`), the relative-time component (prop `locale`), the confirm-dialog (`askConfirm` options and dialog props `confirmLabel` / `cancelLabel`), and every component with a built-in English string (`"Close"`, `"Cancel"`, `"Confirm"`; find them with `grep -rn '>[A-Z][a-z]' packages/ui/src --include=*.svelte`). Each gets a prop with the English default.
- Modify: `packages/ui/src/lib/dates.test.ts` (one pt-BR case per helper)
- Modify: app call sites so they pass `locale()` / `t("common.*")`

- [ ] **Step 1:** Add a pt-BR case to `dates.test.ts` (for example, the relative time for 3 days ago with `"pt-BR"` → `"há 3 dias"`), and run it. Expected: FAIL.
- [ ] **Step 2:** Implement, then run `bunx vitest run packages/ui && bun check`. Expected: PASS.
- [ ] **Step 3: Commit** `feat(ui): take locale and labels as props`

## Phase 2: Extraction (Tasks 6a–6c run in parallel after Phase 1)

Each extraction task:

- owns its own `dict/en/<area>.ts` and `dict/pt/<area>.ts` and the files listed. The only shared edit is one import line in `dict/index.ts`, so on a conflict keep both lines.
- replaces every user-visible English string with `t("<area>.<name>")`. That covers text, `aria-label`, `title`, `placeholder`, alt text and toast messages in its files. Each key gets a context note saying where the text shows and what it's for.
- replaces each `toLocaleString("en-US")` / `toLocaleDateString` in its files with `fmtNumber` / `fmtDate` (or a `locale` parameter for pure `.ts` helpers, updating their tests).
- keeps existing component tests passing. Where a test asserts English text, the test harness sets `page.data.locale = "en"` with the merged English dictionary.
- is done when `bunx vitest run src/lib/i18n` passes (every key translated, placeholders matching), `bun check` is clean, and a grep of its files for `>[A-Z][a-z]` and `"[A-Z][a-z]+ ` finds only player data, osu! terms or keywords.

### Task 6a: Public site

Area files: `public`. Covers the `(public)` layout and navbar, `user-icon.svelte`, the players list `/`, `/skins`, `/skins/[skinId]`, the read-only parts of `/player/[osuId]` (tabs, cards, `skin-card-meta.ts`), `src/lib/components/**` (except `report-dialog.svelte` and `staff-menu.svelte`, which go to 6c), `src/lib/hooks/list-query.svelte.ts` and the search hints, `src/lib/badges.ts` labels and descriptions (badges and staff), `src/routes/+error.svelte`, and `src/lib/meta.ts`. In `meta.ts`, browser-tab titles take a `t` argument and the og fields always use English. Also covers the Privacy page: add `privacy/privacy-pt.svelte` (hand-written Portuguese) and `privacy-en.svelte`, and have `+page.svelte` pick one by `locale()`.

### Task 6b: Profile editing

Area files: `profile`. Covers everything a player uses to edit their own profile: the edit and settings parts of `/player/[osuId]` (dialogs, `save-*.ts` toasts, `setup-fields.ts`, `otd.ts` messages shown to the user, the unsaved bar), `src/lib/setup/**` labels, and `links-editor.svelte`.

### Task 6c: Errors

Area files: `errors`.

- `convex/lib/functions.ts`: `fail(status, key, params?)` with `ErrorData = { status; key; params? }`. Every `fail(` call across `convex/` switches to a key from `dict/en/errors.ts`. Convex can't import `$lib`, so the keys are plain strings, checked by a test: `errors.test.ts` greps `convex/**/*.ts` for `fail\(\d+, "([^"]+)"` and asserts each key exists in `en`.
- `rethrowAsHttpError` translates `key` and `params` with `tRequest()`, so the client still gets a plain message.
- valibot messages in `$lib/server/schemas.ts` and `validation.ts` use `tRequest()` when building the 400 message.
- `report-dialog.svelte`, `staff-menu.svelte` and `src/lib/api.ts` fallbacks.
- `hooks.server.ts` `handleError` translates the words around `(ref xxxx)`.
- Update `convex/lib/functions.test.ts` and `src/lib/server/convex.test.ts` for the new shape.

## Phase 3: Translations page

### Task 7: Translations page

**Files:**

- Create: `convex/lib/translations.ts`, `convex/lib/translations.test.ts`
- Modify: `convex/translations.ts` (staff functions)
- Create: `src/lib/i18n/review.ts`, `src/lib/i18n/review.test.ts`
- Create: `src/routes/api/translations/+server.ts` (PUT save), `src/routes/api/translations/[key]/+server.ts` (DELETE reset), `src/routes/api/translations/[key]/restore/+server.ts` (POST)
- Modify: `src/routes/(admin)/dashboard/sections.ts` (`translations` section, icon `languages`, permission `translations.edit`) and its test, which gains a `translator` argument for section filtering
- Modify: `src/routes/(admin)/dashboard/+layout.server.ts`
- Create: `src/routes/(admin)/dashboard/translations/+page.server.ts`, `+page.svelte`
- Modify: `src/routes/(public)/components/user-icon.svelte` (shows the "Dashboard" link when the user can see any section)

**Interfaces:**

- Produces:
  - `convex/lib/translations.ts`:
    - `pushHistory(history, entry, max = 10)`: newest first, capped at `max`
    - `checkFix(english: string, text: string): string | null`: returns an error key or null. It returns `"errors.translation_empty"` for an empty or whitespace text, and `"errors.translation_placeholders"` when the placeholders differ. It carries its own copy of `placeholders`, since Convex can't import `$lib`.
  - Convex (all `staffMutation("translations.edit")` / `staffQuery`):
    - `translations.list` → all rows
    - `translations.save({key, locale, text, english, base_en, base_pt})`: `checkFix` then `fail(400, …)`, upsert, and push the previous text into history
    - `translations.reset({key, locale})` deletes the row
    - `translations.restore({key, locale, index})` saves `history[index].text` as a new save
  - The SvelteKit save route sends the repo `english`, `base_en` and `base_pt` from `en` / `pt` (never from the body). It spreads the body first, then `actor_osu_id`.
  - `review.ts`:
    - `type LineStatus = "untranslated" | "fixed" | "out_of_date" | "plain"`
    - `lineStatus(key, row: {base_en; base_pt} | undefined): LineStatus`, which compares against current `en[key].text` / `pt[key]`
    - `unusedRows(rows): row[]`, the rows whose key isn't in `en`
    - `type Line = { key; area; note; en; pt; fixedPt?; fixedEn?; by?; at?; status; history }` and `buildLines(rows): Line[]`
  - Dashboard layout: the gate is "at least one visible section", otherwise redirect to `/`. Players, skins and ignored models load only when `can(role, "dashboard.home")`, otherwise empty arrays. `/dashboard` itself redirects a translator-only user to `/dashboard/translations`.
- [ ] **Step 1: Failing tests.**
  - `translations.test.ts`: `pushHistory` over 12 pushes keeps 10, newest first. `checkFix("Hi {name}", "  ")` → `"errors.translation_empty"`. `checkFix("Hi {name}", "Oi")` → `"errors.translation_placeholders"`. `checkFix("Hi {name}", "Oi {name}")` → null.
  - `review.test.ts`: no row → `"plain"` when `pt` has the key. A row whose `base_en` equals the current English and `base_pt` the current pt → `"fixed"`. If either differs → `"out_of_date"`. `unusedRows` returns the row for `"gone.key"`.
  - `sections.test.ts`: a user with no role who is a translator sees only `translations`.
- [ ] **Step 2: Run** `bunx vitest run convex/lib/translations.test.ts src/lib/i18n/review.test.ts src/routes/\(admin\)/dashboard/sections.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the logic, the Convex functions, the routes, the layout gate and the page. The page uses the existing list-pane / editor-frame patterns:
  - grouped by area, with a search box over key, English, Portuguese and note
  - filters: all / untranslated / fixed / out of date / unused
  - each row: English, Portuguese editable in place, note, who fixed it and when, and actions to save, reset and view history with restore
  - a toggle to edit the English column
  - it saves through `request()` + `invalidate("app:locale")`
- [ ] **Step 4: Run** `bun run test && bun check`. Expected: PASS. In the preview, fix one pt line, switch to PT and see it on the site, then reset it.
- [ ] **Step 5: Commit** `feat(i18n): Translations page and Translator access`

## Phase 4

### Task 8: Dashboard extraction

Area file: `dashboard` (it may split into `dashboard.<section>` key groups). Same rules as Phase 2. It covers everything under `src/routes/(admin)/` and `sections.ts` labels, including the Translations page's own text from Task 7. It can start in parallel with Task 7 on every dashboard section except `translations/`.

### Task 9: Wrap-up

- [ ] Run `bun run test && bun lint && bun check`. Expected: all pass.
- [ ] Do a full pass in the preview in both languages over the public pages, profile editing and the dashboard. Any English left on screen that isn't player data is a bug.
- [ ] Apply the unslop rules to the PR text, docs, commits, comments and copy.
- [ ] Update the roadmap card "Translate the site (English and Portuguese)" (`bunx convex run roadmapCli:move --prod` to building/shipped, with notes in plain language).
- [ ] Tell the user before opening the PR. Use the `create-pull-request` skill with a conventional title.
