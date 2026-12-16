import { describe, expect, it } from "vitest";
import {
	downscaleHalf,
	isGrayscalePng,
	isJunk,
	missingSdFiles,
	poolSize,
	runPool,
	sdPathFor
} from "./osk-optimize";

describe("isJunk", () => {
	it("flags OS metadata", () => {
		expect(isJunk("__MACOSX/skin/._cursor.png")).toBe(true);
		expect(isJunk("skin/.DS_Store")).toBe(true);
		expect(isJunk("Thumbs.db")).toBe(true);
		expect(isJunk("desktop.ini")).toBe(true);
	});

	it("keeps skin files", () => {
		expect(isJunk("skin.ini")).toBe(false);
		expect(isJunk("skin/cursor@2x.png")).toBe(false);
		expect(isJunk("source.psd")).toBe(false);
	});
});

describe("sdPathFor", () => {
	it("drops @2x from HD pngs", () => {
		expect(sdPathFor("hitcircle@2x.png")).toBe("hitcircle.png");
		expect(sdPathFor("skin/score-0@2x.PNG")).toBe("skin/score-0.PNG");
	});

	it("ignores everything else", () => {
		expect(sdPathFor("hitcircle.png")).toBeNull();
		expect(sdPathFor("menu-background@2x.jpg")).toBeNull();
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

	it("doesn't let transparent pixels tint the color", () => {
		const out = downscaleHalf(
			rgba(2, 2, [
				[255, 0, 0, 255],
				[0, 0, 0, 0],
				[0, 0, 0, 0],
				[0, 0, 0, 0]
			])
		);
		expect([...out.data]).toEqual([255, 0, 0, 64]);
	});

	it("rounds odd sizes up", () => {
		const out = downscaleHalf(
			rgba(3, 1, [
				[10, 10, 10, 255],
				[30, 30, 30, 255],
				[50, 50, 50, 255]
			])
		);
		expect(out.width).toBe(2);
		expect(out.height).toBe(1);
		expect([...out.data]).toEqual([20, 20, 20, 255, 50, 50, 50, 255]);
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

	it("keeps RGB, palette and RGBA PNGs", () => {
		expect(isGrayscalePng(withColorType(2))).toBe(false);
		expect(isGrayscalePng(withColorType(3))).toBe(false);
		expect(isGrayscalePng(withColorType(6))).toBe(false);
	});
});

describe("poolSize", () => {
	it("uses every core up to 8", () => {
		expect(poolSize(4, 100)).toBe(4);
		expect(poolSize(16, 100)).toBe(8);
	});

	it("never starts more workers than jobs, and at least one", () => {
		expect(poolSize(8, 3)).toBe(3);
		expect(poolSize(8, 0)).toBe(1);
	});

	it("assumes 2 cores when the browser doesn't say", () => {
		expect(poolSize(undefined, 100)).toBe(2);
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

	it("handles no items", async () => {
		expect(await runPool([], 4, async () => 1)).toEqual([]);
	});
});
