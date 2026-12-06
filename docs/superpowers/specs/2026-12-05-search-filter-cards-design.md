# Search: filter cards and chained filters

Builds on [2026-11-15-search-query-language-design.md](2026-11-15-search-query-language-design.md):
same `?q=` engine, same lists, same Fuse free text. This changes how filters are written and how
the search bar offers them. Worked out with the user on 2026-12-05 during the UI critique
experiments (`exp/ui-critique`).

## Why

The engine works well, but using it takes mental work: you have to already know that `sort:updated`
or `downloads:>100` exist. The dropdown leads with player/skin rows nobody uses and shows filters
only as bare keys. Visitors should see what they can filter by, read what each filter does, and
click to insert it. The syntax itself should read like words, not maths.

Success: someone who has never seen the syntax clicks the bar, sees "downloads: how often it was
downloaded · `downloads:over(100)`", clicks it, types a number, and gets the list they wanted.

## Goals

- The dropdown becomes a panel of **filter cards**: each card is a filter (or one of its values)
  with a one-line description and an example. No player/skin rows.
- One readable rule for the syntax:
  - **colons narrow to a kind of thing:** `has:setup:mouse`, `has:links:twitch`, `sort:downloads`;
  - **parentheses hold a value you type:** `downloads:over(100)`, `updated:before(2024-02-01)`,
    `has:players(3)`.
- A new `has:` filter (players: setup, links, bio; skins: players).
- Negation with `-` **or** `!` (`-has:setup`, `!has:setup`).
- Plain text on skin lists also matches the author.
- A real empty state when nothing matches.

## Non-goals

- Discord's message-search words (`from:`, `mentions:`, `during:`). We search players and skins,
  not messages; filters keep their own names (`updated:`, `uploaded:`, `downloads:`…).
- A `contains:` filter: plain text already finds partial words ("ynt" finds "syntax").
- Pills/chips inside the input (each filter as a removable pill). Possible later on top of this.
- OR, grouping, relative dates (unchanged from the first spec).

## Anti-goals

- Keeping two syntaxes alive. `>` / `<` / `>=` / `<=` are **removed**, with no translation of old
  links (the user's call: "no need for that"). An old `downloads:>100` just shows as not understood.
- A panel that still needs reading docs: every card must explain itself in one line.

## Approaches

1. **Grow the current engine in place (picked).** Extend `src/lib/search/` (tokenizer, parser,
   apply, suggest) for colon chains and `word(value)`, add `has:`, and swap the dropdown's
   contents for cards in `search-toolbar.svelte`. Keeps the tested code; touches the dashboard
   too because it shares the engine.
2. **Pills in the bar** (Discord-like chips inside the input). Everything in 1 plus a
   contenteditable-style input; roughly double the work and the riskiest to feel buggy
   (caret, delete, paste, mobile keyboards). Deferred.
3. **Cards only, engine untouched.** Quick, but drops `has:`, the parentheses and the `>` removal,
   which is most of what was decided.

The user picked 1.

## Syntax

A filter token is `[-|!]key(:segment)*`, where the **last** segment may carry `(value)`:

| Shape             | Meaning                      | Examples                                                    |
| ----------------- | ---------------------------- | ----------------------------------------------------------- |
| `key:value`       | equals / matches (unchanged) | `tag:anime`, `author:white`, `sort:name`, `updated:2024-10` |
| `key:word(value)` | compare with a value         | `downloads:over(100)`, `updated:after(2026-10)`             |
| `has:thing`       | has any of that thing        | `has:setup`, `has:links`, `has:players`                     |
| `has:thing:kind`  | has that specific kind       | `has:setup:mouse`, `has:links:twitch`                       |
| `has:thing(n)`    | has at least n               | `has:players(3)`                                            |

- `-` and `!` both negate the whole token: `-has:players(3)` = fewer than 3 players,
  `!updated:after(2025)` = not changed after 2025.
- Quotes still keep spaces inside a value: `tag:"some tag"`, `author:"white cat"`.
- Keys, segments and words are case-insensitive, as today.
- **Dates:** `key:DATE` = during that year/month/day (unchanged). `key:before(DATE)` = before it
  starts, `key:after(DATE)` = after it ends (what `<` and `>` meant). `>=` / `<=` have no
  replacement.
- **Numbers:** `key:over(n)` = more than n, `key:under(n)` = fewer than n. A bare `key:n` stays
  "exactly n".
- **While typing**, a missing closing `)` is accepted (`downloads:over(10` already filters), so a
  half-typed filter doesn't flash the error underline. An empty `over()` is ignored quietly.
- Anything not understood follows the first spec's rules: unknown key → free text; known key with
  an unknown value/word/segment → ignored and underlined as an error. Old `>`/`<` forms land here.
- `sort:` is unchanged (`sort:downloads`, `sort:name-asc`).

### `has:` per list

| List                              | Values                                                                                                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Players `/`, dashboard players    | `setup` (any setup card filled), `setup:keyboard`, `setup:tablet`, `setup:mouse`, `setup:monitor`, `setup:in-game`, `setup:pc`; `links` (any link), `links:twitter`, `links:twitch`, `links:kick`, `links:youtube`, `links:github`, `links:discord`, `links:custom`; `bio` |
| Skins `/skins`, dashboard skins   | `players` (used by at least one), `players(n)` (at least n)                                                                                                                                                                                                                |
| Player profile, Skins tab         | none (each skin there belongs to this player)                                                                                                                                                                                                                              |
| Dashboard devices, assign dialogs | none                                                                                                                                                                                                                                                                       |

- "Setup card filled" means the same as the Setup tab's `presentCards` (`src/lib/setup/setup.ts`),
  so search and the profile agree on what counts. `in-game` in the query maps to the `in_game` card.
- `/skins` already loads each skin's players (`skins.listWithPlayers`, trimmed to `{osu_id, name}`)
  since the skin card experiment, so `has:players` needs no new data.
- The dashboard's `is:` filters and chips stay as they are (`is:no-players` overlaps with
  `-has:players`; both work).

### Free text

- Skins (`/skins`, profile Skins tab, dashboard skins already does): Fuse keys gain `author`.

## Filter cards (the dropdown)

The panel opens on focus and while typing, built on the existing shadcn Command as today. The
**Items group is removed**, with its `label`, `image`, `caption` and `itemsHeading` config fields
(`href` stays, see Constraints).

What the cards show depends on the token under the caret:

1. **Caret in an empty token or a key being typed** (`upd`): one card per filter key of this list
   whose name starts with what's typed. Card = key, description, example. Picking inserts `key:`
   and keeps focus, so the next step's cards show.
2. **After `key:`**: that key's next steps, as cards:
   - date fields: `before(…)`, `after(…)`, plus a hint card "or a date: `2026-10`, `2026-10-05`";
   - number fields: `over(…)`, `under(…)`;
   - `has:`: its things (`setup`, `links`, `bio` / `players`); after `has:setup:` its kinds;
   - `tag:` / `author:`: the distinct values in the loaded list containing what's typed (as today);
   - `sort:`: sort names with directions (as today).
     Picking a word that takes a value inserts `word()` with the caret **inside** the parentheses.
     Picking a final value adds a trailing space, as Tab does today.
3. **Caret inside `(…)`**: a single hint card with the expected format (`a number`, `a date like
2026-10`), nothing to pick.

Descriptions (builder may polish wording, keep them one short line):

| Key                 | Description                      | Example                  |
| ------------------- | -------------------------------- | ------------------------ |
| `added:` (players)  | When the player joined the hub   | `added:2026`             |
| `uploaded:` (skins) | When the skin was added          | `uploaded:after(2025)`   |
| `updated:`          | When it last changed             | `updated:after(2026-10)` |
| `downloads:`        | How many times it was downloaded | `downloads:over(100)`    |
| `tag:`              | Has this tag                     | `tag:anime`              |
| `author:`           | Who made the skin                | `author:cosuichi`        |
| `has:` (players)    | Has a setup, links or a bio      | `has:setup:mouse`        |
| `has:` (skins)      | Used by players                  | `has:players(3)`         |
| `sort:`             | Order the list                   | `sort:downloads`         |
| `is:` (dashboard)   | today's labels                   | `is:no-skins`            |
| `type:` (devices)   | today's labels                   | `type:tablet`            |

A footer line on the panel (keyboard setups only, as today's hints): "`-` or `!` excludes".

### Keys

- **Enter** closes the panel (results are already live), as today.
- **Ctrl/Cmd+Enter** opens the **first result in the list** (there are no item rows to highlight
  any more). Lists without a page per item (assign dialogs, devices if none) do nothing.
- **Tab** applies the highlighted (or first) card, as today. Escape closes, a second Escape clears.

## Empty state

When the query matches nothing, the list area shows instead of an empty grid:

- "No players found" / "No skins found" (per list), a second line naming the query, and a
  "Clear search" button that empties `?q=`.
- Applies to `/`, `/skins`, the profile Skins tab, and the dashboard lists (wording per list).
- The "0 of N shown" count line stays.

## Constraints

- **Built as an experiment on `exp/ui-critique`**, on top of its uncommitted experiments (the
  skin card's `/skins` players load, smaller radii, wordmark…), like every other change there. The
  user judges it in the browser; kept parts go into the later clean-rebuild spec. A rebuild from
  `main` must bring the `/skins` players load (`skins.listWithPlayers`, trimmed) with it.
- _Our call:_ `SKIN_LIST`'s item type becomes "skin with optional `players`", so the lists that
  reuse it (profile Skins tab, assign-skins dialog, dashboard skins) keep compiling; `has:` is only
  offered where players are actually loaded (`/skins`, dashboard skins).
- _Our call:_ `href` stays in `ListConfig` (Ctrl+Enter needs it); only `label`, `image`, `caption`
  and `itemsHeading` (the item rows) go. The assign dialogs already set no `href` and pass no item
  picker, so removing the rows is safe there.
- Logic stays in plain tested modules (`src/lib/search/*.ts`); components stay thin.
- Svelte 5 runes, shadcn Command, Design System tokens (4px grid, smaller radii from the
  experiment, popover rise/fade 150ms).
- `?q=` remains the only state; nothing new in the URL.
- No new data loaded anywhere (players and skins lists already carry what `has:` needs).

## Testing

- `parse.test.ts`: chains (`has:setup:mouse`), parentheses (`over(100)`, missing `)`, empty `()`),
  `!` and `-` negation, removed `>`/`<` now invalid, quotes inside values.
- `apply.test.ts`: `has:` per list (setup any/kind using `presentCards`, links any/type, bio,
  players / players(n), negated), `before`/`after` at year/month/day edges, `over`/`under`,
  author in skin free text.
- `suggest.test.ts`: cards for empty token, key prefix, after `key:` per field kind, after
  `has:setup:`, inside `(…)`; caret placed inside `()` on insert.
- `search-toolbar.svelte.test.ts`: no item rows; clicking a card inserts it; picking `over`
  leaves the caret between the parentheses; Ctrl+Enter opens the first result; empty state shows
  and "Clear search" empties the query.

## Left to the builder

- Exact token/type shapes in `src/lib/search/types.ts` and how `Field` grows (e.g. a `has` kind
  with nested values, or an enum with chained values).
- Card markup and density inside the existing Command popover.
- Whether `added:`/`uploaded:`/`updated:` share one date-word implementation (they should).
- Polishing description wording; how the dashboard's `is:`/`type:` cards are labelled.
