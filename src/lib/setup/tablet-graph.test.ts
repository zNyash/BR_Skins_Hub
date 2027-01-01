import { describe, expect, it } from "vitest";
import {
	areaLabelFits,
	areaLabelSpot,
	dotGridOffset,
	dotStep,
	readoutPlacement,
	tabletGraph
} from "./tablet-graph";

describe("tabletGraph", () => {
	const t = { area_w: 70, area_h: 39.38, full_w: 152, full_h: 95 };
	it("draws the area alone when the full size is missing, and nothing without an area", () => {
		expect(tabletGraph({ area_w: 70, area_h: 39.38 }).kind).toBe("area-only");
		expect(tabletGraph({ full_w: 152, full_h: 95 }).kind).toBe("none");
		expect(tabletGraph(undefined).kind).toBe("none");
	});
	it("treats zero sizes as missing", () => {
		expect(tabletGraph({ ...t, area_w: 0 }).kind).toBe("none");
		expect(tabletGraph({ ...t, full_w: 0 }).kind).toBe("area-only");
	});
	it("centres an area with no centre", () => {
		const g = tabletGraph(t);
		expect(g.kind === "full" && [g.area.cx, g.area.cy]).toEqual([76, 47.5]);
	});
	it("keeps an off-edge area inside the tablet", () => {
		const g = tabletGraph({
			area_w: 80,
			area_h: 50,
			full_w: 160,
			full_h: 100,
			center_x: 140,
			center_y: 90
		});
		expect(g.kind === "full" && [g.area.x, g.area.y, g.pastEdge]).toEqual([80, 50, false]);
	});
	it("flags an area bigger than the tablet and fits both in the bounds", () => {
		const g = tabletGraph({ ...t, area_w: 170, area_h: 95.63 });
		expect(g.kind === "full" && g.pastEdge).toBe(true);
		expect(g.kind === "full" && g.bounds.x).toBeCloseTo(-9, 5);
		expect(g.kind === "full" && g.bounds.w).toBeCloseTo(170, 5);
		expect(g.kind === "full" && g.bounds.h).toBeCloseTo(95.63, 5);
	});
	it("knows a full area within half a millimetre", () => {
		const g = tabletGraph({ ...t, area_w: 152.3, area_h: 95 });
		expect(g.kind === "full" && [g.coversTablet, g.pastEdge]).toEqual([true, false]);
	});
});

describe("tablet drawing details", () => {
	it("spaces dots 2 cm apart when 1 cm would crowd", () => {
		expect(dotStep(1.4)).toBe(10);
		expect(dotStep(1.39)).toBe(20);
	});
	it("puts a dot at the tablet's centre, so the margins match on both sides", () => {
		const offset = dotGridOffset({ w: 152, h: 95 }, 10);
		// The dot sits in the middle of its tile.
		expect([offset.x + 5, offset.y + 5]).toEqual([76, 47.5]);
		expect([(offset.x + 5) % 10, (offset.y + 5) % 10]).toEqual([6, 7.5]);
	});
	it("fits the area label only in an area of at least 96 × 30 px", () => {
		expect(areaLabelFits({ w: 96, h: 30 })).toBe(true);
		expect(areaLabelFits({ w: 95, h: 40 })).toBe(false);
		expect(areaLabelFits({ w: 96, h: 29 })).toBe(false);
	});
	it("flips the readout before it leaves the tablet", () => {
		expect(readoutPlacement({ x: 10, y: 100 }, { w: 80, h: 16 }, { w: 300 })).toMatchObject({
			alignEnd: false,
			x: 18
		});
		expect(readoutPlacement({ x: 250, y: 100 }, { w: 80, h: 16 }, { w: 300 })).toMatchObject({
			alignEnd: true,
			x: 242
		});
		expect(readoutPlacement({ x: 10, y: 5 }, { w: 80, h: 16 }, { w: 300 }).y).toBeGreaterThan(5);
	});
});

describe("tabletGraph with a turned area", () => {
	const tablet = { full_w: 152, full_h: 95, rotation: 90 };
	const graphOf = (t: Parameters<typeof tabletGraph>[0]) => {
		const graph = tabletGraph(t);
		if (graph.kind !== "full") throw new Error("expected a full graph");
		return graph;
	};
	it("spans the turned area, so the drawing never leaves its slot", () => {
		const graph = graphOf({ ...tablet, area_w: 152, area_h: 85 });
		expect(graph.bounds.y).toBeCloseTo(47.5 - 76, 5);
		expect(graph.bounds.h).toBeCloseTo(152, 5);
		expect(graph.pastEdge).toBe(true);
	});
	it("keeps a centre the turned area fits at", () => {
		// 90 mm wide lying down, but standing up it only needs 20 mm on each side.
		const graph = graphOf({ ...tablet, area_w: 90, area_h: 40, center_x: 25 });
		expect(graph.area.cx).toBe(25);
		expect(graph.pastEdge).toBe(false);
	});
	it("doesn't call a slightly tilted area too big", () => {
		expect(graphOf({ ...tablet, rotation: 3, area_w: 152, area_h: 95 }).pastEdge).toBe(false);
	});
	it("only says the area covers the tablet when it isn't tilted", () => {
		const whole = { ...tablet, area_w: 152, area_h: 95 };
		expect(graphOf({ ...whole, rotation: 180 }).coversTablet).toBe(true);
		expect(graphOf({ ...whole, rotation: 30 }).coversTablet).toBe(false);
	});
});

describe("areaLabelSpot", () => {
	const area = { x: 10, y: 20, w: 100, h: 50, cx: 60, cy: 45, rotation: 0 };
	const anywhere = { top: -Infinity, bottom: Infinity };
	it("sits inside the top-left corner when the area can hold it", () => {
		expect(areaLabelSpot(area, 2, anywhere)).toEqual({ x: 26, y: 46, centred: false });
	});
	it("goes just below an area too small for it", () => {
		expect(areaLabelSpot(area, 0.5, anywhere)).toEqual({ x: 5, y: 41, centred: false });
	});
	it("treats a half turn like no turn, since the rectangle looks the same", () => {
		expect(areaLabelSpot({ ...area, rotation: 180 }, 2, anywhere)).toEqual({
			x: 26,
			y: 46,
			centred: false
		});
	});
	it("stays upright and centred at the top of a rotated area", () => {
		const spot = areaLabelSpot({ ...area, rotation: 90 }, 2, anywhere);
		expect(spot).toMatchObject({ x: 120 });
		// Turned a quarter, the top edge is half the width above the centre.
		expect(spot.y).toBeCloseTo((45 - 50) * 2 + 8, 5);
	});
	it("goes above a small area when there's no room below it", () => {
		expect(areaLabelSpot(area, 0.5, { top: -20, bottom: 45 })).toEqual({
			x: 5,
			y: -6,
			centred: false
		});
		expect(areaLabelSpot(area, 0.5, { top: -20, bottom: 60 }).y).toBe(41);
		// Neither side has room.
		expect(areaLabelSpot(area, 0.5, { top: 0, bottom: 45 }).y).toBe(34.5);
	});
	it("judges a quarter-turned area by the width it shows", () => {
		// 160 × 80 px lying down, but only 80 px wide once it stands up.
		const spot = areaLabelSpot({ ...area, rotation: 90 }, 1.6, anywhere);
		expect(spot).toMatchObject({ x: 96, centred: true });
		expect(spot.y).toBeCloseTo((45 + 50) * 1.6 + 6, 5);
	});
});

describe("a label longer than the size alone", () => {
	const limits = { top: -20, bottom: 200 };
	const area = { x: 41, y: 27.5, w: 70, h: 40, cx: 76, cy: 47.5, rotation: 0 };
	it("goes inside only when the area has room for it", () => {
		expect(areaLabelSpot(area, 2, limits, 140)).toEqual({ x: 88, y: 61, centred: false });
		expect(areaLabelSpot(area, 2, limits, 141).y).toBeGreaterThan((47.5 + 20) * 2);
	});
	it("goes below a tilted area, whose edges would cross it", () => {
		const spot = areaLabelSpot({ ...area, rotation: 25 }, 2, limits, 100);
		expect(spot.centred).toBe(true);
		expect(spot.y).toBeGreaterThan((47.5 + 20) * 2);
	});
});
