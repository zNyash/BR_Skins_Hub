import { describe, expect, it } from "vitest";
import { downscaleHalf, isGrayscalePng, missingSdFiles, runPool, sdPathFor } from "./osk-optimize";

describe("sdPathFor", () => {
	it("drops @2x from HD pngs", () => {
		expect(sdPathFor("hitcircle@2x.png")).toBe("hitcircle.png");
		expect(sdPathFor("skin/score-0@2x.PNG")).toBe("skin/score-0.PNG");
	});
});

describe("missingSdFiles", () => {
	it("lists HD pngs with no SD twin, matching case-insensitively", () => {
		expect(
			missingSdFiles([
				"cursor@2x.png",
				"Cursor.png",
				"hitcircle@2x.png",
				"followpoint-0@2x.png",
				"followpoint-1@2x.png",
				"followpoint-1.png",
				"approachcircle.png"
			])
		).toEqual([
			{ hd: "hitcircle@2x.png", sd: "hitcircle.png" },
			{ hd: "followpoint-0@2x.png", sd: "followpoint-0.png" }
		]);
	});
});

const rgba = (width: number, height: number, pixels: number[][]) => ({
	data: new Uint8ClampedArray(pixels.flat()),
	width,
	height
});

describe("downscaleHalf", () => {
	it("averages each 2x2 block", () => {
		const out = downscaleHalf(
			rgba(2, 2, [
				[0, 0, 0, 255],
				[100, 100, 100, 255],
				[200, 200, 200, 255],
				[100, 100, 100, 255]
			])
		);
		expect(out.width).toBe(1);
		expect(out.height).toBe(1);
		expect([...out.data]).toEqual([100, 100, 100, 255]);
	});
});

describe("isGrayscalePng", () => {
	const withColorType = (type: number) => {
		const png = new Uint8Array(33);
		png[25] = type;
		return png;
	};

	it("flags gray and gray+alpha PNGs", () => {
		expect(isGrayscalePng(withColorType(0))).toBe(true);
		expect(isGrayscalePng(withColorType(4))).toBe(true);
	});
});

describe("runPool", () => {
	const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

	it("keeps the items' order whatever finishes first", async () => {
		const out = await runPool([30, 10, 20], 3, async (ms) => {
			await tick(ms);
			return ms * 2;
		});
		expect(out).toEqual([60, 20, 40]);
	});

	it("runs at most `lanes` items at once, and every lane is used", async () => {
		let running = 0;
		let peak = 0;
		const lanes = new Set<number>();
		await runPool([1, 2, 3, 4, 5, 6, 7], 3, async (_, lane) => {
			lanes.add(lane);
			peak = Math.max(peak, ++running);
			await tick(5);
			running--;
		});
		expect(peak).toBe(3);
		expect([...lanes].sort()).toEqual([0, 1, 2]);
	});
});
