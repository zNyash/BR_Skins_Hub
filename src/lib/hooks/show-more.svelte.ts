/** How many items a long list draws at first, and adds per "Load more". Fills whole rows of 2 or 3. */
export const SHOW_MORE_STEP = 24;

/**
 * Draws only the first part of a long list; "Load more" adds the next part. The whole list stays
 * in memory (search and sort still see everything), only the drawing is limited, which is what
 * makes a page of many skin cards slow to appear.
 *
 * `resetOn` reads whatever should start the list over (search, sort): when it changes, it shows the
 * first part again. Call while a component initializes.
 */
export function useShowMore<T>(items: () => T[], resetOn: () => unknown, step = SHOW_MORE_STEP) {
	let count = $state(step);

	$effect.pre(() => {
		resetOn();
		count = step;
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
		}
	};
}
