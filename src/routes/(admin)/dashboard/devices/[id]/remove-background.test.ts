import { describe, expect, it, vi } from "vitest";
import {
	encodeWithinLimit,
	removeWhiteBackground,
	withExtension,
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

	it("takes the white out of the faint ring just outside the object", () => {
		// (250,250,250) beside black: 5/255 of it is object, and that part is black
		const result = removeWhiteBackground(square);
		expect(alpha(result, 39, 40)).toBe(5);
		expect(rgb(result, 39, 40)).toEqual([0, 0, 0]);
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

	it("leaves edge pixels alone with edge 0", () => {
		const soft = image(100, 100, (x, y) => {
			if (x === 40 && inside(x, y, 40, 59, 30, 49)) return [128, 128, 128, 255];
			return inside(x, y, 40, 59, 30, 49) ? BLACK : WHITE;
		});
		const result = removeWhiteBackground(soft, { edge: 0 });
		expect(alpha(result, 40, 40)).toBe(255);
		expect(rgb(result, 40, 40)).toEqual([128, 128, 128]);
	});

	it("treats a thin part far from the object's body as black mixed with white", () => {
		// a 1px grey line sticking out of the square: no solid pixel near its tip
		const whisker = image(100, 100, (x, y) => {
			if (inside(x, y, 40, 59, 30, 49)) return BLACK;
			if (y === 40 && inside(x, y, 60, 75, 40, 40)) return [128, 128, 128, 255];
			return WHITE;
		});
		expect(alpha(removeWhiteBackground(whisker), 72, 40)).toBe(127);
	});

	it("keeps colours of a saturated object's edge", () => {
		const red = image(100, 100, (x, y) =>
			inside(x, y, 40, 59, 30, 49) ? [255, 0, 0, 255] : WHITE
		);
		const result = removeWhiteBackground(red);
		expect(alpha(result, 40, 40)).toBe(255);
		expect(rgb(result, 40, 40)).toEqual([255, 0, 0]);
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

	it("keeps separate parts when asked to", () => {
		const shadowed = image(100, 100, (x, y) => {
			if (inside(x, y, 40, 59, 30, 49)) return BLACK;
			if (inside(x, y, 42, 57, 60, 64)) return [180, 180, 180, 255];
			return WHITE;
		});
		const result = removeWhiteBackground(shadowed, { pad: 0, keepLargest: false });
		expect(alpha(result, 50, 62)).toBeGreaterThan(0);
		expect(result.crop.height).toBe(35);
	});

	it("treats transparent pixels as background whatever their colour", () => {
		const transparent = image(100, 100, (x, y) =>
			inside(x, y, 40, 59, 40, 59) ? [255, 0, 0, 255] : [0, 0, 0, 0]
		);
		const result = removeWhiteBackground(transparent, { pad: 0 });
		expect(alpha(result, 0, 0)).toBe(0);
		expect(result.crop).toEqual({ x: 40, y: 40, width: 20, height: 20 });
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

const blob = (bytes: number) => new Blob([new Uint8Array(bytes)]);

describe("encodeWithinLimit", () => {
	it("keeps the PNG when it fits", async () => {
		const encode = vi.fn<Encode>(async () => blob(10));
		await encodeWithinLimit(encode, 100);
		expect(encode).toHaveBeenCalledTimes(1);
		expect(encode).toHaveBeenCalledWith("image/png", undefined);
	});

	it("steps WebP quality down until it fits", async () => {
		const sizes: Record<string, number> = { png: 500, "0.9": 300, "0.8": 150, "0.7": 90 };
		const encode = vi.fn<Encode>(async (type, quality) =>
			blob(sizes[type === "image/png" ? "png" : String(quality)])
		);
		const out = await encodeWithinLimit(encode, 100);
		expect(out.size).toBe(90);
		expect(encode.mock.calls.map((call) => call[1])).toEqual([undefined, 0.9, 0.8, 0.7]);
	});

	it("throws when even quality 0.5 is too big", async () => {
		await expect(encodeWithinLimit(async () => blob(500), 100)).rejects.toThrow(
			"The cleaned image is over 8MB even compressed"
		);
	});
});

describe("withExtension", () => {
	it("swaps or adds the extension", () => {
		expect(withExtension("mouse.jpg", "png")).toBe("mouse.png");
		expect(withExtension("my.mouse.JPEG", "webp")).toBe("my.mouse.webp");
		expect(withExtension("mouse", "png")).toBe("mouse.png");
	});
});
