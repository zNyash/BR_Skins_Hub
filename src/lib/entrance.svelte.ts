import type { NavigationType } from "@sveltejs/kit";
import { onMount, untrack } from "svelte";

/**
 * Whether the list on the next page plays its entrance: on a link from another page, not on Back
 * or Forward, not on a query change on the same page (search, profile tabs), and not while a
 * player's row morphs into their profile, which owns that motion.
 */
export function entrancePlays(
	type: NavigationType,
	from: URL | undefined,
	to: URL | undefined,
	morphing: boolean
): boolean {
	if (type === "popstate" || morphing) return false;
	return from?.pathname !== to?.pathname;
}

// True for the server-rendered load; the root layout updates it on every client navigation.
export const entrance = $state({ play: true });

// How long the cards take to come in: 8 staggered rows of 50ms, plus the 300ms of the last one.
const ENTRANCE_MS = 1000;

/**
 * For a list: `on` says whether its grid carries data-enter. Read once, so a search typed later
 * doesn't replay it, and dropped after the entrance, so cards added later appear without it.
 */
export function useEntrance() {
	let on = $state(untrack(() => entrance.play));
	onMount(() => {
		if (!on) return;
		const timer = setTimeout(() => (on = false), ENTRANCE_MS);
		return () => clearTimeout(timer);
	});
	return {
		get on() {
			return on;
		}
	};
}
