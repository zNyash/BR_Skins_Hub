import { prefersReducedMotion } from "@brskins/ui/motion";
import { layoutTop } from "$lib/scroll-anchor";
import { currentShift, glideEasing, startGlide } from "./glide";

const readPlace = (node: HTMLElement) => ({
	left: node.offsetLeft,
	top: layoutTop(node) - scrollY
});

// Centring moves a block a few px per resize step. Going under or beside its neighbour is a jump.
const WRAP_PX = 100;

/**
 * For {@attach} on a block that sits beside another and wraps under it on narrow windows (the
 * profile's tabs and its bio): it glides between the two places instead of jumping.
 */
export function wrapGlide(node: HTMLElement) {
	let last = readPlace(node);
	let animation: Animation | undefined;

	const observer = new ResizeObserver(() => {
		const now = readPlace(node);
		if (Math.abs(now.left - last.left) > WRAP_PX && !prefersReducedMotion()) {
			const shift = animation?.playState === "running" ? currentShift(node) : { x: 0, y: 0 };
			// Scrolled into the block, its content is kept in place, so it only moves sideways.
			const y = last.top < 0 ? 0 : last.top - now.top + shift.y;
			const easing = glideEasing(node);
			animation?.cancel();
			animation = startGlide(node, { x: last.left - now.left + shift.x, y }, easing);
		}
		last = now;
	});
	observer.observe(node);

	const followScroll = () => (last.top = layoutTop(node) - scrollY);
	addEventListener("scroll", followScroll, { passive: true });

	return () => {
		observer.disconnect();
		removeEventListener("scroll", followScroll);
		animation?.cancel();
	};
}
