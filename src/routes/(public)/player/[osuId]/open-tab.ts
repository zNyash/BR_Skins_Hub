import { browser } from "$app/environment";
import { goto } from "$app/navigation";
import { page } from "$app/state";
import type { TabId } from "$lib/profile-tabs";

/**
 * The page at `url` on another profile tab. `?q=` stays: `query`, when given, replaces it, since a
 * search typed a moment ago may not have reached the address bar yet.
 */
export function tabHref(url: URL, tab: TabId, query?: string): string {
	const params = new URLSearchParams(url.search);
	if (query !== undefined) {
		if (query) params.set("q", query);
		else params.delete("q");
	}
	params.set("tab", tab);
	return `${url.pathname}?${params}${url.hash}`;
}

/** Switches the profile tab by changing only `?tab=` on the current page, without a history entry. */
export function openTab(tab: TabId, query?: string) {
	// A shallow replaceState (useUrlQuery's `?q=`) doesn't update page.url: the address bar is the truth.
	const url = browser ? new URL(location.href) : page.url;
	// Same page, only the query changes, so there's no route to resolve().
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	goto(tabHref(url, tab, query), { replaceState: true, noScroll: true, keepFocus: true });
}
