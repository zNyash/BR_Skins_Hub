# Tighter Search Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the loose Fuse free-text search with word-by-word prefix matching, so every list finds what you mean and puts it on top.

**Architecture:** A new `src/lib/search/text-search.ts` wraps MiniSearch: it indexes a list's items by their `keys`, matches every query word against the start of a word (one typo for words of 5+ letters), weighs the first key most, and returns items in relevance order. `applyQuery` calls it in place of Fuse and keeps that order unless the user typed a `sort:`. The players list's "aka" caption uses the same matcher.

**Tech Stack:** SvelteKit, Svelte 5, TypeScript, Bun, Vitest, MiniSearch (new), Fuse.js (stays for `setup-link-groups.ts` only).

**Spec:** `docs/superpowers/specs/2026-12-22-search-engine-design.md`

## Global Constraints

- Every query word must match (AND). A word matches the start of a word in the item's text. A match in the middle of a word doesn't count.
- Words are split on anything that isn't a letter or digit: `/[^\p{L}\p{N}]+/u`, on both the item text and the query.
- Query words of 5 letters or more allow one edit. Shorter words allow none.
- Accents and case are ignored: NFD, strip `\p{M}`, lowercase.
- The first entry of `ListConfig.keys` is the item's name and gets boost 3. The others get boost 1.
- With text and no typed `sort:`, results come in relevance order. With a typed `sort:`, that sort wins and relevance breaks ties. With no text, the default sort applies.
- The filter language, parser tokens, suggestions and cards don't change.
- `dashboard/setup-link-groups.ts` keeps its Fuse call. `fuse.js` stays in `package.json`.
- Bun only: `bun add minisearch`. Commits: `type(scope): summary`, no Co-Authored-By line. Never `--no-verify`.
- Work in the main checkout (no worktree), on branch `feat/search-engine`.

## Review Focus

- **Query that is all punctuation** (`-`, `()`, `"`): it has no words, so it should behave as if the box were empty (the whole list in the default sort), not show an empty list. Test in Task 1 and Task 2.
- **Numeric keys** (`osu_id` on players): typing an osu! id or its start finds the player. Test in Task 1.
- **Nested array keys** (`players.name`, `players.previous_usernames` on the dashboard skins): a skin is found by the name of a player using it. Test in Task 1.
- **Missing or empty values** (no author, `tags: undefined`, `previous_usernames` absent): no crash, and the item can still match through its other keys. Test in Task 1.
- **The same item twice in the input, or two items with the same name** (prod has two "Rafis but SZ"): both come back, so the index must not use the name as its id. Test in Task 1.

---

### Task 0: Branch

**Files:** none

- [ ] **Step 1: Create the branch from `main` and bring the spec and this plan over**

```bash
git switch -c feat/search-engine main
git cherry-pick eef8a99 <plan commit>
```

Expected: `git log --oneline main..HEAD` shows the two docs commits.

- [ ] **Step 2: Leave `feat/setup-links-page` as it is.** It isn't pushed. Ask the user whether to drop the two docs commits from it; don't rewrite it unasked.

---

### Task 1: The word matcher

**Files:**

- Create: `src/lib/search/text-search.ts`
- Test: `src/lib/search/text-search.test.ts`
- Modify: `package.json`, `bun.lock` (via `bun add minisearch`)

**Interfaces:**

- Produces:
  - `searchText<T>(items: readonly T[], text: string, keys: readonly string[]): T[]`: items matching every word of `text`, best first. Empty array when nothing matches. When `text` has no words, returns `items` unchanged (same order, a new array).
  - `hasWords(text: string): boolean`: true when `text` holds at least one letter or digit run.
  - `bestMatch(candidates: readonly string[], text: string): number`: index of the candidate that matches `text` best, or `-1` when none match.
- A key is a property name or a dot path. A path walks through arrays (`players.name` on `{ players: [{ name }] }` collects every player's name). Numbers become strings. `undefined`/`null` are skipped.

- [ ] **Step 1: Add the dependency**

Run: `bun add minisearch`
Expected: `minisearch` appears in `package.json` dependencies.

- [ ] **Step 2: Write the failing tests**

Use these prod-like skins as fixtures (name, author, tags):

```ts
const skins = [
	{ name: "Rafis Hirata", author: "Rafis", tags: [] },
	{ name: "Rafis but SZ", tags: [] },
	{ name: "Rafis but SZ", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT (vitorskull edit)", author: "DDK RPK + vitorskull", tags: [] },
	{ name: "Aristia(VitorSkull Edit)2.1", tags: ["std"] },
	{ name: "suika13", author: "risui", tags: [] },
	{ name: "zdrafis", tags: [] },
	{ name: "Cookiezi 22", author: "Seouless + Various Artists", tags: [] },
	{ name: "- Seoul v11 (hirata edit)", author: "Seouless + hirata", tags: [] },
	{ name: "skin hd", tags: [] },
	{ name: "João Blue", tags: undefined }
];
const KEYS = ["name", "author", "tags"];
const found = (q: string) => searchText(skins, q, KEYS).map((s) => s.name);
```

Tests in `describe("searchText")`:

- `"rafis" finds only skins with a word starting with rafis`: `found("rafis")` has length 5, contains both `"Rafis but SZ"` entries, and contains neither `"suika13"` nor `"zdrafis"`.
- `"a word in the middle of a word doesn't match"`: `found("aris")` equals `["Aristia(VitorSkull Edit)2.1"]`.
- `"every word must match"`: `found("vitor edit")` contains both vitorskull skins and nothing else (length 2). `found("rafis hddt")` has length 2.
- `"words of 5+ letters forgive one typo"`: `found("raffis")` has length 5.
- `"short words must match exactly"`: `found("hd")` has length 3 (`"skin hd"` and both HDDT skins). `found("hdx")` is `[]`.
- `"accents and case are ignored"`: `found("JOAO")` equals `["João Blue"]`.
- `"the name counts most"`: `found("seoul")[0]` is `"- Seoul v11 (hirata edit)"` (the Cookiezi skin matches only through its author, so it comes after).
- `"no words means the list as it is"`: `found("-")` and `found("")` both equal `skins.map((s) => s.name)`.
- `"numbers and nested arrays are read"`: `searchText([{ name: "a", osu_id: 12345 }], "123", ["name", "osu_id"])` has length 1. `searchText([{ name: "skin", players: [{ name: "logemi", previous_usernames: ["oldie"] }] }], "oldie", ["name", "players.name", "players.previous_usernames"])` has length 1.

Tests in `describe("bestMatch")`:

- `bestMatch(["newname", "oldname"], "oldn")` is `1`.
- `bestMatch(["newname", "oldname"], "zzz")` is `-1`.
- `bestMatch(["Rafis", "rafis old"], "rafis")` is `0` (ties go to the first, the current name).

- [ ] **Step 3: Run them to see them fail**

Run: `bunx vitest run src/lib/search/text-search.test.ts`
Expected: FAIL, `searchText` is not exported.

- [ ] **Step 4: Implement `searchText`, `hasWords` and `bestMatch` in `src/lib/search/text-search.ts`**

Build a MiniSearch per call. Documents are `{ id: index }`, so duplicates stay apart. `extractField` reads `items[doc.id]` through the path. Options:

```ts
const WORD = /[^\p{L}\p{N}]+/u;
const tokenize = (t: string) => t.split(WORD).filter(Boolean);
const processTerm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// index: { fields: keys, tokenize, processTerm, extractField }
// search: { prefix: true, fuzzy: (term) => (term.length >= 5 ? 1 : 0), combineWith: "AND", boost: { [keys[0]]: 3 } }
```

`hasWords(text)` is `tokenize(text).length > 0`. `bestMatch` is `searchText` over the candidates with key `"value"`, mapped back to the index. Ties keep input order, so sort hits by score descending with a stable sort, then by index.

- [ ] **Step 5: Run them to see them pass**

Run: `bunx vitest run src/lib/search/text-search.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add package.json bun.lock src/lib/search/text-search.ts src/lib/search/text-search.test.ts
git commit -m "feat(search): add a word-by-word matcher on MiniSearch"
```

---

### Task 2: Use it in every list, relevance first

**Files:**

- Modify: `src/lib/search/types.ts` (`ListConfig.keys`, drop `threshold`, add `ParsedQuery.sorted`)
- Modify: `src/lib/search/parse.ts` (`parseQuery` sets `sorted`)
- Modify: `src/lib/search/apply.ts` (call `searchText`, relevance first)
- Test: `src/lib/search/apply.test.ts`, `src/lib/search/parse.test.ts`

**Interfaces:**

- Consumes: `searchText`, `hasWords` from Task 1.
- Produces:
  - `ListConfig<T, C>.keys: readonly string[]`, documented as: property names or dot paths, the first is the item's name and counts most. The Fuse import leaves `types.ts`. `threshold` is removed.
  - `ParsedQuery<T, C>.sorted: boolean`: true only when a valid, non-negated `sort:` token was read.

Existing configs (`list-query.svelte.ts`, `dashboard/lists.ts`, `add-skin-dialog.svelte`, the test configs) already list `name` first and use plain strings or dot paths, so they type-check unchanged.

- [ ] **Step 1: Write the failing tests**

In `parse.test.ts`: `parseQuery("rafis", config).sorted` is `false`. `parseQuery("rafis sort:name", config).sorted` is `true`. `parseQuery("-sort:name", config).sorted` is `false`. `parseQuery("sort:nope", config).sorted` is `false`.

In `apply.test.ts`, under `describe("applyQuery free text and sort")`:

- Rename `"fuzzy searches config keys"` to `"searches config keys word by word"`. Keep its assertion.
- `"text puts the best match first over the default sort"`: with the default sort `name` asc, items `make("a rafis")`, `make("rafis")` (both match), `names("rafis", items)[0]` is `"rafis"`. Use names where the sort and the relevance disagree, so the test fails on today's code.
- `"a typed sort still wins over relevance"`: same items, `names("rafis sort:name", items)` equals `["a rafis", "rafis"]`.
- `"punctuation alone keeps the whole list"`: `names("-", [make("b"), make("a")])` equals `["a", "b"]`.

- [ ] **Step 2: Run them to see them fail**

Run: `bunx vitest run src/lib/search/apply.test.ts src/lib/search/parse.test.ts`
Expected: FAIL on `sorted` (undefined) and on relevance order.

- [ ] **Step 3: Implement**

- `parse.ts`: `let sorted = false;` set to `true` alongside `sort = found`. Return it.
- `apply.ts`: replace the Fuse block with `if (hasWords(r.text)) result = searchText(result, r.text, config.keys);`. When text has words and `!r.sorted`, return `result` before sorting. Update the comment on the stable sort to say ties keep relevance order. Remove the Fuse import.
- `types.ts`: as in Interfaces.

- [ ] **Step 4: Run the search tests and the type check**

Run: `bunx vitest run src/lib/search` then `bun check`
Expected: all PASS, 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/search/types.ts src/lib/search/parse.ts src/lib/search/apply.ts src/lib/search/apply.test.ts src/lib/search/parse.test.ts
git commit -m "feat(search): match word by word and show the best match first"
```

---

### Task 3: The "aka" caption and a browser check

**Files:**

- Modify: `src/lib/hooks/list-query.svelte.ts` (`PLAYER_LIST.caption`)
- Test: `src/lib/hooks/list-query.test.ts`

**Interfaces:**

- Consumes: `bestMatch` from Task 1.

- [ ] **Step 1: Write the failing test**

In `list-query.test.ts`, `describe("PLAYER_LIST caption")`, with `t` as `(key, params) => params?.name ?? key` and a player `{ name: "newname", previous_usernames: ["oldname"] }`:

- `caption(player, "oldn", t)` is `"oldname"`.
- `caption(player, "newn", t)` is `undefined`.
- `caption(player, "ldname", t)` is `undefined` (a middle-of-word match doesn't count, unlike Fuse today).

- [ ] **Step 2: Run it to see it fail**

Run: `bunx vitest run src/lib/hooks/list-query.test.ts`
Expected: FAIL on the `"ldname"` case.

- [ ] **Step 3: Implement**

Replace the Fuse call with `bestMatch([p.name, ...p.previous_usernames], needle)`. An index above 0 shows the old name. Remove the Fuse import from the file. Update the comment to say it uses the same matching as the search.

- [ ] **Step 4: Run the tests and the checks**

Run: `bunx vitest run src/lib/hooks/list-query.test.ts src/lib/search` then `bun lint` and `bun check`
Expected: PASS, 0 errors.

- [ ] **Step 5: Check it in the browser**

On the dev server (the user's, already running; don't start another): on `/skins`, type `rafis`, `aris`, `vitor edit`, `raffis`. Expected: the counts from Task 1's tests on prod data, best match on top. On `/`, search a player by an old username and see the "aka" caption. On `/dashboard` skins, search a player's name. Screenshot `/skins` with `rafis`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/hooks/list-query.svelte.ts src/lib/hooks/list-query.test.ts
git commit -m "feat(search): use the same matcher for the old-username caption"
```

---

After Task 3: update the roadmap card "Improve the search engine" (move to Shipped once merged), and run unslop on the PR text before opening the PR with the `create-pull-request` skill.
