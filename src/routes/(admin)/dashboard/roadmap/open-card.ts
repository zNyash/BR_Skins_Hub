/**
 * The card whose drawer is open. Opening and closing use shallow routing, which updates
 * `page.state` but not `page.url`, so the state wins. Every `invalidate()` (window focus, a
 * save) resets the state to `{}`, so `url` must be the address bar (`currentUrl()`), not
 * `page.url`: that one still has the `?card=` of the last full load and would reopen a closed card.
 */
export function openCardId(state: App.PageState, url: URL): string | null {
	if (state.card !== undefined) return state.card;
	return url.searchParams.get("card");
}
