# Publish Translation Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Publish button that opens a pull request with the waiting translation fixes, and no Convex read for fixes on visitors' requests.

**Architecture:** One pure function (`fixState`) says where a fix stands, and the page, the preview and Publish all use it. Publish reads the dictionary files from `main`, rewrites only the changed strings, and sends them through a small GitHub interface. The preview merges waiting fixes into the dictionary for editors only.

**Tech Stack:** SvelteKit, Convex, vitest, GitHub REST through `fetch`.

**Spec:** `docs/superpowers/specs/2026-12-31-publish-translation-fixes-design.md`

## Global Constraints

- No new package.
- Branch `translations/publish`, base `main`, token `GITHUB_PUBLISH_TOKEN` (Production only).
- Permission `translations.publish`: `"owner"`; the Translator badge doesn't grant it.
- Every new line of text ships in English and Portuguese.
- `translations.overrides` stays for this release.

## Review Focus

- A fix with quotes, a backslash or a line break: the written file still parses to that exact text (Task 2).
- A line saved while Publish runs: stays waiting (Task 4).
- `main` changed the line after the fix: skipped, not overwritten (Task 3).
- Publish pressed with the token missing or expired: a clear error, nothing marked as sent (Tasks 3 and 4).
- A translator's text with backticks or `@names`: shown literally in the pull request (Task 3).

---

### Task 1: Where a fix stands

**Files:** create `src/lib/i18n/fix-state.ts` + test; modify `src/lib/i18n/review.ts` + test.

**Produces:** `type Fix = Override & { base_en: string; base_pt: string; sent_text?: string }`, `type FixState = "live" | "waiting" | "out_of_date" | "unused"`, `fixState(fix: Fix, dicts?: Dicts): FixState`, `type Dicts`. `LineStatus` has `"waiting"` in place of `"fixed"`. `Line.fixedEn` / `fixedPt` are set only for waiting and out-of-date fixes.

- [ ] Test each row of the spec's table: equal text is live; sent and repo moved on is live; sent, repo still at base is waiting; edited after sending is waiting; base changed is out of date; unknown key is unused. A live row keeps its history in `buildLines`.
- [ ] Implement, run both tests, commit.

### Task 2: Dictionary file writer

**Files:** create `src/lib/i18n/dictionary-file.ts` + test.

**Produces:** `readLines(source: string): Map<string, string>` and `replaceLine(source: string, key: string, text: string): string | null` (null when the key isn't there). Both take an `en` or a `pt` file.

- [ ] Test: for all 14 files, `readLines` matches the imported dictionary and replacing every line with its own text gives identical bytes; quotes, backslashes, line breaks and `$&` survive a write then a read; a missing key gives null; each key's first segment is its file's name.
- [ ] Implement, run, commit.

### Task 3: GitHub and the publish step

**Files:** create `src/lib/server/github.ts` + test, `src/lib/server/publish-translations.ts` + test; modify `example.env`.

**Produces:**

- `interface PullRequestRepo { readMain(paths: string[]): Promise<MainFiles>; openPullRequest(): Promise<string | null>; publish(change: Change): Promise<string>; close(): Promise<void> }`, `githubRepo(token: string, fetcher?: typeof fetch): PullRequestRepo`
- `publishFixes(fixes: Fix[], repo: PullRequestRepo): Promise<{ url: string | null; sent: Override[]; skipped: number }>`

- [ ] Test `publishFixes` with a fake repo: writes only changed files; skips a line `main` changed; nothing left closes the pull request; the description keeps backticks and `@names` inside a code block.
- [ ] Test `githubRepo` with a fake fetch: creates the branch when it's missing, updates an open pull request instead of opening a second one, throws on an error status.
- [ ] Implement, run, commit.

### Task 4: Convex, route and preview

**Files:** modify `convex/schema.ts` (`sent_text: v.optional(v.string())`), `convex/lib/roles.ts` + test, `convex/translations.ts`, `src/hooks.server.ts` + test, `src/lib/i18n/core.ts` + test; create `convex/translations.test.ts`, `src/routes/api/translations/publish/+server.ts` + test.

**Produces:** `translations.fixes` (staffQuery `translations.edit`, rows as `Fix`), `translations.markSent` (staffMutation `translations.publish`, `{ sent: Override[] }`, skips rows whose text changed), `POST /api/translations/publish` → `{ url, sent: number, skipped: number }`, `repoDictionary(locale)`.

- [ ] Tests: a translator can't call `markSent`; a row edited meanwhile isn't marked; the route gives 503 without a token, 502 when GitHub fails, and marks nothing in both; a visitor and an `/api/` call make no fixes query; an editor's page has waiting fixes only.
- [ ] Implement, run, commit.

### Task 5: The page

**Files:** modify `+page.server.ts`, `+page.svelte`, `line-row.svelte`, `fix-field.svelte`, `actions.ts` in `src/routes/(admin)/dashboard/translations/`, and both `translations.ts` and `errors.ts` dictionaries; create `publish-bar.svelte`.

- [ ] Build the spec's sketch. Check at 1280 px and 375 px, with no fixes, one fix, and GitHub down.
- [ ] Commit.

### Task 6: Carry over today's fixes

- [ ] Write production's live fixes into the dictionaries with `replaceLine`, drop any that are out of date and list them for Nyash, run all tests, commit.

### Task 7: Finish

- [ ] Full test suite, lint, check, `bunx vite build`, `handle` timing before and after, one review of the whole diff, push, pull request text for approval.
