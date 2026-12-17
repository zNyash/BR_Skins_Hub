import { describe, expect, it } from "vitest";
import {
	DEFAULT_LAYOUT,
	parseLayout,
	serializeLayout,
	type DashboardLayout
} from "./dashboard-layout";

describe("parseLayout", () => {
	it("starts pinned when there's no cookie", () => {
		expect(DEFAULT_LAYOUT.pinned).toBe(true);
		expect(parseLayout(undefined).pinned).toBe(true);
	});

	it("returns the defaults for invalid JSON", () => {
		expect(parseLayout("{not json")).toEqual(DEFAULT_LAYOUT);
	});

	it("clamps widths into range", () => {
		const raw = JSON.stringify({ pinned: true, rail: 999, editor: 10 });
		expect(parseLayout(raw)).toEqual({ pinned: true, rail: 320, editor: 440 });
	});
});

describe("serializeLayout", () => {
	const layout: DashboardLayout = { pinned: true, rail: 260, editor: 800 };
	const cookie = serializeLayout(layout);

	it("round-trips through parseLayout", () => {
		const value = cookie.split(";")[0].split("=")[1];
		expect(parseLayout(decodeURIComponent(value))).toEqual(layout);
	});
});
