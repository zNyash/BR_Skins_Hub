# Page URL state (`?q=` / `?tab=`)

Roadmap: Architecture refactor, card 2 · Page URL state. Approved 2026-12-11 (approach A).

## Why

Typing a search writes `?q=` 300 ms later with a shallow `replaceState`, so SvelteKit's `page.url`
never sees it. Four places work around that on their own:

- `src/lib/hooks/url-query.svelte.ts` reads `location.search` instead of `page.url`.
- `player/[osuId]/open-tab.ts` (`tabHref`, `openTab`) reads `location.href` and takes the current
  query as an argument.
- `dashboard/derive.ts` `editorTabHref` builds the same link again (dropping the `#hash`), fed by
  `editor-frame.svelte` through a dashboard context (`getDashboardQuery`) that exists only for it.
- `src/lib/unsaved/guard.svelte.ts` `onlyTabChanged` ignores `?q=` because `nav.from` lags.

## Goals

- One module, `src/lib/page-url.svelte.ts`, owns `?q=` and `?tab=`. The "address bar is ahead of
  `page.url`" rule lives there once, in `currentUrl()`.
- One tab link builder. Callers never pass the query: building a link or opening a tab first writes
  a search that is still waiting for its 300 ms pause.
- Fewer tests, at the module's interface.

## Non-goals

- The roadmap's `?card=` (C3): it uses `pushState` so Back closes the drawer, a different job.
- Writing `?q=` with a real navigation (C4, approach C): it would run the page-morph view transition
  on every pause in typing and could drop letters typed meanwhile.

## Design

`src/lib/page-url.svelte.ts` exports:

- `currentUrl(): URL`: the address bar in the browser, `page.url` on the server.
- `useUrlQuery(param = "q")`: unchanged behaviour (debounced shallow write, write-on-leave except
  Back/Forward, re-read after navigation, `hrefWith(path)`). Its pending write is also reachable
  module-wide, so `flushQuery()` can write it now.
- `tabHref(tab: string): string`: `flushQuery()`, then `currentUrl()` with `?tab=` set, keeping every
  other param and the `#hash` (C2).
- `openTab(tab: string)`: `goto(tabHref(tab), { replaceState, noScroll, keepFocus })`.
- `onlyTabChanged(from, to)`: moved from the guard as is.
- `useTabs(resolve: (url: URL) => string)` and `sameTab(from, to)`: the tab bar registers how a URL
  maps to the tab it shows (profile: `pickTab` over the visible tabs; dashboard: `parseTab`), so
  "no `?tab=`" counts as the default tab (C1). With nothing registered, `sameTab` compares the raw
  `?tab=` values, as today.

Callers:

- Profile: `profile-tabs.svelte` and `+page.svelte` use `openTab(tab)`; `open-tab.ts` is deleted.
  `profile-tabs.svelte` calls `useTabs`.
- Dashboard: `editor-frame.svelte` uses `tabHref` / `openTab` and `useTabs(parseTab)`;
  `editorTabHref` and `getDashboardQuery` / `setDashboardQuery` are deleted.
- Guard: imports `onlyTabChanged` and `sameTab` from the module; its own copies go.
- Pages using `useUrlQuery` change only the import path; `src/lib/hooks/url-query.svelte.ts` goes.

## Calls (accepted)

- C1: Fold in unsaved-guard minor 4: `/player/1` → `/player/1?tab=skins` with unsaved edits no
  longer shakes the bar. Strike it from the "Unsaved guard deferred minors" card.
- C2: Dashboard editor tab links keep the `#hash`.
- C3, C4: see Non-goals.
- C5: One test file for the module replaces `url-query.svelte.test.ts` (7), `open-tab.test.ts` (2)
  and the `editorTabHref` tests (2).

## Approaches

- **A (picked):** one `page-url` module as above. The workaround is written once and callers
  shrink.
- B: share one `tabHref(url, tab, query)` only. Cheap, but the workaround stays in four places and
  callers still thread the query through.
- C: write `?q=` with a real navigation so there is no workaround. Rejected (C4).

## Left to the builder

The module-level pending-write and tab-resolver slots, and how tests stand in for the router
(the current `url-query` test's History API mocks are the model).
