import { describe, expect, it } from "vitest";
import { apcaContrast } from "./apca";

describe("apcaContrast", () => {
	it("matches reference values", () => {
		expect(apcaContrast([0, 0, 0], [1, 1, 1])).toBeCloseTo(106.04, 1);
		expect(apcaContrast([1, 1, 1], [0, 0, 0])).toBeCloseTo(-107.88, 1);
		const g = 0x88 / 255;
		expect(apcaContrast([g, g, g], [1, 1, 1])).toBeCloseTo(63.06, 1);
	});

	it("is 0 for identical colors", () => {
		expect(apcaContrast([0.3, 0.3, 0.3], [0.3, 0.3, 0.3])).toBe(0);
	});

	it("clamps out-of-range input", () => {
		expect(apcaContrast([-1, -1, -1], [2, 2, 2])).toBeCloseTo(106.04, 1);
	});
});
