import { untrack } from "svelte";
import { replaceState } from "$app/navigation";
import { page } from "$app/state";

/** How many items a long list draws at first, and adds per "Load more". Fills whole rows of 2 or 3. */
export const SHOW_MORE_STEP = 24;

// Only the drawing is limited (that's what made long skin pages slow); search and sort see everything.
export function useShowMore<T>(items: () => T[], resetOn: () => unknown, step = SHOW_MORE_STEP) {
	const listKey = $derived(JSON.stringify(resetOn()));
	let count = $state(step);

	$effect.pre(() => {
		const key = listKey;
		count = untrack(() => loadedBefore(key)) ?? step;
	});

	const shown = $derived(items().slice(0, count));
	const remaining = $derived(Math.max(items().length - count, 0));

	return {
		get shown() {
			return shown;
		},
		get remaining() {
			return remaining;
		},
		more() {
			count += step;
			// Kept with the page in the browser's history, so Back finds the list as long as it was left.
			replaceState("", { ...page.state, loaded: { listKey, count } });
		}
	};
}

function loadedBefore(listKey: string) {
	const loaded = page.state.loaded;
	return loaded?.listKey === listKey ? loaded.count : undefined;
}
