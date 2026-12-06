import { describe, expect, it } from "vitest";
import { wrapIndex } from "./viewer";

describe("wrapIndex", () => {
	it("wraps past either end", () => {
		expect(wrapIndex(6, 6)).toBe(0);
		expect(wrapIndex(-1, 6)).toBe(5);
		expect(wrapIndex(2, 6)).toBe(2);
		expect(wrapIndex(0, 0)).toBe(0);
	});
});
