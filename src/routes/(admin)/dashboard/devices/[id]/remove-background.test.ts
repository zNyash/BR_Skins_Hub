import { describe, expect, it, vi } from "vitest";
import {
	encodeWithinLimit,
	removeWhiteBackground,
	type Encode,
	type Pixels
} from "./remove-background";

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
const rgb = (result: { data: Uint8ClampedArray }, x: number, y: number, width = 100) => {
	const p = (y * width + x) * 4;
	return [...result.data.slice(p, p + 3)];
};

describe("removeWhiteBackground", () => {
	it("crops a dark square on white to its box plus the margin", () => {
		const { crop } = removeWhiteBackground(square, { pad: 5 });
		expect(crop).toEqual({ x: 35, y: 25, width: 30, height: 30 });
	});

	it("takes the white out of the object's own edge pixels", () => {
		// the square's left column is grey (128): half black, half white background
		const soft = image(100, 100, (x, y) => {
			if (x === 40 && inside(x, y, 40, 59, 30, 49)) return [128, 128, 128, 255];
			return inside(x, y, 40, 59, 30, 49) ? BLACK : WHITE;
		});
		const result = removeWhiteBackground(soft);
		expect(alpha(result, 40, 40)).toBe(127);
		expect(rgb(result, 40, 40)).toEqual([0, 0, 0]);
	});

	it("drops a separate shadow, keeping only the biggest object", () => {
		// grey shadow below the square with white between them
		const shadowed = image(100, 100, (x, y) => {
			if (inside(x, y, 40, 59, 30, 49)) return BLACK;
			if (inside(x, y, 42, 57, 60, 64)) return [180, 180, 180, 255];
			return WHITE;
		});
		const result = removeWhiteBackground(shadowed, { pad: 0 });
		expect(alpha(result, 50, 62)).toBe(0);
		expect(result.crop).toEqual({ x: 40, y: 30, width: 20, height: 20 });
	});

	it("never makes a transparent pixel more opaque than it was", () => {
		// transparent black around a red square, one half-transparent shadow pixel beside it
		const shaded = image(100, 100, (x, y) => {
			if (inside(x, y, 40, 59, 40, 59)) return [255, 0, 0, 255];
			if (x === 60 && y === 50) return [0, 0, 0, 40];
			return [0, 0, 0, 0];
		});
		const result = removeWhiteBackground(shaded, { pad: 0 });
		expect(alpha(result, 39, 50)).toBe(0);
		expect(alpha(result, 38, 50)).toBe(0);
		expect(alpha(result, 60, 50)).toBe(40);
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
});

const blob = (bytes: number) => new Blob([new Uint8Array(bytes)]);

describe("encodeWithinLimit", () => {
	it("steps WebP quality down until it fits", async () => {
		const sizes: Record<string, number> = { png: 500, "0.9": 300, "0.8": 150, "0.7": 90 };
		const encode = vi.fn<Encode>(async (type, quality) =>
			blob(sizes[type === "image/png" ? "png" : String(quality)])
		);
		const out = await encodeWithinLimit(encode, 100);
		expect(out.size).toBe(90);
		expect(encode.mock.calls.map((call) => call[1])).toEqual([undefined, 0.9, 0.8, 0.7]);
	});
});
