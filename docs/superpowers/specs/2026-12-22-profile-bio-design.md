# Profile bio: rendering + editor

Roadmap feature "Profile bio: rendering + editor" (profile redesign parts 2 and 5). It ships as two
PRs: the renderer first, then the editor.

## Why

The About tab shows the player's description as plain text. osu! players already have userpages
written in osu!'s BBCode, with centred headings, colored text, images, image maps and spoiler
boxes, and they expect the same here. Pasting an osu! page today shows a wall of tags.

The goal: a page pasted from osu! renders the way it does on osu!, and our own tags on top give a
richer page (notices with colors and icons, buttons, icons, heading levels). Writing it is done in
a real editor with a live preview, and "Import from osu!" brings the osu! page over in one click.

## Goals

- The About tab renders the description as BBCode: every osu! tag behaves as it does on osu!, plus
  our own tags (below).
- Block tags can be written on their own lines and indented like code, with no effect on the
  output.
- Rendered on the server for visitors; the editor's preview uses the same renderer, so the preview
  is the page.
- Text stays readable on every player theme, including author-picked colors.
- The owner edits in place on the About tab (Edit mode, as today) in a CodeMirror 6 editor with
  BBCode highlighting, a live preview, a "Formatting help" popover and an icon picker.
- "Import from osu!" fills the editor with the player's osu! userpage.

## Non-goals

- Markdown, or HTML in any form. BBCode only; markdown may come later as its own idea.
- Formatting in the sidebar's short bio. It stays plain text, 200 characters.
- A preview in the dashboard's player editor. Its description box stays a plain textarea.
- Markdown in roadmap notes: its own later card, which can reuse this renderer.
- An image proxy or image size controls (`[img]` options). Images load straight from their host.
- The "Settings section menu" item from the old part 5: the settings window (spec
  `2026-12-20-settings-window-design.md`) already has a section sidebar.

## Anti-goals

- Any way to run script, inject CSS or emit markup that isn't on the allowlist. Text that doesn't
  parse as a known tag shows as text.
- A pasted osu! page looking broken or noticeably different from osu! in structure.
- Author colors that are unreadable on the visitor's look.
- A preview that renders differently from the published page.

## Approaches considered

- **A. `@bbob/parser` builds the tree, our renderer draws it.** Tried first, in a spike on 72 of the
  site's players' real osu! userpages. It can't take brackets inside a value (osu! allows BBCode in
  box titles, `[box=[size=150][b]…[/b][/size]]`, and 5 of the 72 pages do), and on 13 of the 72
  pages it drops or moves closing tags that don't match, so text is lost. Rejected.
- **B. Our own parser (picked).** A small tokenizer and tree builder in `src/lib/bio/`: reads
  `[tag]`, `[tag=value]` with balanced brackets in the value, and named settings; keeps every
  character, so the tree prints back to the exact input and anything invalid shows as typed. The
  renderer walks the tree with an allowlist and owns every rule: whitespace, osu! quirks, link
  checks, color readability, our own tags.
- **C. Regex passes, as osu-web does.** Closest to osu!'s exact behaviour, but nesting and the
  whitespace rule get fragile and each new tag makes it worse.

osu-web (AGPL) is read as a description of osu!'s behaviour only. No code is copied from it.

## The language

### Whitespace

- Whitespace at the start and end of a block tag's content (line breaks and indentation) is
  dropped.
- Whitespace-only text between two block tags is dropped, however many blank lines it holds. Blocks
  get their spacing from the layout, so one empty line or five gives the same gap.
- The same goes for line breaks between text and a block tag: `text\n\n\n[heading]…` and
  `[/centre]\nMore text` give the block's normal gap, with no extra empty lines. (My call, from the
  user's rule that whitespace around block tags means nothing.)
- Indentation at the start of a line is dropped.
- Every other line break inside text renders as a line break, as on osu!.
- `[br]` forces a line break anywhere, for the places the rules above remove one.
- Inside `[code]`, everything is kept exactly as typed (the line breaks right after `[code]` and
  right before `[/code]` are still dropped, as osu! does).

Example. This:

```
[notice type=info]
    All of this should be rendered like the one below
[/notice]



[heading]
    Having all those spaces before the next tag should not
    affect the amount of line breaks but these ones should.
[/heading]
```

renders as:

```
ⓘ All of this should be rendered like the one below

Having all those spaces before the next tag should not
affect the amount of line breaks but these ones should.
```

Block tags: `notice`, `box`, `spoilerbox`, `code`, `list`, `*`, `quote`, `heading`, `centre`,
`left`, `right`, `imagemap`, `youtube`, `audio`, `title`.

### osu! tags (1:1)

They behave as on osu! (osu-web `BBCodeFromDB`); the look follows the site's tokens and the page's
theme, not osu!'s grey boxes.

| Tag                                                     | Renders                                                                                                                                               |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[b]` `[i]` `[u]` `[s]` `[strike]`                      | bold, italic, underline, strikethrough                                                                                                                |
| `[color=X]`                                             | colored text; X is a CSS color name or hex (see Readability)                                                                                          |
| `[size=N]`                                              | font size N %, clamped to 30–200 as osu! does                                                                                                         |
| `[centre]` `[left]` `[right]`                           | aligned block                                                                                                                                         |
| `[url]link[/url]`, `[url=link]text[/url]`               | link (see Links)                                                                                                                                      |
| `[email]a@b[/email]`, `[email=a@b]text[/email]`         | mailto link                                                                                                                                           |
| `[profile]name[/profile]`, `[profile=id]name[/profile]` | link to the player's osu! profile (by id, or by name when there's no id), as on osu! (my call: keeps the renderer free of data lookups)               |
| `[img]url[/img]`                                        | image (see Images)                                                                                                                                    |
| `[imagemap]`                                            | image with link areas: first line the image URL, then one line per area: `x y width height target title`, in % of the image; target `#` means no link |
| `[box=title]`                                           | collapsible box with that title, closed                                                                                                               |
| `[spoilerbox]`                                          | collapsible box titled "SPOILER", closed                                                                                                              |
| `[spoiler]`                                             | inline text hidden until hovered or tapped                                                                                                            |
| `[code]`                                                | preformatted block                                                                                                                                    |
| `[c]`                                                   | inline code                                                                                                                                           |
| `[list]` `[list=1]` with `[*]` items                    | bulleted or numbered list; text before the first `[*]` is the list's title, as on osu!                                                                |
| `[heading]`                                             | top-level heading                                                                                                                                     |
| `[notice]`                                              | plain box (osu!'s "well"); see Notices for what's added                                                                                               |
| `[quote]`, `[quote="name"]`                             | quote, with "name wrote:"                                                                                                                             |
| `[youtube]id[/youtube]`                                 | embedded video; past 5 embeds, a link instead                                                                                                         |
| `[audio]url[/audio]`                                    | audio player, nothing preloaded                                                                                                                       |

### Our tags

These appear in the Formatting help marked as BR Skins Hub only.

- **Notices.** `[notice]` takes three optional settings:
  - `type`: `info`, `warning`, `danger` or `success`. Sets a preset color and icon (info ⓘ,
    warning ⚠, danger ⛔, success ✓).
  - `color`: a hue, 0–360. Overrides the type's color.
  - `icon`: a site icon name or an osu! icon name (see Icons). Replaces the type's icon;
    `icon=none` removes it.

  No settings: osu!'s plain box. `color` alone: a colored notice with no icon. The first
  `[title]…[/title]` inside a notice is its title; the rest is the text. Notices nest, inside each
  other and in boxes, each level one layer above its parent.

- **Headings.** `[heading]` is the top level; `[heading=2]` and `[heading=3]` add two smaller
  levels, all on the site's type scale.
- **Buttons.** `[button=url icon=name]label[/button]`: a link drawn as the site's button, in the
  page's accent color, `icon` optional. Same link rules as `[url]`. Buttons only open links.
- **Icons.** `[icon=name]`, no closing tag: an inline icon, sized to the text around it.
- **Code language.** `[code lang=ts]…[/code]`: the block gets a header with the language's name
  and the extension as typed ("TypeScript .ts"). An unknown extension shows as typed; a bad value
  (anything but letters, digits, `+`, `#`, `-`, up to 20 characters) drops the header.
  Known languages are syntax-highlighted with highlight.js (about 25 common grammars, `ini` for
  skin.ini), colored from the page's tokens so they follow every theme.
- **Line break.** `[br]`, lowercase only, so a Brazilian "[BR]" in the text stays text.

Tag names are case-insensitive (`[B]` is `[b]`), except `[br]`. Tags nested more than 100 deep show as typed.

### Icons

- Site icons: every Lucide icon, by its usual name (`download`, `heart`).
- osu! icons: game modes, mods, ranks and country flags, named `mode-mania`, `mod-hd`, `rank-ss`,
  `flag-br`. Mode, mod and rank icons are drawn by us, none taken from ppy's resources (those are
  CC BY-NC). Mod icons are our own designs: one-color first, colored variants later. Mods start
  with osu!'s classic set of about 20. Flags come from an openly licensed flag set.
- An unknown icon name renders nothing (in a notice, the notice keeps working without the icon).
- The renderer PR doesn't wait for the osu! icon set: it ships with Lucide and whatever osu! icons
  exist by then, and the rest land as they're made (my call).
- Flag SVGs are copied into the repo as files with their license file, not added as a dependency.

### Links

- `[url]`, `[button]`, `[imagemap]` areas and `[profile]` accept http(s) only; `[email]` makes a
  `mailto:`. Anything else (`javascript:`, `data:`, relative paths) renders the tag's text with no
  link.
- Links open in a new tab, with `rel="nofollow ugc noopener noreferrer"`.

### Images

- `[img]` and `[imagemap]` load straight from their host, right away (no click-to-load), lazily
  as they come near the screen, with no referrer.
- An image shows at its own width, capped to the content width, keeping its proportions.

### Readability

- `[color]` keeps the author's hue but its lightness is moved until it's readable on the surface it
  sits on. A notice's `color` hue works the same way: lightness and strength come from the page's
  theme.
- This has to hold for whatever look the visitor sees (their own look can replace the page's), so
  the adjustment happens in CSS against the page's tokens, not when the HTML is rendered.

### Errors

- An unknown tag, an unclosed tag, a stray closing tag, or a known tag with a bad value (an
  `[imagemap]` that doesn't match its format, a `[size]` with no number) shows as typed text.
  Nothing ever throws or blanks the page.
- Raw HTML in the text is shown as text.

## Mockups first

The look of the rendered tags is settled in mockups before the renderer is built, so this is the
first step of the plan.

- A staff-only route, gated by the dashboard layout (any staff role). It is now `/dashboard/docs`,
  Docs at the bottom of the sidebar: the tag reference, above these hand-built mockups.
- It shows, hand-built in Svelte with the site's tokens: notices of each type, with a custom
  `color`, with and without icon and title, and nested two and three deep; plain `[notice]`;
  `[box]` / `[spoilerbox]` open and closed; the three heading levels; text styles, `[color]`
  (including a too-dark and a too-light color, to judge the readability fix), `[size]` extremes,
  `[spoiler]`, `[c]`, `[code]`; lists with and without a title; quotes; an image, an image map with
  areas that show only a pointer cursor on hover, like osu!; buttons with and without icons; inline site and osu! icons.
- A look switcher on the page shows it all under the default theme and at least two player themes
  (one light-ish, one strongly colored), since readability and layers depend on the theme.
- The user reviews it in the browser and the details are adjusted there before the renderer step
  starts. Once the renderer exists, the page renders a sample text through it instead of its
  hand-built markup, and stays as the visual check for the renderer.

## Rendering

- One renderer module in `src/lib/` (pure TS, no DOM, colocated tests) turns text into HTML from a
  fixed allowlist of elements and classes, with every text node escaped. The About tab's server
  load renders the description; the editor's preview calls the same function in the browser.
- Collapsibles use `<details>` / `<summary>`, so they work without script.
- The page's meta description (`src/lib/meta.ts`) strips tags from the description, so search
  results show the text, not `[centre]`.
- Icon SVGs are written into the HTML on the server (Lucide from `@iconify-json/lucide`, already a
  dependency of `@brskins/ui`; osu! icons from our own set).

## Editor (second PR)

- On the About tab, with Edit on: CodeMirror 6 replaces today's textarea, with BBCode
  highlighting. The character counter (60,000) and saving through the page's unsaved bar stay as
  they are.
- Desktop: editor and live preview side by side. Phones: a Write / Preview switch above one pane.
- A Vim mode switch in the editor, off by default, remembered per browser.
- "Formatting help": a popover listing every tag with a short example, osu! tags first, ours
  marked as BR Skins Hub only. No formatting toolbar.
- An icon picker beside it (reusing the roadmap's icon picker, plus the osu! icons) inserts
  `[icon=name]` at the cursor.
- "Import from osu!": fetches the player's osu! userpage (its raw BBCode) through the server. If
  the editor has text, a confirm comes first. The import replaces the text; nothing is saved until
  the bar's Save, and the bar's Reset undoes it. The importer adds `[br]` wherever osu! would have
  shown an empty line that our whitespace rules remove, so the imported page looks as it did on
  osu!. A player with no osu! userpage gets a toast saying so.

## Data

No schema change. The description stays in `playerDescriptions` as text, 60,000 characters at
most, and the API routes and Convex functions that save it are unchanged. Existing plain-text
descriptions render as before: their line breaks are inside text, so they still show.

Import uses the osu! API with the app's client credentials (`fetchOsuProfile` in
`src/lib/server/osu.ts` already calls `v2.users.details`, whose response holds `page.raw`), behind
an API route that needs a signed-in player and only returns that player's own page.

## Constraints

- The browser never talks to Convex: the description reaches the page through the existing load.
- Svelte 5 runes, design-system tokens, the layer one-up rule for nested blocks, 4 px spacing.
- No dependencies beyond `highlight.js` and CodeMirror 6 packages.

## Left to the builder

- How the renderer maps tree nodes to HTML, and the exact class names and styles.
- How readability is done in CSS (for example relative color syntax clamping lightness against a
  token).
- How the importer counts osu!'s empty lines between blocks; test it against real osu! pages.
- Whether the server caches rendered HTML.
- The CodeMirror BBCode highlighting.
