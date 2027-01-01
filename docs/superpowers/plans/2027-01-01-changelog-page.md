# Changelog Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `/changelog` in English and Portuguese, already filled with 13 updates since May 2, 2026.

**Architecture:** One typed file per update in `src/lib/changelog/updates/`, read only through `src/lib/changelog/index.ts`. The page imports that module; the root server load sends every page just the newest date. A small browser-side module compares that date with the last one opened, for the footer dot.

**Tech Stack:** SvelteKit, Svelte 5 runes, Tailwind tokens from `@brskins/ui`, vitest (node + Chromium). No new package.

**Spec:** `docs/superpowers/specs/2027-01-01-changelog-page-design.md`

## Global Constraints

- One update per day at most. The file name (`2026-12-20.ts`) is its date, its id and its link (`/changelog#2026-12-20`).
- Every text exists in `en` and `pt`. The page's own words go in `dict/{en,pt}/public.ts`, each English line with a `note`.
- Entry text is in Nyash's voice (`nyash-voice` skill), one or two short sentences per line, every claim checked against today's code.
- Security fixes are never detailed. Dashboard work only goes under the hood.
- The entries' text loads only on `/changelog`. No database calls, no extra request on any page.
- Dark mode only, tokens only, no animation except the chevron's `duration-fast` turn.
- Commits `type(scope): summary`, no `Co-Authored-By`, never `--no-verify`, never push.
- Load `better-ui`, `better-typography` and `better-writing` before Task 2, and `break-ui`, `fix-layout-shift`, `better-accessibility` and `better-interface` in Task 6.

**One change from the spec:** the newest date comes from the root layout's load, not a new public one. The root one already runs, while a second server load would add a request when going from the dashboard to the site.

## Review Focus

- Someone in Brazil opens the page: December 20 must not become December 19 (Task 1).
- The saved date is garbage: the dot shows instead of never showing again (Task 3).
- The changelog is opened in another tab: the dot goes away here too (Task 3).
- A shared link to an old update, with pictures above it still loading: it lands on that update (Tasks 2 and 6).
- Long Portuguese titles and lines on a 320 px phone: they wrap, and nothing scrolls sideways (Task 6).

---

### Task 1: The updates module

**Files:** create `src/lib/changelog/types.ts`, `index.ts`, `index.test.ts`, `updates/2026-05-02.ts`.

**Produces:**

```ts
// types.ts
export type LocalText = Record<Locale, string>;
export type ChangelogLine = { text: LocalText; link?: { href: string; label: LocalText } };
export type ChangelogImage = { src: string; width: number; height: number; alt: LocalText };
export type ChangelogUpdate = {
	title: LocalText;
	lines: ChangelogLine[];
	under_the_hood?: ChangelogLine[];
	image?: ChangelogImage;
};
export type DatedUpdate = ChangelogUpdate & { date: string };
// index.ts
export const updates: DatedUpdate[]; // newest first
export const newestUpdateDate: string;
export function formatUpdateDate(date: string, locale: Locale): string;
```

- [ ] Write the failing tests:

```ts
it("reads a date as a calendar day, whatever the time zone", () => {
	expect(formatUpdateDate("2026-12-20", "en")).toBe("December 20, 2026");
	expect(formatUpdateDate("2026-12-20", "pt")).toBe("20 de dezembro de 2026");
});
it("lists updates newest first", () => {
	const dates = updates.map((u) => u.date);
	expect(dates).toEqual([...dates].sort().reverse());
	expect(newestUpdateDate).toBe(dates[0]);
});
```

Run the first one with `process.env.TZ = "America/Sao_Paulo"` set in `beforeAll` and restored after. Then, with `it.each(updates)`:

- the date is real: `new Date(date + "T00:00:00Z").toISOString().slice(0, 10)` equals it
- there's at least one line, and no `en` or `pt` text (title, lines, labels, alt) is blank
- each `href` starts with `/` or `https://`
- an `image.src` starts with `/changelog-images/`, and the file exists under `static/`

- [ ] Run `bunx vitest run --project server src/lib/changelog`. Expected: FAIL, module not found.
- [ ] Implement with an eager `import.meta.glob("./updates/*.ts", { import: "default", eager: true })`. Format with `formatDate` from `$lib/i18n/core`, `{ dateStyle: "long", timeZone: "UTC" }`. Write the real May 2 entry (row 1 of Task 4).
- [ ] Run it again. Expected: PASS.
- [ ] Commit `feat(changelog): one typed file per update`

### Task 2: The page

**Files:** create `src/routes/(public)/changelog/+page.svelte`, `update-entry.svelte`, `update-entry.svelte.test.ts`. Move `skins/[skinId]/copy-link.svelte.ts` and its test to `src/lib/`, and fix the skin page's import. Modify both `public.ts` dictionaries.

**Consumes:** `updates`, `formatUpdateDate`, `DatedUpdate`, `useCopyLink()`.
**Produces:** `<UpdateEntry update={DatedUpdate} />`.

Dictionary lines:

| Key                               | English                     | Portuguese                   |
| --------------------------------- | --------------------------- | ---------------------------- |
| `public.changelog.title`          | Changelog                   | Novidades                    |
| `public.changelog.subtitle`       | What's new on BR Skins Hub. | O que mudou no BR Skins Hub. |
| `public.changelog.under_the_hood` | Under the hood              | Por baixo dos panos          |
| `public.changelog.copy_link`      | Copy link to {title}        | Copiar link de {title}       |
| `public.changelog.new`            | New updates                 | Tem novidade                 |

- [ ] Write the failing browser tests, with a made-up `DatedUpdate` for 2026-12-20:
  - an `article` has the id `2026-12-20`, the title as an `h2`, and a `<time datetime="2026-12-20">`
  - with `locale: "pt"`, the Portuguese title, lines and date show, and no English ones
  - "Under the hood" starts closed and opens on click; without `under_the_hood` there is no `details`
  - the copy button calls `writeText` with `${location.origin}/changelog#2026-12-20`
  - the picture has its `width`, `height`, `alt` and `loading="lazy"`
- [ ] Run `bunx vitest run --project client changelog`. Expected: FAIL.
- [ ] Implement:
  - Page: `<main>` with the Privacy page's classes, `PageMeta` with `staticMeta("public.changelog.title", "What's new on BR Skins Hub.", page.url, t)`, an `h1`, the subtitle, then every update.
  - Entry, in this order: date and copy button on one row, title, picture, list, under the hood. Put `scroll-mt-16` on the article, so the 44 px navbar never covers the date.
  - Gaps: 48 px between updates, 8 to 16 px inside one. No cards and no separator lines.
  - Under the hood is a native `details`, styled like the full-size one in `tablet-editor.svelte`.
  - The copy button looks and behaves like the skin page's: link icon, then a check. It's always visible, and 44 px on touch.
  - Line links use the accent color, after the text. `https://` ones open in a new tab with `rel="noopener"`.
- [ ] Run it again, plus `bunx vitest run --project client copy-link skin-page`. Expected: PASS.
- [ ] Commit `feat(changelog): the changelog page`

### Task 3: The footer link and its dot

**Files:** create `src/lib/changelog/seen.svelte.ts`, `seen.svelte.test.ts`, `src/routes/(public)/components/changelog-link.svelte`. Modify `src/routes/+layout.server.ts`, `layout-load.test.ts`, `src/app.d.ts`, `src/routes/(public)/+layout.svelte`, `changelog/+page.svelte`.

**Produces:**

```ts
// root load, signed in or not; also in App.PageData
newest_update: string;
// seen.svelte.ts
export const CHANGELOG_SEEN_KEY = "brskins:changelog-seen";
export const changelogSeen: { hasNew(newest: string): boolean; mark(newest: string): void };
export function followChangelogSeen(): () => void; // reads storage, follows other tabs, returns the cleanup
```

- [ ] Write the failing tests, following `motion-choice.svelte.test.ts`. After `followChangelogSeen()`, `hasNew("2026-12-20")` is:

| Saved          | Result  |
| -------------- | ------- |
| nothing        | `true`  |
| `2026-12-17`   | `true`  |
| `garbage`      | `true`  |
| `2026-12-20`   | `false` |
| `2027-01-01`   | `false` |
| storage throws | `false` |

Also: before `followChangelogSeen()` it's `false`; `mark` saves the date and turns it `false`; `mark` with an older date keeps the newer one; a `storage` event from another tab turns it `false`. And in `layout-load.test.ts`, `newest_update` equals `newestUpdateDate` signed in and signed out.

- [ ] Run `bunx vitest run --project client changelog/seen` and `bunx vitest run --project server layout-load` together. Expected: FAIL.
- [ ] Implement. A saved value that isn't `YYYY-MM-DD` counts as nothing saved. The public layout calls `followChangelogSeen()` in `onMount`; the page calls `mark(page.data.newest_update)` in an `$effect`.
- [ ] Footer link: after "Made by", styled like the Animations menu beside it. The dot is the inbox bell's (`size-2 rounded-full bg-accent-color`), absolutely placed so nothing moves, with `public.changelog.new` as `sr-only` text.
- [ ] Run both again. Expected: PASS.
- [ ] Commit `feat(changelog): footer link with a dot for new updates`

### Task 4: The entries

**Files:** create the other 12 files in `src/lib/changelog/updates/`.

Titles to start from, which Nyash can change:

| Date       | English                        | Portuguese                              |
| ---------- | ------------------------------ | --------------------------------------- |
| 2026-05-02 | The new BR Skins Hub           | O novo BR Skins Hub                     |
| 2026-11-06 | Edit your own profile          | Edite seu próprio perfil                |
| 2026-11-13 | Show your setup                | Mostra seu setup                        |
| 2026-11-15 | Search with filters            | Busca com filtros                       |
| 2026-12-06 | Skins and profiles, redrawn    | Skins e perfis de cara nova             |
| 2026-12-13 | Now in Portuguese              | Agora em português                      |
| 2026-12-17 | Add your own skins             | Adicione suas próprias skins            |
| 2026-12-20 | Make your page yours           | Deixa sua página com a sua cara         |
| 2026-12-22 | A new look and a better search | Visual novo e uma busca melhor          |
| 2026-12-23 | Write your page like on osu!   | Escreva sua página igual no osu!        |
| 2026-12-25 | New skin page and players list | Página de skin e lista de players novas |
| 2026-12-28 | Your tablet, drawn to scale    | Seu tablet desenhado em escala          |
| 2027-01-01 | Drag your tablet area          | Arraste a área do seu tablet            |

- [ ] For each row, read its source PRs from the spec's table (`gh pr view <n>`), then confirm in today's code that each thing is still there. Leave out what's gone.
- [ ] Write 2 to 5 lines per entry with `nyash-voice`, and link the ones that have a public page. Use the word the Portuguese dictionary already uses for each part of the site.
- [ ] Under the hood, only these: .osk files optimized in the browser (#11, Nov 13; every core, #46, Dec 17), the lighter translation load (#55, Dec 17), the device catalog's OpenTabletDriver sync (#13, Nov 13), window resizing (#73) and the list cache (#74) (both Jan 1), and the new dashboard with its August to October groundwork (Nov 13). Use the numbers from the PRs.
- [ ] Run `bunx vitest run --project server src/lib/changelog`. Expected: PASS.
- [ ] Commit `feat(changelog): updates since May 2026`
- [ ] **Stop: show Nyash all the text, both languages side by side, and apply their changes before going on.**

### Task 5: The pictures

**Files:** create `static/changelog-images/2026-12-20.webp`, `2026-12-23.webp`, `2026-12-25.webp`, `2026-12-28.webp`. Modify those four entries.

- [ ] Take real shots at 2x, 672 CSS px wide and at most 420 tall, with the site in English (one picture serves both languages). The skin page and Nyash's tablet card come from the live site. The theme and description editors need the Owner, so they come from Nyash's dev server on `localhost:5173`; ask for it if it's off. Nothing gets saved there.
- [ ] Save as WebP, 150 KB at most each, and fill in `image` with the real file size in pixels and alt text in both languages.
- [ ] Look at each one on the page. Run the changelog server tests. Expected: PASS.
- [ ] Commit `feat(changelog): pictures for the big updates`

### Task 6: Check it for real

**Files:** modify `.github/pull_request_template.md`.

- [ ] Under the template's "Changes" hint, add: `<!-- Would players notice it? Add it to the changelog, in English and Portuguese: src/lib/changelog/updates/. -->`
- [ ] In a browser at 1280, 375 and 320 px, in both languages: the layout, keyboard only, 200% zoom, a long-title worst case, and the dot appearing and clearing without moving the footer.
- [ ] Open `/changelog#2026-05-02` on a slow connection with an empty cache. The update ends up below the navbar, and layout shift is 0.
- [ ] Build `main` (in a scratch copy) and this branch with `bunx vite build`. Compare the home page's JavaScript, and check that no entry text is in any file the home page loads.
- [ ] Run together: `bun lint`, `bun check`, `bunx vitest run --project server`. Then the client project on its own, in two `--shard` halves, since it's flaky when other jobs run.
- [ ] Read the full diff. Commit `docs(github): remind PRs about the changelog`
- [ ] Update the roadmap card and the vault, tell Nyash it's ready with the numbers and screenshots, and wait before opening the PR.
