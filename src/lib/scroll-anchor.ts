import { tick } from "svelte";

// The element's top in the page's layout. Offsets ignore transforms, so a card that is still
// gliding to its new place already reads that place.
function layoutTop(el: HTMLElement): number {
	let top = 0;
	for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null)
		top += n.offsetTop;
	return top;
}

/**
 * Runs a change that resizes things above an element (Edit on/off swaps every Setup card) and then
 * scrolls by however far that element moved, so it stays where it was on screen.
 */
export async function keepInPlace(find: () => HTMLElement | null, change: () => void) {
	const before = find();
	if (!before) return change();
	const from = layoutTop(before);
	// The same card afterwards, by name: `find` might pick a different one once heights change, and
	// the card itself may have been re-rendered.
	const id = before.dataset.card;
	change();
	await tick();
	const after = id ? document.querySelector<HTMLElement>(`[data-card="${id}"]`) : before;
	if (!after?.isConnected) return;
	const moved = layoutTop(after) - from;
	if (moved) window.scrollBy({ top: moved, behavior: "instant" });
}

/** The first Setup card still on screen: the one to keep still when every card changes height. */
export function topmostCard(): HTMLElement | null {
	const cards = document.querySelectorAll<HTMLElement>("[data-card]");
	return [...cards].find((card) => card.getBoundingClientRect().bottom > 0) ?? null;
}

/** The first thing to type in inside an editor: skips the hidden file input and buttons. */
export function firstField(el: HTMLElement): HTMLElement | null {
	return el.querySelector<HTMLElement>(
		'input:not([type="file"]):not([type="hidden"]), [role="combobox"]'
	);
}
