# Tighter search engine

Roadmap card: "Improve the search engine" (Building).

## Why

The free-text search is so loose it looks broken, and skins are the worst. People type the first word of a skin's name, sometimes a bit more, rarely spelled out in full or exactly right. Today, on the 185 prod skins:

- `rafis` returns 45 skins. The tail is unrelated (`suika13`, `xishu`, `Crazy 1.2`), because Fuse accepts weak character-sequence matches in name, author and tags.
- `aris` returns 59, and about a third of them are Rafis skins ("aris" sits inside "rafis").
- On `/skins` the list stays sorted by upload date while you type, so the best match can sit halfway down behind the junk.
- `vitor edit` finds none of the `(vitorskull edit)` skins, because the whole phrase is matched as one string.

## Goals

- What you type finds the thing you mean, with it on top, and nothing in the list that makes you wonder why it's there.
- Partial and slightly misspelled words still work (`rafis`, `raffis`, `vitor`).
- One engine for every list that uses `applyQuery`: players, skins, player skins, devices, the dashboard lists.

## Non-goals

- The filter language (`tag:`, `has:`, `sort:` …) and its parser, suggestions and cards stay as they are.
- `dashboard/setup-link-groups.ts` keeps its own Fuse call: it matches device names to each other, which is a different job.
- No server-side search, no pagination: lists stay loaded whole and searched in the browser.

## Behavior

- **Word by word.** The query text is split into words. Every word must match (AND).
- **A word matches the start of a word** in the item's text: `vitor` matches `VitorSkull`, `rafis` matches `Rafis`. Words are split on anything that isn't a letter or digit, so `Aristia(VitorSkull Edit)2.1` gives `aristia`, `vitorskull`, `edit`, `2`, `1`. A match in the middle of a word doesn't count (`aris` doesn't match `rafis`, and `rafis` no longer finds `zdrafis`).
- **Small typos.** Query words of 5 letters or more allow one edit (`raffis` → Rafis). Shorter words must match exactly, as a start of a word (`hd` → `HDDT`, `skin hd`).
- **Accents and case are ignored** (`joao` matches `João`).
- **Name counts most.** A match in the name ranks above one in the author, tags or old usernames.
- **Relevance first while you type.** When the query has text and no `sort:` was typed, results come in relevance order. With an explicit `sort:`, that sort wins and relevance breaks ties, as today. With no text, the list's default sort applies, as today.
- **The "aka" caption** (a player found by an old username shows that name) uses the same matching to decide which name matched.

## Approaches

1. **Tune Fuse** (lower threshold, `ignoreLocation`, extended search). Fuse scores character sequences across the whole field, not words: lowering the threshold kills typo tolerance before it kills mid-word junk, and multi-word queries still don't match word by word. Rejected.
2. **MiniSearch** (picked). A small word-based search library: per-word prefix matching, per-word fuzziness, AND across words, field boosts and custom tokenizing all built in. Checked on the prod skins: `rafis` → 12 (all Rafis), `aris` → only Aristia, `vitor edit` → all 6 vitorskull edits, `rafis hddt` → the 2 HDDT skins. Fits the "use a specialized library first" rule.
3. **Our own matcher.** Same behavior in ~60 lines of word splitting and edit distance. Fully ours, but it re-implements what MiniSearch already does well. Kept as the fallback if MiniSearch turns out awkward.

## Constraints and builder notes

- `ListConfig.keys` is typed as Fuse keys today, including nested paths (`players.name`, `players.previous_usernames` in the dashboard skin list). It becomes a list of fields MiniSearch can read, with a way to pull nested and array values (MiniSearch's `extractField`) and a boost per field (name highest). `threshold` goes away.
- `parseQuery` needs to tell "default sort" from "sort the user typed", so `applyQuery` knows when relevance wins.
- Lists are a few hundred items. Building the index per search is fine. Caching it per list is the builder's call if it measures worth it.
- `fuse.js` stays a dependency for `setup-link-groups.ts`.
- Tests: `src/lib/search/apply.test.ts` gets cases for the four problems above (junk tail, mid-word match, relevance order, multi-word) plus typo and accent cases.
