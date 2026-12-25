import { afterNavigate } from "$app/navigation";
import { onMount, untrack } from "svelte";

// Whether the next list plays its entrance (see entrancePlays in ./entrance). True for the
// server-rendered load; the root layout updates it on every client navigation.
export const entrance = $state({ play: true });

// How long the cards take to come in: 8 staggered rows of 50ms, plus the 300ms of the last one.
const ENTRANCE_MS = 1000;

/**
 * For a list: `on` says whether its grid carries data-enter. Dropped after the entrance, so cards
 * added later appear without it, and as soon as `query` changes, so search results never animate.
 * A page that stays mounted across a link (one profile to another) reads it again then.
 */
export function useEntrance(query?: () => unknown) {
	let on = $state(untrack(() => entrance.play));
	let timer: ReturnType<typeof setTimeout> | undefined;
	function arm() {
		clearTimeout(timer);
		if (on) timer = setTimeout(() => (on = false), ENTRANCE_MS);
	}
	onMount(() => {
		arm();
		return () => clearTimeout(timer);
	});

	let arrived = false;
	afterNavigate(() => {
		if (!arrived) {
			arrived = true;
			return;
		}
		on = entrance.play;
		arm();
	});

	if (query) {
		let first = true;
		$effect(() => {
			query();
			if (first) {
				first = false;
				return;
			}
			untrack(() => (on = false));
		});
	}

	return {
		get on() {
			return on;
		}
	};
}
