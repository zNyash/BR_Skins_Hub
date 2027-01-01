/** Where an area ends up when it's dragged, nudged or resized on the tablet drawing, in mm. */

import { clamp, type Point, type Size } from "$lib/setup/setup";
import { sizeToNearestQuarterTurn, type AreaBox } from "$lib/setup/tablet-graph";

/** A corner seen from the area's centre, before it's turned: -1 is left or top, 1 right or bottom. */
export type Corner = { x: -1 | 1; y: -1 | 1 };
export type AreaChange = Size & { cx: number; cy: number };

/** The smallest side a drag can reach; typing can go lower. */
const MIN_SIDE = 5;
/** What kept proportions may round past the tablet's edge. */
const EDGE_TOLERANCE = 0.01;

const roundTo = (decimals: number) => (n: number) => Number(n.toFixed(decimals));
const roundTenths = roundTo(1);
const roundHundredths = roundTo(2);
const roundThousandths = roundTo(3);
/** The small addition keeps 75.2 from becoming 75.19 through floating point noise. */
const floorHundredths = (n: number) => Math.floor(n * 100 + 1e-6) / 100;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function turn({ x, y }: Point, degrees: number): Point {
	const cos = Math.cos(toRadians(degrees));
	const sin = Math.sin(toRadians(degrees));
	return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** Keeps the centre where the area fits. One that's too big for the tablet stays where it is. */
function centreInside(centre: number, start: number, side: number, full: number): number {
	if (side > full) return start;
	return clamp(centre, side / 2, full - side / 2);
}

function areaWithCentre(start: AreaBox, centre: Point, tablet: Size): AreaChange {
	const shown = sizeToNearestQuarterTurn(start);
	return {
		w: start.w,
		h: start.h,
		cx: roundThousandths(centreInside(centre.x, start.cx, shown.w, tablet.w)),
		cy: roundThousandths(centreInside(centre.y, start.cy, shown.h, tablet.h))
	};
}

/** `by` is the whole drag so far, from where the area started. */
export function moveArea(start: AreaBox, by: Point, tablet: Size): AreaChange {
	const centre = { x: roundTenths(start.cx + by.x), y: roundTenths(start.cy + by.y) };
	return areaWithCentre(start, centre, tablet);
}

/** An arrow press: adds exactly the step, without rounding the centre to tenths first. */
export function nudgeArea(start: AreaBox, by: Point, tablet: Size): AreaChange {
	return areaWithCentre(start, { x: start.cx + by.x, y: start.cy + by.y }, tablet);
}

/** Never 0, which isn't a size and can't be saved. */
const sideToHundredths = (side: number) => Math.max(0.01, roundHundredths(side));
export const heightForWidth = (width: number, ratio: number) => sideToHundredths(width / ratio);
export const widthForHeight = (height: number, ratio: number) => sideToHundredths(height * ratio);

/** The area at another size, with the corner opposite the dragged one where it was. */
function resizedFrom(start: AreaBox, corner: Corner, size: Size): AreaChange {
	const growth = {
		x: (corner.x * (size.w - start.w)) / 2,
		y: (corner.y * (size.h - start.h)) / 2
	};
	const shift = turn(growth, start.rotation);
	return { ...size, cx: start.cx + shift.x, cy: start.cy + shift.y };
}

/** How far the area reaches on each side. */
function edgesOf(area: AreaChange, rotation: number) {
	const shown = sizeToNearestQuarterTurn({ w: area.w, h: area.h, rotation });
	return {
		left: area.cx - shown.w / 2,
		right: area.cx + shown.w / 2,
		top: area.cy - shown.h / 2,
		bottom: area.cy + shown.h / 2
	};
}

/**
 * How much of the way from one size to another fits, from 0 to 1. Each edge moves evenly with the
 * size, so the first one to reach its limit decides. An edge already past the tablet can't go further.
 */
function shareThatFits(start: AreaBox, corner: Corner, from: Size, to: Size, tablet: Size): number {
	const begin = edgesOf(start, start.rotation);
	const a = edgesOf(resizedFrom(start, corner, from), start.rotation);
	const b = edgesOf(resizedFrom(start, corner, to), start.rotation);

	const shareBefore = (at: number, end: number, limit: number) => {
		const travel = end - at;
		if (travel <= 0 || end <= limit + EDGE_TOLERANCE) return 1;
		return clamp((limit - at) / travel, 0, 1);
	};
	return Math.min(
		shareBefore(a.right, b.right, Math.max(tablet.w, begin.right)),
		shareBefore(a.bottom, b.bottom, Math.max(tablet.h, begin.bottom)),
		// The low edges move towards smaller numbers, so they're compared negated.
		shareBefore(-a.left, -b.left, Math.max(0, -begin.left)),
		shareBefore(-a.top, -b.top, Math.max(0, -begin.top))
	);
}

function sizeUpToEdge(
	start: AreaBox,
	corner: Corner,
	from: Size,
	to: Size,
	tablet: Size
): { size: Size; stopped: boolean } {
	const share = shareThatFits(start, corner, from, to, tablet);
	if (share === 1) return { size: to, stopped: false };
	return {
		size: {
			w: floorHundredths(from.w + (to.w - from.w) * share),
			h: floorHundredths(from.h + (to.h - from.h) * share)
		},
		stopped: true
	};
}

function resizeFreely(start: AreaBox, corner: Corner, grown: Point, tablet: Size): Size {
	const side = (from: number, by: number) => {
		if (by === 0) return from;
		return Math.max(roundTenths(from + by), Math.min(MIN_SIDE, from));
	};
	// One side after the other, so an edge that stops one side leaves the other free.
	const from = { w: start.w, h: start.h };
	const wide = sizeUpToEdge(start, corner, from, { ...from, w: side(start.w, grown.x) }, tablet);
	const target = { ...wide.size, h: side(start.h, grown.y) };
	return sizeUpToEdge(start, corner, wide.size, target, tablet).size;
}

function resizeKeepingRatio(
	start: AreaBox,
	corner: Corner,
	grown: Point,
	tablet: Size,
	ratio: number
): Size {
	// The pointer's place along the area's diagonal, so moving it either way resizes evenly.
	const along = grown.x * start.w + grown.y * start.h;
	const scale = 1 + along / (start.w ** 2 + start.h ** 2);
	const smallest = Math.min(Math.max(MIN_SIDE, MIN_SIDE * ratio), start.w);
	// Rounded up, or the height could end just under the smallest side.
	const width = Math.max(roundTenths(start.w * scale), Math.ceil(smallest * 10 - 1e-6) / 10);

	const target = { w: width, h: heightForWidth(width, ratio) };
	const from = { w: start.w, h: start.h };
	const { size, stopped } = sizeUpToEdge(start, corner, from, target, tablet);
	if (!stopped) return size;
	return { w: size.w, h: heightForWidth(size.w, ratio) };
}

/**
 * The area after dragging one corner. `by` is the whole drag so far, on the tablet's axes. A
 * `ratio` keeps width / height; null resizes each side freely.
 */
export function resizeArea(
	start: AreaBox,
	corner: Corner,
	by: Point,
	tablet: Size,
	ratio: number | null
): AreaChange {
	// Turned back to the area's own sides: how much each one grows.
	const own = turn(by, -start.rotation);
	const grown = { x: roundThousandths(own.x * corner.x), y: roundThousandths(own.y * corner.y) };
	const size = ratio
		? resizeKeepingRatio(start, corner, grown, tablet, ratio)
		: resizeFreely(start, corner, grown, tablet);
	const resized = resizedFrom(start, corner, size);
	return { ...size, cx: roundThousandths(resized.cx), cy: roundThousandths(resized.cy) };
}

const CURSORS = ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"] as const;

/** The resize cursor closest to the corner's diagonal once the area is turned. */
export function resizeCursor(corner: Corner, rotation: number): (typeof CURSORS)[number] {
	const diagonal = corner.x === corner.y ? 45 : 135;
	const eighths = Math.round((diagonal + rotation) / 45);
	return CURSORS[((eighths % 4) + 4) % 4];
}
