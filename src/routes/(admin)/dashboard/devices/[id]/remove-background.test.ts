import { describe, expect, it } from "vitest";
import { removeWhiteBackground, type Pixels } from "./remove-background";

type Rgba = [number, number, number, number];

function image(width: number, height: number, paint: (x: number, y: number) => Rgba): Pixels {
	const data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(paint(x, y), (y * width + x) * 4);
	}
	return { data, width, height };
}

const WHITE: Rgba = [255, 255, 255, 255];
const BLACK: Rgba = [0, 0, 0, 255];
const inside = (x: number, y: number, x0: number, x1: number, y0: number, y1: number) =>
	x >= x0 && x <= x1 && y >= y0 && y <= y1;

// 100×100 white, black square at x 40..59, y 30..49, a near-white pixel just left of it.
const square = image(100, 100, (x, y) => {
	if (inside(x, y, 40, 59, 30, 49)) return BLACK;
	if (x === 39 && y === 40) return [250, 250, 250, 255];
	return WHITE;
});

const alpha = (result: { data: Uint8ClampedArray }, x: number, y: number, width = 100) =>
	result.data[(y * width + x) * 4 + 3];

describe("removeWhiteBackground", () => {
	it("crops a dark square on white to its box plus the margin", () => {
		const { crop } = removeWhiteBackground(square, { pad: 5 });
		expect(crop).toEqual({ x: 35, y: 25, width: 30, height: 30 });
	});

	it("makes background far from the object fully transparent", () => {
		expect(alpha(removeWhiteBackground(square), 0, 0)).toBe(0);
	});

	it("keeps the object opaque", () => {
		expect(alpha(removeWhiteBackground(square), 50, 40)).toBe(255);
	});

	it("keeps a white detail inside the object opaque", () => {
		const ring = image(100, 100, (x, y) =>
			inside(x, y, 20, 79, 20, 79) && !inside(x, y, 28, 71, 28, 71) ? BLACK : WHITE
		);
		expect(alpha(removeWhiteBackground(ring), 50, 50)).toBe(255);
	});

	it("gives the near-white edge ring partial alpha from its darkness", () => {
		expect(alpha(removeWhiteBackground(square), 39, 40)).toBe(Math.floor((5 * 255) / 40));
	});

	it("treats transparent pixels as background whatever their colour", () => {
		const transparent = image(100, 100, (x, y) =>
			inside(x, y, 40, 59, 40, 59) ? [255, 0, 0, 255] : [0, 0, 0, 0]
		);
		const result = removeWhiteBackground(transparent, { pad: 0 });
		expect(alpha(result, 0, 0)).toBe(0);
		expect(result.crop).toEqual({ x: 40, y: 40, width: 20, height: 20 });
	});

	it("clamps the margin at the image edges", () => {
		const corner = image(100, 100, (x, y) => (inside(x, y, 0, 9, 0, 9) ? BLACK : WHITE));
		const { crop } = removeWhiteBackground(corner, { pad: 25 });
		expect(crop).toEqual({ x: 0, y: 0, width: 35, height: 35 });
	});

	it("counts a saturated colour as object (uses the min channel, not the average)", () => {
		const red = image(100, 100, (x, y) =>
			inside(x, y, 40, 59, 30, 49) ? [255, 0, 0, 255] : WHITE
		);
		expect(alpha(removeWhiteBackground(red), 50, 40)).toBe(255);
	});

	it("throws on an all-white image", () => {
		expect(() => removeWhiteBackground(image(10, 10, () => WHITE))).toThrow(
			"The image looks all white"
		);
	});

	it("does not modify the input buffer", () => {
		const before = square.data.slice();
		removeWhiteBackground(square);
		expect(square.data).toEqual(before);
	});
});
