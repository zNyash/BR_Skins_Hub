import { describe, expect, it } from "vitest";
import {
	centreCaption,
	limiterForClient,
	displaySetup,
	linkedDevices,
	hasSetup,
	importedTablet,
	importedTabletDevice,
	keyboardBody,
	mainInputPatch,
	rtMode,
	rtSingle,
	setupLayout,
	setupRows,
	tabletGraph,
	tabletUsedPercent,
	pixelsPerMm,
	shapeVsScreen,
	dotStep,
	dotGridOffset,
	flipHandedness,
	areaLabelFits,
	readoutPlacement,
	areaLabelSpot,
	visibleChips,
	deviceImage,
	findColor,
	deviceDates,
	picksColor,
	shownColor,
	type CardId,
	type LinkedDevice
} from "./setup";

const shapes = (...ids: CardId[]) => setupLayout(new Set(ids)).map((c) => `${c.id}:${c.shape}`);

describe("setupLayout", () => {
	it("uses layout K when tablet, mouse and monitor are all there", () => {
		expect(shapes("keyboard", "tablet", "mouse", "monitor", "in_game", "pc")).toEqual([
			"keyboard:full",
			"tablet:tall",
			"mouse:half",
			"monitor:half",
			"in_game:full",
			"pc:full"
		]);
	});

	it("turns the tablet full width and pairs in-game with a lone half card", () => {
		expect(shapes("keyboard", "tablet", "monitor", "in_game", "pc")).toEqual([
			"keyboard:full",
			"tablet:full",
			"monitor:half",
			"in_game:half",
			"pc:full"
		]);
	});

	it("never leaves a half card without a partner", () => {
		const middle: CardId[] = ["tablet", "mouse", "monitor", "in_game"];
		for (let mask = 0; mask < 16; mask++) {
			const present = middle.filter((_, i) => mask & (1 << i));
			const layout = setupLayout(new Set<CardId>(["keyboard", ...present, "pc"]));
			const halves = layout.filter((c) => c.shape === "half");
			expect(halves.length % 2).toBe(0);
			if (layout.some((c) => c.shape === "tall")) {
				expect(halves.map((c) => c.id)).toEqual(["mouse", "monitor"]);
			}
		}
	});
});

describe("hasSetup", () => {
	it("is true only when a card has data", () => {
		expect(hasSetup(undefined)).toBe(false);
		expect(hasSetup({})).toBe(false);
		expect(hasSetup({ main_input: "tablet" })).toBe(false);
		expect(hasSetup({ mouse: { dpi: 1 } })).toBe(true);
	});
});

describe("rtMode", () => {
	it("shows one value, or press and release when release is set", () => {
		expect(rtMode({ rapid_trigger: "enabled" })).toBe("single");
		expect(rtMode({ rapid_trigger: "enabled", rt_press: 0.1 })).toBe("single");
		expect(rtMode({ rapid_trigger: "enabled", rt_press: 0.1, rt_release: 0.2 })).toBe("split");
	});

	it("shows a lone release as the one value, not a split", () => {
		const k = { rapid_trigger: "enabled", rt_release: 0.2 } as const;
		expect(rtMode(k)).toBe("single");
		expect(rtSingle(k)).toBe(0.2);
	});
});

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
		expect(g.kind === "full" && [g.area.x, g.area.y, g.over]).toEqual([80, 50, false]);
	});
	it("flags an area bigger than the tablet and fits both in the bounds", () => {
		const g = tabletGraph({ ...t, area_w: 170, area_h: 95.63 });
		expect(g.kind === "full" && g.over).toBe(true);
		expect(g.kind === "full" && g.bounds.x).toBeCloseTo(-9, 5);
		expect(g.kind === "full" && g.bounds.w).toBeCloseTo(170, 5);
		expect(g.kind === "full" && g.bounds.h).toBeCloseTo(95.63, 5);
	});
	it("knows a full area within half a millimetre", () => {
		const g = tabletGraph({ ...t, area_w: 152.3, area_h: 95 });
		expect(g.kind === "full" && [g.fullArea, g.over]).toEqual([true, false]);
	});
});

describe("tablet numbers", () => {
	const t = { area_w: 70, area_h: 39.38, full_w: 152, full_h: 95 };
	const screen = { res_w: 1920, res_h: 1080 };
	it("gives the share of the tablet used", () => {
		expect(tabletUsedPercent(t)).toBeCloseTo(19.09, 2);
		expect(tabletUsedPercent({ area_w: 70, area_h: 39.38 })).toBeNull();
	});
	it("gives pixels per mm, one number when across and down match", () => {
		expect(pixelsPerMm(t, screen)).toMatchObject({ same: true });
		expect(pixelsPerMm(t, screen)!.across).toBeCloseTo(27.43, 2);
		expect(pixelsPerMm({ area_w: 58, area_h: 45.24 }, screen)).toMatchObject({ same: false });
		expect(pixelsPerMm(t, undefined)).toBeNull();
		expect(pixelsPerMm(t, { res_w: 1920 })).toBeNull();
	});
	it("compares the area's shape with the screen's", () => {
		expect(shapeVsScreen(t, screen)!.same).toBe(true);
		expect(shapeVsScreen({ area_w: 58, area_h: 45.24 }, screen)).toMatchObject({ same: false });
		expect(shapeVsScreen(t, undefined)).toBeNull();
	});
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
		expect(graph.over).toBe(true);
	});
	it("keeps a centre the turned area fits at", () => {
		// 90 mm wide lying down, but standing up it only needs 20 mm on each side.
		const graph = graphOf({ ...tablet, area_w: 90, area_h: 40, center_x: 25 });
		expect(graph.area.cx).toBe(25);
		expect(graph.over).toBe(false);
	});
	it("doesn't call a slightly tilted area too big", () => {
		expect(graphOf({ ...tablet, rotation: 3, area_w: 152, area_h: 95 }).over).toBe(false);
	});
});

describe("areaLabelSpot", () => {
	const area = { x: 10, y: 20, w: 100, h: 50, cx: 60, cy: 45, rotation: 0 };
	it("sits inside the top-left corner when the area can hold it", () => {
		expect(areaLabelSpot(area, 2)).toEqual({ x: 26, y: 46, place: "inside", centred: false });
	});
	it("goes just below an area too small for it", () => {
		expect(areaLabelSpot(area, 0.5)).toEqual({ x: 5, y: 41, place: "below", centred: false });
	});
	it("treats a half turn like no turn, since the rectangle looks the same", () => {
		expect(areaLabelSpot({ ...area, rotation: 180 }, 2)).toEqual({
			x: 26,
			y: 46,
			place: "inside",
			centred: false
		});
	});
	it("stays upright and centred at the top of a rotated area", () => {
		const spot = areaLabelSpot({ ...area, rotation: 90 }, 2);
		expect(spot).toMatchObject({ x: 120, place: "top" });
		// Turned a quarter, the top edge is half the width above the centre.
		expect(spot.y).toBeCloseTo((45 - 50) * 2 + 8, 5);
	});
	it("goes above a small area when there's no room below it", () => {
		expect(areaLabelSpot(area, 0.5, { top: -20, bottom: 45 })).toEqual({
			x: 5,
			y: -6,
			place: "above",
			centred: false
		});
		expect(areaLabelSpot(area, 0.5, { top: -20, bottom: 60 }).place).toBe("below");
		// Neither side has room.
		expect(areaLabelSpot(area, 0.5, { top: 0, bottom: 45 }).place).toBe("middle");
	});
	it("judges a quarter-turned area by the width it shows", () => {
		// 160 × 80 px lying down, but only 80 px wide once it stands up.
		const spot = areaLabelSpot({ ...area, rotation: 90 }, 1.6);
		expect(spot).toMatchObject({ x: 96, place: "below", centred: true });
		expect(spot.y).toBeCloseTo((45 + 50) * 1.6 + 6, 5);
	});
});

describe("flipHandedness", () => {
	const t = { full_w: 152, full_h: 95, center_x: 100, center_y: 60, rotation: 0 };
	it("turns the area half around and mirrors its centre, like OpenTabletDriver", () => {
		expect(flipHandedness(t)).toEqual({ rotation: 180, center_x: 52, center_y: 35 });
	});
	it("returns the original when flipped twice", () => {
		const once = { ...t, ...flipHandedness(t) };
		expect(flipHandedness(once)).toEqual({ rotation: 0, center_x: 100, center_y: 60 });
	});
	it("wraps the rotation past a full turn", () => {
		expect(flipHandedness({ ...t, rotation: 270 }).rotation).toBe(90);
	});
	it("leaves a missing centre centred", () => {
		expect(flipHandedness({ full_w: 152, full_h: 95 })).toEqual({ rotation: 180 });
	});
	it("only turns the area when the tablet's size is unknown", () => {
		expect(flipHandedness({ center_x: 100, center_y: 60 })).toEqual({
			rotation: 180,
			center_x: 100,
			center_y: 60
		});
	});
	it("doesn't leave floating point noise in the centre", () => {
		expect(flipHandedness({ ...t, full_w: 152.3, center_x: 60.15 }).center_x).toBe(92.15);
	});
});

describe("centreCaption", () => {
	const t = { full_w: 152, full_h: 95 };
	it("names the missing axis as centred when only one value is set", () => {
		expect(centreCaption({ ...t, center_x: 40 })).toBe(
			"Centre at X 40 mm · Y centred, on a 152 × 95 mm tablet"
		);
	});
});

describe("mainInputPatch", () => {
	it("sets the card as main input when turned on", () => {
		expect(mainInputPatch(undefined, "tablet", true)).toEqual({ main_input: "tablet" });
		expect(mainInputPatch("mouse", "tablet", true)).toEqual({ main_input: "tablet" });
	});

	it("clears it only when it points at this card", () => {
		expect(mainInputPatch("tablet", "tablet", false)).toEqual({ main_input: null });
		expect(mainInputPatch("mouse", "tablet", false)).toEqual({});
	});
});

describe("keyboardBody", () => {
	const draft = { model: "Wooting", rt_press: 0.1, rt_release: 0.2 };

	it("keeps press and release when rapid trigger is turned off", () => {
		expect(keyboardBody(draft, "disabled", true)).toMatchObject({
			rapid_trigger: "disabled",
			rt_press: 0.1,
			rt_release: 0.2
		});
	});

	it("clears the release only when the different-release box is unchecked", () => {
		expect(keyboardBody(draft, "enabled", false)).toMatchObject({
			rt_press: 0.1,
			rt_release: null
		});
	});
});

describe("visibleChips", () => {
	it("shows all when they fit", () => {
		expect(visibleChips([100, 100], 220, 40, 8)).toBe(2);
	});

	it("reserves room for the +N chip", () => {
		expect(visibleChips([100, 100, 100], 250, 40, 8)).toBe(1);
	});
});

describe("displaySetup / linkedDevices", () => {
	const id = (s: string) => s as LinkedDevice["_id"];
	const tabletDevice: LinkedDevice = {
		_id: id("t1"),
		added_at: 0,
		name: "Wacom CTL-472",
		full_w: 152,
		full_h: 95
	};
	const setup = {
		tablet: {
			model: "my wacom",
			full_w: 150,
			full_h: 94,
			area_w: 50,
			area_h: 30,
			device_id: id("t1")
		},
		mouse: { model: "G Pro" }
	};

	it("shows the linked tablet's name and full area", () => {
		const shown = displaySetup(setup, { tablet: tabletDevice });
		expect(shown.tablet).toMatchObject({
			model: "Wacom CTL-472",
			full_w: 152,
			full_h: 95,
			area_w: 50
		});
	});

	it("finds linked devices and skips ids missing from the catalog", () => {
		expect(linkedDevices(setup, [tabletDevice])).toEqual({ tablet: tabletDevice });
		expect(linkedDevices(setup, [])).toEqual({});
		expect(linkedDevices(undefined, [tabletDevice])).toEqual({});
	});
});

describe("importedTablet", () => {
	it("names an empty card after the imported tablet", () => {
		expect(importedTablet({}, undefined, "Wacom CTL-472")).toEqual({ model: "Wacom CTL-472" });
	});

	it("changes nothing when the linked device is the imported tablet", () => {
		const card = { model: "Wacom CTL-472", device_id: "t1" };
		expect(importedTablet(card, "Wacom CTL-472", "Wacom CTL-472")).toBeNull();
	});

	it("replaces a linked device with a different imported tablet", () => {
		const card = { model: "Wacom CTL-472", device_id: "t1" };
		expect(importedTablet(card, "Wacom CTL-472", "Huion H420")).toEqual({
			model: "Huion H420",
			device_id: undefined,
			link: undefined
		});
	});

	it("replaces a kept-as-typed name that only partly matches, clearing the flag", () => {
		const card = { model: "ctl472", link: "manual" };
		expect(importedTablet(card, undefined, "Wacom CTL-472")).toEqual({
			model: "Wacom CTL-472",
			device_id: undefined,
			link: undefined
		});
	});
});

describe("importedTabletDevice", () => {
	const ctl = { _id: "t1", name: "Wacom CTL-472" };
	const h420 = { _id: "t2", name: "Huion H420" };

	it("finds the catalog device named exactly like the imported tablet", () => {
		expect(importedTabletDevice("Wacom CTL-472", [h420, ctl])).toBe(ctl);
	});

	it("doesn't link a name that only partly matches", () => {
		expect(importedTabletDevice("Wacom CTL-472 Special", [ctl])).toBeNull();
		expect(importedTabletDevice("CTL-472", [ctl])).toBeNull();
	});

	it("doesn't guess between two devices with the same name", () => {
		expect(
			importedTabletDevice("Wacom CTL-472", [ctl, { _id: "t3", name: "Wacom CTL 472" }])
		).toBeNull();
	});
});

describe("setupRows", () => {
	const rows = (...ids: CardId[]) =>
		setupRows(setupLayout(new Set(ids))).map(
			(r) => `${r.kind}:${r.items.map((c) => c.id).join(",")}`
		);

	it("a tall card takes the halves after it as its stack", () => {
		expect(rows("keyboard", "tablet", "mouse", "monitor", "in_game", "pc")).toEqual([
			"full:keyboard",
			"split:tablet,mouse,monitor",
			"full:in_game",
			"full:pc"
		]);
	});

	it("two halves make a pair", () => {
		expect(rows("mouse", "monitor", "in_game")).toEqual(["pair:mouse,monitor", "full:in_game"]);
	});
});

describe("limiterForClient", () => {
	it("keeps a setting the new client has, clears one it doesn't", () => {
		expect(limiterForClient("lazer", "VSync")).toBe("VSync");
		expect(limiterForClient("lazer", "Unlimited")).toBeNull();
		expect(limiterForClient("stable", "Basically unlimited")).toBeNull();
	});

	it("keeps any text when no client is picked", () => {
		expect(limiterForClient(null, "240 fps cap")).toBe("240 fps cap");
		expect(limiterForClient("stable", undefined)).toBeNull();
	});
});

describe("device colors", () => {
	const id = (s: string) => s as LinkedDevice["_id"];
	const gpro: LinkedDevice = {
		_id: id("m1"),
		added_at: 0,
		name: "G Pro",
		image_url: "main.png",
		colors: [{ name: "Black", image_url: "black.png" }, { name: "White" }]
	};
	const single: LinkedDevice = { ...gpro, colors: [{ name: "Black", image_url: "black.png" }] };

	it("offers a pick only with two or more colors", () => {
		expect(picksColor(gpro)).toBe(true);
		expect(picksColor(single)).toBe(false);
		expect(picksColor(null)).toBe(false);
	});

	it("matches names case and spacing aside", () => {
		expect(findColor(gpro, " black ")?.name).toBe("Black");
		expect(findColor(gpro, "Red")).toBeNull();
		expect(findColor(gpro, "")).toBeNull();
	});

	it("ignores a name the list doesn't have, and keeps a typed one otherwise", () => {
		expect(shownColor(gpro, "white")).toBe("White");
		expect(shownColor(gpro, "Pink")).toBeUndefined();
		expect(shownColor(single, "Pink")).toBe("Pink");
		expect(shownColor(undefined, "Pink")).toBe("Pink");
	});

	it("shows the picked color's photo, else the device's own", () => {
		expect(deviceImage(gpro, "Black")).toBe("black.png");
		expect(deviceImage(gpro, "White")).toBe("main.png");
		expect(deviceImage(gpro, "Pink")).toBe("main.png");
		expect(deviceImage(undefined, "Black")).toBeUndefined();
	});

	it("displaySetup drops an ignored color and spells a listed one as the catalog does", () => {
		const setup = { mouse: { model: "gpro", color: "black", device_id: id("m1") } };
		expect(displaySetup(setup, { mouse: gpro }).mouse?.color).toBe("Black");
		const ignored = { mouse: { ...setup.mouse, color: "Pink" } };
		expect(displaySetup(ignored, { mouse: gpro }).mouse).not.toHaveProperty("color");
	});
});

describe("deviceDates", () => {
	it("shows only the added date when the device was never updated", () => {
		expect(deviceDates({ added_at: 1000 })).toEqual({ added: 1000 });
	});

	it("ignores a save made in the same minute the device was added", () => {
		expect(deviceDates({ added_at: 1000, updated_at: 1000 + 30_000 })).toEqual({ added: 1000 });
	});

	it("shows the updated date when it is more than a minute after the added one", () => {
		expect(deviceDates({ added_at: 1000, updated_at: 1000 + 61_000 })).toEqual({
			added: 1000,
			updated: 62_000
		});
	});
});
