import { SvelteURL, SvelteURLSearchParams } from "svelte/reactivity";
import { browser } from "$app/environment";
import { afterNavigate, beforeNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";

const DEBOUNCE_MS = 300;

// The search's write still waiting for its pause, so a tab link can write it first.
let pending: (() => void) | undefined;
// How the tab bar on this page maps a URL to the tab it shows (no ?tab= is its default tab).
let resolver: ((url: URL) => string) | undefined;

/**
 * The URL as the address bar shows it. `?q=` is written with a shallow replaceState that SvelteKit
 * doesn't hear about, so its page.url can be missing it. The server only has page.url.
 */
export function currentUrl(): URL {
	return browser ? new SvelteURL(location.href) : page.url;
}

export function flushQuery() {
	pending?.();
}

// The URL is rewritten after a pause with a shallow replaceState, not goto: goto is blocked by
// pages with unsaved edits and would add history entries.
export function useUrlQuery(param = "q") {
	const read = () => new SvelteURLSearchParams(currentUrl().search).get(param) ?? "";

	let value = $state(read());
	let timer: ReturnType<typeof setTimeout> | undefined;

	function stop() {
		clearTimeout(timer);
		timer = undefined;
		if (pending === write) pending = undefined;
	}

	function write() {
		stop();
		const url = currentUrl();
		const params = new SvelteURLSearchParams(url.search);
		if (value) params.set(param, value);
		else params.delete(param);
		const query = params.toString();
		const next = url.pathname + (query ? `?${query}` : "") + url.hash;
		if (next === url.pathname + url.search + url.hash) return;
		// The URL is the current page's own, already resolved.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		replaceState(next, page.state);
	}

	// Leaving while a URL update is still waiting: write it now, on the page being left, so Back
	// brings the search back. Not on Back/Forward though: the address bar already shows the next
	// page by then, so the write would land on the wrong page. Then it's dropped.
	beforeNavigate((nav) => {
		if (timer === undefined) return;
		if (nav.type === "popstate") stop();
		else write();
	});

	$effect(() => stop);

	// Links and back/forward bring their own `q`; a write still waiting would undo it.
	afterNavigate(() => {
		stop();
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
			pending = write;
		},
		hrefWith(path: string) {
			return value ? `${path}?${param}=${encodeURIComponent(value)}` : path;
		}
	};
}

/** This page on another tab, keeping its other params, the search just typed and the hash. */
export function tabHref(tab: string): string {
	flushQuery();
	const url = currentUrl();
	const params = new SvelteURLSearchParams(url.search);
	params.set("tab", tab);
	return `${url.pathname}?${params}${url.hash}`;
}

export function openTab(tab: string) {
	// Same page, only the query changes, so there's no route to resolve().
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	goto(tabHref(tab), { replaceState: true, noScroll: true, keepFocus: true });
}

export function useTabs(resolve: (url: URL) => string) {
	$effect(() => {
		resolver = resolve;
		return () => {
			if (resolver === resolve) resolver = undefined;
		};
	});
}

export function sameTab(from: URL, to: URL): boolean {
	const tabOf = resolver ?? ((url: URL) => url.searchParams.get("tab"));
	return tabOf(from) === tabOf(to);
}

const paramsWithout = (url: URL, ...names: string[]) =>
	[...url.searchParams]
		.filter(([name]) => !names.includes(name))
		.map(([name, value]) => `${name}=${value}`)
		.sort()
		.join("&");

// Same page and params, only `?tab=` (or `?q=`) differs. `?q=` is ignored because typing rewrites it
// with a shallow replaceState, which leaves the router's idea of the current URL (`from`) behind.
export function onlyTabChanged(from: URL, to: URL): boolean {
	return (
		from.pathname === to.pathname &&
		paramsWithout(from, "tab", "q") === paramsWithout(to, "tab", "q")
	);
}
