# Search Query Language Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the fuzzy-box + sort Select + `?filter=` chips with one GitHub-style query (`whitecat sort:downloads updated:>2026-10`) stored in `?q=`, with a suggestion dropdown, on every list that uses `SearchToolbar`.

**Architecture:** Pure logic in `src/lib/search/` (tokenize → resolve against a per-list config → apply / suggest), tested in the node project. `useListQuery` takes the query text instead of separate query/sort/order state. A small `useUrlQuery` hook keeps `?q=` in sync with `replaceState`. `search-toolbar.svelte` becomes one input with a shadcn Command dropdown.

**Tech Stack:** SvelteKit, Svelte 5 runes, Fuse.js (already a dep), shadcn-svelte Command (installed, see `device-picker.svelte`), vitest (server + Playwright client projects).

**Spec:** `docs/superpowers/specs/2026-11-15-search-query-language-design.md`

## Global Constraints

- No new dependencies. No backend / Convex changes. Lists stay loaded whole, filtered client-side.
- Svelte 5 runes only. Logic in plain `.ts` with colocated tests; reactive helpers in `.svelte.ts`.
- Spacing: 4px multiples only; colors via the layer/accent tokens (`bg-layer-N`, `text-accent-color`, `text-text-muted`), never shadcn's `bg-popover` / `bg-accent` etc.
- AND only: no OR, parentheses, relative dates. No `player:` on `/skins`.
- Unknown key → free text. Known key with unknown value or invalid date/number → ignored, shown with the error underline.
- `text` fields match case-insensitive substring; array fields match if any entry does; `player:` also checks `previous_usernames`.
- `?filter=` is removed and not translated.
- Commits: `type(scope): summary`, optional `- bullet` lines, **no Co-Authored-By trailer**. Work on a branch `feat/search-query-language` in the main checkout (the user's dev server must see it).
- `expect.requireAssertions` is on: every test asserts.

## Review Focus

1. **Typing on the dashboard while the editor has unsaved changes** must not be blocked or shake the bar: `?q=` is written with `replaceState` (shallow), never `goto`. → Task 5 manual check + Task 7 check.
2. **Back / forward and opening a shared link** put the URL's `q` back in the bar and the list. → Task 5 test.
3. **Unclosed quote** (`"white cat`) or a lone `-` / `sort:` must not throw; the rest of the text is one word / the token is ignored. → Task 2 tests.
4. **Caret in the middle of a query**: picking a suggestion replaces only the caret token and leaves text on both sides intact; caret right after a space means a new empty token. → Task 2 and Task 4 tests.
5. **Profile drag** stays allowed only with no text, no filters, and sort `custom` ascending (explicit or default); `sort:custom-desc` disables it. → Task 6 test.

---

### Task 1: Design System mockups (checkpoint with the user)

**Files:** Design System artifact https://claude.ai/artifact/BTwnryA5op6HK5XhW9Ye1v (`project/components/SearchToolbar/README.md` + `preview.html`; add `SearchSuggestions` entry). Read it first with the Artifact `read` action.

- [ ] **Step 1:** Mock up, in the DS preview style and tokens: the toolbar with no sort Select/order button ("n of N shown" + chips kept); the input with highlighted tokens (known filter = accent text, invalid = error underline, free text plain); the dropdown open in three states — empty-ish (`upd` → Filters group `updated:`), after `sort:` (values), and with an Items group (avatar/thumbnail + name) above Filters; a date hint row. Popover look: `layer-2`, `radius-lg`, `shadow-float`, rise/fade 150ms.
- [ ] **Step 2:** Publish and show the user. **Stop and wait for their approval**; apply their changes. Record the agreed decisions in the DS README (and update the old SearchToolbar entry: sort Select and order button removed).
- [ ] **Step 3:** No commit (artifact only). Note the agreed details at the top of Task 4 if they differ from this plan.

### Task 2: Tokenizer, resolve, dates

**Files:**

- Create: `src/lib/search/parse.ts`, `src/lib/search/types.ts`
- Test: `src/lib/search/parse.test.ts`

**Interfaces — Produces:**

```ts
// types.ts
export type Op = ":" | ">" | "<" | ">=" | "<=";
export type Dir = "asc" | "desc";
export type Token =
	| { kind: "text"; start: number; end: number; value: string }
	| {
			kind: "pair";
			start: number;
			end: number;
			negated: boolean;
			key: string;
			op: Op;
			value: string;
	  };
export type Field<T, C = void> =
	| { key: string; kind: "date" | "number"; get: (item: T) => number }
	| { key: string; kind: "text"; get: (item: T) => string | readonly string[] | undefined }
	| {
			key: string;
			kind: "enum";
			values: readonly { value: string; label: string; test: (item: T, ctx: C) => boolean }[];
	  };
export type Sort<T> = { key: string; label: string; dir: Dir; compare: (a: T, b: T) => number };
export type ListConfig<T, C = void> = {
	keys: IFuseOptions<T>["keys"];
	threshold?: number;
	fields: readonly Field<T, C>[];
	sorts: readonly Sort<T>[];
	defaultSort: string;
	href?: (item: T) => string;
	label?: (item: T) => string;
};
export type Filter<T, C> = { field: Field<T, C>; op: Op; value: string; negated: boolean };
export type TokenState = { start: number; end: number; status: "text" | "filter" | "invalid" };
export type Resolved<T, C> = {
	text: string;
	filters: Filter<T, C>[];
	sort: { key: string; dir: Dir };
	tokens: TokenState[];
};
// parse.ts
export function tokenize(text: string): Token[];
export function tokenAt(
	text: string,
	caret: number
): { start: number; end: number; raw: string; part: "key" | "value"; key?: string };
export function resolve<T, C>(text: string, config: ListConfig<T, C>): Resolved<T, C>;
export function dateRange(value: string): [start: number, end: number] | null; // local time, end exclusive
```

- [ ] **Step 1: Write failing tests** in `parse.test.ts` (use a tiny inline config with `name` text field, `updated` date field, `is` enum `no-skins`, sorts `name` (asc) / `updated` (desc), default `name`):
  - `tokenize('whitecat sort:downloads')` → text `whitecat`, pair `{key:"sort", op:":", value:"downloads"}` with correct `start/end`.
  - operators: `downloads:>=10` → op `">="`; `updated:<2026-10` → `"<"`.
  - quotes: `'"white cat" author:"a b"'` → text `white cat`, pair value `a b`; unclosed `'"white cat'` → one text `white cat`, no throw.
  - `-is:no-skins` → negated pair; `-foo` alone → text `-foo`; `sort:` (empty value) → pair with value `""`.
  - `resolve`: unknown key `foo:bar` → text contains `foo:bar`, status `"text"`; `is:bogus` → no filter, status `"invalid"`, not in text; `updated:2026-13` → invalid; `sort:updated` → `{key:"updated", dir:"desc"}`; `sort:name-desc` → desc; two sorts → last wins; no sort → `{key:"name", dir:"asc"}`; `sort:popularity` → invalid, default sort; keys/enum values case-insensitive (`IS:No-Skins`).
  - `dateRange("2026")` = Jan 1 2026 → Jan 1 2027; `"2026-10"` → Oct 1 → Nov 1; `"2026-10-31"` → Oct 31 → Nov 1; `"2026-02-30"`, `"x"` → `null`.
  - `tokenAt("sort:na", 7)` → `{start:0,end:7,part:"value",key:"sort"}`; `tokenAt("abc ", 4)` → `{start:4,end:4,raw:""}`; caret mid-token `tokenAt("whitecat upd", 10)` → token `upd` (start 9, end 12).
- [ ] **Step 2:** `bunx vitest run src/lib/search/parse.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement. Tokenizer is a single left-to-right scan: whitespace separates; `"` toggles quoting until the next `"` or end; a word matching `^(-?)([a-z][a-z-]*):(>=|<=|>|<)?(.*)$`i is a pair (value unquoted). `resolve` maps each pair: `sort` → sort or invalid; known field → filter if the value is valid for its kind (enum value exists, `dateRange` non-null, `Number.isFinite`), else invalid; unknown key → text. `text` = text tokens (and unknown pairs, raw) joined by a space.
- [ ] **Step 4:** Run tests → PASS.
- [ ] **Step 5:** Commit `feat(search): query tokenizer and resolver`.

### Task 3: Apply + suggest

**Files:**

- Create: `src/lib/search/apply.ts`, `src/lib/search/suggest.ts`, `src/lib/search/edit.ts`
- Test: `src/lib/search/apply.test.ts`, `src/lib/search/suggest.test.ts`, `src/lib/search/edit.test.ts`

**Interfaces — Consumes:** Task 2. **Produces:**

```ts
export function apply<T, C>(
	items: readonly T[],
	r: Resolved<T, C>,
	config: ListConfig<T, C>,
	ctx: C
): T[];
export type Suggestion =
	| { kind: "filter"; label: string; insert: string }
	| { kind: "hint"; label: string };
export function suggest<T, C>(
	text: string,
	caret: number,
	config: ListConfig<T, C>,
	items: readonly T[],
	ctx: C
): { items: T[]; filters: Suggestion[] }; // items: ≤5 of apply(...) and only when config.href exists
export function replaceToken(
	text: string,
	caret: number,
	insert: string
): { text: string; caret: number };
export function chipValue(text: string, key: string, values: readonly string[]): string | null;
export function setChip(text: string, key: string, value: string | null): string;
```

- [ ] **Step 1: Write failing tests.**
  - `apply`: date ops on `updated` around a month edge (`:`, `>`, `>=`, `<`, `<=` each with one item inside, one before, one after); number `downloads:>10 downloads:<100` range; text field substring case-insensitive (`author:white` finds `"WhiteCat"`); array field (`tag:std` matches `["std","mania"]`); `player:` on a skin whose player has `previous_usernames: ["oldname"]` matches `player:oldn`; negation excludes; enum uses `test(item, ctx)` with ctx passed; free text `oldname` finds a player by `previous_usernames` (Fuse over config.keys); sort applied after Fuse with resolved dir.
  - `suggest`: `"upd"` caret 3 → filters include `{insert:"updated:"}`; `"sort:"` → `sort:name`, `sort:name-desc`, `sort:updated`, `sort:updated-asc` (each sort plus its opposite direction); `"is:no"` → `is:no-skins`; `"updated:"` → a hint row; `"tag:st"` → distinct tag values containing `st`; config without `href` → `items: []`; with `href`, `"alp"` → ≤5 matching items.
  - `replaceToken("whitecat upd foo", 12, "updated:")` → `"whitecat updated: foo"` with caret after `:`; caret after a trailing space inserts a new token.
  - `chipValue("x is:no-skins", "is", [...])` → `"no-skins"`; with two `is:` tokens → `null`. `setChip("x is:a is:b", "is", "c")` → `"x is:c"`; `setChip(..., null)` removes all `is:` tokens.
- [ ] **Step 2:** Run the three files → FAIL.
- [ ] **Step 3:** Implement. `apply`: filters → Fuse (only when `r.text` non-empty, `threshold ?? 0.4`) → stable sort by the resolved sort's `compare` × dir. Date compare uses `dateRange` as specced (`:` start≤t<end, `>` t≥end, `>=` t≥start, `<` t<start, `<=` t<end). `player:` is just a `text` field whose `get` returns names + previous usernames (config's job, Task 4).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(search): apply, suggest and query edits`.

### Task 4: List configs + `useListQuery` + search bar component

**Files:**

- Modify: `src/lib/hooks/list-query.svelte.ts`, `src/lib/hooks/list-query.test.ts`, `src/routes/(admin)/dashboard/derive.ts` (+ its test)
- Modify: `src/lib/components/search-toolbar.svelte`, `search-toolbar-harness.svelte`, `search-toolbar.svelte.test.ts`

**Interfaces — Consumes:** Tasks 2–3. **Produces:**

```ts
export function useListQuery<T, C = void>(
	list: () => readonly T[],
	config: ListConfig<T, C>,
	query: { value: string },
	ctx?: () => C
): {
	readonly results: T[];
	readonly resolved: Resolved<T, C>;
	config: ListConfig<T, C>;
	query: { value: string };
};
export const PLAYER_LIST: ListConfig<Doc<"players">>; // text keys name, osu_id, previous_usernames, tags; fields added, updated, tag; sorts name(asc, default), added(desc), updated(desc); href → /player/[osuId]
export const SKIN_LIST: ListConfig<Doc<"skins">>; // keys name, tags; fields uploaded, updated, downloads, tag, author; sorts uploaded(desc, default), name, updated, downloads(desc); href → /skins/[skinId]
export const PLAYER_SKIN_LIST: ListConfig<PlayerSkin>; // SKIN_LIST + sort custom(asc, default)
export const DEVICE_LIST: ListConfig<Device>; // keys name, otd_path; fields type (enum from DEVICE_FILTERS), updated; sorts name(asc, default), updated(desc)
// derive.ts
export const DASHBOARD_PLAYER_LIST: ListConfig<
	Doc<"players">,
	{ skinCounts: Map<Id<"players">, number>; now: number }
>; // PLAYER_LIST + is: from PLAYER_FILTERS; default sort updated
export const DASHBOARD_SKIN_LIST: ListConfig<SkinWithPlayers>; // keys + author, players.name, players.previous_usernames; + is: from SKIN_FILTERS, player:; default sort updated
```

`DASHBOARD_SKIN_LIST` moves from `list-query.svelte.ts` to `derive.ts`. `parseFilter` is deleted. `href` on dashboard configs is set by the layouts (spread), since it carries `?q=`.

SearchToolbar props become `{ list, placeholder, total?, countAction?, children?, onPick?: (item) => void }` (`onPick` overrides `href` navigation, unused for now).

- [ ] **Step 1: Failing tests.** `list-query.test.ts`: configs' default sorts (`PLAYER_SKIN_LIST` custom asc, `SKIN_LIST` uploaded desc), `custom` compares by `order`. `derive.test.ts`: `DASHBOARD_PLAYER_LIST` resolves `is:no-skins` and filters with ctx. Browser test `search-toolbar.svelte.test.ts` (harness gets an `href` and an `is` enum): "n of N shown" after typing; typing `upd` shows option `updated:`; pressing Enter on it fills `updated:` in the input and keeps focus; typing an item name and pressing Enter on the item option calls navigation (harness passes `onPick` spy → assert called); Escape closes the dropdown, second Escape clears; `is:bogus` renders an element with `data-status="invalid"`.
- [ ] **Step 2:** Run `bunx vitest run src/lib/hooks src/routes/\(admin\)/dashboard/derive.test.ts` and `bunx vitest run src/lib/components/search-toolbar.svelte.test.ts` → FAIL.
- [ ] **Step 3:** Implement configs and hook (`resolved = $derived(resolve(query.value, config))`, `results = $derived(apply(...))`). Toolbar: remove Select and order button; input + highlight layer behind a transparent-text input (or the approach agreed in Task 1) using `resolved.tokens` (`data-status` per token span); dropdown with `Command` like `device-picker.svelte` (top-layer popover, `shouldFilter={false}`), groups Items then Filters from `suggest`; picking a filter → `replaceToken`, set caret; picking an item → `onPick ?? goto(config.href(item))`. Styling from the Task 1 mockup.
- [ ] **Step 4:** Run tests → PASS. `bun run check` clean (callers will fail to type-check until Tasks 5–7: run `check` at the end of Task 7, not here).
- [ ] **Step 5:** Commit `feat(search): query-driven list configs and search bar`.

### Task 5: `?q=` sync + public lists

**Files:**

- Create: `src/lib/hooks/url-query.svelte.ts`, test `src/lib/hooks/url-query.svelte.test.ts` (+ small harness)
- Modify: `src/routes/(public)/+page.svelte`, `src/routes/(public)/skins/+page.svelte`

**Interfaces — Produces:**

```ts
export function useUrlQuery(param?: string /* "q" */): {
	value: string;
	hrefWith(path: string): string;
};
```

Local `$state` initialised from `page.url.searchParams.get(param)`; setter updates it immediately and, debounced 300ms, calls `replaceState` (from `$app/navigation`, shallow) with the URL's `q` set or deleted when empty. `afterNavigate` re-reads `q` from the URL (links, back/forward). `hrefWith(path)` = path + `?q=…` from the current value (used by dashboard links).

- [ ] **Step 1: Failing browser test:** harness renders `useUrlQuery` bound to an input; typing `abc` → after debounce `location.search` contains `q=abc`; clearing removes `q`. (Back/forward is covered by the manual check in Step 4.)
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; wire `/` and `/skins`: `const q = useUrlQuery(); const players = useListQuery(() => data.players, PLAYER_LIST, q);`. Delete both `snapshot` exports. `/skins` `useShowMore` deps become `() => [q.value]`. Placeholders: "Search players, e.g. sort:updated" / "Search skins, e.g. downloads:>100".
- [ ] **Step 4:** Run test → PASS. In the user's dev server (`bun run dev` already running; don't start another): `/skins?q=sort:downloads` loads sorted; type, go to a skin, press back → bar and list restored.
- [ ] **Step 5:** Commit `feat(search): ?q= on players and skins lists`.

### Task 6: Profile Skins tab

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/profile-tabs.svelte`
- Create: `src/routes/(public)/player/[osuId]/skin-drag.ts`, test `skin-drag.test.ts`

**Interfaces — Produces:** `export function canDragSkins(r: Resolved<PlayerSkin, void>): boolean` — true only when `r.text === ""`, `r.filters.length === 0`, `r.sort.key === "custom" && r.sort.dir === "asc"`.

- [ ] **Step 1: Failing tests:** `""` → true; `"sort:custom"` → true; `"sort:custom-desc"` → false; `"abc"` → false; `"downloads:>1"` → false; `"sort:name"` → false.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; in `profile-tabs.svelte` use `useUrlQuery()` + `PLAYER_SKIN_LIST`, `customOrder = canDragSkins(skins.resolved)`, `useShowMore` deps `[q.value, showHidden]`. `?q=` is kept when switching tabs (only the Skins tab reads it). "Show hidden skins" toggle unchanged.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(search): query on the profile skins tab`.

### Task 7: Dashboard lists, Home links, assign dialogs

**Files:**

- Modify: `src/routes/(admin)/dashboard/{players,skins,devices}/+layout.svelte`, `src/routes/(admin)/dashboard/+page.svelte`, `dialogs/assign-players-dialog.svelte`, `dialogs/assign-skins-dialog.svelte`, `derive.ts` (delete `parseFilter`)

**Interfaces — Consumes:** `useUrlQuery`, `DASHBOARD_*_LIST`, `DEVICE_LIST`, `chipValue`, `setChip`.

- [ ] **Step 1:** Each layout: `const q = useUrlQuery()`; list = `useListQuery(() => data.players, { ...DASHBOARD_PLAYER_LIST, href: (p) => q.hrefWith(resolve(`/dashboard/players/${p.\_id}`)) }, q, () => ({ skinCounts, now: Date.now() }))`. Chips: counts still over the whole list (keep the `chips` derived without `matches` filtering the list); `value = chipValue(q.value, "is" /* devices: "type" */, ids)`; `onchange = (id) => (q.value = setChip(q.value, "is", id))`. Replace every `filterQuery()` with `q.hrefWith(...)`. Remove `?filter=` reading.
- [ ] **Step 2:** Home `+page.svelte`: Needs-attention hrefs → `${resolve("/dashboard/players")}?q=is:${f.id}` (and skins).
- [ ] **Step 3:** Assign dialogs: `let q = $state({ value: "" })`-style local holder passed to `useListQuery`; configs without `href` (no Items group); keep "Hide assigned" / "Only unused" toggles.
- [ ] **Step 4:** `bun run check`, `bun run test` → clean / all pass. `grep -rn "?filter=\|parseFilter\|sortBy\|orderBy" src` → no hits outside tests of removed code.
- [ ] **Step 5:** Manual in the dev server: dashboard players, make an edit (unsaved), then type in search → list filters, no shake; chip tap writes `is:no-skins` into the bar; stepper and item links keep `?q=`; Home link opens filtered list.
- [ ] **Step 6:** Commit `feat(search): query language on the dashboard lists`.
