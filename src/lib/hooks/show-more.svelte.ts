/** How many items a long list draws at first, and adds per "Load more". Fills whole rows of 2 or 3. */
export const SHOW_MORE_STEP = 24;

// Only the drawing is limited (that's what made long skin pages slow); search and sort see everything.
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
