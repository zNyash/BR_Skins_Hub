// Shared by the glides that follow a resize ($lib/hooks/column-glide and wrap-glide), so everything
// that moves in the same resize moves alike.
const DURATION_MS = 300;

export const glideEasing = (el: Element) =>
	getComputedStyle(el).getPropertyValue("--ease-drawer") || "ease-out";

/** How far a glide that's still running has the element from its real place. */
export function currentShift(el: HTMLElement) {
	const [x = 0, y = 0] = getComputedStyle(el)
		.translate.split(" ")
		.map((v) => parseFloat(v) || 0);
	return { x, y };
}

export function startGlide(el: HTMLElement, from: { x: number; y: number }, easing: string) {
	return el.animate(
		{ translate: [`${from.x}px ${from.y}px`, "0px 0px"] },
		{ duration: DURATION_MS, easing }
	);
}
