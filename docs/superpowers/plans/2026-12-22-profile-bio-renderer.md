# Profile bio renderer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The About tab renders the player's description as osu! BBCode plus our own tags, server-rendered, readable on every theme. This is PR 1 of 2. The editor (PR 2) gets its own plan once this ships.

**Architecture:** Our own parser (`src/lib/bio/tree.ts`; `@bbob/parser` was rejected in Task 2) turns the text into a tree that prints back to the exact input. A whitespace pass applies the block-tag rules. A pure renderer walks the tree with an allowlist and returns an escaped HTML string, using class names fixed by a staff-only mockup page. The About tab's server load renders it; the same function will power the editor preview in PR 2.

**Tech Stack:** SvelteKit (Svelte 5 runes), TypeScript, `highlight.js`, Lucide data from `@iconify-json/lucide` (through `lucideIconData`), Tailwind tokens, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-profile-bio-design.md`

## Global Constraints

- BBCode only: no markdown, no raw HTML. Raw HTML in the text shows as text.
- New dependencies: `highlight.js` only in this PR (CodeMirror comes in PR 2). `src/lib/bio/highlight.ts` (`codeLanguage`, `highlightCode`, tested) already exists: `[code lang=…]` in Task 4 uses it, wrapping the block as `div.bio-code-block > div.bio-code-lang + pre.bio-code`.
- The browser never talks to Convex; the description reaches the page through the existing load.
- Svelte 5 runes; design-system tokens only; 4 px spacing grid; nested surfaces one layer above their parent (the About card is `layer-1`, so a top-level notice is `layer-2`).
- Only values re-emitted from parsed numbers reach CSS (colors, hues, sizes): never pass user text into a `style` attribute.
- `[size]` clamps to 30–200 %. `[youtube]`: past 5 embeds, a link instead.
- Links: http(s) only (`mailto:` for `[email]`), `target="_blank"`, `rel="nofollow ugc noopener noreferrer"`.
- Images: `loading="lazy"`, `referrerpolicy="no-referrer"`, own width capped to the content width.
- Collapsibles are `<details>`/`<summary>`, closed by default.
- Commits: `type(scope): summary`; no Claude co-author line; never `--no-verify`.

## Review Focus

1. Malicious input: `[url=" onmouseover=alert(1) x="]`, `[color=red;background:url(x)]`, `[img]javascript:alert(1)[/img]`, `[notice color=1"><script>]`, `<script>` in text. Expect escaped text or a dropped link, never markup. Test in Task 4.
2. Brackets in ordinary text, as in existing descriptions: `[BR] player`, `rank [#123]`, `a]b[c`. Expect them shown as typed. Test in Task 3.
3. Broken nesting: `[b][i]x[/b][/i]`, an unclosed `[notice]` at the end, a stray `[/box]`. Expect no throw and balanced HTML (every opened element closed). Test in Task 4.
4. Windows line endings (`\r\n`) from pasted text. Expect the same output as `\n`. Test in Task 3.
5. A 60,000-character description with 2,000 nested `[notice]`s. Expect no stack overflow and a render under 200 ms. Test in Task 5.

---

### Task 1: Mockup page

The look is settled here first. The class names this page uses are the contract the renderer emits in Tasks 4–5.

**Files:**

- Create: `src/lib/bio/bio.css` (every `.bio*` style)
- Create: `src/routes/(admin)/dashboard/bio-mockups/+page.server.ts`
- Create: `src/routes/(admin)/dashboard/bio-mockups/+page.svelte`
- Create: `src/routes/(admin)/dashboard/bio-mockups/looks.ts` (the switcher's looks)

**Interfaces:**

- Produces: the class vocabulary in `bio.css`, under one root `.bio`:
  `bio-heading` (with `data-level="1|2|3"`), `bio-notice` (with `data-type="info|warning|danger|success"`, `data-depth="1|2|3"`, optional `style="--bio-h: <hue>"`), `bio-notice-icon`, `bio-notice-title`, `bio-box` (on `<details>`), `bio-spoiler`, `bio-code`, `bio-inline-code`, `bio-list` / `bio-list-title`, `bio-quote` / `bio-quote-author`, `bio-align` (with `data-align="centre|left|right"`), `bio-color` (with `style="--bio-c: oklch(L C H)"`), `bio-size` (with `style="font-size: N%"`), `bio-img`, `bio-imagemap` / `bio-imagemap-area`, `bio-button`, `bio-icon`, `bio-embed` (YouTube iframe wrapper), `bio-audio`.
- Readability lives in `bio.css`: `.bio-color { color: oklch(from var(--bio-c) clamp(<min>, l, <max>) c h) }`, and notices take lightness and chroma from the layer tokens with `--bio-h` as the hue. The exact numbers are tuned on this page.

- [ ] **Step 1: Gate the route.** `+page.server.ts`: `load({ locals })` calls `assertPermissionPage(locals, "dashboard.home")` from `$lib/server/auth`. Don't add it to `SECTIONS`.
- [ ] **Step 2: Write `looks.ts`.** Export `MOCKUP_LOOKS: { label: string; look: Look }[]` with three looks: the site default (`lookFromStored(null, 1, undefined)`), a strongly colored one (hue 200, chroma 2), and a pale, low-contrast theme. Build the last one from `siteDefaultPlayerTheme()` with its layers raised in lightness, so dark author colors get tested.
- [ ] **Step 3: Build `+page.svelte`.** A look switcher (buttons) sets the `lookStyle(look)` style on a wrapper `<div>`, so the samples sit inside the page's look. Inside a `Card` (`layer-1`, like the About tab), hand-build, with the classes above, every sample the spec's "Mockups first" section lists:
  - notices of each type;
  - a notice with a custom hue, one with no icon, one with a title;
  - notices nested 2 and 3 deep, and a plain `[notice]`;
  - a box and a spoilerbox, open and closed;
  - the three heading levels;
  - b/i/u/s;
  - colors: a normal one, `#111` and `#fff`;
  - sizes 30 % and 200 %;
  - spoiler, inline code and a code block;
  - lists with and without a title;
  - quotes, with and without an author;
  - an image;
  - an image map with areas outlined on hover;
  - buttons with and without an icon;
  - inline Lucide icons and a flag.
- [ ] **Step 4: Check it in the browser.** Open `http://localhost:5173/dashboard/bio-mockups` (the user's dev server; dev acts as Owner). Switch through all three looks, and check that no element is on the same layer as its parent and that `#111` and `#fff` text stay readable.
- [ ] **Step 5: Commit.** `feat(bio): staff mockup page for the rendered description`
- [ ] **Step 6: User review (checkpoint).** Send the user a screenshot of each look and the link. Adjust `bio.css` and the samples until they approve. Don't start Task 3 before that.

### Task 2: `@bbob/parser` spike

Throwaway. It confirms the library can carry osu!'s quirks before the renderer is built on it.

**Files:**

- Modify: `package.json` / `bun.lock` (`bun add @bbob/parser`)
- Create (not committed): `scratch/bio-spike.ts`

- [ ] **Step 1: Add the dependency.** `bun add @bbob/parser`
- [ ] **Step 2: Fetch real pages locally.** Write a script that gets `page.raw` for 5 osu! userpages with rich BBCode, through the app's client credentials (as `fetchOsuProfile` does). Ask the user for player ids or pick well-known ones. Don't commit the pages: they're other people's content.
- [ ] **Step 3: Parse each page and check the tree.** Run `parse(text)` and confirm each of these comes out as expected:
  - `[box=title [with] brackets]` keeps its whole title;
  - `[imagemap]` content stays as raw text lines;
  - `[list]` with `[*]` items, where `[*]` has no closing tag;
  - `[quote="name"]` gives the author;
  - `[notice type=info color=200 icon=x]` gives named attributes;
  - `[profile=123]` and `[url=https://a.b/?x=[1]]`;
  - unclosed and stray tags come out as text, or as nodes that can be turned back into text;
  - text that isn't a tag (`[BR]`, `a]b`) survives exactly.
- [ ] **Step 4: Record the findings.** Add a short "Spike findings" section at the end of this plan: which quirks needed handling in our code (for example, re-joining `[*]` items, or reading `[box=…]` with brackets in the title). If the library can't carry them, stop and tell the user. The fallback is spec approach B (our own parser).
- [ ] **Step 5: Commit.** `chore(bio): add @bbob/parser`. Commit the dependency and the plan note; delete the script.

### Task 3: Parse + whitespace

**Files:**

- Create: `src/lib/bio/tree.ts`, `src/lib/bio/tree.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type BioNode =
  	| { kind: "text"; text: string }
  	| {
  			kind: "tag";
  			name: string;
  			value: string | null;
  			attrs: Record<string, string>;
  			children: BioNode[];
  			raw: { open: string; close: string | null };
  	  };
  export const BLOCK_TAGS: ReadonlySet<string>; // notice box spoilerbox code list * quote heading centre left right imagemap youtube audio title
  export function parseBio(text: string): BioNode[];
  ```

  Also `export function parseTree(text: string): BioNode[]` (no whitespace pass) and `export function treeText(nodes: BioNode[]): string`, with `treeText(parseTree(t)) === t` for every input.
  `parseBio` normalizes `\r\n` to `\n`, runs our tokenizer and tree builder, lowercases tag names (but `[br]` matches lowercase only), reads `[tag=value]` with balanced brackets in the value (`[box=[b]x[/b]]`), reads named settings (`[notice type=info]`, quoted values allowed) when no `=` follows the name, and applies the whitespace rules. `code`, `c` and `imagemap` content is raw text. `*`, `br` and `icon` are void (no closing tag). A closing tag closes the nearest open tag of that name; open tags in between, and tags never closed, become text (their raw open tag) with their children kept in place. A closing tag that matches nothing is text; `[/*]` inside a list is dropped. `raw` holds the tag as typed.

- [ ] **Step 1: Write the failing tests.**
  - `parseBio` output on the spec's notice + heading example. Expect: the notice's only child is the text `All of this should be rendered like the one below`; there's no text node between the notice and the heading; the heading's text is `Having all those spaces before the next tag should not\naffect the amount of line breaks but these ones should.`
  - `"text\n\n\n[heading]h[/heading]\nMore"`. Expect: no `\n` left in `"text"` or `"More"`.
  - `"a\nb"` with no tags keeps its `\n`.
  - `"[code]\n  x\n    y\n[/code]"`. Expect: the code text is `"  x\n    y"` (indentation kept).
  - `\r\n` input gives the same tree as `\n`.
  - Review Focus 2: `"[BR] player rank [#123] a]b[c"` gives one text node equal to the input.
  - `"[notice type=info color=200 icon=star]x[/notice]"`. Expect: `attrs` = `{type:"info", color:"200", icon:"star"}` and `value` is null. `"[box=My title]x[/box]"`: `value` is `"My title"`.
- [ ] **Step 2: Run and check they fail.** `bunx vitest run src/lib/bio/tree.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `parseBio`.** The whitespace pass, after parsing: for each block tag, trim one leading `\n` of its first text child and one trailing `\n` of its last. Drop whitespace-only text between two block tags, and leading or trailing `\n`s of text next to a block tag. Strip indentation at line starts outside `[code]`.
- [ ] **Step 4: Run and check they pass.** `bunx vitest run src/lib/bio/tree.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(bio): parse descriptions into a tree with the block whitespace rules`

### Task 4: Render osu!'s tags

**Files:**

- Create: `src/lib/bio/render.ts`, `src/lib/bio/render.test.ts`, `src/lib/bio/links.ts`, `src/lib/bio/links.test.ts`

**Interfaces:**

- Consumes: `parseBio`, `BioNode`, `BLOCK_TAGS` (Task 3); class names (Task 1).
- Produces:

  ```ts
  // links.ts
  export function safeHttpUrl(raw: string): string | null; // http(s) only, trimmed, else null
  // render.ts
  import type { IconData } from "@brskins/ui/lucide-icon";
  export type RenderOptions = { icon: (name: string) => IconData | undefined };
  export function renderBio(text: string, options: RenderOptions): string; // `<div class="bio">…</div>`
  export function bioIconNames(text: string): string[]; // every icon name used, for the server to fetch
  export function bioPlainText(text: string): string; // text only, tags removed, spaces collapsed
  ```

- [ ] **Step 1: Write the failing tests** (one `it` per line; check substrings of the output):
  - `[b]`, `[i]`, `[u]`, `[s]`, `[strike]` → `<strong>`, `<em>`, `<u>`, `<del>`, `<del>`.
  - `[size=10]` → `font-size: 30%`; `[size=500]` → `200%`; `[size=abc]x[/size]` → the literal `[size=abc]x[/size]`.
  - `[color=#ff0000]` → a `bio-color` whose `--bio-c` is `oklch(` built from numbers. `[color=red]` works too: named colors map to hex through a table in `render.ts`. `[color=red;background:url(x)]` → literal text.
  - `[centre]`/`[left]`/`[right]` → `bio-align` with the matching `data-align`.
  - `[url]https://a.b[/url]` and `[url=https://a.b]t[/url]` → `<a href="https://a.b" target="_blank" rel="nofollow ugc noopener noreferrer">`. `[url=javascript:alert(1)]t[/url]` → `t` and no `<a`.
  - `[email]a@b.c[/email]` → `href="mailto:a@b.c"`.
  - `[profile=2]peppy[/profile]` → `https://osu.ppy.sh/users/2`; `[profile]peppy[/profile]` → `https://osu.ppy.sh/users/@peppy`.
  - `[img]https://i.imgur.com/x.png[/img]` → `<img class="bio-img"` with `loading="lazy"` and `referrerpolicy="no-referrer"`.
  - A valid `[imagemap]` (image line plus `10 20 30 40 https://a.b Title` and `0 0 5 5 #`) → a `bio-imagemap` with an `<a>` area styled `left:10%;top:20%;width:30%;height:40%` with `title="Title"`, and a `<span>` area for `#`. A malformed imagemap → literal text.
  - `[box=Hi]x[/box]` → `<details class="bio-box"><summary>Hi</summary>`; `[spoilerbox]` → summary `SPOILER`; no `open` attribute.
  - `[spoiler]` → `bio-spoiler`; `[c]` → `<code class="bio-inline-code">`; `[code]` → `<pre class="bio-code">`.
  - `[list][*]a[*]b[/list]` → `<ul class="bio-list"><li>a</li><li>b</li></ul>`; `[list=1]` → `<ol`; text before the first `[*]` → `bio-list-title`.
  - `[heading]h[/heading]` → `class="bio-heading" data-level="1"`.
  - `[notice]x[/notice]` → `bio-notice` with `data-depth="1"` and no `data-type`.
  - `[quote="Ana"]x[/quote]` → `bio-quote` with `bio-quote-author` `Ana wrote:`.
  - `[youtube]dQw4w9WgXcQ[/youtube]` → an iframe on `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ`. Six embeds → the sixth is a link to `https://www.youtube.com/watch?v=…`. An id that isn't `[\w-]{11}` → literal text.
  - `[audio]https://a.b/x.mp3[/audio]` → `<audio controls preload="none"`.
  - Line breaks inside text → `<br>`; `[br]` → `<br>`.
  - Review Focus 1: each malicious input listed there gives output with no `<script`, no `onmouseover=` inside a tag, and no `javascript:`.
  - Review Focus 3: `[b][i]x[/b][/i]`, `x[notice]y`, `y[/box]`. For each: no throw, and every opened element is closed (check the HTML with a small tag-balance helper in the test).
  - `<script>alert(1)</script>` → `&lt;script&gt;`.
  - `bioPlainText("[centre][b]Hi[/b][/centre]\nthere")` → `"Hi there"`.
- [ ] **Step 2: Run and check they fail.** `bunx vitest run src/lib/bio`. Expected: FAIL.
- [ ] **Step 3: Implement `safeHttpUrl` and `renderBio`.** One `switch` on the tag name. Unknown names, and known tags with an invalid value, print `raw.open` + children + `raw.close`. Escape every text node and attribute value (`& < > " '`). Notice depth counts notices and boxes.
- [ ] **Step 4: Run and check they pass.** `bunx vitest run src/lib/bio`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(bio): render osu! BBCode tags`

### Task 5: Render our tags and icons

**Files:**

- Modify: `src/lib/bio/render.ts`, `src/lib/bio/render.test.ts`
- Create: `src/lib/bio/osu-icons.ts` (registry: `export const OSU_ICONS: Record<string, IconData>`, starting with the four `mode-*` icons we draw, as SVG bodies on a 24×24 viewBox)
- Create: `static/flags/*.svg` + `static/flags/LICENSE` (the `flag-icons` 4×3 set, MIT, copied in)

**Interfaces:**

- Consumes: `renderBio`, `RenderOptions` (Task 4).
- Produces: the same `renderBio` signature. `options.icon` serves Lucide names; `renderBio` checks `OSU_ICONS` first, and `flag-xx` renders `<img class="bio-icon" src="/flags/xx.svg" alt="">` when `static/flags/xx.svg` exists. The list of available flag codes is exported as `FLAG_CODES` from `osu-icons.ts`.

- [ ] **Step 1: Write the failing tests:**
  - `[notice type=warning]x[/notice]` → `data-type="warning"` plus the `triangle-alert` icon SVG. Default icons: info `info`, warning `triangle-alert`, danger `octagon-alert`, success `circle-check`.
  - `[notice type=info icon=star]` → the star icon; `icon=none` → no `bio-notice-icon`.
  - `[notice color=200]x[/notice]` → `style="--bio-h: 200"` and no icon. `color=999` or `color=abc` → the color is ignored and the notice still renders.
  - `[notice][title]T[/title]body[/notice]` → `bio-notice-title` holding `T` before `body`. A second `[title]` renders as literal text.
  - Notice inside notice inside notice inside notice → depths 1, 2, 3, 3 (capped at 3).
  - `[heading=2]`, `[heading=3]` → `data-level` 2 and 3; `[heading=4]` → literal text.
  - `[button=https://a.b icon=download]Get[/button]` → `<a class="bio-button"` with the icon and `Get`. `[button=ftp://x]Get[/button]` → `Get`, no link.
  - `[icon=heart]` → `<svg class="bio-icon"`. `[icon=nope]` → nothing. `[icon=mode-mania]` → the OSU_ICONS body. `[icon=flag-br]` → `src="/flags/br.svg"`.
  - `bioIconNames("[icon=heart][notice type=info]x[/notice]")` → `["heart", "info"]`.
  - Review Focus 5: 2,000 nested `[notice]`s inside a 60,000-character text render without throwing in under 200 ms.
- [ ] **Step 2: Run and check they fail.** `bunx vitest run src/lib/bio`. Expected: FAIL.
- [ ] **Step 3: Implement.** If Task 3's tree recursion overflows on deep nesting, make the parse and render walks iterative (an explicit stack) there too.
- [ ] **Step 4: Run and check they pass.** `bunx vitest run src/lib/bio`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(bio): notices, headings, buttons and icons`

### Task 6: About tab, meta, mockup page on the real renderer

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/+page.server.ts` (add `about_html`)
- Modify: `src/routes/(public)/player/[osuId]/components/about-panel.svelte`
- Create: `src/lib/components/bio-content.svelte` (`{@html}` inside the `.bio` root, imports `$lib/bio/bio.css`)
- Modify: `src/lib/meta.ts` (`plainText` → `bioPlainText`)
- Modify: `src/routes/(admin)/dashboard/bio-mockups/+page.server.ts`, `+page.svelte`
- Test: `src/lib/meta.test.ts` (existing file if there is one; otherwise create it)

**Interfaces:**

- Consumes: `renderBio`, `bioIconNames`, `bioPlainText` (Tasks 4–5); `lucideIconData` from `@brskins/ui/lucide-icon`.
- Produces: `data.about_html: string | null` on the player page. PR 2's preview calls `renderBio` in the browser with `lucide.icons`.

- [ ] **Step 1: Write the failing test.** In `meta.test.ts`: a player whose description is `[centre][b]Hi[/b][/centre]` gets the description `Hi`; one whose description is `*stars* and_underscores` keeps the `*` and `_` (they're no longer stripped).
- [ ] **Step 2: Run and check it fails.** `bunx vitest run src/lib/meta.test.ts`. Expected: FAIL on the second case.
- [ ] **Step 3: Swap `plainText` for `bioPlainText`.** Make the change in `meta.ts` and delete `plainText`.
- [ ] **Step 4: Render in the load.** In the player load, when `player.description` is non-empty: `const icons = await lucideIconData(bioIconNames(text))`, then `about_html = renderBio(text, { icon: (n) => icons[n] })`. Otherwise `about_html` is null.
- [ ] **Step 5: Switch the About panel to the rendered HTML.** In `about-panel.svelte`, the non-editing branch renders `<BioContent html={about_html} />` inside the same `Card` in place of the `whitespace-pre-wrap` paragraph. Edit mode stays the textarea (PR 2 replaces it). After a save, the guard's reload re-runs the load, so the HTML updates.
- [ ] **Step 6: Point the mockup page at the renderer.** The mockup load renders a sample text containing every tag from Task 1 through `renderBio` (on the server, as above). The page shows it beside the hand-built version, under the same look switcher.
- [ ] **Step 7: Run all the checks.** `bun run test`, `bun lint`, `bun check`. Expected: all pass.
- [ ] **Step 8: Check it in the browser.**
  - The mockup page: the rendered sample matches the hand-built one under all three looks.
  - A player page with a plain-text description looks as it did before (line breaks kept).
  - A player page where you paste the spec's whitespace example in Edit mode and save renders exactly the spec's output.
  - Screenshot each for the user.
- [ ] **Step 9: Commit.** `feat(bio): render the About tab's description`

## Spike findings

Ran `@bbob/parser` 4.5.0 (`caseFreeTags`, `contextFreeTags: code, imagemap, c`) on 12 quirk cases and on the
osu! userpages of 72 of the site's 74 players (fetched locally, not committed).

What works: named settings (`[notice type=info color=200 icon=star]`), `[tag=value]` values (as an attrs key),
`[quote="Ana B"]`, uppercase tags, `[*]` items (as empty nodes, siblings of their text), `[code]`/`[imagemap]`
content kept raw, unclosed tags left as an empty node, and plain brackets (`a]b`, `[ x ]`) kept as text.

What breaks:

- **Brackets inside a value.** `[box=My [cool] title]` and `[url=https://a.b/?x=[1]]` fall apart into text and a
  stray tag. osu! allows BBCode inside box titles (`[box=[size=150][b]…[/b][/size]]`), and 5 of the 72 pages use it.
- **Data loss on real pages.** On 13 of 72 pages the tree can't reproduce the input: closing tags that don't match
  the open one are dropped or moved, and node positions drift, so an invalid tag can't be printed back as typed.

Decision: the user picked spec approach B, our own parser. `@bbob/parser` was removed again.
