import { SvelteURLSearchParams } from "svelte/reactivity";
import { browser } from "$app/environment";
import { afterNavigate, beforeNavigate, replaceState } from "$app/navigation";
import { page } from "$app/state";

const DEBOUNCE_MS = 300;

/**
 * A search query kept in the URL (`?q=`), so a reload, a shared link or the back button brings the
 * same search back. Typing updates `value` at once and rewrites the URL after a pause, with a shallow
 * `replaceState` (not `goto`, which pages with unsaved edits block, and which would add history
 * entries). Call while a component initializes.
 */
export function useUrlQuery(param = "q") {
	// In the browser the address bar is the truth: a shallow replaceState rewrites it, but going back
	// to that entry hands us SvelteKit's own copy of the URL, which has no `q`. The server only has page.url.
	const search = () => (browser ? location.search : page.url.search);
	const read = () => new SvelteURLSearchParams(search()).get(param) ?? "";

	let value = $state(read());
	let timer: ReturnType<typeof setTimeout> | undefined;

	function write() {
		timer = undefined;
		const params = new SvelteURLSearchParams(search());
		if (value) params.set(param, value);
		else params.delete(param);
		const query = params.toString();
		const url = location.pathname + (query ? `?${query}` : "") + location.hash;
		if (url === location.pathname + location.search + location.hash) return;
		// The URL is the current page's own, already resolved.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		replaceState(url, page.state);
	}

	// Leaving the page with a write still waiting: save it on the page being left, so going back
	// restores what was typed, and so the timer can't fire later on the destination page.
	// Back/forward is the exception: the address bar already shows the destination by then, so a
	// write would land on the wrong history entry. That write is dropped instead.
	beforeNavigate((nav) => {
		if (timer === undefined) return;
		clearTimeout(timer);
		timer = undefined;
		if (nav.type !== "popstate") write();
	});

	$effect(() => () => clearTimeout(timer));

	// Links and back/forward bring their own `q`; a write still waiting would undo it.
	afterNavigate(() => {
		clearTimeout(timer);
		timer = undefined;
		value = read();
	});

	return {
		get value() {
			return value;
		},
		set value(next: string) {
			value = next;
			// On the server the initial value is all there is, and the router isn't ready yet.
			if (!browser) return;
			clearTimeout(timer);
			timer = setTimeout(write, DEBOUNCE_MS);
		},
		/** A link to `path` that carries the current query. */
		hrefWith(path: string) {
			return value ? `${path}?${param}=${encodeURIComponent(value)}` : path;
		}
	};
}
