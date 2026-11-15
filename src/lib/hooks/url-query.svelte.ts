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
	const read = () => page.url.searchParams.get(param) ?? "";

	let value = $state(read());
	let timer: ReturnType<typeof setTimeout> | undefined;

	function write() {
		timer = undefined;
		// A plain copy for a one-off edit, never read reactively.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const url = new URL(page.url);
		if (value) url.searchParams.set(param, value);
		else url.searchParams.delete(param);
		if (url.href === page.url.href) return;
		// The URL is the current page's own, already resolved.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		replaceState(url, page.state);
	}

	// Leaving the page with a write still waiting: save it on the page being left, so going back
	// restores what was typed, and so the timer can't fire later on the destination page.
	beforeNavigate(() => {
		if (timer === undefined) return;
		clearTimeout(timer);
		write();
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
