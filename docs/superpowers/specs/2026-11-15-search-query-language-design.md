# Search query language

## Why

Every list on the site is searched with one fuzzy text box (Fuse) plus a sort Select, an order
button, and, on the dashboard, filter chips bound to `?filter=`. Each new way to narrow a list
means another chip or select option, so the toolbar keeps growing and is not intuitive. The search
state also lives only in component state (and a page snapshot), so a link never carries it.

We want one small query language, GitHub style, that every list understands:

```
whitecat sort:downloads updated:>2026-10
```

- **The URL is the real state.** The whole query is stored as text in one `?q=` param. Anyone
  can send `/skins?q=whitecat sort:downloads` and the receiver sees the same list. The search
  bar only reads and writes that param.
- **Plain text keeps working like today.** Typing an old username still finds the player:
  free text is fuzzy-matched over the same fields as now (`previous_usernames` included).
- **Visitors don't learn the syntax first.** They tap the bar and type; a dropdown suggests
  matching players/skins (Ctrl+Enter or a tap goes straight to that page) and filters (`upd` → `updated:`).
  The suggestions teach the syntax.

## Goals

- One parser + one search bar component used by every list that uses `SearchToolbar` today.
- `?q=` as the single source of truth on page lists, replacing the dashboard's `?filter=`.
- Sorting and date/number filters expressed in the query, so the sort Select and order button go.
- Suggestions for keys, values and matching items, keyboard and touch friendly.

## Non-goals

- **No site-wide search.** Each bar searches only its own page's list, which that page already
  loads. A global navbar search would force loading all players and skins on every page.
- No backend changes, no new data loaded. Lists stay loaded whole and filtered client-side.
- No OR, parentheses or nesting. All conditions must match (AND).
- No relative dates (`7d`, "last week") in v1.
- No `player:` filter on `/skins` (that list doesn't carry its players).

## Anti-goals

- A syntax that visitors must read docs to use, or that breaks plain-text search.
- A URL format that changes every time we add a field.
- A library-shaped abstraction for a ~200-line problem (see [[no-over-abstraction]]).

## Approaches

1. **Own small parser (picked).** A plain `.ts` module tokenizes the text, checks `key:value`
   parts against each list's field config, and hands the leftover text to Fuse. It also reports
   which token the caret is in, which the suggestions need. Fits how the project keeps logic in
   tested plain modules (`otd.ts`, `links.ts`), no new dependency.
2. **A parsing library** (`search-query-parser`, `liqe`). Saves the tokenizing only; neither
   knows the caret or half-typed tokens, so suggestion logic is still ours. Their syntax also
   differs (`a-b` ranges; Lucene AND/OR).
3. **Full boolean language** (JQL-like). Visitors won't use OR/parentheses, and every filter we
   need works with plain AND.

The user picked 1.

## Syntax

- Words separated by spaces. `"double quotes"` keep spaces inside one word or value.
- `key:value` is a filter when `key` is a known field of that list. Comparisons:
  `key:>v`, `key:<v`, `key:>=v`, `key:<=v`. `-key:value` excludes.
- Anything else, including unknown `key:value` and a leading `-` on plain text, is **free text**
  (fuzzy-matched as a whole, like today). _Our call:_ unknown keys never error; they just search
  as text, so a typo can only narrow, never break the page.
- Keys and enum values are case-insensitive. Free text keeps Fuse's behaviour.
- _Our call:_ a **known key with an unknown value** (`is:bogus`, `type:foo`, `sort:popularity`)
  is ignored, not searched as text (that would usually empty the list), and is shown in the input
  with the error underline instead of the accent highlight, so the user sees it wasn't understood.
- _Our call:_ `text` fields (`tag:`, `author:`, `player:`) match **case-insensitive substring**
  (`author:white` finds "WhiteCat"); a list field (`tags`) matches if any entry does. `player:`
  also checks each player's `previous_usernames`, like free text does.
- Dates: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, read as a range in the viewer's local time.
  `updated:2026-10` = any time in October; `>2026-10` = after October ends; `>=2026-10` = from
  October 1st; `<` / `<=` mirror that. An invalid date makes the token free text.
- `sort:<name>` sets the order; `sort:<name>-asc` / `sort:<name>-desc` force a direction. Without
  a suffix each sort uses its default direction (names A–Z, dates newest first, downloads most
  first, Custom first to last). Only the last `sort:` counts. No `sort:` = the list's default.
- Several filters on the same key all apply (`downloads:>10 downloads:<100` is a range).

## Vocabulary per list

| List                      | Free text matches (as today)                                 | Filters                                                           | Sorts (default first)                             |
| ------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------------------------- |
| Players `/`               | name, osu_id, previous_usernames, tags                       | `added:` (date), `updated:` (date), `tag:`                        | `name`, `added`, `updated`                        |
| Skins `/skins`            | name, tags                                                   | `uploaded:`, `updated:`, `downloads:` (number), `tag:`, `author:` | `uploaded` (desc), `name`, `updated`, `downloads` |
| Player profile, Skins tab | name, tags                                                   | same as Skins                                                     | `custom`, then the Skins sorts                    |
| Dashboard players         | as `/`                                                       | as `/` + `is:no-skins`, `is:no-setup`, `is:not-synced`            | `updated`, `name`, `added`                        |
| Dashboard skins           | name, author, tags, players.name, players.previous_usernames | as Skins + `is:no-players`, `is:no-images`, `player:`             | `updated`, `name`, `uploaded`, `downloads`        |
| Dashboard devices         | name, otd_path                                               | `type:tablet\|keyboard\|mouse\|monitor`, `updated:`               | `name`, `updated`                                 |
| Assign dialogs            | as their list                                                | as their list (no `is:`)                                          | as their list                                     |

- `added` / `uploaded` = `_creationTime` (when it was added to the site, not osu! join date).
  `updated` falls back to `_creationTime`, like `byUpdated` today.
- `is:` values reuse the existing `PLAYER_FILTERS` / `SKIN_FILTERS` tests in
  `dashboard/derive.ts`; `type:` reuses `DEVICE_FILTERS`.
- _Our call:_ the dashboard list default sorts stay what they are today.

## How it fits

### Logic: `src/lib/search/`

- `parse(text)` → `{ text: string, filters: {key, op, value, negated}[], sort?: {key, dir?} }`
  plus raw token spans (start/end offsets) for highlighting and suggestions.
- `tokenAt(text, caret)` → the token the caret is in (or an empty one), and whether it's in the
  key or value part.
- `apply(list, parsed, config, ctx)` → filtered + sorted items: filters first, then Fuse over the
  free text (same threshold/keys as today), then sort. Free text with a sort keeps the sort
  (as today; Fuse relevance only decides membership).
- `suggest(text, caret, config, items)` → suggestion groups (below).
- `ListConfig` grows from today's shape in `list-query.svelte.ts`: `keys` (Fuse), `sorts`
  (today's `SortOption` plus a default direction), `fields` (`{ key, kind: "date" | "number" |
"enum" | "text", values?, get(item, ctx) }`), and an optional `href(item)` for item suggestions.
- `useListQuery` keeps its role (reactive results) but reads the query text instead of separate
  `query/sortBy/orderBy` state.

### URL

- Page lists read `page.url.searchParams.get("q")`. Typing updates the results live (as today)
  and writes `?q=` with `replaceState` (debounced ~300ms) so typing doesn't flood history and
  doesn't re-run `load()`. Empty query removes the param.
- Back/forward and opening a link restore the bar from the URL. The page `snapshot` that saves
  search state on `/` and `/skins` goes; the URL does that now.
- Dashboard: `?filter=` is replaced by `?q=`. Home's "Needs attention" links become
  `?q=is:no-skins` etc. Moving between items keeps `?q=` (as `?filter=` is kept today).
  Old `?filter=` links are not translated; the param is simply ignored.
- Profile Skins tab: `?q=` sits next to `?tab=`. Dragging skins stays allowed only for the owner
  in edit mode with `sort:custom` (or no sort), ascending, and no other filter or text.
- Assign dialogs keep the query in local state, not the URL (they're modal pickers). Their
  "Hide assigned" / "Only unused" toggles stay as they are. No Items group there (no `href`).
- _Our call:_ on the profile, `?q=` stays in the URL across tab switches but only the Skins tab
  reads it. Item suggestions there open `/skins/[skinId]`.

### Search bar (`search-toolbar.svelte`)

- One input (grows) that holds the whole query; the sort Select and order button are removed.
  "n of N shown" and the `countAction` slot stay.
- _Our call:_ dashboard filter chips stay as one-tap shortcuts: a chip toggles its `is:` / `type:`
  token in the query (selected when that token is present). Only one chip is active at a time, as
  today; typing `is:` filters by hand can combine several. Tapping a chip removes every other
  chip-group token (`is:` / `type:`) and adds its own; tapping the selected one or "All" removes
  them all. With two typed by hand, no chip shows selected (only "All" when there are none).
  Chip counts stay counted over the whole list, as today.
- Built on the installed shadcn **Command** (as `device-picker.svelte`), restyled to the Design
  System popover: rise/fade 150ms, layer tokens, 4px grid.
- Dropdown opens on focus/typing, groups:
  1. **Items** (lists with `href` only): the top 5 items the current query matches; Ctrl+Enter or tap
     opens that page.
  2. **Filters**: when the caret token has no `:`, keys that start with it (`upd` → `updated:`);
     after `key:`, its values (enum values, sort names with directions; for dates and numbers a
     hint row with the format, e.g. `>2026-10`, `2026-10-01`; for `tag:` / `author:` /
     `player:` the distinct values in the loaded list that contain what's typed).
     Picking a filter replaces the caret token and keeps focus. Keys (decided with the user after
     trying it): **Tab** applies the highlighted (or first) filter suggestion (`down` → `downloads:`);
     on a complete, understood filter with nothing to suggest it adds a trailing space; with nothing to
     complete it moves focus as usual. **Enter** closes the dropdown (results are already live).
     **Ctrl/Cmd+Enter** opens the highlighted (or first) item. Escape closes, a second Escape clears.
     The field is always the standard control height (36px, 44px below 900px), empty or not.
- Known filter tokens are shown highlighted in the input (accent color) so people see what was
  understood; free text stays plain.

### Design System

The search bar, its dropdown and token highlight are new DS entries. They get mocked up in the
DS artifact and agreed with the user **before** the component is built (first step of the plan).
The DS `SearchToolbar` entry is updated to drop the sort Select/order button.

## Testing

- `src/lib/search/*.test.ts`: tokenizing (quotes, negation, operators, unknown keys, invalid
  dates), date ranges at month/day/year edges, number compares, sort default/forced/last-wins,
  `tokenAt` at token starts/ends/spaces, `apply` per list (old usernames still match), `suggest`
  key/value/item groups.
- Existing `list-query.test.ts` and `derive.test.ts` adapted.
- Browser test (`search-toolbar.svelte.test.ts`): typing shows suggestions, picking a key inserts
  it, Tab completes, Enter closes, Ctrl+Enter on an item navigates, Escape behaviour, chip toggles its token.

## Left to the builder

- Exact names/types inside `src/lib/search/` and how `ListConfig` is split.
- Fuse instance caching, debounce length, how many items to suggest (≈5).
- How the token highlight is drawn (overlay vs. contenteditable), as long as it matches the
  agreed mockup and the input stays a real text input for accessibility.
