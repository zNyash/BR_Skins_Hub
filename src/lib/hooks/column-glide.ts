import { prefersReducedMotion } from "@brskins/ui/motion";
import { layoutTop } from "$lib/scroll-anchor";
import { currentShift, glideEasing, startGlide } from "./glide";

type Grid = {
	width: number;
	columns: number;
	columnStep: number;
	rowStep: number;
	/** Top of the grid on screen. */
	top: number;
};

function readGrid(node: HTMLElement): Grid | null {
	const first = node.firstElementChild;
	if (!(first instanceof HTMLElement)) return null;
	const style = getComputedStyle(node);
	const widths = style.gridTemplateColumns.split(" ");
	return {
		width: node.clientWidth,
		columns: widths.length,
		columnStep: parseFloat(widths[0]) + (parseFloat(style.columnGap) || 0),
		rowStep: first.getBoundingClientRect().height + (parseFloat(style.rowGap) || 0),
		top: layoutTop(node) - scrollY
	};
}

function placeOf(index: number, grid: Grid) {
	return {
		x: (index % grid.columns) * grid.columnStep,
		y: grid.top + Math.floor(index / grid.columns) * grid.rowStep
	};
}

/**
 * For {@attach} on a grid of same-height rows: when a resize changes how many columns fit, the rows
 * on screen glide to their new place instead of jumping. Only the position moves, so text never
 * stretches.
 */
export function columnGlide(node: HTMLElement) {
	const glides = new Map<HTMLElement, Animation>();
	let last = readGrid(node);
	let lastScrollY = scrollY;
	// The row kept still while resizing. Remembered until the visitor scrolls, so going back and
	// forth over a breakpoint doesn't creep up the list.
	let kept: { index: number; top: number; scrollY: number } | undefined;

	// The browser also corrects the scroll when lines above change, but only after the glide has read
	// its places. keepPlace does it instead: both at once would scroll twice.
	node.style.setProperty("overflow-anchor", "none");

	// Scrolled into the list, more, fewer or taller lines above would swap which cards are on screen.
	function keepPlace(old: Grid, now: Grid) {
		if (kept?.scrollY !== lastScrollY) {
			const linesAbove = Math.ceil(-old.top / old.rowStep);
			const index = Math.max(linesAbove, 0) * old.columns;
			kept = { index, top: placeOf(index, old).y, scrollY: lastScrollY };
		}
		if (kept.index === 0) return;
		const before = scrollY;
		scrollBy({ top: placeOf(kept.index, now).y - kept.top, behavior: "instant" });
		now.top -= scrollY - before;
		kept.scrollY = scrollY;
	}

	function glide(row: HTMLElement, from: { x: number; y: number }, easing: string) {
		glides.get(row)?.cancel();
		const animation = startGlide(row, from, easing);
		glides.set(row, animation);
		animation.onfinish = () => glides.delete(row);
	}

	function glideAll(old: Grid, now: Grid) {
		const onScreen = (y: number) => y + now.rowStep > 0 && y < innerHeight;
		const easing = glideEasing(node);
		const moves = [...node.children].flatMap((row, i) => {
			if (!(row instanceof HTMLElement)) return [];
			const before = placeOf(i, old);
			const after = placeOf(i, now);
			if (!onScreen(before.y) && !onScreen(after.y)) return [];
			// Turning around mid-glide starts from where the row is drawn, not from its old place.
			const shift = glides.has(row) ? currentShift(row) : { x: 0, y: 0 };
			const from = { x: before.x - after.x + shift.x, y: before.y - after.y + shift.y };
			return from.x || from.y ? [{ row, from }] : [];
		});
		// Read everything first, then start: mixing the two would recalculate the page per row.
		for (const { row, from } of moves) glide(row, from, easing);
	}

	const observer = new ResizeObserver(() => {
		const now = readGrid(node);
		// A search or Load more changes the height only, and moves nothing here.
		if (last && now && now.width !== last.width) {
			keepPlace(last, now);
			if (now.columns !== last.columns && !prefersReducedMotion()) glideAll(last, now);
		}
		last = now;
		lastScrollY = scrollY;
	});
	observer.observe(node);

	function followScroll() {
		// A list that just got shorter can pull the scroll up by itself. That's the resize, not the
		// visitor, and the observer handles it.
		if (last && node.clientWidth !== last.width) return;
		if (last) last.top -= scrollY - lastScrollY;
		lastScrollY = scrollY;
	}
	addEventListener("scroll", followScroll, { passive: true });

	return () => {
		observer.disconnect();
		removeEventListener("scroll", followScroll);
		for (const animation of glides.values()) animation.cancel();
	};
}
