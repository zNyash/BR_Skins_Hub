# Search Filter Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the search dropdown's item rows with self-explaining filter cards, switch filters to the colon-chain + `word(value)` syntax, add `has:`, and add a no-results empty state.

**Architecture:** Grow the existing engine in `src/lib/search/` (tokenizer → parser → apply → suggest), keep `?q=` as the only state, and swap what `search-toolbar.svelte` renders. Field configs in `list-query.svelte.ts` and `dashboard/derive.ts` gain a description + example each and the new `has` field kind.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, TypeScript, Fuse.js, shadcn-svelte Command, Vitest (server + Playwright client projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-05-search-filter-cards-design.md`

## Global Constraints

- Work on `exp/ui-critique` on top of its uncommitted experiments. **No commits** (the experiment stays uncommitted until the user asks); the "verify" step replaces "commit".
- Syntax: colons narrow (`has:setup:mouse`), parentheses hold a typed value (`downloads:over(100)`, `updated:before(2024-02-01)`, `has:players(3)`).
- `>` `<` `>=` `<=` are removed with no translation; old forms parse as "known key, not understood" (error underline, ignored).
- Negation: `-` and `!` both.
- Missing closing `)` is accepted; empty `()` is ignored quietly (no underline, no filter).
- No `contains:`, no Discord words, no pills, no new data loads.
- Plain text on skin lists also matches `author`.
- Cards: one short line of description each, values from the spec's table.
- Ctrl/Cmd+Enter opens the first result (needs `config.href`); Enter closes; Tab applies the highlighted/first card.
- Logic in plain tested `.ts` modules; Svelte 5 runes; Design System tokens (4px grid).

## Review Focus

- **Pasted old links** (`?q=downloads:>100 sort:name`): the old token shows as an error and is ignored, the rest still applies. Test in Task 1.
- **Quoted values containing `:` or `(`** (`tag:"a:b"`, `author:"x (y)"`): stay one text value, never split into a chain. Test in Task 1.
- **Caret right after `over(` with nothing typed yet**: list unchanged, no error underline, hint card shown. Tests in Tasks 1 and 3.
- **`has:players(0)` / `-has:players(1)`**: "at least 0" matches everything; negated "at least 1" = unused skins. Test in Task 2.
- **Ctrl+Enter with zero results or no `href`** (assign dialogs): does nothing, no error. Test in Task 4.

---

### Task 1: Tokenizer and parser for the new syntax

**Files:**

- Modify: `src/lib/search/types.ts`, `src/lib/search/parse.ts`, `src/lib/search/edit.ts`
- Test: `src/lib/search/parse.test.ts`, `src/lib/search/edit.test.ts`

**Interfaces:**

- Produces (types.ts):
  - `type Compare = "eq" | "before" | "after" | "over" | "under"` (replaces `Op`).
  - Pair token: `{ kind: "pair"; start; end; negated: boolean; key: string; rest: string; segments: string[]; arg?: string }`. `rest` = everything after `key:` with quotes removed; `segments` = the part of `rest` before `(` split on `:` (empty array when `rest` is quoted, so quoted values never chain); `arg` = text inside `(`…`)` (closing paren optional), `undefined` when there is no `(`.
  - `type CardInfo = { description: string; example: string }`; every `Field` variant is `… & CardInfo`.
  - New field variant `{ key: string; kind: "has"; things: readonly HasThing<T>[] } & CardInfo` with `HasThing<T> = { value: string; label: string; test: (item: T) => boolean; kinds?: readonly { value: string; label: string; test: (item: T) => boolean }[]; count?: (item: T) => number }`.
  - `Filter<T, C> = { field: Field<T, C>; op: Compare; value: string; negated: boolean; count?: number }`. For `has`, `value` is `"setup"` or `"setup:mouse"`.
  - `TokenState.status` adds `"pending"` (half-typed, shown plain, not applied).
- Produces (parse.ts): `tokenize(text): Token[]`, `tokenAt(text, caret): { start; end; raw; part: "key" | "value" | "arg"; key?: string }` (`"arg"` when the caret is after the token's `(`), `dateRange` unchanged, `parseQuery` with the rules below.
- Parse rules per field kind (unknown key → free text, unchanged):
  - date: `rest` is a date → `eq`; `before(d)`/`after(d)` with valid `d` → that op; empty arg → pending; anything else → invalid.
  - number: `/^\d+$/` → `eq`; `over(n)`/`under(n)` → that op; empty arg → pending; else invalid.
  - has: `segments[0]` must be a thing, `segments[1]` (optional) one of its `kinds`; `arg` allowed only when the thing has `count` and arg is a non-negative integer (empty → pending).
  - text/enum/sort: as today, using `rest`.

- [ ] **Step 1: Write failing tests in `parse.test.ts`** (replace the operator tests). Use a test config with a date field `updated`, number `downloads`, text `tag`, enum `is`, has `has` (things `setup` with kinds `mouse`/`keyboard`, `players` with `count`).

```ts
it("reads chains and parenthesised values", () => {
	const [t] = tokenize("!has:setup:mouse");
	expect(t).toMatchObject({
		kind: "pair",
		negated: true,
		key: "has",
		segments: ["setup", "mouse"],
		arg: undefined
	});
	expect(tokenize("downloads:over(100)")[0]).toMatchObject({ segments: ["over"], arg: "100" });
	expect(tokenize("downloads:over(10")[0]).toMatchObject({ segments: ["over"], arg: "10" });
});
it("keeps quoted values whole", () => {
	expect(tokenize('tag:"a:b (c)"')[0]).toMatchObject({
		rest: "a:b (c)",
		segments: [],
		arg: undefined
	});
});
it("parses date and number words", () => {
	const q = parseQuery("updated:before(2024-02-01) downloads:under(5) updated:2024-10", config);
	expect(q.filters.map((f) => [f.field.key, f.op, f.value])).toEqual([
		["updated", "before", "2024-02-01"],
		["downloads", "under", "5"],
		["updated", "eq", "2024-10"]
	]);
});
it("marks old operators invalid and keeps the rest", () => {
	const q = parseQuery("downloads:>100 tag:anime", config);
	expect(q.tokens.map((t) => t.status)).toEqual(["invalid", "filter"]);
	expect(q.filters).toHaveLength(1);
});
it("treats empty parentheses as pending", () => {
	const q = parseQuery("downloads:over(", config);
	expect(q.tokens[0].status).toBe("pending");
	expect(q.filters).toHaveLength(0);
});
it("parses has with kinds and counts", () => {
	const q = parseQuery("has:setup:mouse -has:players(3) has:setup:fridge", config);
	expect(q.filters.map((f) => [f.value, f.count, f.negated])).toEqual([
		["setup:mouse", undefined, false],
		["players", 3, true]
	]);
	expect(q.tokens[2].status).toBe("invalid");
});
it("finds the arg part under the caret", () => {
	expect(tokenAt("downloads:over(1", 16)).toMatchObject({ part: "arg", key: "downloads" });
});
```

- [ ] **Step 2: Run** `bunx vitest run src/lib/search/parse.test.ts` — Expected: FAIL (new fields/op names missing).
- [ ] **Step 3: Implement** the types and `tokenize`/`tokenAt`/`parseQuery` per the Interfaces block. Pair regex: `/^([-!]?)([a-z][a-z-]*):(.*)$/is`. Update `edit.ts` `chipValue` to use `token.segments.length <= 1 && token.arg === undefined` instead of `op !== ":"`, and `chipTokens` to treat `!` like `-`.
- [ ] **Step 4: Add to `edit.test.ts`**: `chipValue("!is:no-skins", "is", ["no-skins"])` is `null` (negated tokens aren't chips).
- [ ] **Step 5: Run** `bunx vitest run src/lib/search/parse.test.ts src/lib/search/edit.test.ts` — Expected: PASS. (`apply`/`suggest` tests may fail until Tasks 2–3; `bun check` may too.)

### Task 2: Apply comparisons, `has:`, configs and author search

**Files:**

- Modify: `src/lib/search/apply.ts`, `src/lib/hooks/list-query.svelte.ts`, `src/routes/(admin)/dashboard/derive.ts`, `src/routes/(public)/skins/+page.svelte`
- Test: `src/lib/search/apply.test.ts`, `src/routes/(admin)/dashboard/derive.test.ts` (adapt)

**Interfaces:**

- Consumes: Task 1 types.
- Produces:
  - `applyQuery` semantics: date `before` = `< start`, `after` = `>= end`; number `over` = `>`, `under` = `<`, `eq` = `===`; `has`: thing test (or kind test when `value` has `:kind`), and with `count` → `thing.count(item) >= count`.
  - `PLAYER_HAS: Field<Doc<"players">>` — things: `setup` (test `hasSetup(p.setup)`, kinds = `CARD_IDS` with `in_game` exposed as value `"in-game"`, test `presentCards(p.setup).has(id)`), `links` (test `p.links?.length`, kinds = every `LinkType` incl. `custom`), `bio` (non-empty `p.bio`).
  - `SKIN_HAS: Field<{ players?: unknown[] }>` — thing `players` with `test: s => (s.players?.length ?? 0) > 0`, `count: s => s.players?.length ?? 0`.
  - `PUBLIC_SKIN_LIST = { ...SKIN_LIST, fields: [...SKIN_LIST.fields, SKIN_HAS] }` used by `/skins`; `DASHBOARD_SKIN_LIST` adds `SKIN_HAS` too; `PLAYER_LIST` and `DASHBOARD_PLAYER_LIST` include `PLAYER_HAS`. `PLAYER_SKIN_LIST` gets no `has`.
  - `SKIN_LIST.keys` = `["name", "tags", "author"]`.
  - `ListConfig` loses `label`, `image`, `caption`, `itemsHeading` (keeps `href`); remove them from configs.
  - Every field gets `description`/`example` from the spec table (dashboard `is:`: "Needs attention" · `is:no-skins`; `player:` "Used by this player" · `player:logemi`; devices `type:` "Kind of device" · `type:tablet`).

- [ ] **Step 1: Write failing tests in `apply.test.ts`:**

```ts
it("compares dates with before/after at month edges", () => {
	const oct = new Date(2026, 9, 15).getTime(),
		nov1 = new Date(2026, 10, 1).getTime();
	// items with updated = oct, nov1
	expect(keys(run("updated:after(2026-10)"))).toEqual(["nov"]);
	expect(keys(run("updated:before(2026-11)"))).toEqual(["oct"]);
});
it("compares numbers with over/under", () => {
	expect(keys(run("downloads:over(10)"))).toEqual(["big"]);
	expect(keys(run("downloads:under(10)"))).toEqual(["small"]);
});
it("filters players by has", () => {
	// a: setup.mouse + twitch link + bio; b: nothing
	expect(names(runPlayers("has:setup:mouse"))).toEqual(["a"]);
	expect(names(runPlayers("has:links:twitch has:bio"))).toEqual(["a"]);
	expect(names(runPlayers("!has:setup"))).toEqual(["b"]);
	expect(names(runPlayers("has:setup:in-game"))).toEqual([]);
});
it("counts players on skins", () => {
	// x: 3 players, y: 1, z: 0
	expect(names(runSkins("has:players(3)"))).toEqual(["x"]);
	expect(names(runSkins("has:players(0)"))).toEqual(["x", "y", "z"]);
	expect(names(runSkins("-has:players(1)"))).toEqual(["z"]);
});
it("finds skins by author in plain text", () => {
	expect(names(runSkins("cosuichi"))).toEqual(["by-cosuichi"]);
});
```

- [ ] **Step 2: Run** `bunx vitest run src/lib/search/apply.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `apply.ts` matching and the configs per Interfaces; switch `/skins/+page.svelte` to `PUBLIC_SKIN_LIST`.
- [ ] **Step 4: Run** `bunx vitest run --project server` — Expected: PASS except `suggest.test.ts` (Task 3).

### Task 3: Suggestions become cards

**Files:**

- Modify: `src/lib/search/suggest.ts`, `src/lib/search/edit.ts`
- Test: `src/lib/search/suggest.test.ts`, `src/lib/search/edit.test.ts`

**Interfaces:**

- Consumes: Tasks 1–2 (`tokenAt` parts, `CardInfo`, `has` field).
- Produces:
  - `type Suggestion = { kind: "card"; label: string; description?: string; example?: string; insert: string; caret?: number } | { kind: "hint"; label: string; examples: string[] }`. `caret` = caret index inside `insert` after picking (default: end).
  - `suggest(text, caret, config, items): Suggestion[]` (no `items` result, no `ctx`).
  - `replaceToken(text, caret, insert, insertCaret?: number): { text; caret }` — caret = `start + (insertCaret ?? insert.length)`.
- Card rules (spec "Filter cards"): part `key` → one card per field whose key starts with the typed prefix, plus `sort:` (description "Order the list", example `sort:` + the first sort that isn't the default), label `key:`, insert `${neg}key:`; part `value` → date: cards `before(…)`/`after(…)` (insert `${neg}key:before()`, caret before `)`) + hint "or a date" examples `2026-10`, `2026-10-05`; number: `over(…)`/`under(…)`; has: things, then after `has:thing:` its kinds (label = kind label, insert `${neg}has:thing:kind`); text/enum/sort as today; part `arg` → one hint (`"A number"` / `"A date: a year, month or day"`) with examples.

- [ ] **Step 1: Write failing tests in `suggest.test.ts`:**

```ts
it("shows every filter as a card on an empty bar", () => {
	const cards = suggest("", 0, config, []);
	expect(cards.map((c) => c.kind === "card" && c.label)).toContain("downloads:");
	expect(cards.find((c) => c.kind === "card" && c.label === "downloads:")).toMatchObject({
		description: "How many times it was downloaded",
		example: "downloads:over(100)"
	});
});
it("offers over/under with the caret inside the parentheses", () => {
	const over = suggest("downloads:", 10, config, []).find(
		(c) => c.kind === "card" && c.insert === "downloads:over()"
	);
	expect(over).toMatchObject({ caret: "downloads:over(".length });
});
it("offers has kinds after a thing", () => {
	expect(suggest("has:setup:", 10, config, []).map((c) => c.kind === "card" && c.insert)).toContain(
		"has:setup:mouse"
	);
});
it("keeps the negation on inserted cards", () => {
	expect(suggest("!has:", 5, config, [])[0]).toMatchObject({
		insert: expect.stringMatching(/^!has:/)
	});
});
it("shows a format hint inside parentheses", () => {
	expect(suggest("downloads:over(", 15, config, [])).toEqual([
		expect.objectContaining({ kind: "hint", label: "A number" })
	]);
});
```

Add to `edit.test.ts`: `replaceToken("down", 4, "downloads:over()", 15)` → `{ text: "downloads:over()", caret: 15 }`.

- [ ] **Step 2: Run** `bunx vitest run src/lib/search/suggest.test.ts src/lib/search/edit.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** `bunx vitest run --project server` — Expected: all PASS.

### Task 4: Search bar renders cards

**Files:**

- Modify: `src/lib/components/search/search-toolbar.svelte`, `src/lib/hooks/list-query.svelte.ts` (drop `caption` from the `ListQuery` object if only the toolbar used it)
- Test: `src/lib/components/search/search-toolbar.svelte.test.ts`, `src/lib/components/search/__tests__/search-toolbar-harness.svelte`

**Interfaces:**

- Consumes: `suggest`, `replaceToken(…, insertCaret)`, `Suggestion` from Task 3; `list.results` from `useListQuery`.
- Produces: no Items group; each card row shows `label` (accent, `text-body-strong`), `description` (`text-caption text-text-muted`) and `example` (`text-caption`, tabular) on one row, wrapping example under description below `sm`; hint rows unchanged. Picking a card sets the caret to `insertCaret` and keeps focus. Ctrl/Cmd+Enter → `goto(list.config.href(list.results[0]))` when both exist, else nothing. Keyboard-hint footer adds "`-` or `!` excludes". Token highlight: `pending` renders like plain text.

- [ ] **Step 1: Update browser tests** (`search-toolbar.svelte.test.ts`): remove item-row tests; add:
  - focusing the empty bar shows a card with text `downloads:` and "How many times it was downloaded";
  - clicking the `over(…)` card after typing `downloads:` leaves the input value `downloads:over()` with `selectionStart === 15`;
  - Ctrl+Enter navigates to the first result's href (harness with `href`), and does nothing when the query matches nothing.
- [ ] **Step 2: Run** `bunx vitest run --project client src/lib/components/search` — Expected: FAIL.
- [ ] **Step 3: Implement** the toolbar changes per Interfaces.
- [ ] **Step 4: Run** the same command — Expected: PASS (the 5 popover tests that already time out on `main` may still time out; compare against `git stash`-free baseline by name).

### Task 5: Empty state on every list

**Files:**

- Create: `src/lib/components/search/search-empty.svelte`
- Modify: `src/routes/(public)/+page.svelte`, `src/routes/(public)/skins/+page.svelte`, `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte`, `src/routes/(admin)/dashboard/players/+layout.svelte`, `src/routes/(admin)/dashboard/skins/+layout.svelte`, `src/routes/(admin)/dashboard/devices/+layout.svelte`
- Test: `src/lib/components/search/search-empty.svelte.test.ts`

**Interfaces:**

- Produces: `<SearchEmpty noun="players" query={string} onclear={() => void} />` — renders "No {noun} found", a second line `Nothing matches "{query}".`, and a secondary "Clear search" button calling `onclear`. Each list renders it instead of its grid/list when `results.length === 0 && query.trim() !== ""`; `onclear` sets `list.query.value = ""`. Nouns: players, skins, skins (profile), players / skins / devices (dashboard).

- [ ] **Step 1: Write the browser test**: renders heading "No skins found" and `Nothing matches "zzz".`; clicking "Clear search" calls `onclear` once.
- [ ] **Step 2: Run** `bunx vitest run --project client src/lib/components/search/search-empty.svelte.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the component and wire it into the six lists.
- [ ] **Step 4: Run** the test — Expected: PASS.

### Task 6: Verify in the app

- [ ] **Step 1: Run** `bun fmt && bun lint && bun check && bunx vitest run --project server` — Expected: clean, all pass.
- [ ] **Step 2: Browser (dev server on 5173)**: on `/skins` type `downloads:over(` → no underline, hint card; finish `100)` → list narrows; `has:players(2)` narrows; `downloads:>100` underlined red; `cosuichi` finds their skins; `zzzz` shows the empty state and "Clear search" restores the list; Ctrl+Enter opens the first skin. On `/`: `has:setup:mouse`, `!has:links`. Check at 375px that cards fit with no horizontal scroll.
- [ ] **Step 3: Update** `docs/superpowers/notes/2026-12-05-ui-experiment-notes.md` with a "5. Search" table (rows _pending_). No commit.
