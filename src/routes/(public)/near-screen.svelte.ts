import { SvelteSet } from "svelte/reactivity";

/**
 * Knows which rows of a long list are on screen, or close to it, so the list can draw only those in
 * full. Every element costs time when the window crosses a breakpoint, even far off screen.
 * Make it once per page file: it remembers the rows across pages, so Back finds them already drawn.
 */
export function trackNearScreen(marginPx: number) {
	const nearIds = new SvelteSet<string>();
	const idOf = new WeakMap<Element, string>();
	let observer: IntersectionObserver | undefined;

	function update(entries: IntersectionObserverEntry[]) {
		for (const entry of entries) {
			const id = idOf.get(entry.target);
			if (id === undefined) continue;
			if (entry.isIntersecting) nearIds.add(id);
			else nearIds.delete(id);
		}
	}

	return {
		has: (id: string) => nearIds.has(id),
		/** For {@attach} on the row. */
		watch: (id: string) => (row: Element) => {
			// Made on first use, because the server has no IntersectionObserver.
			observer ??= new IntersectionObserver(update, {
				root: document,
				rootMargin: `${marginPx}px 0px`
			});
			idOf.set(row, id);
			observer.observe(row);
			return () => observer?.unobserve(row);
		}
	};
}
