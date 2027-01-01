/** Where everything in the tablet drawing goes: the tablet, the area on it and their labels. */

import { clamp, sizeOf, type Point, type Size, type Tablet } from "./setup";

/** The active area in mm, from the tablet's top-left. `x`/`y` are its corner before it's turned. */
export type AreaBox = Point & Size & { cx: number; cy: number; rotation: number };

export type TabletGraph =
	| {
			kind: "full";
			tablet: Size;
			area: AreaBox;
			/** The mm the drawing spans: the tablet, plus any area sticking out of it. */
			bounds: Point & Size;
			/** The area is bigger than the tablet, so part of it can't be reached. */
			pastEdge: boolean;
			coversTablet: boolean;
	  }
	| { kind: "area-only"; area: AreaBox; bounds: Point & Size }
	| { kind: "none" };

type TurnedArea = Size & { rotation: number };

/** How close (mm) an area and the tablet must be to count as the same size. */
const SIZE_TOLERANCE = 0.5;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** The smallest unrotated box that holds the rotated area, in mm. */
function boundingSize({ w, h, rotation }: TurnedArea): Size {
	const cos = Math.abs(Math.cos(toRadians(rotation)));
	const sin = Math.abs(Math.sin(toRadians(rotation)));
	return { w: w * cos + h * sin, h: h * cos + w * sin };
}

/** The area's size with its rotation rounded to a quarter turn: standing up swaps width and height. */
export function sizeToNearestQuarterTurn({ w, h, rotation }: TurnedArea): Size {
	const cos = Math.abs(Math.cos(toRadians(rotation)));
	const sin = Math.abs(Math.sin(toRadians(rotation)));
	if (sin > cos) return { w: h, h: w };
	return { w, h };
}

/** The area's centre on one axis: pulled in so the area sits inside the tablet, if it fits. */
function areaCentre(centre: number, area: number, full: number): number {
	if (area > full) return centre;
	return clamp(centre, area / 2, full - area / 2);
}

function sameSize(a: Size, b: Size): boolean {
	return Math.abs(a.w - b.w) <= SIZE_TOLERANCE && Math.abs(a.h - b.h) <= SIZE_TOLERANCE;
}

export function tabletGraph(tablet: Tablet | undefined): TabletGraph {
	const size = sizeOf(tablet?.area_w, tablet?.area_h);
	if (!size) return { kind: "none" };

	const full = sizeOf(tablet?.full_w, tablet?.full_h);
	if (!full) {
		const area = { x: 0, y: 0, ...size, cx: size.w / 2, cy: size.h / 2, rotation: 0 };
		return { kind: "area-only", area, bounds: { x: 0, y: 0, ...size } };
	}

	const rotation = tablet?.rotation ?? 0;
	const shown = sizeToNearestQuarterTurn({ ...size, rotation });
	const cx = areaCentre(tablet?.center_x ?? full.w / 2, shown.w, full.w);
	const cy = areaCentre(tablet?.center_y ?? full.h / 2, shown.h, full.h);
	const area = { x: cx - size.w / 2, y: cy - size.h / 2, ...size, cx, cy, rotation };

	const box = boundingSize(area);
	const left = Math.min(0, cx - box.w / 2);
	const top = Math.min(0, cy - box.h / 2);
	const bounds = {
		x: left,
		y: top,
		w: Math.max(full.w, cx + box.w / 2) - left,
		h: Math.max(full.h, cy + box.h / 2) - top
	};
	const pastEdge = shown.w > full.w + SIZE_TOLERANCE || shown.h > full.h + SIZE_TOLERANCE;
	return { kind: "full", tablet: full, area, bounds, pastEdge, coversTablet: sameSize(box, full) };
}

/** The drawing's dot spacing in mm: 1 cm, or 2 cm when 1 cm would be under 14 px. */
export function dotStep(pxPerMm: number): 10 | 20 {
	if (10 * pxPerMm >= 14) return 10;
	return 20;
}

/**
 * Where the dot pattern's first tile starts, in mm: one dot lands on the tablet's centre and the
 * rest repeat from there.
 */
export function dotGridOffset(tablet: Size, step: number): Point {
	return { x: tablet.w / 2 - step / 2, y: tablet.h / 2 - step / 2 };
}

/** How far the pointer readout sits from the pointer, in px. */
const READOUT_GAP = 8;

/**
 * Where the pointer readout goes, in px from the tablet's top-left: above and right of the pointer,
 * left of it near the right edge (`alignEnd`: `x` is then its right end), below it near the top.
 */
export function readoutPlacement(pointer: Point, label: Size, box: { w: number }) {
	const alignEnd = pointer.x + READOUT_GAP + label.w > box.w;
	const x = alignEnd ? pointer.x - READOUT_GAP : pointer.x + READOUT_GAP;
	let y = pointer.y - READOUT_GAP - label.h;
	if (y < 0) y = pointer.y + READOUT_GAP;
	return { x, y, alignEnd };
}

/** The area label's distance from the area's edges, in px. */
const AREA_LABEL_INSET = 6;
const TURNED_AREA_LABEL_INSET = 8;
const AREA_LABEL_HEIGHT = 10;
/** Room for the area's size alone, its insets included. */
const AREA_SIZE_LABEL_ROOM = 96;

/** `centred`: `x` is the label's middle, not its left. */
type LabelSpot = Point & { centred: boolean };

/** How far up and down a label may go, in px from the drawing's mm origin. */
type LabelLimits = { top: number; bottom: number };

export function areaLabelFits(areaPx: Size, labelRoom = AREA_SIZE_LABEL_ROOM): boolean {
	return areaPx.w >= labelRoom && areaPx.h >= 30;
}

/** A half turn leaves the rectangle looking the same, so it doesn't count. */
const looksTurned = (area: AreaBox) => area.rotation % 180 !== 0;

/** Below an area too small for its label, above it, or over its middle when neither has room. */
function spotOutsideSmallArea(area: AreaBox, pxPerMm: number, limits: LabelLimits): LabelSpot {
	const centred = looksTurned(area);
	const x = (centred ? area.cx : area.x) * pxPerMm;
	const halfHeight = boundingSize(area).h / 2;

	const below = (area.cy + halfHeight) * pxPerMm + AREA_LABEL_INSET;
	if (below + AREA_LABEL_HEIGHT <= limits.bottom) return { x, y: below, centred };

	const above = (area.cy - halfHeight) * pxPerMm - AREA_LABEL_INSET - AREA_LABEL_HEIGHT;
	if (above >= limits.top) return { x, y: above, centred };

	// Twice the inset clears the centre mark.
	return { x, y: area.cy * pxPerMm + 2 * AREA_LABEL_INSET, centred };
}

function spotAtTurnedTop(area: AreaBox, pxPerMm: number): LabelSpot {
	const cos = Math.abs(Math.cos(toRadians(area.rotation)));
	const sin = Math.abs(Math.sin(toRadians(area.rotation)));
	const centreToTopEdge = Math.max(area.h * cos, area.w * sin) / 2;
	return {
		x: area.cx * pxPerMm,
		y: (area.cy - centreToTopEdge) * pxPerMm + TURNED_AREA_LABEL_INSET,
		centred: true
	};
}

function spotInsideCorner(area: AreaBox, pxPerMm: number): LabelSpot {
	return {
		x: area.x * pxPerMm + AREA_LABEL_INSET,
		y: area.y * pxPerMm + AREA_LABEL_INSET,
		centred: false
	};
}

/**
 * Where the area's size label goes, in px from the drawing's mm origin: inside the area's top-left
 * corner, upright at the top of a turned area, or outside an area too small for it. `labelRoom` is
 * the width it needs, for a label longer than the size alone.
 */
export function areaLabelSpot(
	area: AreaBox,
	pxPerMm: number,
	limits: LabelLimits,
	labelRoom?: number
): LabelSpot {
	const shown = sizeToNearestQuarterTurn(area);
	// A long label would cross the slanted edges of a tilted area.
	const crossesEdges = labelRoom !== undefined && area.rotation % 90 !== 0;
	const shownPx = { w: shown.w * pxPerMm, h: shown.h * pxPerMm };
	if (crossesEdges || !areaLabelFits(shownPx, labelRoom)) {
		return spotOutsideSmallArea(area, pxPerMm, limits);
	}
	if (looksTurned(area)) return spotAtTurnedTop(area, pxPerMm);
	return spotInsideCorner(area, pxPerMm);
}
