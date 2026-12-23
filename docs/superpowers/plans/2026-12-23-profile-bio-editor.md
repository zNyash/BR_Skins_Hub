# Profile Bio Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the About tab's textarea with a CodeMirror 6 BBCode editor: live preview with synced scrolling, autocomplete, a Formatting help cheat sheet, an icon picker, a Vim switch and "Import from osu!".

**Architecture:** Editor logic (highlighting, completions, Enter-between-tags, scroll mapping, osu! import) lives in plain TS under `src/lib/bio/editor/` and `src/lib/bio/import.ts`, tested on their own. One route-local Svelte component mounts CodeMirror and owns the toolbar and preview. The preview runs the same `renderBio` as the server, with icons from the lazily loaded Lucide set. Import goes through a new API route that reads the session player's osu! page with the app's credentials.

**Tech Stack:** SvelteKit, Svelte 5 runes, CodeMirror 6 (`@codemirror/state`, `view`, `language`, `commands`, `autocomplete`), `@replit/codemirror-vim` (on trial), `runed` `PersistedState`, osu-api-extended, vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-profile-bio-design.md` (section "Editor (second PR)"), plus the decisions below from the 2026-12-23 gap round.

## Decisions from the gap round

- Desktop: while the owner edits the About tab, the tabs column spans the whole `max-w-6xl` row and the sidebar moves under it. Editor left, preview right.
- Editor and preview scroll together, proportionally, both directions.
- Formatting help is both: VS Code style autocomplete while typing, and a cheat sheet popover where each example has an Insert button.
- Accepting a tag puts the cursor between its tags. Pressing Enter with the cursor between `[tag]|[/tag]` gives
  ```
  [tag]
      |
  [/tag]
  ```
- Each autocomplete option shows a one-line summary in the list and, beside the list, an info panel as in VS Code: what the tag does, its settings and its example.
- Tag descriptions are translated into Portuguese now (dictionary keys), not left English only.
- `[icon=` autocomplete lists icon names with the icon drawn beside each. The icon picker has a link to https://lucide.dev/icons for searching by tags.
- Vim mode goes in on trial; if it misbehaves it's dropped, not fixed at length.
- Calls kept: editor grows to ~70vh then scrolls, preview matches; preview re-renders 150 ms after typing stops; phones (< `sm`) get a Write / Preview switch opening on Write; one toolbar row (Formatting help, icon picker, Import, counter, Vim switch on the right); icon picker shows osu! icons then Lucide, picking inserts `[icon=name]` and stays open; import confirms only when the editor has text; `GET /api/me/osu-page`; Vim in localStorage `bio-editor-vim`, loaded only when on; highlighting from page tokens, unknown tags not flagged; editor code loads only when Edit is on.

## Global Constraints

- No dependencies beyond highlight.js and CodeMirror 6 packages, plus `@replit/codemirror-vim` (approved on trial).
- The browser never talks to Convex. Import goes through `src/routes/api/**/+server.ts`.
- Character limit stays `DESCRIPTION_MAX` (60,000); saving stays on the page's unsaved bar through `createDraft` (Reset undoes an import).
- Svelte 5 runes, design-system tokens (`bg-layer-*`, `text-text-muted`, `accent-color`), 4 px spacing grid, nested = one layer above its parent.
- Every new UI string goes in `src/lib/i18n/dict/en/profile.ts` (with a `note`) and `pt/profile.ts`, translated. The tag descriptions (`does` and each setting's `options` in `BIO_REFERENCE`) also become dictionary keys `bio.ref.*`, with Portuguese written now, so autocomplete, Formatting help and `/dashboard/docs` follow the viewer's language. Examples stay as they are (BBCode).
- The preview must render exactly what the server renders: call `renderBio`, never a second renderer.
- Commits: `type(scope): summary`, no Claude co-author line. Never `--no-verify`.

## Review Focus

- A 60,000-character page (paste a long osu! page): typing must not lag. Preview is debounced and the editor never re-renders through Svelte on each keystroke.
- The bar's Reset after an import, or after typing: the editor's text must go back to the saved text (draft → editor sync), and CodeMirror must not echo that back as a new change.
- Turning Edit off and on again, and switching tabs while editing: the editor is destroyed and recreated without losing the draft or leaking a view.
- A player with no osu! userpage, or osu! down: a toast, editor text untouched.
- Autocomplete must not fire inside `[code]…[/code]` contents, where text is literal, and `[br]` must be completed lowercase only.

Each has a test or a browser check in the owning task.

## File Structure

- Create `src/lib/bio/editor/language.ts`: CodeMirror `StreamLanguage` for BBCode + `HighlightStyle` from tokens.
- Create `src/lib/bio/editor/tags.ts`: structured tag list for completion (names, block or inline, settings and their values), joined with `BIO_REFERENCE` text.
- Create `src/lib/bio/editor/complete.ts`: pure `completeAt(before)` and `tagSnippet(name)`, plus the CodeMirror completion source.
- Create `src/lib/bio/editor/enter.ts`: pure `splitBetweenTags`, plus the Enter keybinding.
- Create `src/lib/bio/editor/scroll.ts`: pure `mapScroll`.
- Create `src/lib/bio/import.ts`: pure `osuPageToBio(raw)`.
- Modify `src/lib/server/osu.ts`: add `fetchOsuPage(osuId)`.
- Create `src/routes/api/me/osu-page/+server.ts` (+ `server.test.ts`).
- Create `src/routes/(public)/player/[osuId]/components/bio-editor.svelte`: CodeMirror mount, toolbar, preview, phone switch.
- Create `src/routes/(public)/player/[osuId]/components/bio-help.svelte`: cheat sheet popover.
- Create `src/routes/(public)/player/[osuId]/components/bio-icon-picker.svelte`.
- Modify `about-panel.svelte`, `profile-tabs.svelte`, `+page.svelte` (wide layout), i18n dicts.

---

### Task 1: Dependencies and BBCode highlighting

**Files:**

- Modify: `package.json`, `bun.lock`
- Create: `src/lib/bio/editor/language.ts`
- Test: `src/lib/bio/editor/language.test.ts`

**Interfaces:**

- Produces: `bbcode: StreamLanguage<State>`, `bbcodeHighlight: Extension` (syntaxHighlighting of a HighlightStyle), and for tests `tokenize(text: string): [token: string | null, text: string][]`.

- [ ] **Step 1:** `bun add @codemirror/state @codemirror/view @codemirror/language @codemirror/commands @codemirror/autocomplete @replit/codemirror-vim`
- [ ] **Step 2: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { tokenize } from "./language";

describe("bbcode tokens", () => {
	it("marks brackets, names, values and settings", () => {
		expect(tokenize("[notice type=info]hi[/notice]")).toEqual([
			["bracket", "["],
			["tagName", "notice"],
			[null, " "],
			["attributeName", "type"],
			["operator", "="],
			["attributeValue", "info"],
			["bracket", "]"],
			[null, "hi"],
			["bracket", "[/"],
			["tagName", "notice"],
			["bracket", "]"]
		]);
	});
	it("keeps text inside [code] plain", () => {
		expect(tokenize("[code][b]x[/code]").map(([t, s]) => t && s)).toEqual([
			"[",
			"code",
			"]",
			null,
			"[/",
			"code",
			"]"
		]);
	});
	it("treats [BR] as text and [br] as a tag", () => {
		expect(tokenize("[BR]")[0][0]).toBe(null);
		expect(tokenize("[br]")[1]).toEqual(["tagName", "br"]);
	});
	it("leaves a lone [ as text", () => {
		expect(tokenize("a [ b")).toEqual([[null, "a [ b"]]);
	});
});
```

(Merge adjacent null-token text in `tokenize` so the expected arrays hold.)

- [ ] **Step 3:** Run `bunx vitest run src/lib/bio/editor/language.test.ts`, expect FAIL (module missing).
- [ ] **Step 4: Implement `language.ts`**

`StreamLanguage.define` with state `{ inTag: boolean; afterEq: boolean; inCode: boolean }`. A `[` starts a tag only when followed by `/?` + a name from `[a-z*]+` (case-insensitive except `br`, which must be lowercase) and a `]`, `=` or space before the next `]` on the line. Inside `[code]` only `[/code]` (any case) is a tag. Token names are legacy-mode names (`bracket`, `tagName`, `attributeName`, `attributeValue`, `operator`), so `HighlightStyle.define` maps `tags.bracket`, `tags.tagName`, `tags.attributeName`, `tags.attributeValue`, `tags.operator` to CSS variables from `packages/ui/src/theme.css` (tag names: accent color; values: a second hue token; brackets and `=`: muted text). `tokenize` runs the stream parser over the text line by line for tests.

- [ ] **Step 5:** Run the test, expect PASS.
- [ ] **Step 6: Commit** `feat(bio): BBCode highlighting for the editor`

### Task 2: Autocomplete

**Files:**

- Create: `src/lib/bio/editor/tags.ts`, `src/lib/bio/editor/complete.ts`
- Modify: `src/lib/bio/reference.ts`, `src/lib/i18n/dict/{en,pt}/profile.ts`, `src/routes/(admin)/dashboard/docs/+page.server.ts` / `+page.svelte`
- Test: `src/lib/bio/editor/complete.test.ts`

**Interfaces:**

- Consumes: `BIO_REFERENCE` (`src/lib/bio/reference.ts`), `BLOCK_TAGS` (`src/lib/bio/tree.ts`), `OSU_ICONS` and `FLAG_CODES` (`src/lib/bio/osu-icons.ts`).
- Produces:
  - `type EditorTag = { name: string; block: boolean; closes: boolean; value?: string[] | "icon" | "free"; settings: { name: string; values: string[] | "icon" | "free" }[]; does: string }` and `EDITOR_TAGS: EditorTag[]`.
  - `type Completion = { label: string; detail?: string; info?: EditorTag; icon?: string }` (`detail` is the one-line summary; `info` drives the side panel).
  - `completeAt(before: string, iconNames: readonly string[]): { from: number; options: Completion[] } | null`, where `before` is the document text up to the cursor and `from` is an offset into it.
  - `tagSnippet(name: string): { text: string; cursor: number }`.
  - `bioCompletions(iconNames: () => readonly string[]): CompletionSource` for CodeMirror.

First, move the reference's prose into the dictionary: `BIO_REFERENCE` keeps its shape but `does`, group `title` and settings `options` hold `TKey`s (`bio.ref.<tag>.does`, `bio.ref.<tag>.<setting>`, `bio.ref.group.<name>`) with the English in `dict/en/profile.ts` and Portuguese in `dict/pt/profile.ts`; `/dashboard/docs` resolves them with `t()`. Run `bunx vitest run src/lib/i18n` after.

`EDITOR_TAGS` holds every tag in `BIO_REFERENCE` split one per name (`[b] [i] [u] [s]` gives four, plus `strike`, `*`), with `does` from the reference. Values: `notice` settings `type` → `info warning danger success`, `color` → free, `icon` → icon names; `heading` value `2 3`; `code` setting `lang` → the extensions `highlight.ts` knows; `button` setting `icon` → icon names; `icon` value → icon names, `closes: false`; `br`, `*` `closes: false`.

- [ ] **Step 1: Write the failing tests**

```ts
describe("completeAt", () => {
	it("lists tag names after [", () => {
		const r = completeAt("hi [no", []);
		expect(r?.from).toBe(4);
		expect(r?.options.map((o) => o.label)).toContain("notice");
		expect(r?.options.every((o) => o.detail)).toBe(true);
	});
	it("lists closing tags for open ones after [/", () => {
		expect(completeAt("[box=x][b]a[/", [])?.options.map((o) => o.label)).toEqual(["b", "box"]);
	});
	it("lists setting names, then their values", () => {
		expect(completeAt("[notice ", [])?.options.map((o) => o.label)).toEqual([
			"type",
			"color",
			"icon"
		]);
		const r = completeAt("[notice type=w", []);
		expect(r?.from).toBe(13);
		expect(r?.options).toContainEqual({ label: "warning" });
	});
	it("lists icons with their icon for [icon=", () => {
		const r = completeAt("[icon=he", ["heart", "help-circle", "star"]);
		expect(r?.options).toContainEqual({ label: "heart", icon: "heart" });
		expect(r?.options.map((o) => o.label)).toContain("mode-osu");
	});
	it("stays quiet inside [code] and in plain text", () => {
		expect(completeAt("[code]\n[b", [])).toBeNull();
		expect(completeAt("plain words", [])).toBeNull();
	});
	it("offers br only in lowercase", () => {
		expect(completeAt("[B", [])?.options.map((o) => o.label)).not.toContain("BR");
		expect(completeAt("[b", [])?.options.map((o) => o.label)).toContain("br");
	});
});

describe("tagSnippet", () => {
	it("puts inline tags on one line, cursor inside", () => {
		expect(tagSnippet("b")).toEqual({ text: "[b][/b]", cursor: 3 });
	});
	it("puts block tags on their own lines, indented", () => {
		expect(tagSnippet("notice")).toEqual({ text: "[notice]\n    \n[/notice]", cursor: 13 });
	});
	it("leaves the value open for tags that need one", () => {
		expect(tagSnippet("icon")).toEqual({ text: "[icon=]", cursor: 6 });
		expect(tagSnippet("url")).toEqual({ text: "[url=][/url]", cursor: 5 });
	});
});
```

Filtering by the typed prefix is CodeMirror's job (it fuzzy-matches `label` against the text from `from`), so `completeAt` returns all candidates for the position.

- [ ] **Step 2:** Run `bunx vitest run src/lib/bio/editor/complete.test.ts`, expect FAIL.
- [ ] **Step 3: Implement.** `completeAt` scans `before` from its last unclosed `[` (stop at `]` or a newline); open tags for `[/` come from `parseBio`-free scanning of tag names before the cursor (a simple stack). `[code]` check: last `[code…]` after the last `[/code]`. `bioCompletions` wraps it: on `[`, inside settings, or explicit (Ctrl+Space); tag options `apply` the `tagSnippet` (replacing the `[name` typed so far) and set the selection to `cursor`; tag options carry `info`, rendered by CodeMirror's info panel as a small DOM block (summary, settings list, example in `<pre>`), all text passed through `t()`; icon options render the icon through `addToOptions` (an SVG from `lucide.icons[name]` or `OSU_ICONS[name]`).
- [ ] **Step 4:** Run the tests, expect PASS.
- [ ] **Step 5: Commit** `feat(bio): tag autocomplete`

### Task 3: Enter between tags

**Files:**

- Create: `src/lib/bio/editor/enter.ts`
- Test: `src/lib/bio/editor/enter.test.ts`

**Interfaces:**

- Produces: `splitBetweenTags(before: string, after: string, indent: string): { insert: string; cursor: number } | null` (line text before and after the cursor; `indent` is the opening line's own leading whitespace), and `enterBetweenTags: KeyBinding` (`key: "Enter"`, falls through by returning false).

- [ ] **Step 1: Write the failing test**

```ts
describe("splitBetweenTags", () => {
	it("opens an indented line between a tag and its close", () => {
		expect(splitBetweenTags("[box=x]", "[/box]", "")).toEqual({ insert: "\n    \n", cursor: 5 });
	});
	it("keeps the outer indent", () => {
		expect(splitBetweenTags("  [notice]", "[/notice]", "  ")).toEqual({
			insert: "\n      \n  ",
			cursor: 7
		});
	});
	it("ignores mismatched or missing tags", () => {
		expect(splitBetweenTags("[b]", "[/i]", "")).toBeNull();
		expect(splitBetweenTags("text", "", "")).toBeNull();
	});
});
```

- [ ] **Step 2:** Run it, expect FAIL.
- [ ] **Step 3: Implement.** Match `/\[([a-z*]+)(?:[= ][^\]]*)?\]$/i` on `before` and `/^\[\/(\w+)\]/i` on `after`, same name ignoring case. Indent unit is four spaces. Put `enterBetweenTags` ahead of the default keymap.
- [ ] **Step 4:** Run it, expect PASS.
- [ ] **Step 5: Commit** `feat(bio): Enter between tags opens an indented line`

### Task 4: Proportional scroll mapping

**Files:**

- Create: `src/lib/bio/editor/scroll.ts`
- Test: `src/lib/bio/editor/scroll.test.ts`

**Interfaces:**

- Produces: `mapScroll(from: { top: number; height: number; client: number }, to: { height: number; client: number }): number`.

- [ ] **Step 1: Write the failing test**

```ts
it("maps the scroll fraction across panes", () => {
	expect(mapScroll({ top: 50, height: 300, client: 100 }, { height: 600, client: 200 })).toBe(200);
});
it("returns 0 when either pane can't scroll", () => {
	expect(mapScroll({ top: 0, height: 100, client: 100 }, { height: 600, client: 200 })).toBe(0);
	expect(mapScroll({ top: 50, height: 300, client: 100 }, { height: 100, client: 200 })).toBe(0);
});
```

- [ ] **Step 2:** Run, expect FAIL. **Step 3:** implement (fraction = top / (height − client), clamp 0–1). **Step 4:** run, expect PASS.
- [ ] **Step 5: Commit** `feat(bio): scroll mapping for the preview`

### Task 5: Import from osu!

**Files:**

- Create: `src/lib/bio/import.ts`, `src/lib/bio/import.test.ts`
- Modify: `src/lib/server/osu.ts`
- Create: `src/routes/api/me/osu-page/+server.ts`, `src/routes/api/me/osu-page/server.test.ts`
- Modify: `src/lib/i18n/dict/{en,pt}/errors.ts`

**Interfaces:**

- Consumes: `BLOCK_TAGS`.
- Produces: `osuPageToBio(raw: string): string`; `fetchOsuPage(osuId: number): Promise<string>` (the raw BBCode, `""` when the player has none); `GET /api/me/osu-page` → `200 { raw: string }` (already passed through `osuPageToBio`), `404` with `errors.osu.no_page` when empty.

The `[br]` rule. osu! turns every newline into `<br>`; our renderer drops whitespace-only runs around block tags. For a whitespace run next to a block tag, osu! shows this many empty lines:

- text, then the run, then a block opening: newlines − 1
- a block closing, then the run (then text or another block): newlines − 1
  Our layout already gives one block gap, worth about one empty line, so `osuPageToBio` inserts `[br]` × (empty lines − 1) at the end of the run, when positive. Runs inside `[code]` are left alone. Leave the run's own whitespace as it was, so the text still reads the same in the editor. Check the result against one real page in the browser (Task 8) and adjust the offset if it's off by one; update the tests to match.

- [ ] **Step 1: Write the failing tests**

```ts
describe("osuPageToBio", () => {
	it("leaves pages with no extra blank lines alone", () => {
		expect(osuPageToBio("[centre]a[/centre]\n[centre]b[/centre]")).toBe(
			"[centre]a[/centre]\n[centre]b[/centre]"
		);
		expect(osuPageToBio("line one\nline two")).toBe("line one\nline two");
	});
	it("keeps extra empty lines between blocks as [br]", () => {
		expect(osuPageToBio("[centre]a[/centre]\n\n\n\n[centre]b[/centre]")).toBe(
			"[centre]a[/centre]\n\n\n\n[br][br][centre]b[/centre]"
		);
	});
	it("does the same between text and a block", () => {
		expect(osuPageToBio("hi\n\n\n[heading]x[/heading]")).toBe("hi\n\n\n[br][heading]x[/heading]");
	});
	it("leaves code untouched", () => {
		const code = "[code]a\n\n\n\n[b]x[/b][/code]";
		expect(osuPageToBio(code)).toBe(code);
	});
});
```

Route test (same shape as `api/me/page/server.test.ts`, mocking `$lib/server/osu`): needs a session (401); calls `fetchOsuPage(7)` for session `osu_id: 7` whatever the query says (`?osu_id=999`); 404 when the page is `""`; returns `{ raw }` converted.

- [ ] **Step 2:** Run both test files, expect FAIL.
- [ ] **Step 3: Implement.** `fetchOsuPage` shares the login and error handling of `fetchOsuProfile` (pull them into one private `fetchUser(osuId)` both call) and returns `profile.page?.raw ?? ""`. The route: `requireUser(event)` → `fetchOsuPage(user.osu_id)` → 404 `errors.osu.no_page` ("Your osu! profile has no userpage to import" / "Seu perfil do osu! não tem userpage pra importar") or `json({ raw: osuPageToBio(raw) })`.
- [ ] **Step 4:** Run, expect PASS.
- [ ] **Step 5: Commit** `feat(bio): import the osu! userpage`

### Task 6: The editor component

**Files:**

- Create: `src/routes/(public)/player/[osuId]/components/bio-editor.svelte`
- Create: `src/routes/(public)/player/[osuId]/components/bio-help.svelte`
- Create: `src/routes/(public)/player/[osuId]/components/bio-icon-picker.svelte`
- Modify: `src/lib/i18n/dict/{en,pt}/profile.ts`

**Interfaces:**

- Consumes: Tasks 1–5; `renderBio` (`$lib/bio/render`); `lucide`, `loadLucide`, `LucideIcon` (`@brskins/ui/lucide-icon`); `OSU_ICONS`, `FLAG_CODES`; `BIO_REFERENCE`; `searchIcons` (move `src/routes/(admin)/dashboard/roadmap/icon-search.ts` to `src/lib/icon-search.ts`, update the roadmap import); `askConfirm`; `request` (`$lib/api`); `PersistedState` (`runed`); `toast` (`svelte-sonner`).
- Produces: `<BioEditor bind:value={string} max={number} label={string} />`. `bio-help` and `bio-icon-picker` take `onInsert: (text: string) => void` (the picker also takes `iconNames`).

Behaviour:

- [ ] **Step 1: Mount.** In `onMount`, create one `EditorView` with: `bbcode`, `bbcodeHighlight`, `history`, `keymap.of([enterBetweenTags, ...defaultKeymap, ...historyKeymap, indentWithTab])`, `autocompletion({ override: [bioCompletions(() => lucide.names)] })`, `EditorView.lineWrapping`, a theme from tokens (layer-1 background, mono font, `max-height: 70vh`), and a `Compartment` for Vim. An update listener writes the doc to `value` when `docChanged`. A `$effect` pushes `value` back into the view only when it differs from the doc (the bar's Reset), as one full replace. Destroy the view on unmount. Call `loadLucide()` on mount.
- [ ] **Step 2: Vim.** `const vimOn = new PersistedState("bio-editor-vim", false)`. When on, `await import("@replit/codemirror-vim")` and reconfigure the compartment with `vim()` (placed first, as its docs require); off, an empty extension. A switch (`@brskins/ui/primitives/switch`) labelled "Vim" at the right of the toolbar.
- [ ] **Step 3: Preview.** A `$state` `previewText` updated 150 ms after `value` stops changing; `html = $derived(renderBio(previewText, { icon: (n) => lucide.icons[n], t }))` shown with `<BioContent>` in a pane of the same height as the editor, scrollable. It re-renders once Lucide loads (the getter is reactive).
- [ ] **Step 4: Scroll sync.** Listen to `view.scrollDOM` and the preview pane `scroll`; set the other side's `scrollTop` with `mapScroll`. Ignore the scroll event caused by our own write (a flag cleared on the next animation frame), so the two panes don't feed each other.
- [ ] **Step 5: Phones.** Below `sm`, a two-option switch (Write / Preview) above one pane, opening on Write; no scroll sync there. At `sm` and up, two columns (`grid grid-cols-2 gap-4`).
- [ ] **Step 6: Toolbar.** One row above the panes: Formatting help, icon picker, Import from osu!, the `n/60,000` counter (red past max, as today), Vim switch on the right. `insert(text)` replaces the selection, puts the cursor at the end of the inserted text (or at `tagSnippet`'s cursor for whole tags), and focuses the editor.
- [ ] **Step 7: `bio-help`.** Popover (`@brskins/ui/primitives/popover`), `w-96 max-h-[70vh]` scrolling. Groups from `BIO_REFERENCE` in its order, then "BR Skins Hub only" for our tags (`notice` settings, `heading=2/3`, `button`, `icon`, `code lang`, `br`), marked with a small badge. Each tag: name, `does`, settings, the example in a `<pre>` and an Insert button calling `onInsert(example)`.
- [ ] **Step 8: `bio-icon-picker`.** Same look as the roadmap picker (search field, 8-column grid), but the trigger is a fixed icon button, the grid shows osu! icons (`OSU_ICONS` keys and `flag-*`) first and then Lucide, picking calls `onInsert("[icon=name]")` and keeps the popover open. Footer link "Search by tag on lucide.dev" → `https://lucide.dev/icons`, new tab.
- [ ] **Step 9: Import.** Button "Import from osu!": if `value.trim()`, `askConfirm({ title: "Replace your description with your osu! userpage?", description: "Nothing is saved until you press Save, and Reset brings your text back.", confirmLabel: "Replace", destructive: true })`. Then `request<{ raw: string }>("/api/me/osu-page")` and one full replace in the view (so Ctrl+Z also undoes it). Errors: `toast.error(errorMessage(err, …))`, text untouched. Button shows a spinner while loading.
- [ ] **Step 10:** All strings through `t()`, keys under `profile.bio_editor.*` with notes, en and pt. Run `bunx vitest run src/lib/i18n` to keep the dictionaries test green.
- [ ] **Step 11: Commit** `feat(bio): the description editor`

### Task 7: Wire it into the About tab

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/about-panel.svelte`
- Modify: `src/routes/(public)/player/[osuId]/components/profile-tabs.svelte`
- Modify: `src/routes/(public)/player/[osuId]/+page.svelte`

**Interfaces:**

- Consumes: `<BioEditor>` from Task 6.
- Produces: `ProfileTabs` gets a bindable `wide: boolean`, true while the owner edits the About tab.

- [ ] **Step 1:** In `about-panel.svelte`, replace the counter and `<Textarea>` with `{#await import("./bio-editor.svelte") then { default: BioEditor }}<BioEditor bind:value={description.draft} max={DESCRIPTION_MAX} label={t("profile.description.label")} />{/await}` so the CodeMirror chunk loads only in edit mode. While it loads, show a block of the editor's height so nothing jumps.
- [ ] **Step 2:** In `profile-tabs.svelte`, set `wide = editing && <active tab> === "about"`. In `+page.svelte`, bind it: when wide, the tabs column takes `basis-full` and the sidebar gets `order-last`, so it sits under the editor.
- [ ] **Step 3:** `bun check` and `bun lint`, expect clean.
- [ ] **Step 4: Commit** `feat(bio): edit the description in the new editor`

### Task 8: Browser check, docs and roadmap

- [ ] **Step 1:** On the user's dev server (port 5173; dev acts as the Owner, no sign-in), open your own profile → About → Edit. Check: the sidebar moves under; highlighting; `[` autocomplete with descriptions; `[icon=` shows icons; accepting `notice` gives the indented block; Enter between `[b]|[/b]` splits; preview updates and scrolls in step both ways; Formatting help Insert; icon picker inserts and stays open, lucide.dev link; Vim on survives a reload; Import (confirm when text exists, Reset brings back the old text, Ctrl+Z undoes it); counter turns red past 60,000; Edit off and on again; phone width (375 px) Write / Preview switch.
- [ ] **Step 2:** Import a real osu! page with several centred blocks and compare its spacing with the same page on osu.ppy.sh. Adjust the `[br]` offset in `osuPageToBio` and its tests if needed.
- [ ] **Step 3:** Run `bun run test`, `bun lint`, `bun check`, all green.
- [ ] **Step 4:** Update `CLAUDE.md`'s architecture notes with one line on the editor (where its logic lives).
- [ ] **Step 5: Commit** `docs: note the bio editor`
- [ ] **Step 6:** Roadmap: `bunx convex run roadmapCli:list --prod`, find card `js7e0tbjvxjr72gjskw8zhpmk98kt5sg`, mark its "Settings leftovers" part done once the PR is merged (or as the user says).
