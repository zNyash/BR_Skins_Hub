import { SvelteURLSearchParams } from "svelte/reactivity";
import { browser } from "$app/environment";
import { afterNavigate, beforeNavigate, replaceState } from "$app/navigation";
import { page } from "$app/state";

const DEBOUNCE_MS = 300;

// The URL is rewritten after a pause with a shallow replaceState, not goto: goto is blocked by
// pages with unsaved edits and would add history entries.
export function useUrlQuery(param = "q") {
	// Read `?q=` from the address bar, not SvelteKit's page.url: we update the address bar without
	// telling SvelteKit, so its copy can be missing `q`. The server only has page.url.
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

	// Leaving while a URL update is still waiting: write it now, on the page being left, so Back
	// brings the search back. Not on Back/Forward though: the address bar already shows the next
	// page by then, so the write would land on the wrong page. Then it's dropped.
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
		hrefWith(path: string) {
			return value ? `${path}?${param}=${encodeURIComponent(value)}` : path;
		}
	};
}
