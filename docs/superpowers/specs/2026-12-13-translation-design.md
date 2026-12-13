# Translation (English and Portuguese)

Roadmap card: "Translate the site (English and Portuguese)".

## Why

BR Skins Hub is made for the Brazilian osu! community, but much of its traffic comes from outside Brazil. English stays the default; Brazilians get the whole site in Portuguese. The first Portuguese pass is written by Claude, and the people who use the site fix the lines that read wrong from a dashboard page, without waiting for a deploy.

## Goals

- Every piece of site text exists in English and Brazilian Portuguese: public pages, profile editing, toasts and errors, and the dashboard.
- A visitor's language: their saved choice, else their browser's language (Portuguese if it asks for Portuguese, English for anything else).
- A language switch next to the user icon in the navbar, for everyone, logged in or not.
- A dashboard Translations page that lists every line with its English, its Portuguese and a note on where it shows. Fixes go live right away.
- A Translator badge that grants editing translations.

## Non-goals

- Player-written text is never translated: bios, descriptions, skin names, device names, roadmap cards, report notes.
- Embed cards (og:title, og:description, the generated embed images) are always English.
- No other languages now. The design allows adding one, but nothing is built for it.
- The Privacy page isn't in the dictionaries. It gets a hand-written Portuguese version in the code (the page picks the version by locale), so its wording only changes through a commit and translators can't edit it.
- No `/pt/` URLs. Every page keeps its URL in both languages.

## Anti-goals

- A fix on the Translations page that needs a commit or deploy to show up.
- English text shipping without its Portuguese line (after this project, every new line comes with its Portuguese in the same change).
- A missing Portuguese line breaking a page: it falls back to English.

## Approaches

- **A. Paraglide** (official SvelteKit add-on): messages compiled from JSON into typed functions. Rejected: text is fixed at build time, so fixes from the dashboard page can't go live without wrapping every call or redeploying.
- **B. Own small dictionary + overrides in Convex (chosen).** Typed TypeScript dictionaries in the repo hold the English, the first Portuguese pass and the context notes; a Convex table holds only the lines fixed on the dashboard. Picked because it's the only option where fixes go live and keys stay type-checked, and it's the fastest to build: about a day of plumbing, then extraction.
- **C. All text in Convex.** One source of truth, but every new line needs a seeding step, keys aren't type-checked against the code, and every page load reads a much larger table.

## Design

### Dictionaries (in the repo)

- `src/lib/i18n/en.ts`: every key with its English text and a context note (where it shows, what it's for). The key set is derived from this file, so `t("typo")` fails `bun check`.
- `src/lib/i18n/pt.ts`: the first Portuguese pass, typed as `Partial` of the same keys (a missing key falls back to English). A test lists keys missing from `pt.ts`, so none ship missing.
- Keys are grouped by area with dotted names (`players.title`, `profile.setup.tablet`, `errors.skin_not_found`, `dashboard.team.add`). The group is what the Translations page groups by.
- Values can take parameters (`{name}`). Plurals are separate keys per form (`skins.count.one`, `skins.count.other`), picked with `Intl.PluralRules`, so a translator never writes plural syntax; each form is its own row on the Translations page. (Builder call.)
- Numbers and dates: plurals aside, numbers and dates use `Intl.NumberFormat` / `Intl.DateTimeFormat` with the current locale (`en-US` / `pt-BR`), replacing today's hard-coded `"en-US"` calls. Relative dates ("3 days ago" / "há 3 dias") use `Intl.RelativeTimeFormat`.
- Portuguese style: Brazilian, informal "você". osu! terms stay as players say them (skin, mods, tablet, area, sens, pp, etc.).

### Overrides (in Convex)

- New `translations` table: `key`, `locale` (`"pt"` now; `"en"` allowed so English can be fixed too), `text`, `updated_by` (osu id), `updated_at`, `base_en` and `base_pt` (the repo English and repo Portuguese at the time of the fix), and `history`: the last 10 previous versions (`text`, `by`, `at`), older ones dropped.
- A line is "out of date" when the repo's current English or Portuguese for that key no longer matches `base_en` / `base_pt`. It always compares against the repo text, not against another override. The page flags those lines for review.
- Saving rejects a fix whose `{placeholders}` don't match the English line's, so a bad fix can't show a raw `{name}` on the live site.
- Restoring an old version from history counts as a new save.
- "Reset to original" deletes the override row; the repo text shows again.
- Overrides whose key no longer exists in the repo are listed on the page under "Unused" so they can be deleted. They do nothing on the site.

### Picking the language

1. Logged in and the account has a saved language → that one.
2. Else a `lang` cookie → that one.
3. Else `Accept-Language`: Portuguese (any `pt*`) → `pt`, anything else → `en`.

- Done once per request in `hooks.server.ts` into `event.locals.locale`; the root `+layout.server.ts` passes it to the page with the merged dictionary (the baseline for that locale plus the overrides, one Convex query).
- `<html lang>` follows it (`en` / `pt-BR`), set through `transformPageChunk`.
- Account storage: `authUsers.locale` (optional). On login: if the account has one, it wins; if not, it takes the current language and saves it.
- The switch: a small "EN / PT" button next to the user icon in the navbar, shown to everyone. It sets the cookie and, when logged in, saves to the account through an API route, then swaps the text in place (`invalidate("app:locale")` re-runs the root load; no full reload).

### Using it in code

- `t(key, params?)` reads the dictionary from the root layout data (in components, through a small `.svelte.ts` helper so it updates when the language switches).
- Server code (`+page.server.ts`, `+server.ts`, `meta.ts`) gets the same `t` from `event.locals.locale`.
- `meta.ts` page titles (browser tab) follow the language; `og:title`, `og:description` and the embed images use English always.
- `@brskins/ui`'s date helpers and relative-time component take the locale as a prop.
- `@brskins/ui` never imports from the app, so its few built-in strings ("Close", confirm-dialog buttons, etc.) become props with English defaults, and the app passes the translated text.
- Search keywords (`has:setup`, etc.) stay English in both languages; only their hints and descriptions are translated.

### Errors

- `fail(status, message)` in Convex changes to `fail(status, key, params?)`; the `ConvexError` data carries `{ status, key, params }`.
- `rethrowAsHttpError` translates the key with the request's locale (SvelteKit's `getRequestEvent()`), so the client still gets a plain message and `request()` / toasts don't change.
- valibot messages in `$lib/server/schemas.ts` and client-side toasts use keys the same way.
- Unexpected errors keep the `(ref xxxx)` reference; only the words around it are translated.

### Translator badge and permission

- New badge `translator` in `BADGE_IDS` / `BADGES` (label, icon `languages`, its own hue, description "Helps translate the site"). The Owner gives it in the player editor like the other badges; it shows on the profile.
- New permission `translations.edit`. It isn't on the role ladder: an actor has it when they are the Owner, or when their account's linked player (`authUsers.player_id`, live, not soft-deleted) has the `translator` badge. `hasPermission` / `requirePermission` and the Convex side (`staffMutation`) check it the same way. Admins and Moderators need the badge like anyone else.
- An account with no linked player can't hold the badge.
- A Translator with no role sees "Dashboard" in their user menu; the dashboard then shows only the Translations section. `dashboard.home` stays Moderator+, so a translator-only user lands on Translations.
- The dashboard layout gate becomes "can see at least one section". Its heavy data (all players, all skins, ignored device models) loads only for actors whose sections use it; a translator-only user gets the shell without that data. (Builder call: no staff data goes to someone who only translates.)
- The role, saved language and translator badge are read in one Convex query per request in `hooks.server.ts`.

### Translations page (`/dashboard/translations`)

- A section in `sections.ts` with permission `translations.edit`.
- A list grouped by area (the key's first segment), with a search box (over key, English, Portuguese and note) and filters: all, not translated yet (Portuguese missing in the repo and no override), fixed by hand, out of date, unused.
- Each row: the English, the Portuguese (editable in place; a fixed line shows who fixed it and when), the context note, and actions: save, reset to original, history (the last 10 versions, each restorable).
- Saving goes through an API route → `mutateAsServer` → `invalidate`; the change shows on the site on the next load.
- English can be fixed the same way (a toggle to edit the English column), for typos.

## Order of work

1. Plumbing: dictionaries + `t`, locale detection, cookie/account storage, switch, `<html lang>`, overrides table + merge, number/date formatting.
2. Public site and profile editing extraction (+ Portuguese).
3. Errors: Convex `fail` keys, valibot, toasts.
4. Translator badge + permission + Translations page.
5. Dashboard extraction (+ Portuguese).

Steps 2, 3 and 5 split by area and can run in parallel once step 1 lands.

## Left to the builder

- Exact key names and how finely to group them.
- How the switch looks within the navbar's existing style (Design System tokens).
- The Translations page layout, within the Design System and existing dashboard patterns (list pane, editor frame).
- Caching of the overrides query (it's small; one query per request is fine to start).
