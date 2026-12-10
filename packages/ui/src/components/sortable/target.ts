import type { Rect } from "./sortable";

/**
 * A list's box and its items' boxes, in page coordinates. `clip` is the part of the list its
 * scrolling column shows; outside it the list takes no drops.
 */
export type ListGeometry = {
	id: string;
	rect: Rect;
	clip?: Rect;
	items: { id: string; rect: Rect }[];
};

export type DragTarget =
	| { kind: "between"; list: string; index: number }
	| { kind: "onto"; list: string; index: number; item: string };

const contains = (r: Rect, x: number, y: number) =>
	x >= r.left && x < r.left + r.width && y >= r.top && y < r.top + r.height;

/**
 * Where a drop at (x, y) would land. Lists are vertical, so only y picks the index. The index
 * counts the other items whose middle is above y, leaving out the dragged one, so its own slot
 * never shifts the result. The middle half of an item means "onto" when `canNest` allows it.
 */
export function findTarget(
	lists: readonly ListGeometry[],
	x: number,
	y: number,
	dragged: string,
	canNest?: (dragged: string, target: string) => boolean
): DragTarget | null {
	// Nested lists both contain the point: the innermost (smallest) one is where it lands.
	const list = lists
		.filter((l) => contains(l.rect, x, y) && (!l.clip || contains(l.clip, x, y)))
		.sort((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height)[0];
	if (!list) return null;

	const others = list.items.filter((item) => item.id !== dragged);
	const index = others.filter((item) => item.rect.top + item.rect.height / 2 < y).length;

	const over = others.find((item) => contains(item.rect, x, y));
	if (over && canNest?.(dragged, over.id)) {
		const band = over.rect.height / 4;
		if (y >= over.rect.top + band && y < over.rect.top + over.rect.height - band) {
			return { kind: "onto", list: list.id, index: others.indexOf(over), item: over.id };
		}
	}
	return { kind: "between", list: list.id, index };
}

/** -1 or 1 while the pointer is within `edgePx` of the viewport's left or right edge. */
export function edgeDirection(x: number, viewportWidth: number, edgePx: number): -1 | 0 | 1 {
	if (x < edgePx) return -1;
	if (x > viewportWidth - edgePx) return 1;
	return 0;
}
