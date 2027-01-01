import { describe, expect, it } from "vitest";
import {
	heightForWidth,
	moveArea,
	nudgeArea,
	resizeArea,
	resizeCursor,
	widthForHeight,
	type AreaChange,
	type Corner
} from "./area-drag";
import type { Point, Size } from "$lib/setup/setup";
import type { AreaBox } from "$lib/setup/tablet-graph";

const tablet = { w: 152, h: 95 };

function areaAt(cx: number, cy: number, size: Size, rotation = 0): AreaBox {
	return { ...size, cx, cy, x: cx - size.w / 2, y: cy - size.h / 2, rotation };
}

const middle = (rotation = 0) => areaAt(76, 47.5, { w: 70, h: 40 }, rotation);

/** Where a corner is on the tablet, in mm. */
function cornerOf(area: AreaChange, corner: Corner, rotation: number): Point {
	const angle = (rotation * Math.PI) / 180;
	const x = (corner.x * area.w) / 2;
	const y = (corner.y * area.h) / 2;
	return {
		x: area.cx + x * Math.cos(angle) - y * Math.sin(angle),
		y: area.cy + x * Math.sin(angle) + y * Math.cos(angle)
	};
}

const CORNERS: Corner[] = [
	{ x: -1, y: -1 },
	{ x: 1, y: -1 },
	{ x: -1, y: 1 },
	{ x: 1, y: 1 }
];

describe("moveArea", () => {
	it("moves the centre in 0.1 mm steps and keeps the size", () => {
		const moved = moveArea(middle(), { x: 10.04, y: -5.26 }, tablet);
		expect(moved).toEqual({ w: 70, h: 40, cx: 86, cy: 42.2 });
	});

	it("stops at the tablet's edge and slides along it", () => {
		const moved = moveArea(middle(), { x: 500, y: 3 }, tablet);
		expect(moved).toMatchObject({ cx: 117, cy: 50.5 });
	});

	it("uses the size it shows once it stands up", () => {
		const moved = moveArea(middle(90), { x: -500, y: -500 }, tablet);
		expect(moved).toMatchObject({ cx: 20, cy: 35 });
	});

	it("doesn't move an area along a side it's too big for", () => {
		const wide = areaAt(76, 47.5, { w: 170, h: 40 });
		expect(moveArea(wide, { x: 10, y: 5 }, tablet)).toMatchObject({ cx: 76, cy: 52.5 });
	});
});

describe("nudgeArea", () => {
	it("adds exactly the step, whatever the centre's decimals", () => {
		const area = areaAt(76.05, 47.53, { w: 70, h: 40 });
		expect(nudgeArea(area, { x: 0.1, y: 0 }, tablet)).toMatchObject({ cx: 76.15, cy: 47.53 });
	});

	it("stops at the edge", () => {
		const area = areaAt(117, 47.5, { w: 70, h: 40 });
		expect(nudgeArea(area, { x: 1, y: 0 }, tablet)).toMatchObject({ cx: 117 });
	});
});

describe("resizeArea", () => {
	it.each([0, 25, 90, 180])("keeps the opposite corner still at %i°", (rotation) => {
		for (const corner of CORNERS) {
			const opposite = { x: -corner.x, y: -corner.y } as Corner;
			const start = middle(rotation);
			const before = cornerOf(start, opposite, rotation);
			for (const by of [
				{ x: 6.3, y: 4.1 },
				{ x: -7.7, y: 2.2 },
				{ x: 400, y: -400 }
			]) {
				const after = cornerOf(resizeArea(start, corner, by, tablet, null), opposite, rotation);
				expect(Math.abs(after.x - before.x)).toBeLessThan(0.001);
				expect(Math.abs(after.y - before.y)).toBeLessThan(0.001);
			}
		}
	});

	it("follows the pointer in 0.1 mm steps", () => {
		const resized = resizeArea(middle(), { x: 1, y: 1 }, { x: 10.04, y: 5.06 }, tablet, null);
		expect(resized).toEqual({ w: 80, h: 45.1, cx: 81, cy: 50.05 });
	});

	it("grows along its own sides when it's turned", () => {
		const resized = resizeArea(middle(90), { x: 1, y: 1 }, { x: 0, y: 10 }, tablet, null);
		expect(resized).toMatchObject({ w: 80, h: 40 });
	});

	it("reaches the tablet's edge and keeps following on the other side", () => {
		const resized = resizeArea(middle(), { x: 1, y: 1 }, { x: 500, y: 5 }, tablet, null);
		expect(resized).toMatchObject({ w: 111, h: 45 });
	});

	it("never gets smaller than 5 mm, unless it already was", () => {
		const inwards = { x: -500, y: -500 };
		expect(resizeArea(middle(), { x: 1, y: 1 }, inwards, tablet, null)).toMatchObject({
			w: 5,
			h: 5
		});
		const tiny = areaAt(76, 47.5, { w: 3, h: 2 });
		expect(resizeArea(tiny, { x: 1, y: 1 }, inwards, tablet, null)).toMatchObject({ w: 3, h: 2 });
	});

	it("keeps the proportions, on the way out and at the edge", () => {
		const ratio = 16 / 9;
		const start = areaAt(76, 47.5, { w: 70, h: 39.38 });
		const grown = resizeArea(start, { x: 1, y: 1 }, { x: 16, y: 9 }, tablet, ratio);
		expect(grown).toMatchObject({ w: 86, h: 48.38 });
		const full = resizeArea(start, { x: 1, y: 1 }, { x: 500, y: 500 }, tablet, ratio);
		expect(full.w / full.h).toBeCloseTo(ratio, 2);
		expect(full.cx + full.w / 2).toBeLessThanOrEqual(152.01);
		expect(full.cy + full.h / 2).toBeLessThanOrEqual(95.01);
		expect(full.w).toBeGreaterThan(110);
	});

	it("keeps both sides at 5 mm or more with the proportions kept", () => {
		const shrunk = resizeArea(middle(), { x: 1, y: 1 }, { x: -500, y: -500 }, tablet, 70 / 40);
		expect(shrunk).toMatchObject({ w: 8.8, h: 5.03 });
	});

	it("lets an area bigger than the tablet shrink but not grow", () => {
		const wide = areaAt(76, 47.5, { w: 170, h: 40 });
		expect(resizeArea(wide, { x: 1, y: 1 }, { x: 20, y: 0 }, tablet, null).w).toBe(170);
		expect(resizeArea(wide, { x: 1, y: 1 }, { x: -20, y: 0 }, tablet, null).w).toBe(150);
	});
});

describe("kept proportions while typing", () => {
	it("gives the other side to 0.01 mm", () => {
		expect(heightForWidth(70, 16 / 9)).toBe(39.38);
		expect(widthForHeight(39.38, 16 / 9)).toBe(70.01);
		expect(heightForWidth(0.01, 4)).toBe(0.01);
	});
});

describe("resizeCursor", () => {
	it("points along the corner's diagonal, turned with the area", () => {
		expect(resizeCursor({ x: 1, y: 1 }, 0)).toBe("nwse-resize");
		expect(resizeCursor({ x: 1, y: -1 }, 0)).toBe("nesw-resize");
		expect(resizeCursor({ x: 1, y: 1 }, 45)).toBe("ns-resize");
		expect(resizeCursor({ x: 1, y: 1 }, 90)).toBe("nesw-resize");
		expect(resizeCursor({ x: 1, y: -1 }, 45)).toBe("ew-resize");
		expect(resizeCursor({ x: -1, y: -1 }, -360)).toBe("nwse-resize");
	});
});
