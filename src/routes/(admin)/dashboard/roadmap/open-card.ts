/**
 * The card whose drawer is open. Opening and closing use shallow routing, which updates
 * `page.state` but not `page.url`, so the state wins; `?card=` only counts on a fresh load
 * (a link straight to a card).
 */
export function openCardId(state: App.PageState, url: URL): string | null {
	if (state.card !== undefined) return state.card;
	return url.searchParams.get("card");
}
